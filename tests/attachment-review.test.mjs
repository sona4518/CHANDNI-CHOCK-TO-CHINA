import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {load} from "cheerio";
import {embeddedBrochure, reviewedAttachment} from "../attachment-review.mjs";

test("An identical notice title cannot authenticate replacement PDF bytes",()=>{
  const data=JSON.parse(fs.readFileSync("updates16.json"));
  for(const path of ["Notice/9d48aab44dce401783c4971ff2ec64b1.htm","scholarship_pages/74616.htm"]){
    const url="https://sie.cust.edu.cn/"+path;
    const x=data.dossiers[url];
    if(!x)continue; // Archives may rotate the original edition out of the feed.
    const entry={url,...JSON.parse(x.edition)[1]};
    const pdf=x.values.Evidence||"https://sie.cust.edu.cn/other.pdf";
    assert.equal(reviewedAttachment(entry,pdf,Buffer.from("%PDF-replaced")),null);
    assert.equal(reviewedAttachment({...entry,url:"https://other.edu.cn/"+path},pdf,Buffer.alloc(0)),null);
    assert.equal(reviewedAttachment(entry,pdf+"?replacement",Buffer.alloc(0)),null);
  }
});
test("A viewer can only supply the reviewed JXNU brochure for that intake", () => {
  const url = "https://laihua.jxnu.edu.cn/2026/1123/c5944a299821/page.htm";
  const notice = {url, title:"江西师范大学2027-2028学年中国政府奖学金“高水平研究生”项目招生简章", org:"江西师范大学", type:"Funding"};
  const file = "/_upload/article/files/f1/6b/39c0349d4cbbbde651d2642d9fd4/f26d1463-96ca-473e-b56d-9924e6da9913.pdf";
  const viewer = path => load('<div class="wp_articlecontent"><div pdfsrc="'+path+'"></div></div>');
  const expected = new URL(file, url).href;
  assert.equal(embeddedBrochure(notice,viewer(file)),expected);
  for (const path of ["//example.org"+file,file+"?revision=2","/other.pdf"]) {
    assert.equal(embeddedBrochure(notice,viewer(path)),undefined);
  }
  assert.equal(embeddedBrochure({...notice,title:"Different cycle"},viewer(file)),undefined);
  assert.equal(reviewedAttachment(notice,expected,Buffer.from("%PDF-changed")),null);
});
