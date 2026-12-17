from pathlib import Path
from ai_engine import ask_ai
from flask import Flask, request, jsonify, send_from_directory
import requests
from memory import memory

app = Flask(__name__, static_folder=None)

@app.route("/")
def home():
    return send_from_directory(".", "index.html")

@app.route("/style.css")
def css():
    return send_from_directory(".", "style.css")

@app.route("/script.js")
def js():
    return send_from_directory(".", "script.js")

@app.route("/Robin-Windows.zip")
@app.route("/Robin-Tabs.zip")
def companion():
    return send_from_directory(Path(__file__).resolve().parents[1] / "dist",
                               request.path[1:], as_attachment=True)

@app.route("/chats")
def chats():
    return jsonify(memory("getChats"))

@app.route("/chats/<chat_id>")
def get_chat(chat_id):
    return jsonify(memory("getMessages", chatId=chat_id))

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    messages = data.get("messages", [])

    if not messages:
        return jsonify({"error": "Empty message"}), 400

    text = messages[-1]["content"]
    chat_id = data.get("chatId")

    try:
        if not chat_id:
            chat_id = memory(
                "createChat",
                title=text[:50]
            )

        history = memory(
            "getMessages",
            chatId=chat_id
        )

        context = [
            {
                "role": m["role"],
                "content": m["content"]
            }
            for m in history
        ]

        context.append({
            "role": "user",
            "content": text
        })

        result = ask_ai(context[-10:], data.get("style", "natural"))

        memory(
            "saveMessage",
            chatId=chat_id,
            role="user",
            content=text
        )

        memory(
            "saveMessage",
            chatId=chat_id,
            role="assistant",
            content=result["message"]["content"]
        )

        result["chatId"] = chat_id
        return jsonify(result)

    except Exception:
        return jsonify({
            "error": "Robin could not complete the request"
        }), 502
import psutil
import time
import subprocess

started = time.time()

@app.route("/stats")
def stats():
    ram = psutil.virtual_memory()
    disk = psutil.disk_usage("/")

    gpu = {"available": False}

    try:
        output = subprocess.check_output(
            [
                "nvidia-smi",
                "--query-gpu=name,utilization.gpu,memory.used,memory.total",
                "--format=csv,noheader,nounits"
            ],
            text=True,
            timeout=3
        )

        name, usage, used, total = [
            x.strip()
            for x in output.splitlines()[0].split(",")
        ]

        gpu = {
            "available": True,
            "name": name,
            "usage": float(usage),
            "used": float(used),
            "total": float(total)
        }

    except (OSError, subprocess.SubprocessError, ValueError, IndexError):
        pass

    return jsonify({
        "cpu": {
            "usage": psutil.cpu_percent(interval=0.2),
            "cores": psutil.cpu_count()
        },
        "ram": {
            "usage": ram.percent,
            "used": round(ram.used / 1024**3, 2),
            "total": round(ram.total / 1024**3, 2)
        },
        "storage": {
            "usage": disk.percent,
            "used": round(disk.used / 1024**3, 2),
            "total": round(disk.total / 1024**3, 2)
        },
        "gpu": gpu,
        "uptime": int(time.time() - started)
    })
import json
from flask import Response, stream_with_context

@app.route("/chat-stream", methods=["POST"])
def chat_stream():
    data = request.get_json()
    text = data.get("message", "").strip()
    chat_id = data.get("chatId")

    if not text:
        return jsonify({"error": "Empty message"}), 400

    @stream_with_context
    def generate():
        try:
            cid = chat_id

            if not cid:
                cid = memory("createChat", title=text[:50])

            history = memory("getMessages", chatId=cid)

            context = [
                {"role": m["role"], "content": m["content"]}
                for m in history
            ]

            context.append({
                "role": "user",
                "content": text
            })

            result = ask_ai(context[-10:], data.get("style", "natural"))
            answer = result["message"]["content"]

            yield json.dumps({
                "token": answer
            }) + "\n"

            memory(
                "saveMessage",
                chatId=cid,
                role="user",
                content=text
            )

            memory(
                "saveMessage",
                chatId=cid,
                role="assistant",
                content=answer
            )

            yield json.dumps({
                "done": True,
                "model": result["model"],
                "chatId": cid
            }) + "\n"
        except Exception as e:
            print("STREAM ERROR:", str(e), flush=True)
            yield json.dumps({
                "error": "Streaming failed"
            }) + "\n"

    return Response(
        generate(),
        mimetype="application/x-ndjson",
        headers={"Cache-Control": "no-cache"}
    )
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False)
