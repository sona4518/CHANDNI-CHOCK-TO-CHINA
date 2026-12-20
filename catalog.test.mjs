import test from "node:test";
import assert from "node:assert/strict";
import Catalog from "./catalog.js";
import editions from "./editions.js";
import fs from "node:fs";
test("Group equivalent calls but keep distinct rounds and conflicting deadlines",()=>{
 const x={title:"Media Studies Scholarship 2027",date:"2027-01-10",org:"UCAS",url:"https://a.edu"};
 const y={...x,title:"Applications open · Media Studies Scholarship, 2027!",url:"https://b.edu"};
 const rows=Catalog.unique([x,y,{...x,round:2},{...x,date:"2027-01-12"},{...x,org:"Fudan"}]);
 assert.equal(Catalog.unique([x,{...y,campus:"West"}]).length,2);
 assert.equal(rows.length,4);assert.deepEqual(rows[0].alternates,[y.url]);
});
test("Only a real application date can close an opportunity",()=>{
 const day="2026-12-21";
 assert.equal(Catalog.status({deadlineAt:"2001-12-21T16:00:00+08:00"},day),"Closed");
 assert.equal(Catalog.status({deadlineAt:"2099-12-21T16:00:00+08:00"},day),"Open");
 assert.equal(Catalog.status({date:day},day),"Open");
 assert.equal(Catalog.status({date:"2026-02-30"},day),"Programme guides");
 const posted={date:"2025-01-01",posted:"2025-01-01",candidate:"2025-01-01",url:"https://a.edu"};
 assert.equal(Catalog.status(editions.opportunity(posted),day),"Source notices");
 assert.equal(Catalog.status(editions.opportunity({...posted,deadline:"2026-12-20"}),day),"Closed");
});
test("Filter intersections and theme taxonomy",()=>{
 const x={title:"全额奖学金 · 博士",org:"大学",date:"2027-02-10"};
 const a={term:"奖学金",org:"大学",degree:"PhD",award:"Full funding",by:"2027-02-10"};
 assert(Catalog.filter(x,a));assert(!Catalog.filter(x,{...a,by:"2027-02-09"}));
 const topics=fs.readFileSync("scholar.ts","utf8").split("export const topics = ")[1].split(";")[0];
 assert.deepEqual(Catalog.topics,JSON.parse(topics.replace(/,\s*\]/,"]")));
});