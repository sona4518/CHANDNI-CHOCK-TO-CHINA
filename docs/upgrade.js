// The package and the web interface can have different versions.
(() => {
  const version="1.16.4",desktop=location.hostname==="cctc.invalid",
    native=desktop||window.cctcNative||window.cctcIOS,
    release="https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest";
  const kind=desktop?"Desktop":window.cctcIOS?"iOS":native?"Android":
    matchMedia("(display-mode: standalone)").matches||navigator.standalone?"Installed web app":"Browser";
  let message="",busy=false,changed=false,checked=0,poll;
  const sw=!native && navigator.serviceWorker;
  const first=sw?.controller;
  let notified=false;
  function readyTip(){
    if(notified)return;
    notified=true;
    const tip=btn("Update ready · Review",()=>{tip.remove();window.showInstall()},"versionTip");
    document.body.append(tip);
    setTimeout(()=>tip.remove(),15000);
  }
  function render(){
    for(const box of document.querySelectorAll(".versionDesk")){
      box.querySelector("output").textContent=message;
      box.querySelector("button").disabled=busy;
      box.querySelector(".loadLatest").hidden=!changed;
      box.querySelector("details")?.dispatchEvent(new Event("cctc-refresh"));
    }
  }
  const labels={
    checking:"Checking GitHub…",downloading:"Downloading the latest interface…",
    verifying:"Checking downloaded files…",
    current:"Your interface is up to date.",
    ready:"Update ready. Quit CCTC completely and reopen it to switch versions.",
    failed:"Update unavailable. Your current copy is still working. Retry online or check GitHub releases."
  };
  async function check(manual=false){
    if(busy || (!manual && Date.now()-checked<1800000))return;
    checked=Date.now();busy=true;message=labels.checking;render();
    try{
      if(desktop){
        const r=await fetch("__update.json"+(manual?"?check=1":""),{cache:"no-store"});
        if(!r.ok)throw Error();
        const s=await r.json();
        message="Desktop "+s.runtime+" · "+(s.latest?"Latest release "+s.latest+" · ":"")+labels[s.state];
        if(s.state==="downloading" && s.total>0){
          const amount=Math.min(100,Math.floor(100*s.bytes/s.total));
          message+=" "+(s.resuming?"Resuming · ":"")+amount+"%";
        }
        if(s.recovered)message+=" Using your installed copy during this session.";
        if(s.state==="failed" && s.retryAt){
          if(s.bytes>0&&s.bytes<s.total)message+=" Partial download saved.";
          message+=" Automatic retry at "+new Date(s.retryAt).toLocaleTimeString()+".";
          clearTimeout(poll);poll=setTimeout(()=>{checked=0;check()},Math.max(3000,s.retryAt-Date.now()+1500));
        }
        if(s.state==="ready")readyTip();
        if(["checking","downloading","verifying"].includes(s.state)){
          clearTimeout(poll);poll=setTimeout(()=>{checked=0;check()},3000);
        }
      }else{
        const reg=sw && await navigator.serviceWorker.getRegistration();
        if(reg && manual)await reg.update();
        const res=await fetch(new URL("interface.json",native?window.cctcHome:location.href),{cache:"no-store",signal:AbortSignal.timeout(15000)});
        if(!res.ok)throw Error();
        const info=await res.json();
        if(!/^\d+\.\d+\.\d+$/.test(info.version))throw Error();
        const newer=info.version.localeCompare(version,undefined,{numeric:true})>0;
        if(native)message=newer?"New release "+info.version+". Get the new package or use the web app.":labels.current;
        else if(newer){
          if(reg&&!manual)await reg.update();
          changed=changed||!reg;
          message=changed?"Update ready. Save your work before reloading.":"New version "+info.version+". The browser is checking files. Reopen when ready.";
        }else message=changed?"Update ready. Save your work before reloading.":labels.current;
      }
    }catch{message=changed?"Update ready. Save your work before reloading.":labels.failed}
    finally{busy=false;render()}
  }
  if(first)sw.addEventListener("controllerchange",()=>{
    if(!sw.controller||first===sw.controller)return;
    changed=true;message="Update ready. Save your work before reloading.";render();
    readyTip();
  });
  function box(){
    const section=el("section","","versionDesk"),status=el("output",message);
    status.role="status";
    const reload=btn("Reload CCTC",()=>location.reload(),"loadLatest");reload.hidden=!changed;
    section.append(el("strong","App updates · "+kind+" · "+version),status,
      btn("Check for updates",()=>check(true)),reload,link("Latest release",release));
    const details=el("details"),summary=el("summary","Compare installations"),text=el("pre","","syncTest");
    let generation=0;
    async function inspect(){
      const id=++generation;
      const lines=["CCTC "+version+" · "+kind,navigator.onLine?"Network available":"Offline",message];
      const registration=sw?await sw.getRegistration().catch(()=>null):null;
      if(generation!==id)return;
      if(!native)lines.push("Offline interface · "+(registration?.waiting?"Waiting to activate":registration?.installing?"Installing":sw?.controller?"Active":registration?.active?"Reopen to activate":"Unavailable"));
      if(checked)lines.push("Last check attempt · "+new Date(checked).toLocaleString());
      if(!native&&sw?.controller){
        try{
          const who=new MessageChannel();
          const id=await new Promise(resolve=>{
            const timeout=setTimeout(()=>resolve("unreported"),1100);
            who.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data?.version||"unreported")};
            sw.controller.postMessage({type:"CCTC_INTERFACE"},[who.port2]);
          });who.port1.close();
          lines.push("Active cache · "+id);
        }catch{lines.push("Cache details unavailable")}
      }
      if(generation===id)text.textContent=lines.filter(Boolean).join("\n");
    }
    details.ontoggle=()=>{if(details.open)inspect()};
    const copy=btn("Copy update details",async()=>{
      await inspect();
      try{await navigator.clipboard.writeText(text.textContent);copy.textContent="Copied"}
      catch{const range=document.createRange();range.selectNodeContents(text);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);copy.textContent="Choose Copy"}
    });
    details.addEventListener("cctc-refresh",()=>{if(details.open)inspect()});
    details.append(summary,text,el("p","Compare this report on each device. Save your work and quit every CCTC window before reopening. A desktop launcher and its interface may have different versions."),copy);
    section.append(details);
    return section;
  }
  window.cctcVersionBox=box;
  document.querySelector(".deviceShelf")?.before(box());
  check();
  addEventListener("online",()=>check(true));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
  setInterval(()=>{if(!document.hidden)check()},1800000);
})();
