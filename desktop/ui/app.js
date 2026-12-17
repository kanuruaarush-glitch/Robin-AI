"use strict";
const el = id => document.getElementById(id);
const secret = location.hash.slice(1) || sessionStorage.getItem("robin");
history.replaceState(null,"","/");
if (secret) sessionStorage.setItem("robin",secret);
const actions = {
    notepad:"Notepad", calculator:"Calculator", paint:"Paint",
    note:"Create note", folder:"Robin Notes folder",
    github:"GitHub · Robin-AI", kaggle:"Kaggle Code",
    docs:"Google Docs", khan:"Khan Academy"
};
let locked = false;
let halted = false;
function log(text) {
    const line = document.createElement("div");
    line.textContent = new Date().toLocaleTimeString()+"   "+text;
    el("log").prepend(line);
}
async function request(action,body="") {
    const res = await fetch("/action", {
        method:"POST",headers:{"X-Robin-Session":secret,"Content-Type":"application/json"},
        body:JSON.stringify({action,body})
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    if (data.Message) log((actions[action] || "Robin")+" · "+data.Message);
    el("path").textContent = data.Folder;
    el("files").replaceChildren();
    for (const m of data.Plan || []) {
        const row = document.createElement("div");
        row.textContent = m.From+" → "+m.To;
        el("files").append(row);
    }
    for (const m of data.Failed || []) log("Skipped "+m.From);
    el("move").hidden = !data.Plan?.length;
    el("undo").hidden = !data.Undo;
    el("undo").textContent = "Undo last batch ("+data.Undo+")";
}
async function guarded(fn) {
    if (locked || halted) return;
    locked = true;
    document.querySelectorAll("button,input,textarea").forEach(b=>b.disabled=true);
    try { await fn(); }
    catch { log("Connection lost. Relaunch Robin on this PC."); }
    finally {
        locked = false;
        document.querySelectorAll("button,input,textarea").forEach(b=>b.disabled=halted);
    }
}
function review(list) {
    el("steps").replaceChildren();
    for (const id of list) {
        const li = document.createElement("li");
        const label = document.createElement("label");
        const check = document.createElement("input");
        check.type = "checkbox";
        check.value = id;
        check.checked = true;
        label.append(check,actions[id]);
        li.append(label);
        el("steps").append(li);
    }
    el("write").hidden = !list.includes("note");
    if (!el("note").value) el("note").value = new Date().toLocaleDateString()+"\n\nGoal\n\nNotes\n\nNext steps\n";
    el("review").hidden = false;
}
for (const [id,name] of Object.entries(actions)) {
    const btn = document.createElement("button");
    btn.textContent = name;
    btn.onclick = () => review([id]);
    el("actions").append(btn);
}
document.querySelectorAll("[data-list]").forEach(btn=>btn.onclick=()=>review(btn.dataset.list.split(",")));
el("prompt").oninput = () => { el("prompt").setCustomValidity(""); el("review").hidden=true; };
el("request").onsubmit = e => {
    e.preventDefault();
    const input=el("prompt");
    const aliases={"khan academy":"khan","google docs":"docs","new note":"note","notes folder":"folder","calc":"calculator","robin notes folder":"folder","kaggle code":"kaggle"};
    const list = input.value.toLowerCase().replace(/\b(please|open|start|launch|create|a|the)\b/g," ").split(/,|\band\b|\bthen\b|\+/).map(v=>v.trim().replace(/\s+/g," ")).filter(Boolean).map(v=>aliases[v] || v);
    if (!list.length || list.some(id=>!Object.hasOwn(actions,id))) {
        input.setCustomValidity("Use names from Available apps and sites, separated by commas.");
        input.reportValidity();
        return;
    }
    review([...new Set(list)]);
};
el("run").onclick = () => guarded(async()=>{
    const ids = [...document.querySelectorAll("#steps input:checked")].map(i=>i.value);
    if (!ids.length) return;
    for (const id of ids) await request(id,id==="note"?el("note").value:"");
    el("review").hidden=true;
    el("log").scrollIntoView();
});
el("cancel").onclick=()=>el("review").hidden=true;
for (const id of ["choose","move","undo","quit"]) el(id).onclick = ()=>guarded(async()=>{
    if (id==="move" && !confirm("Move the listed files? This replaces the previous undo batch.")) return;
    if (id==="undo" && !confirm("Restore the most recently moved files to their original folder?")) return;
    await request(id);
    if (id==="quit") {
        halted=true;
        sessionStorage.removeItem("robin");
    }
    if (id!=="choose") el("log").scrollIntoView();
});
guarded(()=>request("state"));
