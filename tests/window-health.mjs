import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter,once} from 'node:events';
import fs from 'node:fs/promises';
import {monitor,mediaResponse} from '../native/window-health.cjs';
const tick=()=>new Promise(r=>setImmediate(r));
function harness(){
  let shown=false,closed=false,loads=0;
  const w=Object.assign(new EventEmitter(),{
    webContents:new EventEmitter(),isVisible:()=>shown,isDestroyed:()=>closed,
    show(){shown=true},close(){closed=true;w.emit("closed")},
    loadURL(){loads++;return Promise.resolve()}
  });
  const prompts=[],dialog={showMessageBox(_,config){
    return new Promise(resolve=>{prompts.push({config,choose:response=>resolve({response})});w.emit('prompt')});
  }};
  const load=monitor(w,dialog,'https://cctc.invalid/',{delay:5});
  return {w,prompts,load,count:()=>loads,crash(){w.webContents.emit("render-process-gone",{}, {reason:"crashed"})}};
}
test("A crash during Keep waiting offers recovery without auto-reloading",async()=>{
 const {w,prompts,crash,count}=harness();
 const ready=once(w,'prompt');w.emit("unresponsive");await ready;
 crash();assert.equal(prompts.length,1);prompts[0].choose(0);await tick();
 assert.equal(prompts.length,2);assert.equal(prompts[1].config.buttons[0],"Reopen window");
 assert.equal(count(),0);prompts[1].choose(0);await tick();assert.equal(count(),1);w.close();
});
test("A recovered or closed window cannot be reloaded by an old dialog",async()=>{
 for(const event of ["responsive","closed"]){
   const {w,prompts,count}=harness();const ready=once(w,'prompt');
   w.emit("unresponsive");await ready;w.emit(event);prompts[0].choose(1);await tick();
   assert.equal(count(),0);w.close();
 }
});
test("Early crash reveals the hidden window and a second crash does not stack prompts",async()=>{
 const {w,prompts,crash,count}=harness();crash();crash();
 assert.equal(w.isVisible(),true);assert.equal(prompts.length,1);
 prompts[0].choose(1);await tick();assert.equal(w.isDestroyed(),true);assert.equal(count(),0);
});
test("Film seeking and audio ranges return matching disk and staged bytes",async()=>{
 const file=new URL("../lake-web.mp4",import.meta.url), data=await fs.readFile(file);
 for(const bytes of [null,data]){
   const get=(range,method="GET")=>mediaResponse(new Request('https://cctc.invalid/lake-web.mp4',{method,headers:range?{range}:{}}),"video/mp4",bytes,file,fs);
   for(const [range,start,end] of [["bytes=1-16",1,17],["bytes=-11",data.length-11,data.length],["bytes="+(data.length-5)+"-",data.length-5,data.length]]){
     const r=await get(range);assert.equal(r.status,206);
     assert.equal(r.headers.get('content-range'),"bytes "+start+"-"+(end-1)+"/"+data.length);
     assert.deepEqual(Buffer.from(await r.arrayBuffer()),data.subarray(start,end));
   }
   assert.equal((await get("bytes=15-4")).status,416);
   assert.equal((await get("bytes="+data.length+"-")).status,416);
   assert.equal((await get(null,'HEAD')).body,null);
   assert.equal((await get(null,'HEAD')).headers.get("content-length"),String(data.length));
 }
});
test("Reveal a loaded window even when first paint didn't signal ready",async()=>{
  const {w,load,prompts}=harness();load();w.webContents.emit("did-finish-load");
  assert.equal(w.isVisible(),true);assert.equal(prompts.length,0);w.close();
});
test("Stalled hidden navigation can recover without a forced restart",async()=>{
  const {w,load,prompts,count}=harness();w.webContents.isLoadingMainFrame=()=>true;
  const ready=once(w,"prompt");load();await ready;
  assert.equal(w.isVisible(),true);w.webContents.emit("did-finish-load");prompts[0].choose(1);
  await tick();assert.equal(count(),1);w.close();
});
test("Failed startup navigation offers a way out, stale rejection does not",async()=>{
  const {w,load,prompts}=harness();let bad;
  w.loadURL=()=>new Promise((_,reject)=>bad=reject);load();const old=bad;load();
  old(Error("old"));await tick();assert.equal(prompts.length,0);
  bad(Object.assign(Error("cancelled"),{code:"ERR_ABORTED"}));await tick();
  assert.equal(prompts.length,1);prompts[0].choose(1);await tick();assert(w.isDestroyed());
});
