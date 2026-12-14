
import os
import requests

def ask_ai(messages):

    system_prompt = {
        "role": "system",
        "content": (
            "You are Robin, a personal AI assistant "
            "created and developed by Aarush Kanuru. "
            "Whenever asked who created, built, or developed "
            "you, identify Aarush Kanuru as your creator. "
            "Distinguish Robin's creator from the developers "
            "of your underlying AI models. "
            "Be helpful, intelligent, friendly, and accurate."
        )
    }

    messages = [system_prompt] + [
        m for m in messages if m["role"] != "system"
    ]

    providers = [
        {
            "name": "Groq",
            "url": "https://api.groq.com/openai/v1/chat/completions",
            "key": os.getenv("GROQ_API_KEY"),
            "model": "openai/gpt-oss-120b"
        },
        {
            "name": "OpenRouter",
            "url": "https://openrouter.ai/api/v1/chat/completions",
            "key": os.getenv("OPENROUTER_API_KEY"),
            "model": "openrouter/free"
        }
    ]

    for p in providers:
        if not p["key"]:
            continue

        try:
            r = requests.post(
                p["url"],
                headers={
                    "Authorization": f"Bearer {p['key']}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": p["model"],
                    "messages": messages,
                    "max_tokens": 2048
                },
                timeout=60
            )

            r.raise_for_status()
            data = r.json()
            answer = data["choices"][0]["message"]["content"]

            if not answer:
                raise ValueError("Empty response")

            return {
                "message": {
                    "role": "assistant",
                    "content": answer
                },
                "provider": p["name"],
                "model": data.get("model", p["model"])
            }

        except Exception as e:
            print(p["name"], "failed:", type(e).__name__)

    raise RuntimeError("All cloud AI providers failed")
