import {chromium, webkit} from "playwright";
import assert from "node:assert/strict";
import {once} from "node:events";
import {spawn} from "node:child_process";

const server = spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4697,RADAR_DB:":memory:"}});
try {
  await once(server.stdout,"data");
  for (const engine of [chromium,webkit]) {
    const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
    try {
      const p=await browser.newPage({serviceWorkers:"block", viewport:{width:engine===webkit?390:1380,height:850}});
      const errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      await p.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:4697/")?r.continue():r.abort());
      await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
      await p.goto("http://127.0.0.1:4697/",{waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>typeof Fresh!=="undefined"&&Fresh.sources().length&&feed.items.length&&loadNotices.rows?.length&&!updating);
      await p.locator("#awardsOpen").click();
      await p.locator("#goMore").click();
      const result=await p.evaluate(async()=>{
        const first=document.querySelector("#cards article"),size=limitCards;
        const count={renders:0,accounts:0,catalogs:0};
        for(const [event,key] of [["radar-render","renders"],["cctc-user-changed","accounts"],["catalog-ready","catalogs"]]){
          addEventListener(event,()=>count[key]++);
        }
        await Promise.all([refresh(),loadNotices(),Fresh.refresh()]);
        document.dispatchEvent(new Event("visibilitychange"));
        return {...count,retained:!!first&&first===document.querySelector("#cards article"),expanded:size>=20&&size===limitCards};
      });
      assert.deepEqual(result,{renders:0,accounts:0,catalogs:0,retained:true,expanded:true});
      await p.route("**/updates.json",async route=>{
        const data=await (await route.fetch()).json();
        data.items[0].title+=" · Test revision";
        await route.fulfill({json:data});
      });
      await p.evaluate(()=>refresh());
      assert(await p.evaluate(()=>rawFeed.items.some(x=>x.title.endsWith("Test revision"))&&limitCards>=20));
      assert.deepEqual(errors,[]);
      console.log(engine.name(),"unchanged and revised data passed");
    } finally {await browser.close()}
  }
} finally {server.kill()}