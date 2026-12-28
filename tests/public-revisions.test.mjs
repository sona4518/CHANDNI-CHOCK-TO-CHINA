import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import {join} from "node:path";
import vm from "node:vm";
import {groups,revisions} from "../public-revisions.mjs";
function run(fetch){
  const store=new Map();
  const caches={open:async()=>({match:async k=>store.get(k)?.clone(),put:async(k,v)=>store.set(k,v)})};
  const ctx=vm.createContext({crypto,fetch,caches,Response,TextDecoder,AbortSignal,location:{hostname:"cctc.invalid"}});
  return vm.runInContext(readFileSync('live-data.js','utf8')+"; LiveData;",ctx);
}
const version=body=>({stamp:body.day,hash:createHash("sha256").update(JSON.stringify(body)).digest("hex")});
test("all nine public datasets have dated revisions and no private keys",()=>{
  assert.equal(Object.values(groups).flat().length,9);
  for(const group of Object.keys(groups)){
    const gen=revisions(group);
    for(const file of groups[group])assert.match(gen[file].hash,/^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(gen),groups[group]);
  }
  assert.throws(()=>revisions("private"));
});
test("installed client reads a changed public file once, preserves offline data and refuses a rollback",async()=>{
  let network=0;
  const first={day:"2025-03-01",records:["A"]},second={day:"2025-03-02",records:["B"]};
  let live=first;
  const api=run(async url=>{
    assert.ok(url.endsWith("catalogue.json"));
    network++;
    if(!live)throw Error("offline");
    return Response.json(live);
  });
  const read=v=>api.publicCopy("catalogue",v,b=>b?.records?.length);
  assert.equal((await read(version(first))).data.records[0],"A");
  assert.equal((await read(version(first))).saved,false);
  assert.equal(network,1);
  assert.equal((await read(version(second))).saved,true);
  live=second;
  assert.equal((await read(version(second))).data.records[0],"B");
  live=first;
  assert.equal((await read(version(first))).data.records[0],"B");
  live=null;
  assert.equal((await read()).data.records[0],"B");
  await assert.rejects(()=>api.publicCopy("private",null,()=>true));
});
test("independent refreshes share a request, invalid or older clocks cannot displace the accepted revision",async()=>{
  let n=0;
  let meta={catalogue:version({day:"2025-03-04"})};
  const api=run(async()=>{n++;return Response.json(meta)});
  const all=await Promise.all(Array.from({length:5},()=>api.revisions(["archive"])));
  assert.equal(n,1);
  assert.ok(all.every(v=>v.catalogue.hash===meta.catalogue.hash));
  meta={catalogue:version({day:"2025-03-01"})};
  assert.equal((await api.revisions(["archive"],true)).catalogue,undefined);
  assert.equal((await api.revisions(["archive"])).catalogue.stamp,"2025-03-04");
});
test("Windows checkouts match the LF revision served by GitHub",()=>{
  const dir=mkdtempSync(join(tmpdir(),"cctc-revisions-"));
  const file=join(dir,"catalogue.json");
  const json=JSON.stringify({day:"2025-01-01"},null,2)+"\n";
  try{
    writeFileSync(file,json.replaceAll("\n","\r\n"));
    assert.equal(revisions("archive",dir).catalogue.hash,createHash("sha256").update(json).digest("hex"));
  }finally{unlinkSync(file);rmdirSync(dir)}
});
