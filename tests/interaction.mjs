import { chromium, webkit } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:4913/";
const server = spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4913,RADAR_DB:":memory:"}});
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
      for (const width of [320,390,768,1360]) {
        await p.setViewportSize({width,height:850});
        assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1 && document.querySelector("header").offsetHeight<=165),"header "+width);
      }
      const click=sel=>p.locator(sel).first().click();
      const go=tab=>click('header [data-tab="'+tab+'"]');
      await go("Updates");
      const count=()=>p.locator("#cards .dispatch article").count();
      const available=await p.evaluate(()=>feed.items.filter(x=>Fresh.news(x)&&window.study?.match(x)!==false&&!activities.hidden(x,"News")).length);
      assert(available>24,"the test needs at least two pages of updates");
      assert.equal(await count(),24);
      await click(".moreHeadlines");assert.equal(await count(),Math.min(48,available));
      await p.evaluate(()=>render());assert.equal(await count(),Math.min(48,available));
      await click(".ageBar summary");await click('.ageBar input[value="unknown"]');
      const undated=await p.evaluate(()=>feed.items.filter(x=>Fresh.news(x)&&!activities.hidden(x,"News")).length);
      assert.equal(await count(),Math.min(24,undated));
      await click(".dispatchFilters button:has-text('Clear filters')");
      assert.equal(await count(),24);
      await p.fill("#q","nothing-will-match-132");
      assert.equal(await count(),0);
      await p.fill("#q","");
      await click("#alerts");await p.fill("#notices input","xyz-13333");
      await p.evaluate(()=>render());
      assert.equal(await p.inputValue("#notices input"),"xyz-13333");
      assert.equal(await p.locator("#notices .news:visible").count(),0);
      assert(await p.locator(".emptyInbox").isVisible());
      await click(".alertFilters button:has-text('Clear filters')");
      await p.selectOption("#notices select",{index:1});
      await click(".inboxSummary button");
      await p.waitForSelector(".emptyInbox");
      assert.equal(await p.locator("#notices .news:visible").count(),0);
      await p.keyboard.press("Escape");
      await go("My applications");await click("#cards.guestList button:has-text('Browse')");
      assert(await p.isVisible("#advancedAwards"));
      await click("#advancedAwards summary");
      await p.fill("#advancedAwards input[type=search]","DUT");
      await click("#appliedFilters button");assert.equal(await p.inputValue("#advancedAwards input[type=search]"),"");
      await click('#tabs [data-scope="Closed"]');
      await p.evaluate(()=>{document.querySelector('#tabs [data-scope="Open"]').focus()});
      await p.keyboard.press("Enter");
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.scope),"Open");
      await click("#backHome");
      await p.keyboard.press("Control+k");
      await p.fill("#toolFinder input","Settings");await p.press("#toolFinder input","Enter");
      const setting='#panel input[aria-label="Find a setting"]';
      await p.fill(setting,"motion");
      assert(await p.locator(".settingHits button").count()>0,"motion settings");
      await p.fill(setting,"language");await p.press(setting,"Enter");
      await p.selectOption('#panel select',{label:"हिन्दी"});
      assert(await p.evaluate(()=>document.activeElement===document.querySelector("#panel select")),"preserve the active setting");
      await p.keyboard.press("Escape");await click("#awardsOpen");
      assert.equal(await p.innerText('#tabs [data-scope="Closed"]'),"बंद");
      assert.equal(await p.innerText('#tabs [data-scope="Source notices"]'),"स्रोत सूचनाएँ");
      await click("#backHome");
      await p.fill("#q","journalism");await click("#goSearch");
      await p.fill(".refineSearch input","MEXT");await p.press(".refineSearch input","Enter");
      assert((await p.innerText("#searchResults h2")).includes("MEXT"));
      await p.locator("#searchResults button").filter({hasText:"MEXT Scholarships"}).first().waitFor();
      assert.deepEqual(errors,[]);
      console.log(engine.name(),"interaction checks passed");
    } finally {await browser.close()}
  }
} finally {server.kill()}