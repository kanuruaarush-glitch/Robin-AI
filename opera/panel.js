// Executed only on the existing Robin Worker after its page loads.
(() => {
  const editor = document.querySelector('textarea#message,textarea[placeholder*="Robin" i],main textarea,textarea');
  if (!editor || document.getElementById("robin-cowork-panel")) return;
  const host = document.createElement("div");
  host.id = "robin-cowork-panel";
  host.style.cssText = "display:block;flex:none;position:relative;z-index:100;min-width:0";
  const root = host.attachShadow({mode:"open"});
  const main = editor.closest("main") || document.querySelector("main");
  const header = (main || document).querySelector("header,.topbar,.top-bar");
  if (header) header.after(host);
  else if (main) main.prepend(host);
  else editor.closest("form")?.before(host);
  if (!host.isConnected) document.body.append(host);
  root.innerHTML = '<style>'+panelCSS+'</style>'+panelHTML;
  const byId = id => root.getElementById(id);
  const closeDrawer = () => {};
  const input = editor;
  function suggest(text) {
    editor.value = text;
    editor.dispatchEvent(new Event("input",{bubbles:true}));
    editor.focus();
    editor.setSelectionRange(text.length,text.length);
  }
  function showBoard(tasksOpen, desktop=false) {
    byId("cowork").hidden = !desktop;
    byId("board").hidden = !tasksOpen;
    byId("tray").hidden = !tasksOpen && !desktop;
    byId("workTab").setAttribute("aria-pressed", String(desktop));
    byId("tasksTab").setAttribute("aria-pressed", String(tasksOpen));
    byId("chatTab").setAttribute("aria-pressed", String(!desktop&&!tasksOpen));
    if (byId("tray").hidden) editor.focus();
  }
  byId("workTab").onclick = () => showBoard(false,byId("cowork").hidden);
  byId("tasksTab").onclick = () => showBoard(byId("board").hidden);
  byId("chatTab").onclick = byId("back").onclick = () => showBoard(false);
  root.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key==="Escape") showBoard(false);
  });
  byId("draft").onclick = () => {
    const text = byId("tone").value;
    if (!editor.value.startsWith(text)) suggest(text+editor.value);
  };
  byId("format").onclick = () => {
    const target = byId("formatted");
    target.replaceChildren();
    renderReply(target,byId("paste").value);
    if (!target.querySelector("table")) target.textContent="Paste a Markdown table with a header and a separator row such as | --- | --- |.";
  };
  byId("sample").onclick = () => {
    byId("paste").value="| Task | Focus |\n| --- | --- |\n| Revise physics | Motion |\n| Practice maths | Calculus |";
    byId("format").click();
  };
  // TASK_LOGIC
})();
