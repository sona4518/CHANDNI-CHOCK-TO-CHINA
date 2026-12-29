import {test} from "node:test";
import assert from "node:assert/strict";
import {Readable} from "node:stream";
import {applyWatch,mergeNotices,readWatch} from "../notice-index.mjs";
const csv="Record ID,OriginalPaperDOI,RetractionNature,RetractionDate,RetractionDOI,Title\n"+
"21,10.1000/A,Retraction,3/2/2025 0:00,10.1001/B,\"Two, words\"\n"+
"22,10.1002/C,Correction,2/30/2020,10.1000/A,Unrelated\n";
const ids=["10.1000/a","10.1000/x"];
test("only original DOI matches, including quoted titles spanning chunks",async()=>{
 const found=await readWatch(Readable.from([csv.slice(0,123),csv.slice(123)]),new Set(ids),2);
 assert.equal(found.rows,2);assert.equal(found.notices.size,1);
 const papers={};const summary=applyWatch(papers,ids,found,"2026-10-01");
 assert.equal(summary.hits,1);const item=papers[ids[0]];
 assert.equal(item.notes[0].date,"2025-03-02");assert.equal(item.notes[0].doi,"10.1001/b");
 assert.equal(item.notes[0].type,"retraction");assert.equal(item.checked,undefined);
 applyWatch(papers,ids,{notices:new Map(),rows:33},"2026-11-03");
 assert(item.archiveReview);assert.equal(item.notes.length,1);
});
test("a semicolon-rich first CSV record cannot change the delimiter",async()=>{
 const tagged=csv.replace("Two, words","One;two;three;four;five;more;fields;still;one");
 const result=await readWatch(Readable.from([tagged.slice(0,tagged.indexOf("one\"")+4)+"\n",tagged.slice(tagged.indexOf("22,"))]),new Set(ids),2);
 assert.equal(result.rows,2);
});
test("incomplete or malformed archives cannot establish a clean check",async()=>{
 for(const data of [csv,"bad,head\n1,2\n",""])await assert.rejects(readWatch(Readable.from([data]),new Set(ids)));
});
test("deduplicate the same update, keep different notices on the same day",()=>{
 const base={type:"correction",doi:"10.1111/a",date:"2025-01-01",source:"Crossref",firstSeen:"2026-01-01"};
 const next=mergeNotices([base],[{...base,source:"Retraction Watch"},{...base,doi:"10.1111/b"}],"2026-03-01");
 assert.equal(next.length,2);assert.equal(next[0].firstSeen,base.firstSeen);assert.equal(next[0].also,"Crossref");
});