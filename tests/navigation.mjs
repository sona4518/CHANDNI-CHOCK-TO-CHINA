import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const s=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4296",RADAR_DB:":memory:"}});
await new Promise(r=>s.stdout.once("data",r));
const b=await chromium.launch({channel:"msedge"});
try{
 for(const width of [1440,390]){
  const p=await b.newPage({viewport:{width,height:900},serviceWorkers:"block"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(7000);
  await p.goto(process.argv[2]||"http://127.0.0.1:4296/",{waitUntil:"domcontentloaded"});
  // A fresh profile launches the opening film before navigation is interactive.
  await p.locator(".film button").first().click();
  await p.locator(".film").waitFor({state:"detached"});
  const snap=async name=>{if(process.env.CCTC_PREVIEW)await p.screenshot({path:"qa/"+name+width+".png"})};
  await snap("home");
  await p.click("#findTool");
  console.log(width,await p.locator("#toolFinder>div button").allTextContents());
  await snap("finder");
  await p.fill("#toolFinder input","zzzz");
  assert.equal(await p.locator("#toolFinder>div button").count(),0);
  for(const name of ["Settings","Dashboard","Research desk"]){
   if(!await p.isVisible("#toolFinder[open]"))await p.click("#findTool");
   await p.fill("#toolFinder input",name);
   await p.keyboard.press("Enter");
   const view=p.locator(name==="Research desk"?"#fieldDesk[open]":'#panel[data-view="'+name+'"]');
   await view.waitFor();
   if(name==="Research desk")await p.waitForSelector("#fdTabs button");
   if(name==="Dashboard")assert.deepEqual(await p.locator("#panel .metrics b").allTextContents(),["0","0","0"]);
   await snap(name.replace(" ",""));
   assert(await view.evaluate(n=>n.scrollWidth<=n.clientWidth+2),name);
   await p.keyboard.press("Escape");
  }
  await p.click("#findTool");
  await p.fill("#toolFinder input","Book watch");
  await p.keyboard.press("Enter");
  await p.locator("#cpTitle").waitFor();
  assert.match(await p.locator("#cpTitle").innerText(),/book/i);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 console.log("Desktop and narrow navigation passed");
}finally{await b.close();s.kill()}
