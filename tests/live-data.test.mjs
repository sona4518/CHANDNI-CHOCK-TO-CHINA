import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Live from '../live-data.js';
import Catalog from '../catalog.js';
const read=k=>JSON.parse(fs.readFileSync(new URL('../'+k+'.json',import.meta.url)));
const calls=read('windows'),news=read('updates'),now=Math.max(Live.time("windows",calls),Live.time("updates",news));
test('Rejects corrupt and rolled back source data even if another university is newer',()=>{
  assert(Live.windows(calls,now));
  assert(Live.updates(news,now));
  const bad=structuredClone(calls);
  bad[1].calls[0].id=bad[0].calls[0].id;
  assert(!Live.windows(bad,now));
  const reversed=structuredClone(calls);
  reversed[0].attemptedAt='2020-01-01T00:00:00Z';
  reversed[1].attemptedAt=new Date(now+1).toISOString();
  assert(Live.older("windows",reversed,calls));
  const old=structuredClone(news);
  old.checks[Object.keys(old.checks)[0]]='2020-01-01';
  assert(Live.older("updates",old,news));
  assert(!Live.updates({items:[],checks:{}},now));
});
test('A connection failure never means closed. Changed or stale evidence needs review',()=>{
 const call={reviewed:true,checked:'2026-12-23',date:'2027-01-01',unavailable:'2026-12-24'};
 assert.equal(Catalog.status(call,'2026-12-24'),'Open');
 assert.match(Live.explain(call,'2026-12-24'),/failed/);
 assert.equal(Catalog.status(call,'2026-12-25'),'Check dates');
 assert.equal(Catalog.status({...call,changed:true},'2026-12-24'),'Check dates');
 assert.equal(Catalog.status(call,'2027-01-02'),'Closed');
});
test('Citations distinguish dates and failures',()=>{
 const c={title:'Notice',url:'https://example.edu.cn/a',date:'2027-02-05',posted:'2026-01-02',checked:'2026-02-10',unavailable:true};
 assert.match(Live.citation(c),/Published 2026-01-02.*2027-02-05.*2026-02-10.*failed.*https:/);
});
test('Editorial notes are tied to a source and edition, never a host alone',()=>{
 for(const row of Live.reviews){
   assert.equal(Live.review({url:row.url,title:row.match}),row);
   assert.equal(Live.review({url:row.url,title:'New programme'}),undefined);
 }
});
