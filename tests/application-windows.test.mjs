import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Catalog from '../catalog.js';

test('Publication bands use calendar months, clamp month ends and exclude impossible dates',()=>{
 const age=d=>Catalog.age(d,'2024-08-31');
 for(const [day,band] of [['2024-08-31','1'],['2024-07-31','1'],['2024-07-30','3'],['2024-05-31','3'],['2024-05-30','6'],['2024-02-29','6'],['2024-02-28','older'],['2024-09-01','unknown'],['2024-02-30','unknown'],['','unknown']])assert.equal(age(day),band);
});
test('Review state, campus date and exact closing hour',()=>{
 const call={reviewed:true,start:'2026-12-26',date:'2026-12-31',checked:'2026-12-26',deadlineAt:'2026-12-31T17:00:00+08:00'};
 const when=Date.parse('2026-12-31T09:00:00Z');
 assert.equal(Catalog.status(call,'2026-12-25',when-1),'Upcoming');
 assert.equal(Catalog.status(call,'2026-12-31',when-1),'Open');
 assert.equal(Catalog.status(call,'2026-12-31',when),'Closed');
 for(const patch of [{changed:true},{checked:'2026-12-23'},{deadlineAt:'2026-12-31T17:00'},{deadlineAt:'bad'}])
   assert.equal(Catalog.status({...call,...patch},'2026-12-31',when-1),'Check dates');
});
test('Official windows have stable unique IDs and valid boundaries',()=>{
 const ids=new Set();
 for(const s of JSON.parse(fs.readFileSync('windows.json'))){
   assert.match(s.url,/^https:\/\/[^/]+\.(?:edu|ac)\.cn\//);
   assert(Catalog.valid(s.checked));
   assert(!s.posted||Catalog.valid(s.posted));
   for(const x of s.calls){
     assert(!ids.has(x.id));ids.add(x.id);
     assert(Catalog.valid(x.date));
     assert(!x.start||Catalog.valid(x.start)&&x.start<=x.date);
     if(x.id==="yufe-graduate-27"){
       // The guide gives 20 February 24:00 Beijing time. ISO uses next-day midnight.
       assert.equal(x.date,"2027-02-20");
       assert.equal(x.deadlineAt,"2027-02-21T00:00:00+08:00");
       const boundary=Date.parse("2027-02-20T16:00:00Z");
       assert.equal(Catalog.status(x,x.date,boundary-1),"Open");
       assert.equal(Catalog.status(x,"2027-02-21",boundary),"Closed");
     }else if(x.deadlineAt)assert.equal(x.date,x.deadlineAt.slice(0,10));
   }
 }
 assert(ids.size>=28);
 assert(ids.has('yufe-graduate-27'));
});
test("live windows need a successful matched check from the last 48 hours",()=>{
 const time=Date.parse("2026-12-29T18:00:00.000Z"),when=new Date(time).toISOString();
 const call={url:"https://study.test.edu.cn/call",reviewed:true,sourceRecord:true,checked:"2026-12-30",reviewedOn:"2026-12-20",start:"2026-12-22",date:"2027-02-01",sourceHash:"f".repeat(64),confirmedAt:when,attemptedAt:when};
 assert.equal(Catalog.status(call,"2026-12-30",time),"Open");
 assert.equal(Catalog.status(call,"2027-01-01",time+48*3600000),"Check dates");
 for(const patch of [{confirmedAt:""},{issue:"timeout"},{checked:"2026-12-29"},{sourceHash:""},{attemptedAt:"2026-12-29T18:01:00Z"},{conflict:true}])
   assert.equal(Catalog.status({...call,...patch},"2026-12-30",time),"Check dates");
});
