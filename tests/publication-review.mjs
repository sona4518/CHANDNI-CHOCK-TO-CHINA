import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewedArticle,onlineDate} from "../publication-review.mjs";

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