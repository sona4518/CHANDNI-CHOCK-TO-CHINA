import live from "../live-data.js";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const d=JSON.parse(await readFile("research.json","utf8"));
const snapshot=Date.now()-2*86400000;
d.logs[0].time=new Date(snapshot).toISOString();
const active=d.articles.filter(a=>!live.paperReview(a));
assert(active.length>100);
const server=spawn(process.execPath,["server.mjs"],{windowsHide:true,env:{...process.env,PORT:"4879",RADAR_DB:":memory:"}});
let b;
try{
  await once(server.stdout,"data");
  b=await chromium.launch(process.env.CI?{}:{channel:"msedge"});
  const publicIndex="https://raw.githubusercontent.com/**/main/research.json";
  const local="http://127.0.0.1:4879/";
  const variants=[
    {label:"older remote",t:-1,delay:0},
    {label:"slow remote",t:1,delay:3800},
    {label:"future remote",t:4,delay:0},
    {label:"bad remote",t:1,malformed:true,delay:0},
    {label:"local unavailable",t:1,broken:true,delay:0}
  ];
  for(const {label,t,delay,malformed,broken} of variants){
    const p=await b.newPage({serviceWorkers:"block",reducedMotion:"reduce"});
    const problems=[];
    p.on("pageerror",e=>problems.push(e.message));
    await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
    await p.route("**/*",r=>r.request().url().startsWith(local)?r.continue():r.abort());
    await p.route(publicIndex,async route=>{
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      const copy={...d,articles:active.slice(0,100),logs:[{...d.logs[0],time:new Date(Date.parse(d.logs[0].time)+t*86400000).toISOString()}]};
      await route.fulfill({json:malformed?{...copy,articles:[{}]}:copy});
    });
    await p.route(local+"research.json",r=>broken?r.abort():r.fulfill({json:d}));
    await p.route("**/rest/v1/rs_overrides*",r=>r.fulfill({json:[]}));
    await p.goto(local,{waitUntil:"domcontentloaded"});
    const open=()=>p.locator('#researchLaunch button[data-rs=themes]').click();
    const data=p.locator('main[data-section="themes"] header p');
    const start=Date.now();
    await open();await data.waitFor({timeout:8000});
    const ms=Date.now()-start;
    assert((await data.textContent()).startsWith((broken?100:active.length)+" papers"),label);
    if(delay){
      assert(ms<delay,"Waiting on a slow source");
      const q=p.locator("main[data-section=themes] #q");await q.fill("media");
      await p.locator("#catalogueUpdate").getByText(/newer catalogue/i).waitFor({timeout:7000});
      assert.equal(await q.inputValue(),"media");
      await p.locator("main[data-section=themes] nav button").last().click();
      await open();await data.waitFor();assert((await data.textContent()).startsWith("100 papers"));
    }
    assert.deepEqual(problems,[]);console.log(label,"pass",ms,"ms");await p.close();
  }
}finally{await b?.close();server.kill()}
