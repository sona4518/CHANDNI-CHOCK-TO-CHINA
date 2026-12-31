// Keep the window recoverable even if the renderer exits during the wait prompt.
function monitor(w, dialog, home, {delay=12000,autoRecover=false,retryAfter=120000,powerMonitor}={}) {
  let sleeping=false;
  let launchTimer, navigation=0, incident=0, timer, gone=false, asking=false, stopped=false, hung=false;
  function clear() { clearTimeout(timer); timer=undefined; }
  const closed=()=>stopped || w.isDestroyed();
  function endLaunch(){clearTimeout(launchTimer);launchTimer=undefined}
  function reveal(){
    endLaunch();
    if(!closed()&&!w.isVisible()&&!w.isMinimized?.())w.show();
  }
  function crash(){
    endLaunch();
    if(closed())return;
    clear();
    hung=false;
    if(!gone)incident++;
    gone=true;
    prompt();
  }
  let recoveredAt = -Infinity;
  function load(recover=false){
    clear();
    hung=false;
    incident++;
    gone=false;
    const current=++navigation;
    endLaunch();
    // Recovery loads start visible and may also stall before first paint.
    launchTimer=setTimeout(()=>{
      if(closed()||current!==navigation)return;
      reveal();
      if(w.webContents.isLoadingMainFrame?.()){hung=true;arm()}
    },delay);
    w.loadURL(recover ? home+"?recover=1" : home).catch(error=>{
      if(current!==navigation||closed())return;
      if(error.code!=="ERR_ABORTED" || !w.webContents.isLoadingMainFrame?.()) crash();
    });
  }
  async function prompt(){
    if(closed() || asking || sleeping || !(gone || hung))return;
    asking=true;
    // Scope the answer to the incident that actually opened this dialog.
    const failed=gone, ticket=incident;
    try {
      if(!w.isVisible())w.show();
      const {response}=await dialog.showMessageBox(w,{
        type:"warning",title:"CCTC",
        message:failed?"This window stopped working.":"This window is taking longer than usual.",
        detail:"Reopening this window will lose unsaved edits. Your saved files will stay on this computer.",
        buttons:failed?["Reopen window","Close"]:["Keep waiting","Reopen window"],
        cancelId:failed?1:0,defaultId:0
      });
      if(closed() || ticket!==incident)return;
      if(failed){
        if(response===0)load(true);
        else w.close();
      } else if(response===1 && (hung || gone))load(true);
      else if(hung && !gone)arm();
    } catch {
      if(!closed() && ticket===incident && (hung || gone))arm();
    } finally {
      asking=false;
      if(ticket!==incident && !closed() && !timer){
        if(gone)queueMicrotask(prompt);
        else if(hung)arm();
      }
    }
  }
  function arm(){
    if(sleeping || timer || closed())return;
    timer=setTimeout(()=>{timer=undefined;prompt()},delay);
  }
  w.once("ready-to-show",endLaunch);
  w.webContents.on("did-finish-load",()=>{
    if(closed() || w.webContents.isCrashed?.())return;
    if(launchTimer)reveal();
    // Ignore late failures or replies once a healthy page is ready.
    navigation++;
    incident++;
    gone=false;
    hung=false;
    clear();
  });
  w.on("unresponsive",()=>{if(!gone){hung=true;arm()}});
  w.on("responsive",()=>{if(!gone && hung){incident++;hung=false;clear()}});
  // An OS suspend can outlive the whole watchdog delay. Give the existing
  // document a fresh interval to answer after wake. Never discard live edits.
  function suspend(){
    sleeping=true;clear();
    if(!gone)incident++;
  }
  function resume(){
    if(closed())return;
    sleeping=false;clear();
    if(gone)prompt();
    else if(hung)arm();
  }
  powerMonitor?.on("suspend",suspend);
  powerMonitor?.on("resume",resume);
  w.on("closed",()=>{
    stopped=true;endLaunch();clear();
    powerMonitor?.off("suspend",suspend);powerMonitor?.off("resume",resume);
  });
  w.webContents.on("render-process-gone",(_,info)=>{
    if(info.reason==="clean-exit"||closed())return;
    // Restart a dead renderer once. A slow but live page may hold unsaved work.
    if(autoRecover && ["crashed","oom","abnormal-exit"].includes(info.reason) &&
        !asking && !gone && Date.now()-recoveredAt>=retryAfter){
      recoveredAt=Date.now();
      load(true);
      return;
    }
    crash();
  });
  return load;
}

// Chromium seeks within the opening film. Serve only the requested bytes.
function mediaRange(header,size){
  if(!header)return null;
  const parts=/^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if(!parts || (!parts[1] && !parts[2]))return null;
  const start=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]));
  const end=parts[1] && parts[2]?Math.min(size-1,Number(parts[2])):size-1;
  return start<=end && start<size ? {start,end}:false;
}
async function mediaResponse(req,type,bytes,file,fs){
  const size=bytes ? bytes.byteLength : (await fs.stat(file)).size;
  const headers={"Content-Type":type,"Accept-Ranges":"bytes"};
  const range=mediaRange(req.headers.get("range"),size);
  if(range===false)return new Response(null,{status:416,headers:{...headers,"Content-Range":"bytes */"+size}});
  const {start,end}=range || {start:0,end:size-1};
  const length=end-start+1;
  headers["Content-Length"]=String(length);
  if(range)headers["Content-Range"]="bytes "+start+"-"+end+"/"+size;
  const options={headers,status:range?206:200};
  if(req.method==="HEAD")return new Response(null,options);
  if(bytes)return new Response(bytes.subarray(start,end+1),options);
  const {Readable}=require("node:stream");
  const stream=require("node:fs").createReadStream(file,{start,end,signal:req.signal});
  return new Response(Readable.toWeb(stream),options);
}
module.exports={monitor,mediaResponse};