import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {mergeProfiles} from "../faculty-directories.mjs";
test("Faculty evidence stays linked after a directory refresh",()=>{
  const records=JSON.parse(fs.readFileSync("faculty-checks.json"));
  const updated=mergeProfiles(records,[]);
  const selected=updated.filter(x=>x.url.startsWith("https://jcp.scu.edu.cn/info/") || x.url.startsWith("https://journal.whu.edu.cn/intro/faculty/") ||
    ["https://chm.ahnu.edu.cn/info/1072/11034.htm","https://jcp.scu.edu.cn/info/1051/1061.htm"].includes(x.url));
  assert.ok(selected.length>=65);
  assert.equal(new Set(selected.map(x=>x.url)).size,selected.length);
  assert.ok(selected.filter(x=>x.info.includes("corroborated by another institution")).length>=19);
  for(const row of selected){
    assert.match(row.info,/Confirm current intake/);
    assert.ok(row.links.some(x=>new URL(x.url).hostname===new URL(row.url).hostname));
    if(row.info.includes("corroborated by another institution")){
      const domain=url=>new URL(url).hostname.split(".").slice(-3).join(".");
      assert.ok(row.links.some(x=>x.label==="External role evidence"&&domain(x.url)!==domain(row.url)));
    }
  }
});
test("A refresh retains a matching external role without transferring it to another person or degree",()=>{
  const all=JSON.parse(fs.readFileSync("faculty-checks.json"));
  const has=x=>x.links.some(l=>l.label==="External role evidence");
  const rows=all.filter(has);
  assert.ok(rows.length>=80);
  for(const row of rows){
    const old=row.listings?.find(has)||row;
    const fresh={...old,links:old.links.filter(l=>l.label!=="External role evidence"),info:old.info.split(" · ")[0]+" · Confirm current intake."};
    const [merged]=mergeProfiles([row],[fresh]);
    assert.ok(has(merged));
    assert.equal(merged.links.filter(l=>l.label==="External role evidence").length,1);
    for(const change of [{title:"Other"},{org:"Other"},{info:"Other degree"}])
      assert.ok(!has(mergeProfiles([old],[{...fresh,...change}])[0]));
  }
});

test("Directory refresh preserves limitations on historical evidence",()=>{
 const note="Retired. Doctoral role only.";
 const fresh={title:"Person",org:"Example University",info:"Doctoral supervisor · Check intake.",url:"https://example.edu/person",links:[]};
 const old={...fresh,links:[{label:"External role evidence",url:"https://other.edu/event",note}]};
 const [once]=mergeProfiles([old],[fresh]);
 const [twice]=mergeProfiles([once],[fresh]);
 assert.ok(twice.info.includes(note));
 assert.equal(once.info,twice.info);
 assert.equal(mergeProfiles([twice],[{...fresh,title:"Replacement"}])[0].info,fresh.info);
});

test("Intake caution appears once when the external reference also carries it",()=>{
  const fresh={title:"One",org:"University",info:"Doctoral supervisor · Confirm current intake with the department.",url:"https://example.edu/one",links:[]};
  const note="Role documented in 2022. Confirm current intake.";
  const existing={...fresh,links:[{label:"External role evidence",url:"https://other.edu/event",note}]};
  const [profile]=mergeProfiles([existing],[fresh]);
  assert.equal(profile.info,"Doctoral supervisor · Role documented in 2022. · Confirm current intake with the department.");
  assert.equal(profile.links[0].note,note);
  assert.deepEqual(mergeProfiles([profile],[fresh]),[profile]);
});

test("Published author biographies stay on the original role without becoming independent confirmations",()=>{
 const base={title:"Test author",org:"Journalism",info:"Doctoral supervisor · Confirm current intake.",url:"https://xmtxy.xjtu.edu.cn/one"};
 const profile={listings:[
   {...base,links:[{label:"Published author biography",url:"https://example.org/paper"}]},
   {...base,info:"Master’s supervisor · Confirm current intake.",url:"https://xmtxy.xjtu.edu.cn/two",links:[]}
 ]};
 const source=profile.listings.find(x=>x.info.startsWith("Doctoral supervisor"));
 const incoming={...source,links:source.links.filter(l=>l.label==="School directory")};
 const merged=mergeProfiles([profile],[incoming])[0];
 assert.equal(merged.links.filter(l=>l.label==="Published author biography").length,1);
 assert.ok(!merged.links.some(l=>l.label==="External role evidence"));
 assert.ok(!mergeProfiles([profile],[{...incoming,title:"Another person"}]).some(r=>r.links.some(l=>l.label==="Published author biography")));
});

test("CUC graduate office defence rows stay distinct from independent role evidence",()=>{
 const raw=JSON.parse(fs.readFileSync("faculty-checks.json"));
 const refs=r=>r.links.filter(l=>l.label==="Doctoral defence record");
 const selected=raw.filter(r=>refs(r).length);
 assert.ok(selected.length>=4);
 for(const r of selected){
  assert.ok(refs(r).every(l=>new URL(l.url).hostname==="gs.cuc.edu.cn"&&/^20\d\d · rows? [\d, ]+$/.test(l.note)));
  const fresh={...r,links:r.links.filter(l=>l.label!=="Doctoral defence record")};
  assert.deepEqual(refs(mergeProfiles([r],[fresh])[0]),refs(r));
  for(const delta of [{title:"Another person"},{org:"Other school"},{info:"Other role"}])
    assert.equal(refs(mergeProfiles([r],[{...fresh,...delta}])[0]).length,0);
 }
});
