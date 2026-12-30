// Tests use an isolated browser and a delayed, in-memory library. No account writes.
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {once} from "node:events";
import {spawn} from "node:child_process";
const port=4939,base="http://127.0.0.1:"+port+"/";
const server=spawn(process.execPath,["server.mjs"],{windowsHide:true,env:{...process.env,PORT:String(port),RADAR_DB:":memory:"}});
try {
  await once(server.stdout,"data");
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium&&!process.env.CI?{channel:"msedge"}:{});
    try {
      const p=await browser.newPage({serviceWorkers:"block",reducedMotion:"reduce"});
      const errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      p.setDefaultTimeout(16000);
      await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.abort());
      await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
      await p.goto(base,{waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
      await p.addScriptTag({url:base+"research.js"});
      const open=async (user="Ada")=>{
        await p.evaluate(async user=>{
          const pending=new Promise(r=>window.completeSync=r);
          const db={from:table=>({ select:()=>pending.then(res=>res==="fail"?
            {data:null,error:true}:{data:table==="rs_bookmarks"?res:[],error:null}) })};
          window.activeOwner=user;
          window.researchPromise=window.openResearch("monitor",()=>({user:window.activeOwner,db}));
        },user);
      };
      const desk=p.locator('dialog[aria-label="CCTC research desk"]');
      const first=desk.locator('#results [data-do^="read:"]').first();
      const exit=()=>desk.locator('[data-do="exit"]').first().click();
      const resolve=res=>p.evaluate(v=>{window.completeSync(v)},res);
      const note=desk.locator("#note");
      await open();
      await first.waitFor();
      assert.match(await desk.locator("#collectionState").innerText(),/loading/);
      const article=(await first.getAttribute("data-do")).slice(5);
      await first.click();
      assert.equal(await note.count(),0);
      await resolve([{article,notes:"intact",folder:"Existing list",tags:"checked"}]);
      await note.waitFor();
      assert.equal(await note.inputValue(),"intact");
      await desk.locator('[data-do="back"]').first().click();
      await exit();
      await open("Grace");await first.click();
      await resolve("fail");
      await desk.locator('#paperLibrary').getByText(/Library unavailable/).waitFor();
      assert.equal(await note.count(),0);
      await desk.locator('[data-do="back"]').first().click();
      await exit();
      await open("");await first.click();
      await note.fill("Unfinished guest note");
      await resolve([]);
      await p.waitForTimeout(300);
      assert.equal(await note.inputValue(),"Unfinished guest note");
      await desk.locator('[data-do="back"]').first().click();
      await exit();
      await open("Ada");
      await first.waitFor();
      const original=await p.evaluateHandle(()=>window.completeSync);
      await exit();
      await open("Grace");
      await first.click();
      await original.evaluate(release=>release([{article:"invalid",notes:"never show"}]));
      await p.waitForTimeout(200);
      assert.equal(await note.count(),0);
      await resolve([]);
      await note.waitFor();
      assert.equal(await note.inputValue(),"");
      assert.deepEqual(errors,[]);
      console.log(engine.name(),"PASS reading before sync, note lock, failure, guest draft, owner switch");
    }finally{await browser.close()}
  }
}finally{server.kill()}