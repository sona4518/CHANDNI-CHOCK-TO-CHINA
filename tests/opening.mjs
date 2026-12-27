import {chromium, webkit} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server = !process.argv[2] && spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4829',RADAR_DB:':memory:'}});
if(server) await once(server.stdout,'data');
const url=process.argv[2]||'http://127.0.0.1:4829/';
try {
 for(const engine of [chromium,webkit]){
  const edge=engine===chromium;
  const b=await engine.launch(edge?{channel:'msedge',args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']}:{});
  try{
    const p=await b.newPage({viewport:{width:edge?1440:390,height:930},serviceWorkers:'block'});
    p.setDefaultTimeout(12500);
    const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
    const click=s=>p.locator(s).first().click(), skip=async()=>{
      await click('.film button');await p.locator('.film').waitFor({state:'detached'});
    };
    const scenes=[];
    for(let i=0;i<4;i++){
      if(!i)await p.goto(url,{waitUntil:'domcontentloaded'});else await p.reload({waitUntil:'domcontentloaded'});
      const f=p.locator('.film');await f.waitFor();
      scenes.push(await f.getAttribute('data-scene'));
      if(!i) {
        await p.waitForFunction(()=>document.querySelector('.film')?.dataset.score==='playing'||!document.querySelector('.filmAudio')?.hidden);
        if(await p.isVisible('.filmAudio'))await click('.filmAudio');
        console.log('Sound',await p.evaluate(()=>document.querySelector('.film')?.dataset.score));
        if(await p.evaluate(()=>typeof AudioContext==="function"||typeof webkitAudioContext==="function"||!!new Audio().canPlayType("audio/mpeg")))
          await p.waitForSelector('.film[data-score="playing"]');
        else assert(["recorded","tap"].includes(await f.getAttribute("data-score")));
        await p.waitForTimeout(620);
        await p.screenshot({path:'qa/cinema-'+engine.name()+'.png'});
      }
      await skip();
    }
    console.log(engine.name(),scenes);
    assert.equal(new Set(scenes.slice(0,3)).size,3);assert.notEqual(scenes[2],scenes[3]);

    await click('#tool4');
    const film=p.getByRole('checkbox',{name:'Opening film on launch'});
    const confirm=p.locator('.filmChoice');
    await film.click();await confirm.getByText('Continue').click();await p.keyboard.press('Escape');
    assert(await film.isChecked());
    await film.click();await confirm.getByText('Continue').click();await confirm.getByText('Yes, turn off').click();
    assert(!(await film.isChecked()));
    await p.reload({waitUntil:'domcontentloaded'});assert(!await p.locator('.film').count());

    await click('#minimalSwitch');
    await p.locator('#researchLaunch').scrollIntoViewIfNeeded();
    await p.waitForTimeout(1700);
    const cards=p.locator("#researchLaunch button");
    assert.equal(await cards.count(),3);
    assert.equal(await cards.evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n,":before").backgroundPosition)).size),3);
    await p.waitForSelector("#riverLight");
    assert(await cards.evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n,":before").backgroundImage.includes("moon-bridge.webp"))));
    const frame=()=>p.evaluate(()=>document.getElementById("riverLight").toDataURL());
    const before=await frame();await p.waitForTimeout(700);assert.notEqual(await frame(),before);
    assert(await p.evaluate(()=>{const c=document.querySelector("#riverLight"),b=document.querySelector("#awardsOpen");return c.getContext("2d").getImageData(0,Math.round((b.offsetHeight+5)*c.height/c.clientHeight),c.width,1).data.every(x=>!x)}));
    await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(380);
    assert(!await p.isVisible("#riverLight"));
    assert.equal(await p.locator('[data-satin]').count(),0);
    assert(await p.locator('#awardsOpen span').isVisible());
    await p.screenshot({path:'qa/still-'+engine.name()+'.png'});
    await click('#awardsOpen');await p.waitForSelector('#advancedAwards');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name());
  }finally{await b.close()}
 }
}finally{if(server)server.kill()}
