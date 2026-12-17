// Keep the operation alive if opening the work window dismisses the popup.
async function gather(chosen) {
        for(const t of chosen){
            const now=await chrome.tabs.get(t.id);
            if(now.pinned || now.url!==t.url || now.windowId!==t.windowId)throw new Error();
        }
        const win=await chrome.windows.create({tabId:chosen[0].id,focused:false});
        if(chosen.length>1)await chrome.tabs.move(chosen.slice(1).map(t=>t.id),{windowId:win.id,index:-1});
        await chrome.windows.update(win.id,{focused:true});
}

chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(sender.url!==chrome.runtime.getURL("popup.html") || !Array.isArray(msg.chosen))return;
    gather(msg.chosen).then(()=>reply(true),()=>reply(false));
    return true;
});
