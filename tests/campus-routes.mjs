import {test} from "node:test";
import assert from "node:assert/strict";
import {directPages} from "../campus-routes.mjs";
import fs from "node:fs";
test("Only the recorded institution can add its verified campus paths",()=>{
 const sites=JSON.parse(fs.readFileSync('institutions.json'));
 assert.equal(directPages("https://gjxy.dgut.edu.cn/index.htm")[0].pathname,"/info/1252/3822.htm");
 assert.equal(directPages("https://sie.cuz.edu.cn/rxsq/sqzn/bks.htm")[0].pathname,"/info/1096/5461.htm");
 assert.equal(directPages("https://www.asnc.edu.cn/")[0].href,"https://gjjl.asnc.edu.cn/lxas/zsxx/index.htm");
 assert.equal(directPages("https://english.bucea.edu.cn/")[0].pathname,"/Admission/Undergraduate/index.htm");
 const pages=sites.flatMap(s=>directPages(s.url));
 assert.equal(pages.length,14);
 assert.equal(new Set(pages.map(p=>p.href)).size,14);
 assert.equal(directPages("https://www.bnbu.edu.cn/en/").length,2);
 assert.deepEqual(directPages("https://www.bnbu.edu.cn.other.com/en/"),[]);
 assert.deepEqual(directPages("https://www.sxnu.edu.cn/").map(x=>x.hostname),["gjjyxy.sxnu.edu.cn"]);
});
