import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {reviewedAttachment} from "../attachment-review.mjs";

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