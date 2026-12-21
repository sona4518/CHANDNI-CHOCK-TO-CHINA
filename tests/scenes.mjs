import {chromium} from "playwright";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4299",RADAR_DB:":memory:"}});
await new Promise(r=>server.stdout.once("data",r));
const b=await chromium.launch({channel:"msedge"});
try{
 for(const width of [1440,390]){
  const p=await b.newPage({viewport:{width,height:900},serviceWorkers:"block"});
  await p.addInitScript(() => localStorage.setItem("cctcFilm","false"));
  p.setDefaultTimeout(12000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(process.argv[2]||"http://127.0.0.1:4299/",{waitUntil:"domcontentloaded"});
  await p.waitForTimeout(1300);
  for(const name of ["monitor","themes"]){
   await p.click('[data-rs="'+name+'"]');
   const main=p.locator('main[data-section="'+name+'"]');
   await main.locator('.searchHint').waitFor();
   assert(await main.evaluate(n=>n.scrollWidth<=n.clientWidth+2),name);
   await main.locator('[data-do=exit]').click();
  }
  await p.click("#deadlineOpen");await p.waitForSelector("#deskDate");await p.click("#deskClose");
  assert.deepEqual(errors,[]);console.log(width,"Research Monitor, Theme Explorer, Deadline studio pass");
  await p.close();
 }
}finally{await b.close();server.kill()}
