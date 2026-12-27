import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const s=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4795',RADAR_DB:':memory:'}});
await new Promise(r=>s.stdout.once('data',r));
let b;
try{
 b=await chromium.launch({channel:'msedge'});
 for(const width of [1440,390]){
 const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await p.addInitScript(() => localStorage.setItem("cctcFilm","false"));
  p.setDefaultTimeout(12000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))});
 await p.goto(process.argv[2]||'http://127.0.0.1:4795/',{waitUntil:'domcontentloaded'});
 await p.waitForTimeout(1500);
 const click=t=>p.click(t),vis=t=>p.isVisible(t);
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.body.dataset.space,document.querySelector('#syncHealth').textContent]));
 await p.screenshot({path:'qa/hub'+width+'.png'});
 assert(!await vis('#cards'));
 assert.equal(await p.locator('#researchLaunch button:visible').count(),3);
 if(width<=760){await click('#rateToggle');assert(await vis('#money'));await click('#rateToggle')}
 await p.fill("#q","MEXT");await p.press("#q","Enter");
 assert(await vis("#searchResults"));
 await p.getByRole("button",{name:/MEXT Scholarships · JP/}).click();
 assert.match(await p.innerText("#cards"),/MEXT Scholarships/);
 await click("#backHome");await click("#destinations .country");
 await click('#cycle');await click('[aria-label="Keep Ice"]');
 assert(!await vis('[aria-label="Keep Glass"]'));
 await p.getByText("Colour & surface",{exact:true}).click();await click('[aria-label="Keep Glass"]');
 await click('#minimalSwitch');
 assert(!await vis('#learn')&&!await vis('#minimalSwitch'));
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForTimeout(1300);
 assert(!await vis('#learn')&&!await vis('#minimalSwitch'));
 assert(!await vis('#money')&&!await vis('#rateToggle'));
 await p.waitForFunction(()=>document.querySelector('#painting').naturalWidth>0);
 const metrics=await p.evaluate(()=>{
   const rect=node=>node.getBoundingClientRect(), width=id=>rect(document.querySelector(id)).width;
   const cards=Array.from(document.querySelectorAll('#researchLaunch button'),c=>{
     const title=rect(c.querySelector("strong")),number=rect(c.querySelector("small")),box=rect(c);
     return [box.top,number.bottom<=title.top+1,title.left>=box.left && title.right<=box.right];
   });
   return [Math.abs(width('#vista')-width('#vista .hero'))<2,cards];
 });
 assert(metrics[0]);assert(metrics[1].every(([y],i,a)=>!i||y>a[i-1][0]));assert(metrics[1].every(([y,gap,inside])=>y>=metrics[1][0][0]&&gap&&inside),JSON.stringify(metrics));
 assert.equal(await p.locator('#routes .fullOnly:visible,#dock :is(#tool1,#tool2,#tool3):visible,#garden:visible').count(),0);
 await click('#toolsOpen');
 assert.equal(await p.locator('#chooseTools [data-view]:visible').count(),2);
 await click('#chooseTools [data-view=funding]');
 await p.selectOption("#cpFunding","Tuition support");assert.match(await p.locator("#cpHits article").first().innerText(),/Tuition support/);
 await p.fill('#cpNation','India');await p.fill('#cpField','media');
 await p.waitForFunction(()=>document.querySelector("#cpHits article")?.innerText.toLowerCase().includes("india"));
 assert(await p.locator("#cpHits article").count()<=18);
 if(await vis("#cpMoreFunding")){
   await click("#cpMoreFunding");
   assert(await p.locator("#cpHits article").count()>18);
   assert.equal(await p.locator("#cpHits [data-pin]").nth(18).getAttribute("data-pin"),"18");
 }
 await click('#cpClose');await click('#tool4');
 await p.getByText("Show Minimalist Control",{exact:true}).click();
 assert(!await vis('#learn'));await click('#minimalSwitch');assert(await vis('#learn'));assert(await vis(width<=760?'#rateToggle':'#money'));
 await click('#awardsOpen');await p.waitForSelector('#cards article');
 assert.equal(await p.locator('#cards article:has-text("Closed ")').count(),0);
 await p.locator('#tabs button').first().click();await click('#goMore');
 await click('#advancedAwards summary');await p.fill('#advancedAwards input[type=search]','ANSO');
 assert(await vis('#cards article'));
 await click('#backHome');
 await p.fill('#q','media');await click('#goSearch');
 await p.waitForFunction(()=>document.querySelector('#searchResults').innerText.includes('Articles'),null,{timeout:30000});
 console.log(await p.locator('#searchResults summary').allTextContents());
 await p.keyboard.press("Escape");
 await p.fill("#q","media theory");await p.press("#q","Enter");
 await p.getByRole("button",{name:"Media theory & philosophy"}).click();
 await p.waitForSelector('.grid [data-do="tag:0"][aria-pressed=true]',{timeout:18000});
 await click('[data-do="exit"]');
 const saved=await p.locator("#news .news").first().innerText();
 await p.route("**/updates.json",r=>r.abort());
 await click('#refresh');await p.waitForFunction(()=>document.querySelector('#syncHealth').textContent.includes("failed"));
 assert.equal(await p.locator("#news .news").first().innerText(),saved);
 await p.unroute("**/updates.json");
 await click("#refresh");await p.waitForFunction(()=>document.querySelector('#syncHealth').textContent.includes("Last source success")&&!document.querySelector('#syncHealth').textContent.includes("Refresh failed"));
 assert.deepEqual(errors,[]);await p.close();
 }
}finally{await b?.close();s.kill()}