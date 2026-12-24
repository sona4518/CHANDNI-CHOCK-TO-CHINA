import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4873",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
    try{
      const p=await browser.newPage({serviceWorkers:"block"});
      await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
      await p.goto("http://127.0.0.1:4873/",{waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>window.dayGreeting?.automatic);
      const counts=await p.evaluate(async()=>{
        const out=[];
        for(const cue of ["morning","afternoon","evening","thanks","hello"]){
          let count=0;
          for(const id of ["aaryan","priya","rahul","neha","aman","ananya","rohit","riya","amit","pooja","kumar","aditi","nisha","arjun","sneha","sanjay","shubham"]) for(const voice of ["male","female"]){
            if(id==="shubham"&&cue!=="hello")continue;
            const key=voice+"-"+id,value=dayGreeting.automatic(id,voice,cue);
            if(!value)throw Error(key);
            count++;
            const audio=new Audio();
            await new Promise((ok,no)=>{
              const timer=setTimeout(()=>no(Error("decode timeout "+key)),5000);
              audio.onloadedmetadata=()=>{clearTimeout(timer);ok()};
              audio.onerror=()=>no(Error("decode "+key));
              audio.src=value;
            });
            if(!(audio.duration>0.8&&audio.duration<4))throw Error("duration "+key);
          }
          out.push(count);
        }
        if(await dayGreeting.automatic("प्रिया","female","morning")!==await dayGreeting.automatic("Priya","female","morning"))throw Error("Alias");
        if(dayGreeting.automatic("unknown","male","morning"))throw Error("Unexpected match");
        return out;
      });
      assert.deepEqual(counts,[32,32,32,32,34]);
      console.log(engine.name(),counts,"PASS");
    }finally{await browser.close()}
  }
}finally{server.kill()}