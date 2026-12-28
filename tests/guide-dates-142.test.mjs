import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import live from '../live-data.js';
import catalog from '../catalog.js';

const data=fs.readFileSync(new URL('../windows.json',import.meta.url),'utf8');
const sources=JSON.parse(data);
const calls=sources.flatMap(x=>x.calls);
const batches=calls.filter(x=>x.id.startsWith('heu-') && x.id.includes('-27-b'));
test('The published application data matches the reviewed entries',()=>{
  assert.deepEqual(JSON.parse(fs.readFileSync(new URL('../docs/windows.json',import.meta.url))),sources);
  assert.ok(live.windows(sources));
  for(const s of sources.filter(s=>s.attachment)){
    assert.equal(new URL(s.attachment,s.url).origin,new URL(s.url).origin);
    assert.match(s.attachmentHash,/^[0-9a-f]{64}$/);
  }
});
test('HEU degree admission batches do not overlap within a level or inherit another level’s cutoff',()=>{
  assert.equal(batches.length,9);
  for(const [day,count] of [['2026-10-31',0],['2026-11-01',2],['2027-01-16',2],['2027-04-30',2],['2027-05-01',1],['2027-05-16',1],['2027-06-15',1],['2027-06-16',0]]){
    const open=batches.filter(x=>catalog.status({...x,reviewed:true,checked:day},day)==='Open');
    assert.equal(open.length,count,day);
    assert.equal(new Set(open.map(x=>x.id.split('-')[1])).size,count);
    if(count===1)assert.match(open[0].id,/^heu-ug-/);
  }
});
test('YUFE provincial score supplement is separate from submission. Graduate cutoff is Beijing midnight',()=>{
  const provincial=calls.find(x=>x.id==='yufe-provincial-27');
  assert.equal(provincial.date,'2027-01-06');
  assert.equal(provincial.deadlineAt,undefined);
  const graduate=calls.find(x=>x.id==='yufe-graduate-27');
  const status=t=>catalog.status(graduate,'2027-02-20',Date.parse(t));
  assert.equal(status('2027-02-20T15:59:59Z'),'Open');
  assert.equal(status('2027-02-20T16:00:00Z'),'Closed');
});