import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

function fixture(economy=false){
 const root={hasAttribute:()=>economy,dataset:{},style:{setProperty(){}}};
 const state={root,swap:null,deadline:null};
 const document={
   documentElement:root,body:{matches:()=>false,hasAttribute:()=>true},addEventListener(type,cb){if(type==="click")state.click=cb},
   querySelector(){return null},
   startViewTransition(fn){
     state.swap=fn;
     return {skipTransition(){state.skipped=true},finished:new Promise((resolve,reject)=>{state.finish=resolve;state.reject=reject})};
   }
 };
 const context={
   document,window:{},matchMedia:()=>({matches:false}),innerWidth:1366,innerHeight:768,devicePixelRatio:1,
   performance,MutationObserver:class{observe(){}},setTimeout(fn){state.deadline=fn;return 1},clearTimeout(){state.deadline=null}
 };
 vm.runInNewContext(fs.readFileSync("motion.js","utf8"),context);
 state.click({isTrusted:true,detail:1,clientX:400,clientY:20,composedPath:()=>[{matches:()=>true}]});
 state.page=context.window.CCTCMotion.page;
 return state;
}
test("A delayed compositor releases navigation once, including late callbacks",async()=>{
 const s=fixture();let runs=0;
 s.page(()=>runs++);
 assert.equal(s.root.dataset.turn,"forward");
 s.deadline();
 assert(s.skipped);assert.equal(runs,1);
 s.swap();s.finish();await Promise.resolve();
 assert.equal(runs,1);assert.equal(s.root.dataset.turn,undefined);
});
test("Rejected snapshot commits the pending click and cancels the deadline",async()=>{
 const s=fixture();let runs=0;
 s.page(()=>runs++);s.reject(Error("graphics reset"));await Promise.resolve();
 assert.equal(runs,1);assert.equal(s.deadline,null);assert.equal(s.root.dataset.turn,undefined);
});
test("Fast forward and back preserve order even if old promises settle later",async()=>{
 const s=fixture(),calls=[];
 s.page(()=>calls.push("open"));s.page(()=>calls.push("back"),true);
 s.swap();s.finish();await Promise.resolve();
 assert.deepEqual(calls,["open","back"]);
});
test("Economy mode does not wait for page snapshots",()=>{
 const s=fixture(true);let runs=0;
 s.page(()=>runs++);assert.equal(runs,1);assert.equal(s.swap,null);
});
