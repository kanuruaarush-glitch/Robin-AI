const chat = document.getElementById("chat");
const form = document.getElementById("chat-form");
const input = document.getElementById("message");
const send = document.getElementById("send");

const model = document.getElementById("model");
const hint = model.textContent;
const sidebar = document.getElementById("sidebar");
function closeDrawer() {
    if (matchMedia("(max-width: 700px)").matches) sidebar.classList.add("collapsed");
}
closeDrawer();
document.querySelector("main").addEventListener("click", e => {
    if (!e.target.closest("header")) closeDrawer();
});
function resize() {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
}
input.addEventListener("input", resize);

const welcome = chat.innerHTML;

let chatId = null;
let busy = false;

function addMessage(role, content) {
    const div = document.createElement("div");
    div.className = "message " + role;
    if (role === "assistant") renderReply(div, content);
    else div.textContent = content;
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
        showBoard(false);
        chatId = id;
        closeDrawer();
        model.textContent = hint;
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
    showBoard(false);
    chatId = null;
    closeDrawer();
    input.value = "";
    resize();
    model.textContent = hint;
    input.focus();
    chat.innerHTML = welcome;
}

function suggest(text) {
    input.value = text;
    if (text === "Help me study") document.getElementById("tone").value = "study";
    resize();
    input.focus();
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = input.value.trim();
    if (!text || busy) return;

    document.querySelector(".welcome")?.remove();

    addMessage("user", text);
    input.value = "";
    resize();
    model.textContent = hint;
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
                style: document.getElementById("tone").value,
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
                model.textContent = data.model ? "Last reply · " + data.model : hint;
                renderReply(loading, answer);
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
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
    }
});

loadHistory();
updateStats();
setInterval(updateStats, 5000);

const byId = id => document.getElementById(id);
const key = "robin.cowork.v1";
let tasks = [];
let removed;
try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) tasks = saved;
} catch {
    byId("saveInfo").textContent = "Storage unavailable. Export your tasks before leaving.";
}

function showBoard(on, desktop = false) {
    byId("cowork").hidden = !desktop;
    closeDrawer();
    byId("board").hidden = !on;
    for (const el of [chat, form, document.querySelector("footer")]) el.hidden = on || desktop;
    byId("workTab").setAttribute("aria-pressed", String(desktop));
    byId("tasksTab").setAttribute("aria-pressed", String(on));
    byId("chatTab").setAttribute("aria-pressed", String(!on && !desktop));
    if (!on && !desktop) resize();
}
byId("workTab").onclick = () => showBoard(false,true);
byId("tasksTab").onclick = () => showBoard(true);
byId("chatTab").onclick = () => showBoard(false);

function saveTasks() {
    try {
        localStorage.setItem(key, JSON.stringify(tasks));
    } catch {
        byId("saveInfo").textContent = "Changes not saved. Export your tasks before leaving.";
    }
}
function addTasks(rows) {
    tasks.push(...rows);
    byId("filter").value = "All";
    saveTasks();
    drawTasks();
}
byId("addTask").onsubmit = e => {
    e.preventDefault();
    const name = byId("taskName").value.trim();
    if (!name) return;
    addTasks([{name, status:"To do", date:""}]);
    e.target.reset();
    byId("taskName").focus();
};
byId("filter").onchange = drawTasks;
byId("undo").onclick = () => {
    tasks.splice(removed.index, 0, removed.task);
    byId("undo").hidden = true;
    saveTasks();
    drawTasks();
};
function drawTasks() {
    const list = byId("tasks");
    list.replaceChildren();
    const done = tasks.filter(t => t.status === "Done").length;
    byId("count").textContent = done + " of " + tasks.length + " complete";
    byId("progress").max = tasks.length || 1;
    byId("progress").value = done;
    byId("export").disabled = !tasks.length;
    byId("plan").disabled = tasks.length === done;
    tasks.forEach((task, index) => {
        const filter = byId("filter").value;
        if (filter !== "All" && filter !== task.status) return;
        const row = list.insertRow();
        row.className = task.status === "Done" ? "done" : "";
        function field(tag, label) {
            const el = document.createElement(tag);
            el.setAttribute("aria-label", label);
            row.insertCell().append(el);
            return el;
        }
        const name = field("input", "Task name");
        name.value = task.name;
        name.oninput = () => {
            if (name.value.trim()) task.name = name.value.trim();
            saveTasks();
        };
        name.onblur = () => name.value = task.name;
        const status = field("select", "Task status");
        for (const s of ["To do","Doing","Done"]) status.add(new Option(s,s));
        status.value = task.status;
        status.onchange = () => {
            task.status = status.value;
            saveTasks();
            drawTasks();
        };
        const date = field("input", "Due date");
        date.type = "date";
        date.value = task.date;
        date.onchange = () => { task.date = date.value; saveTasks(); };
        const del = field("button", "Delete " + task.name);
        del.textContent = "×";
        del.onclick = () => {
            removed = {index, task};
            tasks.splice(index,1);
            byId("undo").hidden = false;
            saveTasks();
            drawTasks();
        };
    });
    if (!list.rows.length) {
        const empty = list.insertRow().insertCell();
        empty.colSpan = 4;
        empty.textContent = tasks.length ? "No matching tasks." : "Add a task above or import a table from Chat.";
    }
}
drawTasks();
byId("plan").onclick = () => {
    const open = tasks.filter(t => t.status !== "Done");
    const draft = "Make a practical plan for these tasks. Use a table with Task, Next step and Due date. Keep unknown dates blank.\n" +
        open.map(t => "- " + t.name + " (" + t.status + ") " + t.date).join("\n");
    showBoard(false);
    suggest(input.value ? input.value + "\n" + draft : draft);
};
function exportCSV(rows) {
    const csv = rows.map(row => row.map(value => {
        const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
        return '"' + safe.replaceAll('"','""') + '"';
    }).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF",csv], {type:"text/csv;charset=utf-8"}));
    link.download = "robin.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
}
byId("export").onclick = () => exportCSV([["Task","Status","Due date"], ...tasks.map(t => [t.name,t.status,t.date])]);

function renderReply(target, content) {
    target.replaceChildren();
    const lines = content.split(/\r?\n/);
    const cells = line => line.trim().replace(/^\||\|$/g,"").split("|").map(v => v.trim());
    let inCode = false;
    for (let i=0; i<lines.length; i++) {
        if (lines[i].trim().startsWith("```")) inCode = !inCode;
        const header = cells(lines[i]);
        const separator = cells(lines[i+1] || "");
        if (inCode || header.length < 2 || header.length !== separator.length ||
            !separator.every(v => /^:?-{3,}:?$/.test(v))) {
            target.append(lines[i] + (i+1 < lines.length ? "\n" : ""));
            continue;
        }
        const rows = [header];
        i++;
        while (i+1 < lines.length && cells(lines[i+1]).length === header.length) rows.push(cells(lines[++i]));
        const wrap = document.createElement("div");
        wrap.className = "scroll";
        const table = document.createElement("table");
        rows.forEach((values,n) => {
            const row = table.insertRow();
            values.forEach(value => {
                const cell = document.createElement(n ? "td" : "th");
                cell.textContent = value;
                row.append(cell);
            });
        });
        wrap.append(table);
        const csv = document.createElement("button");
        csv.textContent = "Export CSV";
        csv.onclick = () => exportCSV(rows);
        const add = document.createElement("button");
        add.textContent = "Add first column to Tasks";
        add.onclick = () => {
            const names = new Set(tasks.map(t => t.name));
            const imported = [];
            for (const values of rows.slice(1)) {
                const name = values[0];
                if (!name || names.has(name)) continue;
                names.add(name);
                imported.push({name, status:"To do", date:values.find(v => /^\d{4}-\d\d-\d\d$/.test(v)) || ""});
            }
            addTasks(imported);
            showBoard(true);
        };
        target.append(wrap, csv, add, "\n");
    }
}
