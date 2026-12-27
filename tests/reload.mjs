import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";

const local = !process.argv[2];
const server = local && spawn(process.execPath, ["server.mjs"], {
  env:{...process.env, PORT:"4824", RADAR_DB:":memory:"}
});
const base = process.argv[2] || "http://127.0.0.1:4824/";
if (server) await once(server.stdout, "data");
try {
  for (const engine of [chromium,webkit]) {
    const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
    try {
      const ctx=await browser.newContext({viewport:{width:1440,height:940}});
      const page=await ctx.newPage(), errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem("cctcFilm","false"));
  page.setDefaultTimeout(20000);
      await page.goto(base,{waitUntil:"domcontentloaded"});
      const art=()=>page.waitForFunction(()=>{
        const picture=document.getElementById("painting");
        return picture.naturalWidth > 0 && !picture.hidden;
      });
      await art();
      await page.click("#cycle");
      await page.click('[aria-label="Keep Night"]');
      await page.click("#dayView");
      await page.click("#minimalSwitch");
      if(engine===chromium) await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000});
      await page.reload({waitUntil:"domcontentloaded"});
      await art();
      assert.equal(await page.getAttribute("body","data-theme"),"Snow white");
      await page.waitForSelector("#researchLaunch button");
      assert.equal(await page.locator("#researchLaunch canvas,#researchLaunch .pennant").count(),1);
      assert.equal(await page.locator("#researchLaunch canvas#riverLight[aria-hidden=true]").count(),1);
      await page.emulateMedia({reducedMotion:"reduce"});
      for(const width of [1440,1024,820,390,320]){
        await page.setViewportSize({width,height:920});
        await page.waitForTimeout(160);
        const result=await page.evaluate(()=>{
          const box=e=>e.getBoundingClientRect(), by=id=>document.querySelector(id);
          return {
            scroll:document.documentElement.scrollWidth,
            fit:Math.abs(box(by('#vista')).width-box(by('#vista .hero')).width)<2,
            cards:Array.from(document.querySelectorAll('#researchLaunch button'),b=>{
              const label=box(b.querySelector("small")),title=box(b.querySelector("strong")),card=box(b);
              return [card.top,label.bottom<=title.top+1,title.bottom<=card.bottom,card.width>card.height];
            })
          };
        });
        assert(result.scroll<=width+1&&result.fit&&result.cards.length===3&&
          result.cards.every(([y,a,b,c],i,rows)=>(!i||y>rows[i-1][0])&&a&&b&&c),JSON.stringify({width,result}));
        for(const id of ['#money','#rateToggle','#minimalSwitch']) assert(!await page.isVisible(id));
      }
      await page.click("#tool4");
      await page.getByText("Show Minimalist Control",{exact:true}).click();
      await page.click("#minimalSwitch");
      assert(await page.isVisible("#rateToggle"));
      await page.click("#rateToggle");
      assert(await page.isVisible("#money"));
      await page.click("#minimalSwitch");
      assert(!await page.isVisible("#money"));
      if(engine===chromium){
        await ctx.setOffline(true);
        await page.reload({waitUntil:"domcontentloaded"});
        await art();
        await page.waitForSelector("#awardsOpen strong");
        assert(!await page.isVisible("#money"));
        await ctx.setOffline(false);
      }
      assert.deepEqual(errors,[]);
      console.log(engine.name(), "PASS day-view reload, motion preferences, 5 layouts, two-step restore, expanded rates",engine===chromium?"and offline refresh":"");
    } finally {await browser.close()}
  }
} finally {if(server)server.kill()}
