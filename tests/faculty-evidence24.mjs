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