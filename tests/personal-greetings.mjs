import {chromium,webkit} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const clips={};
for(const voice of ['male','female']){
 for(const cue of ['morning','afternoon','evening','thanks']){
  const id=voice+'-'+cue;
  clips[id]=fs.readFileSync('voice-'+id+'.mp3').toString('base64');
 }
}
const pack=name=>({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({name,version:1,clips}))});
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4895',RADAR_DB:':memory:'}});
await once(server.stdout,'data');
try{for(const engine of [chromium,webkit]){
const b=await engine.launch(engine===chromium?{channel:'msedge'}:{});
try{
const p=await b.newPage({serviceWorkers:'block'});
p.setDefaultTimeout(20000);
p.on('pageerror',e=>console.log(e.message));
await p.addInitScript(()=>{localStorage.setItem('cctcFilm','false');window.clips=[];const orig=Audio.prototype.play; Audio.prototype.play=function(){clips.push(this.src.slice(0,22));return orig.call(this)}});
await p.route('**/cloud.bundle.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.cloudAccount=async()=>({});'}));
const start=async(uid)=>{await p.goto("http://127.0.0.1:4895/",{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>window.dayGreeting&&window.trip);await p.evaluate(uid=>{account={uid,display:'Testperson Singh'};window.trip={...window.trip,profileName:()=> 'Testperson Singh'};dayGreeting.settings(document.body);document.querySelector('body>details:last-of-type').open=true},uid)};
await start('one');
const input=p.getByLabel('Choose private greeting pack');
await input.setInputFiles(pack('Other'));
await p.getByText(/Choose a valid two-voice pack/).waitFor();
await input.setInputFiles(pack('Testperson'));
await p.getByText('Save on this device',{exact:true}).click({force:true});await p.getByText('Saved on this device.',{exact:true}).waitFor();
for(const uid of ['one','two']){
 await start(uid);await p.evaluate(()=>dayGreeting.thanks());await p.waitForFunction(()=>clips.length);
 const clip=await p.evaluate(()=>clips[0]);if(uid==="two")assert(!(await p.evaluate(()=>clips.some(x=>x.startsWith("data:audio")))));console.log(engine.name(),uid,clip);assert.equal(clip.startsWith('data:audio'),uid==='one');
}

await start('one');
await p.getByText('Using your local recordings.').waitFor();
await p.getByText('Remove local greetings',{exact:true}).click({force:true});
await p.getByText('Default greetings restored.').waitFor();
await p.evaluate(()=>dayGreeting.thanks());
await p.waitForFunction(()=>clips.length);
assert(!(await p.evaluate(()=>clips.at(-1))).startsWith('data:audio'));
}finally{await b.close()}}}finally{server.kill()}
