import {test} from 'node:test';
import assert from 'node:assert/strict';
import trust from '../trust.js';

const refs=[{id:"p",doi:"https://doi.org/10.1234/One"},{id:"copy",doi:"10.1234/ONE"},{id:"q",doi:"10.2345/two"},{id:"none"}];
const edit={type:"correction",source:"Crossref",doi:"10.1234/edit",date:"2026-03-01"};
const warning={type:"retraction",source:"Retraction Watch",record:"74",date:"2026-01-01"};
test("Paper alerts group by DOI and notice, with pending checks separate from warnings",()=>{
 const lookup=id=>id==="10.1234/one"?{checked:"2026-07-20",notes:[edit,{...edit,source:"Another service"}]}:{failed:true,notes:[warning]};
 const result=trust.paperInbox(refs,lookup);
 assert.deepEqual([result.total,result.missing,result.unconfirmed,result.unread],[3,1,1,2]);
 assert.equal(result.items[0].n.type,"retraction");
 const seen=result.items.map(n=>n.token);
 assert.equal(trust.paperInbox(refs,lookup,seen).unread,0);
 const more=trust.paperInbox(refs,id=>({...lookup(id),notes:[...lookup(id).notes,{...edit,doi:"10.1234/edit2"}]}),seen);
 assert.equal(more.unread,2);
 assert.equal(more.items[0].read,false);
 assert.equal(trust.paperInbox([],lookup).unread,0);
});
test("An unspecified hour is never converted to an invented instant",()=>{
 assert.equal(trust.routeTime({date:"2027-02-01"},"Asia/Shanghai"),null);
 assert.equal(trust.routeTime({deadlineAt:"2027-02-01T00:30"},"Asia/Shanghai"),null);
 const local=trust.routeTime({deadlineAt:"2027-02-01T00:30:00+08:00"},"Asia/Shanghai","Asia/Kolkata","en-US");
 assert.match(local.campus,/Feb 1/);assert.match(local.device,/Jan 31/);assert.match(local.device,/10:00/);
});
test("Route changes preserve evidence through unavailable checks and equivalent instants",()=>{
 const a={url:"https://example.edu.cn/notice",status:"Closed",end:"2027-02-01T00:30:00+08:00"};
 const later={...a,end:"2027-02-08T00:30:00+08:00",status:"Open"};
 assert.equal(trust.revision(a,{...later,warning:true}),"Recheck source");
 assert.equal(trust.revision({...a,status:"Check dates",confirmedStatus:"Closed",warning:true},later),"Reopened");
 assert.equal(trust.revision({...a,status:"Open"},later),"Extended");
 assert.equal(trust.revision(later,a),"Earlier deadline");
 assert.equal(trust.revision(a,{...a,end:"2027-01-31T16:30:00Z"}),"");
 assert.equal(trust.revision(a,{...later,url:a.url+"/other"}),"");
});
