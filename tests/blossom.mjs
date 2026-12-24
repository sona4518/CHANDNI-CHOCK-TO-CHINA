import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4862",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
 for(const engine of [chromium,webkit]){
  const wide=engine===chromium;
  const b=await engine.launch(wide?{channel:"msedge"}:{});
  try{
   const p=await b.newPage({serviceWorkers:"block",viewport:{width:wide?1380:390,height:950}});
   p.setDefaultTimeout(25000);
   const errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   await p.addInitScript(()=>{
    localStorage.setItem("cctcFilm","false");
    localStorage.setItem("trip:case:discoveryProfile",JSON.stringify({interests:["Engineering"],language:"English",intake:"Flexible",personal:true}));
    window.spoken=[];
    const play=Audio.prototype.play;
    Audio.prototype.play=function(){
      if(this.src.includes("/voice-")||this.src.includes("/salute-"))spoken.push([this.src,document.querySelector(".greetLine")?.textContent]);
      return play.call(this);
    };
    Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{
     cancel(){},getVoices:()=>[{localService:false,lang:"en-IN",name:"Heera online"},{localService:true,lang:"en-IN",name:"Heera"}],
     speak(s){spoken.push([s.text,s.voice.name]);s.onstart?.();s.onend?.()}
    }});
    Object.defineProperty(window,"SpeechSynthesisUtterance",{configurable:true,value:class {constructor(text){this.text=text}}});
   });
   await p.route("**/cloud.bundle.js*",r=>r.fulfill({contentType:"text/javascript",body:'window.cloudAccount=async()=>({});window.cctcDB={from:t=>({select(){return this},maybeSingle:async()=>({data:t==="cctc_profiles"?{display_name:"Dr. Aaryan Kumar",photo:"cctc-120.png",level:"Master",subject:"media",budget:5000}:null}),upsert(x){this.x=x;window.saved=x;return this},single(){return {data:this.x}}})};'}));
   await p.goto("http://127.0.0.1:4862/",{waitUntil:"domcontentloaded"});
   await p.waitForSelector("#dayView.sunlit");
   const led=ms=>p.evaluate(ms=>{
    const core=document.querySelector(".sunPulse");
    for(const a of core.getAnimations({subtree:true})){a.pause();a.currentTime=ms}
    return getComputedStyle(core).opacity;
   },ms);
   assert.equal(await led(800),"1");
   if(wide)await p.locator("#dayView").screenshot({path:"qa/day112.png"});
   assert.equal(await led(60001),"0");
   assert.equal(await led(179999),"0");
   assert.equal(await led(180050),"1");
   await p.click("#minimalSwitch");
   await p.waitForSelector("#riverLight:visible");
   await p.waitForFunction(()=>{const c=document.querySelector("#blossomSky");return c.width>0&&c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v)});
   const frames=()=>p.evaluate(()=>["blossomSky","riverLight"].map(id=>document.getElementById(id).toDataURL()));
   const first=await frames();
   await p.waitForFunction(before=>["blossomSky","riverLight"].every((id,i)=>document.getElementById(id).toDataURL()!==before[i]),first,{polling:250});
   const next=await frames();
   assert(first.every((x,i)=>x!==next[i]));
   await p.screenshot({path:"qa/four-"+engine.name()+".png"});
   await p.click("#dayView");
   assert(!await p.locator("#dayView").evaluate(b=>b.classList.contains("sunlit")));
   assert.match(await p.evaluate(()=>spoken.pop()[0]),/voice-(female|male)-thanks\.mp3$/);
   await p.reload({waitUntil:"domcontentloaded"});
   await p.waitForSelector("#dayView.sunlit");
   const login=()=>p.evaluate(()=>{account={uid:"case",name:"private@example.invalid",googleLinked:true,records:{}};render()});
   await login();
   await p.waitForSelector(".interestGrid");
   assert.equal(await p.locator(".interestGrid input:checked").count(),0);
   assert.equal(await p.locator(".interestGrid input").count(),26);
   assert(!await p.isVisible(".personalChoice"));
   await p.waitForFunction(()=>spoken.length===1);
   assert.ok(await p.evaluate(()=>spoken[0][0].includes("/salute-")));
   assert.match(await p.evaluate(()=>spoken[0][1]),/^Good (morning|afternoon|evening), Aaryan ji!$/);
   await p.getByText("Mandarin & HSK",{exact:true}).click();
   await p.getByText("Film & documentary",{exact:true}).click();
   await p.waitForSelector(".personalChoice");
   assert.equal(await p.locator(".setupProgress progress").getAttribute("value"),"8");
   await p.getByText("Save profile",{exact:true}).click();
   await p.waitForFunction(()=>window.saved&&study.enabled());
   assert(await p.evaluate(()=>!("budget" in window.saved)&&study.match({title:"HSK 4"})&&study.match({title:"纪录片"})&&!study.match({title:"engineering"})));
   await p.evaluate(()=>{trip.host.close();render()});
   await p.click("#dayView");
   await p.waitForFunction(()=>spoken.length===2);
   assert.equal(await p.evaluate(()=>spoken[1][1]),"Thank you, Aaryan ji!");
   await p.evaluate(()=>{account={};render()});
   await p.waitForSelector("#dayView.sunlit");
   await login();await p.waitForFunction(()=>spoken.length===3);
   assert.equal(await p.evaluate(()=>spoken[2][1]),await p.evaluate(()=>spoken[0][1]));
   await p.evaluate(()=>{dayGreeting.reset();dayGreeting.welcome("sample","Shubham Kumar")});
   assert.match(await p.evaluate(()=>spoken.at(-1)[0]),/voice-(female|male)-(morning|evening|afternoon)-shubham\.mp3$/);
   assert.deepEqual(errors,[]);
   console.log(engine.name(),"PASS 60s/120s LED, stop, restart, four panels, recorded voice, first name, sign-out, old profile and matching");
  }finally{await b.close()}
 }
}finally{server.kill()}
