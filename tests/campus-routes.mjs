import {test} from "node:test";
import assert from "node:assert/strict";
import {directPages} from "../campus-routes.mjs";
import fs from "node:fs";
test("Only the recorded institution can add its verified campus paths",()=>{
 const sites=JSON.parse(fs.readFileSync('institutions.json'));
 const pages=sites.flatMap(s=>directPages(s.url));
 assert.equal(pages.length,10);
 assert.equal(new Set(pages.map(p=>p.href)).size,10);
 assert.equal(directPages("https://www.bnbu.edu.cn/en/").length,2);
 assert.deepEqual(directPages("https://www.bnbu.edu.cn.other.com/en/"),[]);
 assert.deepEqual(directPages("https://www.sxnu.edu.cn/").map(x=>x.hostname),["gjjyxy.sxnu.edu.cn"]);
});
