import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import Trust from "../trust.js";

test("Slow frames are folded by screen and keep interaction timing separate",()=>{
 const rows=Trust.screens([{area:"tools",kind:"load",count:1,ms:9000},
 {area:"workspace",kind:"slow frame",count:3,ms:350},
 {area:"workspace",kind:"slow interaction",count:1,ms:172},
 {area:"research",kind:"stalled timer",count:1,ms:2100}]);
 assert.deepEqual(rows.map(x=>[x.area,x.total,x.worst,x.peakInput]),[["research",1,2100,0],["workspace",4,350,172]]);
});
test("Pressure needs three separate slow samples and can clear without animated frames",()=>{
 const gauge=Trust.loadGauge();
 for(const n of [0,15,30,480,1400])assert.equal(gauge(n,240),false);
 assert(gauge(2500,240));assert(gauge(3900));assert(!gauge(13000));
 assert(!gauge(19000,900));assert(!gauge(null));assert(!gauge(20500,240));
});
test("Source totals use exclusive classifications and valid last successes",()=>{
 const now=Date.parse("2026-12-31T08:00:00Z");
 const rows=[{last:"2026-12-31T07:30:00Z"},{last:"2026-12-27"},{last:"2030-01-01"},{problem:true},{result:"Partial",problem:true}].map(x=>({...x,group:"Source",schedule:"hourly"}));
 const summary=Trust.rating(rows,now);
 assert.deepEqual(summary.bands,{current:1,overdue:1,partial:1,unknown:1,failed:1});
 assert.equal(summary.groups[0].last,rows[0].last);
});
test("A changed official notice reopens the comparison, reordering and rechecking do not",()=>{
 const a={id:"round",items:[{date:"2026-12-18",wording:"by"},{date:"2026-12-18",wording:"before"}]};
 const b=structuredClone(a);b.items.reverse();b.items[0].checked="2026-11-15";
 assert.equal(Trust.conflictKey(a),Trust.conflictKey(b));
 assert.match(Trust.differenceKind(a),/wording/);
 b.items[0].date="2026-12-19";
 assert.notEqual(Trust.conflictKey(a),Trust.conflictKey(b));
 assert.match(Trust.differenceKind(b),/Different dates/);
});
test("Institution, profile and name must match before programme evidence attaches",()=>{
 const window={};vm.runInNewContext(fs.readFileSync("intakes.js","utf8"),{window});
 const all=window.CCTCIntakes,programmes=window.CCTCProgrammeList;
 assert(programmes.length>=17);
 const profiles=JSON.parse(fs.readFileSync("faculty-checks.json"));
 for(const r of all){
   assert(programmes.some(x=>x.source===r.source&&x.names.includes(r.person)));
   const p=profiles.find(p=>p.url===r.profile&&p.title===r.person&&p.org===r.org);
   assert(p);assert(p.info.startsWith("Doctoral supervisor"));
   assert(!Trust.currentIntake(p,[r],r.checked)[0].aged);
   assert(Trust.currentIntake(p,[r],"2028-01-01")[0].aged);
   for(const f of ["title","org","url"])assert.equal(Trust.currentIntake({...p,[f]:"other"},[r],r.checked).length,0);
 }
 assert(all.length>=46);
});

test("Registry routing never drops DOIs from the archive or marks them checked",()=>{
 const ids=["a","b","c","d","e","f","g"];
 const current={registrar:"CNKI",registeredAt:"2026-12-22"};
 const data={a:current,b:{...current,registrar:"DataCite"},c:{...current,registrar:"Crossref"},
 d:{...current,registeredAt:"2026-12-01"},e:{...current,registeredAt:"bad"},f:{...current,registeredAt:"2027-01-06"}};
 assert.deepEqual(Trust.crossrefQueue(ids,data,"2026-12-31"),["c","d","e","f","g"]);
 assert.equal(ids.length,7);
 assert.equal(data.a.checked,undefined);
});
