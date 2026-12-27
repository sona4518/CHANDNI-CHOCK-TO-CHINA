import { chromium, webkit } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:4923/";
const server = spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4923,RADAR_DB:":memory:"}});
try {
  await once(server.stdout,"data");
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch(engine===chromium?{channel:"msedge"}:{});
    try {
      const p = await browser.newPage({serviceWorkers:"block",viewport:{width:390,height:850},reducedMotion:"reduce"});
      const errors=[];
      p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
      await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.abort());
      await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
      p.setDefaultTimeout(16000);
      await p.goto(base,{waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>typeof Fresh!=="undefined"&&Fresh.sources().length&&feed.items.length&&loadNotices.rows?.length&&!updating);
      const calls=await p.evaluate(()=>Fresh.sources().flatMap(s=>s.calls));
      for(const id of ["anso","grad","ucas"]){
        const call=calls.find(c=>c.id===id);
        assert(call?.title?.trim()&&call?.desc?.trim(),"missing application text for "+id);
        assert(await p.evaluate(c=>guides().some(x=>x.id===c.id&&x.title===c.title&&x.date===c.date),call));
      }
      const click=selector=>p.locator(selector).first().click();
      const go=t=>click('header [data-tab="'+t+'"]');
      const records='#cards article[data-record]';
      const detail=p.locator('#detail[open]');
      const title=()=>detail.locator('#body h2').first().innerText();
      const next=()=>click(".readerTrail button:has-text('Next')");
      const close=()=>click(".readerTrail button:has-text('Back to results')");
      await click("#awardsOpen");
      await click('#tabs [data-scope="All"]');
      await p.locator(records+" [data-reader]").nth(9).click();
      const first=await title();
      await next();
      const second=await title();
      assert.notEqual(first,second);
      assert.equal(await p.locator(records).count(),20);
      assert(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+2),"detail should fit");
      await p.keyboard.press("ArrowLeft");assert.equal(await title(),first);
      await p.keyboard.press("ArrowRight");assert.equal(await title(),second);
      await close();
      await p.waitForFunction(()=>document.activeElement.closest("article")===document.querySelectorAll("#cards article[data-record]")[10]);
      await click("#advancedAwards summary");
      await p.fill('#advancedAwards input[type=search]',"ANSO");
      await p.locator(records).first().waitFor();
      if(!await p.isVisible('.ageBar input[value="unknown"]'))await click(".ageBar summary");
      await click('.ageBar input[value="unknown"]');
      await go("Updates");
      if(!await p.isVisible('.ageBar input[value="unknown"]'))await click(".ageBar summary");
      await click('.ageBar input[value="unknown"]');
      await click(".moreHeadlines");
      const n=await p.locator(records).count();
      assert(n>24);
      await p.locator(records+" [data-reader]").nth(24).click();
      await next();await close();
      await p.waitForFunction(()=>!document.querySelector("#detail").open);
      await p.waitForFunction(()=>document.activeElement.closest("article")===document.querySelectorAll("#cards article[data-record]")[25]);
      const target=p.locator(records).nth(25);
      const top=await target.evaluate(n=>n.getBoundingClientRect().top);
      const last=await p.evaluate(()=>window.scrollY);
      assert(last>0);
      // Switch without Playwright moving the viewport to reveal an off-screen header.
      await p.evaluate(()=>document.querySelector('header [data-tab="My applications"]').click());
      await p.goBack();
      await p.waitForFunction(n=>document.querySelectorAll("#cards article[data-record]").length===n,n);
      await p.waitForFunction(y=>Math.abs(document.querySelectorAll("#cards article[data-record]")[25].getBoundingClientRect().top-y)<10,top).catch(async e=>{console.log(last,top,await target.evaluate(n=>[scrollY,n.getBoundingClientRect().top,location.hash]));throw e});
      await p.goBack();
      await p.waitForSelector('#advancedAwards[open]');
      assert.equal(await p.inputValue('#advancedAwards input[type=search]'),"ANSO");
      assert.deepEqual(await p.evaluate(()=>Fresh.filterStamp()),["unknown"]);
      assert((await p.innerText("#cards")).includes("CAS-ANSO"));
      assert(!JSON.stringify(await p.evaluate(()=>[history.state,location.href])).includes("ANSO"));
      await p.goBack();
      await p.waitForSelector("#awardsOpen");
      await p.goForward();await p.waitForSelector("#advancedAwards[open]");
      assert.equal(await p.inputValue('#advancedAwards input[type=search]'),"ANSO");
      assert.deepEqual(errors,[]);
      console.log(engine.name(),"previous and next across pages, focus, back, forward and filter restoration passed");
    } finally {await browser.close()}
  }
} finally {server.kill()}
