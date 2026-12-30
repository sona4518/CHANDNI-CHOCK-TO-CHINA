import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {once} from "node:events";
import fs from "node:fs";
fs.mkdirSync("qa/water",{recursive:true});
const base="http://127.0.0.1:4896/";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4896",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
for(const engine of [chromium,webkit]){
 const edge=engine===chromium;
 const b=await engine.launch(edge&&!process.env.CI?{channel:"msedge"}:{});
 try{
 const ctx=await b.newContext({serviceWorkers:"block",viewport:edge?{width:1440,height:900}:{width:390,height:836}});
 const p=await ctx.newPage();p.setDefaultTimeout(45000);
 p.on("console",m=>{if(m.type()==="error"&&m.text().includes("uncaught"))console.error(m.text())});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false"); localStorage.setItem("trip:guest:rotateStyle","false")});
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
 const lib=JSON.parse(fs.readFileSync("research.json")),watch=JSON.parse(fs.readFileSync("watch.json"));
 const paper=lib.articles.find(x=>watch.papers[x.doi]?.notes?.length);
 assert(paper);
 await p.addInitScript(id=>localStorage.setItem("cctc:scholar:guest",JSON.stringify({books:[{article:id,folder:"Later",notes:"do-not-share",tags:"my note"}]})),paper.id);
 await p.goto(base,{waitUntil:"domcontentloaded"});
 const click=t=>p.locator(t).first().click();
 const snap=async name=>{await p.waitForTimeout(410);await p.screenshot({path:"qa/water/"+engine.name()+"-"+name+".png",animations:"disabled"})};
 await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
 const room=p.locator("#workroom");
 const tab=t=>room.locator("nav").getByText(t,{exact:true}).click();
 await click('button[data-rs=monitor]');
 const more=p.locator('[data-do="more"]'),cards=p.locator("#results article");
 await more.waitFor();assert.equal(await cards.count(),15);
 const headline=await cards.first().locator("h3 button").getAttribute("data-do");
 for(let i=0;i<4;i++)await more.click();
 assert.equal(await cards.count(),45);
 assert.notEqual(await cards.first().locator("h3 button").getAttribute("data-do"),headline);
 for(let i=0;i<2;i++)await click('[data-do="earlier"]');
 assert.equal(await cards.first().locator("h3 button").getAttribute("data-do"),headline);
 await click('[data-do="exit"]');
 await click("#openWorkspace");await tab("Paper alerts");
 await room.locator(".paperNotice").first().waitFor();
 assert.match(await room.innerText(),/Unread/);
 assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("cctc:workspace:")).some(k=>localStorage[k].includes("do-not-share"))),false);
 const selected=room.locator("nav [aria-pressed=true]");
 const colours=await selected.evaluate(b=>{const s=getComputedStyle(b);return [s.color,s.backgroundColor,s.backgroundImage]});
 assert.notEqual(colours[0],colours[1]);assert.notEqual(colours[1],"rgba(0, 0, 0, 0)");
 await snap("paper-alerts");
 await room.getByRole("button",{name:"Mark all reviewed",exact:true}).click();
 await room.getByText(/^0 unread/).waitFor();
 await p.reload({waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
 await click("#openWorkspace");await tab("Paper alerts");
 await room.locator(".paperNotice").first().waitFor();
 assert.match(await room.innerText(),/Reviewed/);
 await tab("Supervisors");
 await room.getByLabel("Institution",{exact:true}).selectOption({label:"Xiamen University"});
 await room.getByLabel("Recorded role",{exact:true}).selectOption("doctoral");
 await room.locator(".facultyCampus").first().waitFor();
 assert((await room.locator(".facultyCampus").allTextContents()).every(t=>t==="Xiamen University"));
 await snap("institution");
 await tab("Decisions");
 const routes=room.locator(".routeTable summary");
 for(const category of ["Upcoming","Open","Check dates","Closed"]){
   await room.locator(".decisionOptions button").filter({hasText:new RegExp("^"+category)}).click();
   if(await routes.count())break;
 }
 await routes.first().click();await room.locator(".routeTable[open] span").first().waitFor();
 assert(await room.locator(".routeTable[open] span").count()>=2);
 assert(await room.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await snap("routes");
 await p.evaluate(()=>{
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){if(k.startsWith("cctc:workspace:"))throw new DOMException("Full","QuotaExceededError");return orig.call(this,k,v)};
 });
 await room.getByRole("button",{name:"Watch deadline",exact:true}).first().click();
 await room.getByText("Storage unavailable",{exact:true}).first().waitFor();
 await room.getByText("Close ×",{exact:true}).click();
 await click("#awardsOpen");await p.waitForSelector("#cards article");
 assert.deepEqual(errors,[]);
 console.log(engine.name(),"large result window, saved notices, privacy, restart, faculty filters, route comparison and storage failure OK");
 }finally{await b.close()}
}
}finally{server.kill()}
