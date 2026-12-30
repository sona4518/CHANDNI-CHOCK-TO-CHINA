import {checkFocus} from "./focus-contrast.mjs";
import {chromium,webkit} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const expected=JSON.parse(fs.readFileSync("watch.json","utf8")).conflicts;
assert(expected.length>=4);
const port=4994,base='http://127.0.0.1:'+port+'/';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),RADAR_DB:':memory:'}});
const path='qa/visual';fs.mkdirSync(path,{recursive:true});
try{
 await once(server.stdout,'data');
 for(const engine of [chromium,webkit]){
  const name=engine.name(),browser=await engine.launch(name==='chromium'&&!process.env.CI?{channel:'msedge'}:{});
  try{
   const p=await browser.newPage({serviceWorkers:"block",viewport:{width:1380,height:900},reducedMotion:"reduce"});
   p.setDefaultTimeout(25000);
   const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   // WebKit can surface an aborted CORS preflight as a page error. Simulate a
   // reachable but unavailable auth service without sending credentials or keys.
   await p.route("https://*.supabase.co/auth/v1/settings",route=>route.fulfill({
     status:route.request().method()==="OPTIONS"?204:503,
     headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS",
        "access-control-allow-headers":"apikey","content-type":"application/json"},
     body:route.request().method()==="OPTIONS"?"":'{"error":"offline"}'
   }));
   await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
   await p.goto(base,{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>window.studioUI&&window.StudyHealth&&Fresh.sources().length>0);
   await p.evaluate(()=>window.studioUI.open('Settings'));
   const mode=p.locator('#graphicsBudget');
   await mode.selectOption('light');
   assert.equal(await p.evaluate(()=>StudyHealth.fps()),12);
   await mode.selectOption('auto');
   await p.evaluate(()=>{for(let i=0;i<7;i++)StudyHealth.adapt(135)});
   assert.equal(await p.evaluate(()=>StudyHealth.fps()),12);
   await p.locator(".healthZone summary").click();
   await p.evaluate(()=>{StudyHealth.note('do-not-store');StudyHealth.note('long task',280)});
   await p.getByText('Refresh report',{exact:true}).click();
   const raw=await p.locator(".healthZone pre").innerText();
   assert(!raw.includes("do-not-store")&&raw.includes('long task'));
   await p.getByText("Source health",{exact:true}).click();
   const d=p.locator("#trustCentre");
   await d.locator('article').first().waitFor();
   await d.locator("input").fill('Dalian');
   await d.locator('article').first().waitFor();
   assert.match(await d.innerText(),/Last success/);
   await d.getByRole('button',{name:'Deadlines'}).click();
   await d.getByText(expected.length+" rounds need clarification").waitFor();
   assert.equal(await d.locator('article').count(),expected.reduce((n,x)=>n+x.items.length,0));
   await d.screenshot({path:path+'/'+name+'-deadlines.png'});
   await d.getByRole("button",{name:"Research"}).click();
   assert.match(await d.innerText(),/Crossref/);
   // Pagination must keep earlier rows and keyboard position intact.
   await d.getByLabel("Filter record status").selectOption({label:"All tracked DOIs"});
   const first=await d.locator("article").first().elementHandle();
   const before=await d.locator("article").count();
   await d.getByText("Show more",{exact:true}).click();
   assert(await first.evaluate(n=>n.isConnected));
   assert((await d.locator("article").count())>=before+20);
   await d.getByLabel("Filter record status").selectOption("notice");
   assert(!(await first.evaluate(n=>n.isConnected)));
   await first.dispose();
   await d.getByRole("button",{name:"Close ×"}).click();
   await p.keyboard.press("Escape");
   await p.waitForFunction(()=>!document.querySelector("#studio").open);
   await p.locator("#awardsOpen").click();await p.waitForSelector("#cards article");
   await p.locator("#backHome").click();
   const themes=fs.readFileSync("studio.js","utf8").match(/"Colour theme",\s*(\[[^\]]+\])/)[1].match(/"[^"]+"/g).map(v=>JSON.parse(v));
   for(const [width,height] of [[1380,900],[1024,768],[390,844],[320,640]]){
    await p.setViewportSize({width,height});
    for(const theme of themes){
     const view=await p.evaluate(async theme=>{
       studioUI.settings.theme=theme;studioUI.apply();
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
       const box=document.querySelector('#awardsOpen'),b=box.getBoundingClientRect();
       return {theme:document.body.dataset.theme,overflow:document.documentElement.scrollWidth-innerWidth,
          width:b.width,height:b.height,inside:b.left>=-1&&b.right<=innerWidth+1,display:getComputedStyle(box).visibility};
     },theme);
     assert(view.width>100&&view.height>=42&&view.inside&&view.overflow<4&&view.display==="visible",JSON.stringify({name,width,theme,view}));
     assert.equal(view.theme,theme);
     if(['Night','Snow white','Contrast'].includes(theme)){
       await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
       await p.screenshot({path:path+'/'+name+'-'+width+'-'+theme+'.png',animations:'disabled',timeout:15000});
       await checkFocus(p,name,width,theme,path);
     }
    }
    console.log(name,width,themes.length,'themes passed');
   }
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
 }
}finally{server.kill()}