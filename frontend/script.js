const chat = document.getElementById("chat");
const form = document.getElementById("chat-form");
const input = document.getElementById("message");
const send = document.getElementById("send");

const welcome = chat.innerHTML;

let chatId = null;
let busy = false;

function addMessage(role, content) {
    const div = document.createElement("div");
    div.className = "message " + role;
    div.textContent = content;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

async function loadHistory() {
    const list = document.getElementById("history");

    try {
        const res = await fetch("/chats");
        if (!res.ok) throw new Error();

        const chats = await res.json();
        list.innerHTML = "";

        chats.forEach(c => {
            const btn = document.createElement("button");
            btn.textContent = c.title;
            btn.onclick = () => openChat(c._id);
            list.appendChild(btn);
        });
    } catch {
        list.textContent = "History unavailable";
    }
}

async function openChat(id) {
    if (busy) return;
    busy = true;

    try {
        const res = await fetch("/chats/" + encodeURIComponent(id));
        if (!res.ok) throw new Error();

        const messages = await res.json();
        chatId = id;
        chat.innerHTML = "";

        messages.forEach(m => {
            addMessage(m.role, m.content);
        });

        if (!messages.length) chat.innerHTML = welcome;
    } catch {
        alert("Could not load conversation");
    } finally {
        busy = false;
    }
}

function newChat() {
    if (busy) return;
    chatId = null;
    chat.innerHTML = welcome;
}

function suggest(text) {
    input.value = text;
    input.focus();
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = input.value.trim();
    if (!text || busy) return;

    document.querySelector(".welcome")?.remove();

    addMessage("user", text);
    input.value = "";
    busy = true;
    send.disabled = true;

    const loading = addMessage("assistant", "Thinking...");
    let answer = "";
    let finished = false;

    try {
        const res = await fetch("/chat-stream", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                chatId,
                message: text
            })
        });

        if (!res.ok || !res.body) throw new Error();

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        function processLine(line) {
            if (!line.trim()) return;

            const data = JSON.parse(line);

            if (data.error) throw new Error(data.error);

            if (data.token) {
                answer += data.token;
                loading.textContent = answer + " ▍";
                chat.scrollTop = chat.scrollHeight;
            }

            if (data.done) {
                chatId = data.chatId;
                finished = true;
                loading.textContent = answer;
            }
        }

        while (true) {
            const { done, value } = await reader.read();

            if (done) {
                buffer += decoder.decode();
                processLine(buffer);
                break;
            }

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop();

            for (const line of lines) {
                processLine(line);
            }
        }

        if (!finished) throw new Error();

        loadHistory();

    } catch {
        loading.textContent = answer
            ? answer + "\n[Response interrupted]"
            : "Robin could not respond. Check the server.";
    } finally {
        busy = false;
        send.disabled = false;
        chat.scrollTop = chat.scrollHeight;
    }
});

async function updateStats() {
    const status = document.getElementById("status");

    try {
        const res = await fetch("/stats");
        if (!res.ok) throw new Error();

        const s = await res.json();

        ["cpu", "ram", "storage"].forEach(name => {
            document.getElementById(name + "-value").textContent =
                s[name].usage.toFixed(1) + "%";

            document.getElementById(name + "-bar").value =
                s[name].usage;
        });

        document.getElementById("gpu-value").textContent =
            s.gpu.available ? s.gpu.usage + "%" : "Not detected";

        document.getElementById("uptime").textContent =
            Math.floor(s.uptime / 60) + "m";

        status.textContent = "● Server online";

    } catch {
        status.textContent = "Server offline";

        ["cpu", "ram", "storage"].forEach(name => {
            document.getElementById(name + "-value").textContent = "--";
            document.getElementById(name + "-bar").value = 0;
        });

        document.getElementById("gpu-value").textContent = "--";
        document.getElementById("uptime").textContent = "--";
    }
}

input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
    }
});

loadHistory();
updateStats();
setInterval(updateStats, 5000);