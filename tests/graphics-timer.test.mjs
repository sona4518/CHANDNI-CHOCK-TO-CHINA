import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import Trust from "../trust.js";

const source=readFileSync(new URL("../health.js",import.meta.url),"utf8");
function monitor(){
  let now=0,tick,restore;
  const attrs=new Set();
  const scope={
    Trust,Event,location:{hostname:"localhost"},navigator:{},performance:{now:()=>now},
    document:{hidden:false,querySelector:()=>null,addEventListener(){},documentElement:{
      hasAttribute:key=>attrs.has(key),
      toggleAttribute:(key,on)=>on?attrs.add(key):attrs.delete(key)
    }},
    window:{addEventListener(){}},dispatchEvent(){},
    setInterval:fn=>{tick=fn},setTimeout:fn=>{restore=fn;return 1},clearTimeout(){}
  };
  vm.runInNewContext(source,scope);
  return {frame:ms=>{now+=ms;scope.window.StudyHealth.adapt(ms)},fps:()=>scope.window.StudyHealth.fps(),tick:(lag=0)=>{now+=1000+lag;tick()},light:()=>scope.window.StudyHealth.light(),recover:()=>restore()};
}
test("timer budget excludes the expected second and still catches sustained pressure",()=>{
  const m=monitor();
  m.tick();m.tick(800);m.tick();m.tick(800);
  assert.equal(m.light(),false);
  m.tick(800);assert.equal(m.light(),true);
  for(let i=0;i<10;i++)m.tick();
  assert.equal(m.light(),false);
});
test("separate severe frame stalls pause and resume the graphics loop",()=>{
  const m=monitor();
  m.tick();m.tick(1150);m.tick();m.tick(1150);
  assert.equal(m.light(),true);
  m.recover();assert.equal(m.light(),false);
});

test("Slow canvas frames alone reduce the budget without blanking or repeated pauses",()=>{
 const m=monitor();
 for(let n=0;n<6;n++)m.frame(390);
 assert.equal(m.fps(),12);
 assert.equal(m.light(),false);
 for(let n=0;n<10;n++){
   for(let j=0;j<20;j++)m.frame(90);
   m.frame(410);m.frame(380);
   assert.equal(m.light(),false);
 }
});
