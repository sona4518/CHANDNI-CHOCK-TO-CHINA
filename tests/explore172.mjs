import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const s=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4294',RADAR_DB:':memory:'}});
await new Promise(r=>s.stdout.once('data',r));
let b;
try{
 b=await chromium.launch({channel:'msedge'});
 for(const width of [1440,390,820]){
 const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))});
 await p.addInitScript(()=>{
   const original=window.setInterval;window.clocks={};
   window.setInterval=(cb,ms,...args)=>{if([120000,300000].includes(ms))window.clocks[ms]=cb;return original(cb,ms,...args)};
 });
 await p.goto('http://127.0.0.1:4294/',{waitUntil:'domcontentloaded'});
 await p.waitForTimeout(1100);
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('#goMore').textContent,document.querySelector('#cycle')?.outerHTML]));
 await p.screenshot({path:'qa/new'+width+'.png'});
 await p.click("#awardsOpen");await p.click("#tabs button:first-child");
 assert.equal(await p.locator('#cards article').count(),10);
 await p.click('#toolsOpen');
 await p.locator('#chooseTools').screenshot({path:'qa/guide-tools'+width+'.png'});
 assert.equal(await p.locator('#studentTools [data-view]').count(),10);
 await p.click('#studentTools [data-view=funding]');await p.click('#cpClose');
 await p.click('#goMore');await p.click('#goMore');
 assert.equal(await p.locator('#extended article').count(),10);
 const before=await p.getAttribute('body','data-theme');
 await p.evaluate(()=>{window.clocks[120000]();});
 assert.notEqual(await p.getAttribute('body','data-theme'),before);
 assert(!await p.isVisible('#lantern'));
 await p.click('#cycle');await p.click('[aria-label="Keep Ice"]');await p.getByText('Colour & surface',{exact:true}).click();await p.click('[aria-label="Keep Glass"]');
 assert.equal(await p.getAttribute('body','data-theme'),'Ice');
 await p.reload();await p.waitForTimeout(800);
 assert.equal(await p.getAttribute('#cycle','aria-checked'),'false');
 assert.deepEqual(errors,[]);
 await p.close();
 }
}finally{await b?.close();s.kill()}
