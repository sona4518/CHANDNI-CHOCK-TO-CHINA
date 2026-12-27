import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,RADAR_DB:':memory:',PORT:'4925'}});
let browser;
try {
  await once(proc.stdout,'data');
  browser=await chromium.launch({channel:'msedge'});
  for(const width of [390,1360]){
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:850},reducedMotion:"reduce"});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
    await page.goto("http://127.0.0.1:4925/#field",{waitUntil:"domcontentloaded"});
    const open=section=>page.click("#fdTabs [data-section='"+section+"']");
    for(const section of ["Books","Library"]){
      await open(section);
      await page.locator("#fdRows .fdPick").first().click();
    }
    const tray=page.locator("#fdSelected");
    await page.locator("#fdRows .fdPick + button:visible").first().click();
    assert(await tray.evaluate(n=>n.open));
    assert.equal(await tray.locator("li").count(),2);
    await tray.getByText("Clear selection").click();
    assert.equal(await tray.locator("li").count(),0);
    await tray.getByText("Undo clear").click();
    assert.equal(await tray.locator("li").count(),2);
    await page.selectOption("#fdFormat","CSV");
    const file=page.waitForEvent("download");
    await tray.getByText("Export selected").click();
    const download=await file;
    const csv=await (await import("node:fs/promises")).readFile(await download.path(),"utf8");
    assert.equal(download.suggestedFilename(),"CCTC-Selected.csv");
    assert.equal(csv.split(/\r?\n/).length,3);
    assert(!csv.includes("Quotation and page"));
    assert(await page.locator("#fieldDesk").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
    if(width===1360)await tray.screenshot({path:"qa/selected132.png"});
    await open("Private");assert(!await tray.isVisible());
    await open("Books");assert.equal(await tray.locator("li").count(),2);
    await page.evaluate(()=>dispatchEvent(new Event("radar-out")));
    assert.equal(await tray.locator("li").count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,"two collections, selected CSV, undo, privacy and sign-out passed");
    await page.close();
  }
} finally {await browser?.close();proc.kill()}
