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
  assert.ok(rows.length>=75);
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
