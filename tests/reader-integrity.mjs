import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,RADAR_DB:":memory:",PORT:4634}});
await once(server.stdout,"data");
try{
for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium&&!process.env.CI?{channel:"msedge"}:{});
 try{
 const p=await b.newPage({serviceWorkers:"block",viewport:{width:1366,height:820}});const errors=[];
 p.on("pageerror",e=>errors.push(e.message));await p.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1")?r.continue():r.abort());
   // WebKit can surface an aborted CORS preflight as a page error. Simulate a
   // reachable but unavailable auth service without sending credentials or keys.
   await p.route("https://*.supabase.co/auth/v1/settings",route=>route.fulfill({
     status:route.request().method()==="OPTIONS"?204:503,
     headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS",
        "access-control-allow-headers":"apikey","content-type":"application/json"},
     body:route.request().method()==="OPTIONS"?"":'{"error":"offline"}'
   }));
 await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));p.setDefaultTimeout(15000);
 await p.goto("http://127.0.0.1:4634/",{waitUntil:"domcontentloaded"});
await p.evaluate(()=>window.StudyHealth.open("Deadlines"));
 const evidence=p.locator("#trustCentre");
 await evidence.locator("blockquote").first().waitFor();
 assert(await evidence.locator('blockquote[lang="zh"]').count()>=3);
 assert.match(await evidence.innerText(),/Before March 12st, 2027/);
 await p.setViewportSize({width:390,height:800});
 assert(await evidence.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await evidence.getByRole("button",{name:/Close/}).click();
 await p.setViewportSize({width:1366,height:820}); await p.locator('button[data-rs="monitor"]').first().click();
 const q=p.getByPlaceholder(/Title, author, journal/);await q.fill("10.1177/0163443712452700");const result=p.locator('[data-integrity]').filter({hasText:'correction'}).first();
 await result.waitFor();await result.locator('..').locator("h3 button").click();
 const text=await p.locator('#integrityStatus').innerText(); console.log(engine.name(),text);assert.match(text,/correction/);assert.deepEqual(errors,[]);
 const link=await p.locator('#integrityStatus a').first().getAttribute('href');assert.equal(link.toLowerCase(),'https://doi.org/10.1177/0163443713480302');
 }finally{await b.close()}
}
}finally{server.kill()}