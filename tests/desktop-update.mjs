import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import updates from '../native/interface.cjs';
const require=createRequire(new URL("../native/interface.cjs",import.meta.url));
const {zipSync, unzipSync}=require('fflate');
const keys=['index.html','config.js','app.js','journey.js','install.js','upgrade.js','style.css'];
const runtime="1.9.9", version="1.10.0";
const data=Object.fromEntries(keys.map(name=>[name,Buffer.from("test-"+name)]));
const archive=(extra={})=>Buffer.from(zipSync({...data,'interface.json':Buffer.from(JSON.stringify({version,shell:1})),...extra}));
const digest=b=>'sha256:'+createHash("sha256").update(b).digest('hex');
const base="https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/download/v"+version+"/CCTC-web.zip";
const metadata=b=>({version,digest:digest(b),size:b.length});
test('interface contract, filename boundaries and package digest',()=>{
 const zip=archive();
 assert(updates.newer(version,runtime));assert(!updates.newer(runtime,version));
 assert(updates.inspect(zip,metadata(zip),runtime,unzipSync)['app.js']);
 assert.throws(()=>updates.inspect(zip,{...metadata(zip),digest:"invalid"},runtime,unzipSync));
 for(const extra of [{'../test':Buffer.from('path')},{'interface.json':Buffer.from(JSON.stringify({version,shell:2}))},{'index.html':Buffer.alloc(0)}]){
   const bad=archive(extra);assert.throws(()=>updates.inspect(bad,metadata(bad),runtime,unzipSync));
 }
});
test('stage a release without changing the active window, reopen offline and recover from bad bytes',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-update-'));
 const buf=archive();
 const config={folder,runtime,unzip:unzipSync,download:async url=>{
   if(url===base)return buf;
   assert.equal(url,'https://api.github.com/repos/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest');
   return Buffer.from(JSON.stringify({tag_name:'v'+version,assets:[{name:'CCTC-web.zip',browser_download_url:base,...metadata(buf)}]}));
 }};
 const first=await updates.start(config);await first.check();
 assert.equal(first.status.state,'ready');assert.equal(first.files,null);
 const second=await updates.start({...config,download:async()=>{throw Error("offline")}});
 await second.check();assert.equal(second.status.state,'failed');assert.equal(second.status.active,version);
 assert.equal(Buffer.from(second.files['index.html']).toString(),'test-index.html');
 const same=await updates.start({...config,runtime:version});await same.check();
 assert.equal(same.status.state,'current');assert.equal(same.files,null);
 await fs.writeFile(path.join(folder,digest(buf).slice(7)+'.zip'),Buffer.from('partial'));
 const bad=await updates.start(config);
 assert.equal(bad.status.recovered,true);assert.equal(bad.files,null);
});

test('a verified ZIP left before the pointer write can be reused without downloading twice',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-staged-'));
 const buf=archive(), meta=metadata(buf);
 await fs.writeFile(path.join(folder,meta.digest.slice(7)+'.zip'),buf);
 let requests=0;
 const updater=await updates.start({folder,runtime,unzip:unzipSync,download:async url=>{
   requests++;
   assert.notEqual(url,base);
   return Buffer.from(JSON.stringify({tag_name:'v'+version,assets:[{name:'CCTC-web.zip',browser_download_url:base,...meta}]}));
 }});
 await Promise.all([updater.check(),updater.check(true)]);
 assert.equal(requests,1);
 assert.equal(updater.status.state,"ready");
});
