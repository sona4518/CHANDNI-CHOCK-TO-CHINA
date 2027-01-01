import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mergeProfiles} from "../faculty-directories.mjs";
const get=file=>JSON.parse(readFileSync(file,"utf8"));
const records=get("faculty-checks.json"),intakes=get("intake-watch.json").rows;
const domain=link=>new URL(link).hostname.split(".").slice(-3).join(".");
test("Additional doctoral roles use separate institutions and retain a name check",()=>{
 for(const [title,primary,second] of [["赵瑜佩","zju.edu.cn","gduf.edu.cn"],["邵鹏","sjtu.edu.cn","shnu.edu.cn"],["何威","bnu.edu.cn","cuc.edu.cn"]]){
  const rows=records.filter(x=>x.title===title&&domain(x.url)===primary);
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.match(row.info,/Doctoral supervisor/);
  assert.match(row.info,/Confirm current intake/);
  const ref=row.links.find(l=>l.label==="External role evidence");
  assert.equal(domain(ref.url),second);
  assert(intakes.some(x=>x.url===row.url&&x.names.includes(title)));
 }
});
test("Earlier supervision records also point to the retirement register",()=>{
 for(const title of ["石义彬","冉华"]){
  const entry=mergeProfiles(records,[]).find(x=>x.title===title&&domain(x.url)==="whu.edu.cn");
  assert.match(entry.info,/Historical role only/);
  assert(entry.links.some(l=>l.label==="Retired staff directory"&&l.url==="https://journal.whu.edu.cn/intro/retired"));
  assert(entry.links.some(l=>l.label==="External role evidence"));
 }
});
