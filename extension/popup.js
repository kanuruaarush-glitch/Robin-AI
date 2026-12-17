const el = id=>document.getElementById(id);
let tabs=[];
const selected=new Set();
function status(){
    el("message").textContent=selected.size+" selected · Pinned and internal pages stay put.";
    el("move").disabled=!selected.size;
}
function render(){
    const term=el("search").value.trim().toLowerCase();
    el("list").replaceChildren();
    for(const tab of tabs){
        const host=new URL(tab.url).hostname;
        if(!(tab.title+" "+host).toLowerCase().includes(term))continue;
        const row=document.createElement("div");
        const check=document.createElement("input");
        check.type="checkbox";
        check.checked=selected.has(tab.id);
        check.setAttribute("aria-label","Select "+tab.title);
        check.onchange=()=>{
            if(check.checked)selected.add(tab.id);else selected.delete(tab.id);
            status();
        };
        const title=document.createElement("button");
        title.textContent=tab.title;
        const site=document.createElement("small");
        site.textContent=host;
        title.append(site);
        title.onclick=()=>chrome.tabs.update(tab.id,{active:true}).then(()=>window.close());
        row.append(check,title);
        el("list").append(row);
    }
    if (!el("list").children.length)el("list").textContent="No matching tabs.";
    status();
}
async function load(){
    tabs=(await chrome.tabs.query({currentWindow:true,pinned:false})).filter(t=>/^https?:/.test(t.url));
    render();
}
el("search").oninput=render;
el("move").onclick=async()=>{
    el("move").disabled=true;
    try {
        const chosen=tabs.filter(t=>selected.has(t.id));
        const ok=await chrome.runtime.sendMessage({chosen});
        if(!ok)throw new Error();
        window.close();
    } catch {
        selected.clear();
        await load();
        el("message").textContent="Check your windows. Some tabs could not be moved.";
    }
};
load();
