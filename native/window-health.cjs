// Keep the window recoverable even if the renderer exits during the wait prompt.
function monitor(w, dialog, home, {delay=12000}={}) {
  let launchTimer, navigation=0, timer, gone=false, asking=false, stopped=false, hung=false;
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
    gone=true;
    prompt();
  }
  function load(){
    clear();
    hung=false;
    gone=false;
    const current=++navigation;
    endLaunch();
    // A cancelled initial navigation may never emit ready-to-show.
    if(!w.isVisible())launchTimer=setTimeout(()=>{
      if(closed()||current!==navigation)return;
      reveal();
      if(w.webContents.isLoadingMainFrame?.()){hung=true;arm()}
    },delay);
    w.loadURL(home).catch(error=>{
      if(current!==navigation||closed())return;
      if(error.code!=="ERR_ABORTED" || (!w.isVisible()&&!w.webContents.isLoadingMainFrame?.())) crash();
    });
  }
  async function prompt(){
    if(closed() || asking || !(gone || hung))return;
    asking=true;
    const failed=gone;
    try {
      if(!w.isVisible())w.show();
      const {response}=await dialog.showMessageBox(w,{
        type:"warning",title:"CCTC",
        message:failed?"This window stopped working.":"This window is taking longer than usual.",
        detail:"Reopening this window will lose unsaved edits. Your saved files will stay on this computer.",
        buttons:failed?["Reopen window","Close"]:["Keep waiting","Reopen window"],
        cancelId:failed?1:0,defaultId:0
      });
      if(closed())return;
      if(failed){
        if(response===0)load();
        else w.close();
      } else if(response===1 && (hung || gone))load();
      else if(hung && !gone)arm();
    } catch {
      if(!closed())arm();
    } finally {
      asking=false;
      if(!failed && gone && !closed() && !timer)queueMicrotask(prompt);
    }
  }
  function arm(){
    if(timer || closed())return;
    timer=setTimeout(()=>{timer=undefined;prompt()},delay);
  }
  w.once("ready-to-show",endLaunch);
  w.webContents.on("did-finish-load",()=>{
    if(launchTimer)reveal();
    hung=false;
    if(!gone)clear();
  });
  w.on("unresponsive",()=>{hung=true;arm()});
  w.on("responsive",()=>{hung=false;if(!gone)clear()});
  w.on("closed",()=>{stopped=true;endLaunch();clear()});
  w.webContents.on("render-process-gone",(_,info)=>{
    if(info.reason!=="clean-exit")crash();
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