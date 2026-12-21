import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const local = !process.argv[2];
const root = process.argv[2] || "http://127.0.0.1:4198/";
const server = local ? spawn(process.execPath, ["server.mjs"], {
  env: {...process.env, RADAR_DB: ":memory:", PORT:"4198"}
}) : null;
let browser;
try {
  if(server) await new Promise(resolve=>server.stdout.once("data",resolve));
  browser=await chromium.launch({channel:"msedge"});
  for(const linked of [true,false,null]){
    const p=await browser.newPage({serviceWorkers:"block",viewport:{width:375,height:850}});
    p.setDefaultTimeout(10000);
    await p.route("**/cloud.bundle.js*",r=>r.fulfill({contentType:"text/javascript",body:
      'window.googleAvailable=true;window.cloudAccount=async()=>{await new Promise(r=>setTimeout(r,650));return '+JSON.stringify(linked===null?{}:{name:"demo@example.org",uid:"test",records:{},googleLinked:linked})+'}'}));
    await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
    await p.goto(root+"#login");
    if(linked===null){
      await p.waitForSelector("#google");
      assert.equal(await p.innerText("#form .solid"),"Sign in with password");
    }else{
      await p.waitForSelector("#logout");
      assert.equal(await p.isVisible("#form"),false);
      assert.equal(await p.isVisible("#google"),false);
      assert.equal(await p.innerText("#info"),"demo@example.org · Google "+(linked?"connected":"not linked"));
    }
    console.log("Restored account fixture", linked,"passed");
    await p.close();
  }
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  await page.goto(root+"?error=server_error&error_description=testPrivateValue#error=server_error");
  await page.locator("#auth[open] #error").filter({hasText:"Sign-in could not finish"}).waitFor({timeout:8000});
  assert(!page.url().includes("error") && !(await page.locator('body').innerText()).includes("testPrivateValue"));
  await page.waitForSelector('a[href$="CCTC-Setup-x64.exe"]',{state:"attached",timeout:6000});
  console.log("OAuth error and Setup link passed");
}finally{
  await browser?.close();
  server?.kill();
}
