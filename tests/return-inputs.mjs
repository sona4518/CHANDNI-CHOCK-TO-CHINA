import {chromium} from "playwright";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4596,RADAR_DB:":memory:"}});
await once(server.stdout,"data");
const b=await chromium.launch({channel:"msedge"});
try{
 const p=await b.newPage({viewport:{width:1280,height:740},serviceWorkers:"block"});
 p.setDefaultTimeout(5000);
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(process.argv[2] || "http://127.0.0.1:4596/",{waitUntil:"domcontentloaded"});
 await p.waitForTimeout(1300);
 await p.evaluate(()=> document.querySelector(".film button")?.click());
 await p.waitForTimeout(1600);
 await p.click("#awardsOpen");await p.click("#tabs button:first-child");
 await p.mouse.move(615,355);
 const top=p.getByRole("button",{name:"Back to top",exact:true});
 await p.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
 await p.waitForTimeout(300);
 for(let i=0;i<32;i++){await p.mouse.wheel(0,23);}
 await p.waitForTimeout(400);
 assert(await p.evaluate(()=>scrollY>400));
 assert(!await top.isVisible());
 console.log("Trackpad burst did not expose TOP");
 await p.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await p.waitForTimeout(350);
 for(let n=1;n<=12;n++){
  await p.keyboard.press("ArrowDown");
  await p.waitForTimeout(195);
  if(n<12)assert(!await top.isVisible(),"triggered during keystroke "+n);
 }
 await top.waitFor();console.log("ArrowDown 12 first visible");
 await p.evaluate(()=>window.scrollTo({top:46,behavior:"instant"}));await top.waitFor({state:"hidden"});
 await p.waitForTimeout(230);
 for(let n=0;n<4;n++){await p.mouse.wheel(0,160);await p.waitForTimeout(210);}
 assert(!await top.isVisible());console.log("Near-top return rearmed without early reappearance");
 assert.deepEqual(errors,[]);
}finally{
 await b.close();server.kill();
}
