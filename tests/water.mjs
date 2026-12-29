import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs';
const base='http://127.0.0.1:4993/';
const s=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4993',RADAR_DB:':memory:'}});
await once(s.stdout,"data");fs.mkdirSync('qa/water',{recursive:true});
try{for(const engine of [chromium,webkit]){
  const name=engine.name(),browser=await engine.launch(engine===chromium&&!process.env.CI?{channel:'msedge'}:{});
  try{for(const width of [1440,390,320]){
    const p=await browser.newPage({viewport:{width,height:915},serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'});
    p.setDefaultTimeout(16000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{localStorage.setItem('cctcFilm','false');localStorage.setItem('trip:guest:rotateStyle','false'); localStorage.setItem('trip:guest:fixedStyle','["Jade","Paper"]')});
    await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:'{}'}));
    await p.goto(base,{waitUntil:'domcontentloaded'});
    const click=t=>p.locator(t).first().click(),vis=t=>p.locator(t).first().isVisible();
    const snap=async id=>{
      await p.waitForTimeout(380);
      await p.screenshot({path:'qa/water/'+name+width+'-'+id+'.png',animations:'disabled'});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+width+id)
    };
    await p.waitForFunction(()=>window.hub&&window.workroom);
    await snap("home");
    const voices=await p.evaluate(()=>[0,.899999,.9,.999999].map(v=>chooseCctcVoice(v)));
    assert.deepEqual(voices,["female","female","male","male"]);
    assert.equal(await p.evaluate(()=>Array.from({length:1000},(_,i)=>chooseCctcVoice(i/1000)).filter(x=>x==="male").length),100);
    assert(!await vis('#minimalDouble'));
    await click('#minimalSwitch');assert(!await vis('#minimalSwitch'));assert(await vis('#minimalDouble'));
    await snap("middle");
    assert(await vis('#tool0'));assert(!await vis('#learn'));
    const menu=()=>p.locator('#routes button:visible,#dock button:visible').allTextContents();
    const routes=await menu();
    await click('#minimalDouble');
    assert.deepEqual(await menu(),routes);
    assert(await vis('#tool0'));assert(await vis('#dispatch'));
    await p.waitForFunction(()=>document.getElementById("blossomSky").hidden);
    for(const id of ['#minimalDouble','#minimalSwitch','#money','#learn'])assert(!await vis(id),id);
    for(const id of ['#announcements','#tool4','#activityOpen','#awardsOpen','#q','#findTool','#destinations .country','#openWorkspace'])assert(await vis(id),id);
    await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('body[data-minimal-double]');
    await snap("focus");
    await click('#awardsOpen');await p.waitForSelector('#cards article');await snap("scholarships");
    assert(!await vis('.repeatAction'));assert(await vis('#advancedAwards'));assert(await vis('#order'));
    assert(await p.getByRole('button',{name:"My deadline alerts",exact:true}).isVisible());
    await click('#backHome');await click('#tool4');
    await click('.minimalSettings summary');
    const keep=p.locator('.minimalSettings input[type=checkbox]');
    assert.equal(await keep.count(),3);
    for(let i=0;i<3;i++){
      const checkbox=keep.nth(i);
      const layout=await checkbox.evaluate(input=>{
        const box=input.parentElement.getBoundingClientRect(),tick=input.getBoundingClientRect();
        const r=document.createRange();r.selectNodeContents(input.parentElement.lastChild);
        const text=r.getBoundingClientRect();
        return {height:box.height,width:tick.width,gap:text.x-tick.right,y:Math.abs(tick.y+tick.height/2-text.y-text.height/2)};
      });
      assert(layout.height>=44&&layout.width>=18&&layout.width<=25&&layout.gap>0&&layout.gap<20&&layout.y<5,JSON.stringify(layout));
      await checkbox.check();
    }
    await snap("preferences");
    const separated=await p.locator('#panel .versionDesk').evaluate(section=>{
      const name=section.querySelector('strong').getBoundingClientRect(),state=section.querySelector('output').getBoundingClientRect();
      return state.top>=name.bottom+4 && section.scrollWidth<=section.clientWidth+1;
    });
    assert(separated,'Version and message must have their own lines');
    assert.equal(await p.locator("body[data-simplify-shortcuts],body[data-simplify-captions],body[data-simplify-scenery]").count(),0);
    await p.getByText('Show both Minimalist controls',{exact:true}).click();
    assert(await p.locator('#minimalSwitch').isDisabled());
    assert(await vis('#minimalDouble'));
    await p.locator('#minimalDouble').press('Space');
    assert(await vis('#tool0'));assert(!await vis('#learn'));assert(await vis('#minimalSwitch'));
    await p.locator('#minimalSwitch').press('Enter');assert(await vis('#learn'));
    assert(!await vis('#minimalDouble'));
    if(width===1440){
      await click('[data-tab=Updates]');
      await p.waitForFunction(()=>location.hash==="#Updates");await p.waitForTimeout(500);
      const previous=await p.evaluate(()=>[location.hash,history.state?.visit]);
      await p.evaluate(()=>document.querySelector('button[data-rs="monitor"]').click());
      await p.locator('main[data-section=monitor]').waitFor();
      await click('[data-do="page:themes"]');
      await click('[data-do="trail"]');
      await p.locator('main[data-section=monitor]').waitFor();
      await click('[data-do=exit]');
      await p.waitForFunction(()=>location.hash==="#Updates");
      assert.deepEqual(await p.evaluate(()=>[location.hash,history.state?.visit]),previous);
    }
    assert.deepEqual(errors,[]);console.log(name,width,'switches, storage, restore, navigation passed');
    await p.close();
  }}finally{await browser.close()}
}}finally{s.kill()}
