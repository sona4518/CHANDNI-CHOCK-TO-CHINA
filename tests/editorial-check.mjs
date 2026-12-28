import {test} from "node:test";
import assert from "node:assert/strict";
import {audit} from "../editorial-check.mjs";
const a={title:"New media",url:"https://doi.org/10.1234/test",isbn:["9780197675489","978-0-197-67469-7"]};
test("A matching record across catalogues is a single comparison group",()=>{
 const result=audit({research:{articles:[a]},shelf:{books:[{...a,title:"NEW – MEDIA",doi:"10.1234/TEST"}]}});
 assert.equal(result.summary.groups,1);
 assert.equal(result.summary.rows,2);
 assert.deepEqual(result.review,[]);
});
test("Preserve both conflicting titles and flag invalid identifiers",()=>{
 const b={...a,title:"Another title",isbn:"9780197675480"};
 const result=audit({shelf:{books:[a,b]}});
 assert.equal(result.summary.titleGroupsToReview,1);
 assert.equal(result.review.length,2);
 assert.match(result.review[1].flags,/ISBN/);
 assert.equal(b.title,"Another title");
 assert.equal(result.review[1].row,2);
});
test("A DOI mismatch or unusable link requires review",()=>{
 const result=audit({field:{books:[{...a,doi:"10.1234/other"},{...a,url:"javascript:test"}]}});
 assert.match(result.review[0].flags,/disagree/);
 assert.match(result.review[1].flags,/source URL/);
});