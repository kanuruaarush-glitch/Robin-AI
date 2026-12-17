// The same UI runs as an Opera content script or as a local Worker asset.
(() => {
  "use strict";
  // BUNDLED_UI
  const editor = document.querySelector('textarea#message,textarea[placeholder*="Robin" i],main textarea');
  if (!editor || document.getElementById("robin-cowork-panel")) return;
  const composer = editor.closest("form,#chat-form,.composer,.input-area,.chat-input") || editor.parentElement;
  const main = editor.closest("main,.main,.workspace") || document.querySelector("main") || composer.parentElement;
  const header = main.querySelector("header,.topbar,.top-bar,.header") || document.querySelector("header");
  const sidebar = document.querySelector("#sidebar,aside.sidebar,.sidebar");
  const chat = main.querySelector("#chat,.chat,.messages,#messages");
  const host = document.createElement("div");
  host.id = "robin-cowork-panel";
  const root = host.attachShadow({mode:"open"});
  root.innerHTML = '<style>'+panelCSS+'</style>'+panelHTML;
  const byId = id => root.getElementById(id);
  const nav = root.querySelector("nav");
  const tabs = document.createElement("div");
  tabs.id = "robin-tabs";
  tabs.append(nav);
  main.classList.add("rb-main");
  composer.classList.add("rb-composer");
  if (chat) chat.classList.add("rb-chat");
  if (header) {
    header.classList.add("rb-top");
    const title = [...header.children].find(el => /Robin.*Workspace/i.test(el.textContent) && !el.querySelector('button'));
    if (title) {
      title.hidden = true;
      title.after(tabs);
    } else {
      const status = header.querySelector("#status,.status");
      if (status?.parentNode === header) header.insertBefore(tabs,status);
      else header.append(tabs);
    }
    if (main.contains(header)) header.after(host);
    else main.prepend(host);
  } else {
    main.prepend(tabs,host);
  }
  const tab = id => tabs.querySelector('#'+id);
  const input = editor;
  const monitor = sidebar?.querySelector(".system-monitor,.monitor");
  if (sidebar) {
    sidebar.classList.add("rb-side");
    const mobile=matchMedia("(max-width:760px)");
    if(mobile.matches) sidebar.classList.add("collapsed");
    main.addEventListener("click",e=>{
      if(mobile.matches && !header?.contains(e.target)) sidebar.classList.add("collapsed");
    });
    sidebar.addEventListener("click",e=>{
      if(mobile.matches && e.target.closest("button")) sidebar.classList.add("collapsed");
    });
    if (monitor) {
      const details = document.createElement("details");
      details.className="rb-monitor";
      const summary = document.createElement("summary");
      summary.textContent="System monitor";
      details.append(summary);
      monitor.before(details);
      details.append(monitor);
    }
    const downloads = document.createElement("div");
    downloads.className="rb-downloads";
    const heading=document.createElement("div");
    heading.className="section-title";
    heading.textContent="DOWNLOADS";
    downloads.append(heading);
    for (const [name,url] of [
      ["Robin project","https://github.com/kanuruaarush-glitch/Robin-AI/archive/refs/heads/robin-cowork.zip"],
      ["Kaggle notebook","https://github.com/kanuruaarush-glitch/Robin-AI/raw/refs/heads/robin-cowork/Robin.ipynb"]
    ]) {
      const a=document.createElement("a");
      a.href=url;
      a.textContent=name+" ↓";
      a.rel="noreferrer";
      downloads.append(a);
    }
    const newChat=sidebar.querySelector("button");
    if (newChat) newChat.after(downloads);
    else sidebar.append(downloads);
  }

  function showBoard(tasksOpen, desktop=false) {
    const open=tasksOpen||desktop;
    byId("cowork").hidden=!desktop;
    byId("board").hidden=!tasksOpen;
    byId("tray").hidden=!open;
    host.hidden=!open;
    main.classList.toggle("rb-view",open);
    tab("workTab").setAttribute("aria-pressed",String(desktop));
    tab("tasksTab").setAttribute("aria-pressed",String(tasksOpen));
    tab("chatTab").setAttribute("aria-pressed",String(!open));
    if (open) {
      host.scrollTop=0;
      byId("back").focus({preventScroll:true});
    } else editor.focus({preventScroll:true});
  }
  host.hidden=true;
  tab("workTab").onclick=()=>showBoard(false,true);
  tab("tasksTab").onclick=()=>showBoard(true);
  tab("chatTab").onclick=byId("back").onclick=()=>showBoard(false);
  sidebar?.addEventListener("click",e=>{
    if(e.target.closest("button") && !host.hidden) showBoard(false);
  });
  root.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Escape")showBoard(false);
  });

  // Keep Robin's own form and event handlers. Extra actions remain in their original containers.
  editor.placeholder="Ask Robin anything…";
  editor.rows=1;
  editor.classList.add("rb-editor");
  const send = composer.querySelector('#send, #send-btn, .send-btn, button[type="submit"]') ||
    [...composer.querySelectorAll('button')].find(b=>/^(↑|send)$/i.test(b.textContent.trim()));
  const row = document.createElement("div");
  row.className="rb-actions";
  const tone=root.querySelector("#tone");
  row.append(tone);
  const extra=[...composer.querySelectorAll('button,label[for],[role="button"]')].filter(b=>b!==send && !b.contains(editor) && !b.contains(send));
  if (extra.length) {
    const more=document.createElement("button");
    more.type="button";
    more.className="rb-more";
    more.textContent="+";
    more.setAttribute("aria-label","Show or hide chat tools");
    more.title="Chat tools";
    more.setAttribute("aria-expanded","false");
    extra.forEach(b=>b.classList.add("rb-extra"));
    more.onclick=()=>{
      const shown=composer.classList.toggle("rb-expanded");
      more.setAttribute("aria-expanded",String(shown));
      more.textContent=shown?"−":"+";
    };
    row.append(more);
  }
  if(send){
    send.classList.add("rb-send");
    row.append(send);
  }
  composer.append(row);
  function suggest(text) {
    editor.value=text;
    editor.dispatchEvent(new Event("input",{bubbles:true}));
    editor.focus();
    editor.setSelectionRange(text.length,text.length);
  }
  let prior="";
  tone.onchange=()=>{
    const message=editor.value.startsWith(prior)?editor.value.slice(prior.length):editor.value;
    prior=tone.value;
    suggest(prior+message);
  };
  function resetTone(){
    if (!editor.value.startsWith(prior)) {tone.selectedIndex=0;prior="";}
  }
  editor.addEventListener("input",resetTone);
  editor.addEventListener("focus",resetTone);
  composer.addEventListener("submit",()=>setTimeout(resetTone,0));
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
