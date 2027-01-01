import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewedArticle,onlineDate,reviewedCjjc,correctPublisherDate} from "../publication-review.mjs";

test("Publisher book reviews do not become research articles on a later sync",()=>{
  assert.equal(reviewedArticle("10.1080/1547402X.2022.2126066"),false);
  assert.equal(reviewedArticle("10.1080/1547402x.2021.1990534"),false);
  assert.equal(reviewedArticle("10.1080/1547402x.2020.1831175"),true);
  assert.equal(reviewedArticle(""),true);
});
test("Only matching DOI records with incomplete dates use a reviewed online day",()=>{
  assert.equal(onlineDate("10.1086/686697",[2016,7]),"2016-07-11");
  assert.equal(onlineDate("10.1086/686697",[2016,7,19]),"2016-07-19");
  assert.equal(onlineDate("10.1207/S15326926CLP0503_2",[2000,7]),"2010-06-08");
  assert.equal(onlineDate("10.1080/03637751.2010.499367",[2010,9]),"2010-09-22");
  assert.equal(onlineDate("10.1080/03637751.2011.646490",[2012,3]),"2012-01-23");
  assert.equal(onlineDate("10.1080/03637751.2011.646490",[2012,2,3]),"2012-02-03");
  assert.equal(onlineDate("10.1080/another",[2020,12,5]),"2020-12-05");
});

test("The reviewed publisher day replaces only an identified January placeholder",()=>{
  assert.equal(reviewedCjjc.length,6);
  assert.equal(new Set(reviewedCjjc.map(x=>x.url)).size,6);
  for (const item of reviewedCjjc) {
    const expected = item.volume === "47" ? "2025-01-23" : "2026-01-23";
    assert.equal(item.date, expected);
    const old={...item,id:"saved",added:"kept",url:item.url.replace(/\/\d+$/,""),date:item.date.slice(0,4)+"-01-01",pages:item.pages.replace("-","–")};
    const updated=correctPublisherDate(old);
    assert.equal(updated.url,item.url);
    assert.equal(updated.date,expected);
    assert.equal(updated.id,old.id);
    assert.equal(updated.added,old.added);
    assert.deepEqual(correctPublisherDate(updated),updated);
    for (const change of [{date:"2025-01-12"},{title:"Different article"},{url:"https://example.org/"},{journal:"1234-5678"},{pages:"12-45"},{issue:"4"},{source:"Crossref"},{doi:"10.1000/test"}]) {
      const other={...old,...change};
      assert.equal(correctPublisherDate(other),other);
    }
  }
});
