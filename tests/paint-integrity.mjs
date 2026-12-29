import {chromium,webkit} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:4982,RADAR_DB:':memory:'}});
await once(server.stdout,'data');
try{
 for(const engine of [chromium,webkit]){
  const name=engine.name(), desktop=engine===chromium;
  const browser=await engine.launch(desktop&&!process.env.CI?{channel:'msedge'}:{});
  try{
   const p=await browser.newPage({serviceWorkers:'block',viewport:{width:desktop?1536:1024,height:880},deviceScaleFactor:desktop?1.25:2});
   p.setDefaultTimeout(18000);
   const errors=[];p.on("pageerror",e=>errors.push(e.message));
   await p.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:4982/")?r.continue():r.abort());
   // Keep the unavailable response but make it local. WebKit may abort an
   // outstanding OPTIONS request during the intentional reload in this test.
   await p.addInitScript(()=>{
     const request=window.fetch.bind(window);
     window.fetch=(input,options)=>{
       const url=new URL(input instanceof Request ? input.url : input,location.href);
       if(url.hostname.endsWith(".supabase.co")&&url.pathname==="/auth/v1/settings")
         return Promise.resolve(new Response("{}",{status:503,headers:{"content-type":"application/json"}}));
       return request(input,options);
     };
   });
   await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
   await p.goto("http://127.0.0.1:4982/",{waitUntil:"domcontentloaded"});
   await p.click('#minimalSwitch');
   await p.waitForSelector('#blossomSky:visible');
   await p.waitForFunction(()=>document.getElementById("blossomSky").getBoundingClientRect().bottom>0);
   const sample=()=>p.evaluate(()=>{
     const c=document.getElementById("blossomSky"),w=c.width,h=c.height;
     const image=c.getContext("2d").getImageData(0,0,w,h).data;
     let max=0,active=0,signature=0;
     for(let y=0;y<h;y++){
      let count=0;
      for(let x=0;x<w;x++){
       if(image[(y*w+x)*4+3]>16){count++;signature+=x+17*y}
      }
      max=Math.max(count,max);active+=count;
     }
     return {max,active,signature,scale:w/c.clientWidth};
   });
   for(const width of [desktop?1536:1024,390,1280]){
     await p.setViewportSize({width,height:900});await p.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await p.waitForTimeout(400);
     const states=[];
     for(let i=0;i<35;i++){
       if(i>=10 && new Set(states.map(x=>x.signature)).size>4)break;
       const result=await sample();
       assert(result.max<55*result.scale && result.active<1400*result.scale**2,JSON.stringify(result));
       states.push(result);await p.waitForTimeout(76);
     }
     assert(new Set(states.map(x=>x.signature)).size>4);
     console.log(name,width,"peak pixels in one row",Math.max(...states.map(x=>x.max)));
     if(width===1280)await p.screenshot({path:"qa/paint-"+name+".jpg",quality:86,scale:"css"});
   }
// Decorative context loss can be simultaneous. No repaint until both are back.
   const signal=(id,type)=>p.evaluate(([id,type])=>document.getElementById(id).dispatchEvent(new Event(type)),[id,type]);
   await signal("riverLight","contextlost");await signal("blossomSky","contextlost");
   await p.locator("#riverLight").waitFor({state:"hidden"});
   await signal("riverLight","contextrestored");
   await p.waitForTimeout(160);
   assert(await p.locator('#blossomSky').evaluate(el=>el.hidden));
   await signal("blossomSky","contextrestored");
   await p.locator("#riverLight").waitFor({state:"visible"});
   await p.waitForFunction(()=>!document.getElementById('blossomSky').hidden);
   // A late failed read cannot replace the status of a newer successful read.
   const result=await p.evaluate(async()=>{
     const previous=window.radarStore;
     let reject;
     try{
       window.radarStore={posts:()=>new Promise((_,bad)=>{reject=bad})};
       const stale=loadPosts();
       window.radarStore.posts=async()=>[];
       await loadPosts();reject(Error("stale"));await stale;
       return document.querySelector('#listingStatus').hidden;
     }finally{window.radarStore=previous}
   });
   assert.equal(result,true);   await p.click('#cycle');await p.click('[aria-label="Keep Night"]');
   await p.click("#dayView");await p.reload({waitUntil:"domcontentloaded"});
   await p.waitForSelector("#cycle");
   assert.equal(await p.getAttribute("body","data-theme"),"Snow white");
   await p.emulateMedia({reducedMotion:"reduce"});
   await p.waitForFunction(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);
   for(const id of ["#riverLight","#blossomSky"]){
     await p.locator(id).waitFor({state:"hidden",timeout:3500});
   }
   // The JavaScript frame loop must also stop, not just become invisible.
   await p.waitForFunction(()=>["riverLight","blossomSky"].every(id=>document.getElementById(id)?.hidden),undefined,{timeout:5000});
   assert(!await p.isVisible("#riverLight"));assert(!await p.isVisible("#blossomSky"));
   assert.deepEqual(errors,[]);
  } finally {await browser.close()}
 }
}finally{server.kill()}