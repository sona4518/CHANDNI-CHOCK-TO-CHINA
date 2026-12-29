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

function reply(bytes, status, headers={}) {
 const response=new Response(bytes,{status,headers});
 Object.defineProperty(response,"url",{value:base});
 return response;
}
test("a dropped connection keeps a bounded partial across launches and honours exact range offsets",async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-retry-')),buf=archive(),meta=metadata(buf);
 const part=path.join(folder,meta.digest.slice(7)+'.zip.partial');
 let attempts=0;
 const api=async (url,{headers})=>{
   if(url!==base)return reply(JSON.stringify({tag_name:'v'+version,assets:[{name:'CCTC-web.zip',browser_download_url:base,...meta}]}),200);
   if(!attempts++){
     assert.equal(headers.Range,undefined);return reply(buf.subarray(0,83),200);
   }
   assert.equal(headers.Range,'bytes=83-');
   return reply(buf.subarray(83),206,{"content-range":"bytes 83-"+(buf.length-1)+"/"+buf.length});
 };
 const conf={folder,runtime,get:api};
 const first=await updates.start(conf);await first.check();
 assert.equal(first.status.state,'failed');assert(first.status.retryAt>Date.now());
 assert.equal((await fs.stat(part)).size,83);await assert.rejects(fs.stat(path.join(folder,"current.json")));first.close();
 const next=await updates.start(conf);await next.check();
 assert.equal(next.status.state,'ready');assert(next.status.resuming);assert.equal(attempts,2);
 const offline=await updates.start({folder,runtime});assert.equal(offline.status.active,version);offline.close();
});
test("invalid offsets never append, and 200 replaces a partial when Range is ignored",async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-range-')),file=path.join(folder,'download.partial');
 const buf=archive(),meta=metadata(buf),status={};
 await fs.writeFile(file,buf.subarray(0,43));
 for(const r of [reply(buf,206,{"content-range":"bytes 44-120/121"}),reply(buf,416),reply(buf,200,{'content-encoding':'gzip'}),reply(buf,200,{'content-length':String(meta.size+1)})]){
   await assert.rejects(updates.resume(base,file,meta,status,async()=>r));
   assert.equal((await fs.stat(file)).size,43);
 }
 await updates.resume(base,file,meta,status,async()=>reply(buf,200));
 assert.deepEqual(await fs.readFile(file),buf);assert.equal(status.resuming,false);
});
test("a server rejecting Range can supply a full copy on the same check",async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),"cctc-full-")),file=path.join(folder,"saved.partial");
 const buf=archive(),status={},calls=[];
 await fs.writeFile(file,buf.subarray(0,23));
 await updates.resume(base,file,metadata(buf),status,async(url,{headers})=>{
   calls.push(headers.Range);
   return headers.Range?reply(null,416):reply(buf,200);
 });
 assert.deepEqual(calls,["bytes=23-",undefined]);
 assert.deepEqual(await fs.readFile(file),buf);
 assert.equal(status.resuming,false);
 assert.equal(status.bytes,buf.length);
});
test("discard a corrupt partial without publishing a pointer",async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-corrupt-')),buf=archive(),meta=metadata(buf);
 const part=path.join(folder,meta.digest.slice(7)+'.zip.partial');
 await fs.writeFile(part,Buffer.alloc(buf.length));
 const updater=await updates.start({folder,runtime,get:async()=>reply(JSON.stringify({tag_name:'v'+version,assets:[{name:'CCTC-web.zip',browser_download_url:base,...meta}]}),200)});
 await updater.check();assert.equal(updater.status.state,"failed");assert.equal((await fs.stat(part)).size,0);
 await assert.rejects(fs.stat(path.join(folder,"current.json")));updater.close();
});
test("staged launch verifies the full digest but loads large datasets and media on demand",async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cctc-lazy-'));
 const payload=Buffer.alloc(300000,34),bytes=archive({'ledger.json':payload,'movie.mp4':payload});
 const meta=metadata(bytes),file=path.join(folder,meta.digest.slice(7)+'.zip');
 await fs.writeFile(file,bytes);await fs.writeFile(path.join(folder,"current.json"),JSON.stringify(meta));
 const start=await updates.start({folder,runtime,lazy:true});
 try{
   assert.equal(start.status.active,version);
   assert.equal(start.files['ledger.json'],undefined);
   const [a,b]=await Promise.all([start.asset("movie.mp4"),start.asset("movie.mp4")]);
   assert.strictEqual(a,b);assert.deepEqual(Buffer.from(a),payload);
   assert.deepEqual(Buffer.from(await start.asset("ledger.json")),payload);
   assert.equal(await start.asset("../movie.mp4"),undefined);
   assert.equal(Buffer.from(await start.asset("index.html")).toString(),'test-index.html');
 }finally{start.close()}
 const controller=new AbortController();controller.abort();
 const fast=await updates.start({folder,runtime,lazy:true,signal:controller.signal});
 assert.equal(fast.status.active,runtime);assert.equal(fast.status.reason,"skipped");
 bytes[200]^=1;await fs.writeFile(file,bytes);
 const bad=await updates.start({folder,runtime,lazy:true});assert.equal(bad.status.active,runtime);
 assert.equal(bad.status.reason,"invalid");
});
