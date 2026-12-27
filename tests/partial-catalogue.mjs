import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,RADAR_DB:':memory:',PORT:'4894'}});
let browser;
try {
  await once(proc.stdout,'data');
  browser=await chromium.launch({channel:'msedge'});
  for(const missing of [[],['catalogue','supplement'],['discovery','field','research','updates16','shelf','portals']]){
    const page=await browser.newPage({serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('cctcFilm','false'));
    for(const key of missing)await page.route('**/'+key+'.json',r=>r.abort());
    await page.goto('http://127.0.0.1:4894/#field',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#fdTabs button',{timeout:45000}).catch(e=>{console.error(errors);throw e});
    const msg=await page.locator('#fdAvailability').textContent();
    for(const key of missing)assert(msg.includes(key),msg);
    if(!missing.length)assert.equal(msg,'');
    await page.locator('#fdTabs [data-section="Universities"]').click();
    if(!missing.includes('portals')){
      const hint=await page.innerText('#fdHint');
      assert.match(hint,/655 campuses readable on their latest check/);
      const counts=hint.match(/([0-9]+) unavailable[.] ([0-9]+) of those have an earlier successful read[.] ([0-9]+) have no successful read/);
      if(!hint.includes(" 0 unavailable.")){
        assert(counts,hint);
        assert.equal(+counts[1], +counts[2]+ +counts[3]);
      }
    }
    await page.locator('#fdTabs [data-section="Library"]').click();
    await page.waitForSelector('#fdRows article');
    assert.deepEqual(errors,[]);
    console.log('PASS',msg||'All sources loaded',await page.innerText('#fdCount'));
    await page.close();
  }
}finally{await browser?.close();proc.kill()}
