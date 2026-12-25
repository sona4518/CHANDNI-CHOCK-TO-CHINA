// The package and the web interface can have different versions.
(() => {
  const version="1.12.6",desktop=location.hostname==="cctc.invalid",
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
    }
  }
  const labels={
    checking:"Checking GitHub…",downloading:"Downloading the latest interface…",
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
        if(s.state==="ready")readyTip();
        if(["checking","downloading"].includes(s.state)){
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
    return section;
  }
  window.cctcVersionBox=box;
  document.querySelector(".deviceShelf")?.before(box());
  check();
  addEventListener("online",()=>check(true));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
  setInterval(()=>{if(!document.hidden)check()},1800000);
})();
