import {chromium,webkit} from 'playwright';import {once} from 'node:events';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4689',RADAR_DB:':memory:'}});await once(server.stdout,'data');
try{for(const engine of [chromium,webkit]){
const b=await engine.launch(engine===chromium?{channel:'msedge'}:{});
try{
 const p=await b.newPage({serviceWorkers:'allow'});p.setDefaultTimeout(50000);
 let count=0;p.on('request',r=>{if(r.url().includes('api/broadcast')){count++;assert(!r.postData().includes('Kavya'))}});
 p.on('response',r=>{if(r.url().includes('api/broadcast'))console.log('status',r.status())});p.on('pageerror',e=>console.log(e.message.slice(0,80)));
 await p.addInitScript(()=>localStorage.setItem('cctcFilm','false'));
 await p.goto('http://127.0.0.1:4689/',{waitUntil:'domcontentloaded'});
 await p.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});
 await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:45000});
 await p.waitForFunction(()=>window.dayGreeting&&window.cctcDB&&window.trip);
 await p.evaluate(()=>{account={uid:'qa-one',display:'Kavya Test'};window.trip={...trip,profileName:()=>account.display};dayGreeting.settings(document.body)});
 const check=()=>p.evaluate(async voice=>(await dayGreeting.remoteClip('Kavya',voice,'thanks',()=>true))?.length||0,engine===chromium?'male':'female');
 assert.equal(await check(),0);assert.equal(count,0);
 const opt=p.getByLabel('Allow private name audio on this device').last();await opt.evaluate(e=>e.click());

 // A selected UI account alone must never authorize synthesis.
 assert.equal(await check(),0);assert.equal(count,0);
 // Local transport fixture for the playback and account isolation checks.
 await p.evaluate(async()=>{
   const bytes=new Uint8Array(await (await fetch('voice-female-thanks.mp3')).arrayBuffer());
   const subtle=crypto.subtle,real=subtle.decrypt.bind(subtle);
   let reply;
   window.cctcDB={
     rpc:()=>({abortSignal:async()=>({data:crypto.randomUUID()})}),
     channel:()=>({on(_event,_opts,cb){reply=cb;return this},subscribe(cb){cb('SUBSCRIBED')}}),
     removeChannel:async()=>{}
   };
   const request=window.fetch;
   window.fetch=async(url,options)=>{
     if(!String(url).includes('api/broadcast'))return request(url,options);
     if(options.body.includes('Kavya')||!options.body.includes('cctc-names-v2'))throw Error('unexpected packet');
     window.testSent=(window.testSent||0)+1;
     await reply({payload:{audio:btoa('fixture')}});
     return new Response('');
   };
   subtle.decrypt=async(...args)=>args[2].length===0?bytes.buffer:real(...args);
 });
 const size=await check();count=await p.evaluate(()=>testSent);console.log(engine.name(),count,size);assert(size>2000);
 const played=await p.evaluate(async voice=>{
   const clip=await dayGreeting.remoteClip('Kavya',voice,'thanks',()=>true);
   const a=new Audio('data:audio/mpeg;base64,'+clip);
   return new Promise(resolve=>{
     a.onended=()=>resolve(true);
     dayGreeting.localPlay(a,clip,()=>true,()=>{}).catch(e=>resolve(e.message));
     setTimeout(()=>resolve(false),6500);
   })
 },engine===chromium?'male':'female');
 console.log('Personal audio playback',played);
 if(played!=='Local playback unavailable')assert.equal(played,true);
 else{
   assert(await p.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
   await p.evaluate(()=>{window.received=[];const play=Audio.prototype.play;Audio.prototype.play=function(){this.addEventListener('ended',()=>received.push(this.src));return play.call(this)};Math.random=()=>0.1;dayGreeting.thanks()});
   await p.waitForFunction(()=>received.some(s=>s.endsWith('voice-female-thanks.mp3')),null,{timeout:9000});
   console.log("Generic fallback played, personal playback unsupported");
 }
 assert.equal(await check(),size);assert.equal(await p.evaluate(()=>testSent),1);
 await p.evaluate(()=>account.uid='qa-two');assert.equal(await check(),0);
 await p.evaluate(()=>account.uid='qa-one');await opt.evaluate(e=>e.click());assert.equal(await check(),0);assert.equal(await p.evaluate(()=>testSent),1);
}finally{await b.close()}
}}finally{server.kill()}