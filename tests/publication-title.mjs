import test from "node:test";
import assert from "node:assert/strict";
import { publicationTitle, retainByline } from "../publication-title.mjs";

test("Crossref and supplemental titles use human-readable punctuation", () => {
  for (const [raw, expected] of [
    ["News &amp;#8212; Who&amp;rsquo;s there?", "News — Who’s there?"],
    ["&lt;i&gt;WeChat&lt;/i&gt; &amp; Weibo&#x2013;2025", "WeChat & Weibo–2025"],
    ["中文&#65288;2026&#65289;", "中文（2026）"],
    ["Social<br />media &amp;lt;br/&amp;gt; ethics", "Social media ethics"],
    ["A &lt;Novel Title&gt;", "A &lt;Novel Title&gt;"],
    ["A & B: 2 < 5", "A & B: 2 < 5"],
    ["&lt;script&gt;&#x202e;&#0;&#9999999;", "&lt;script&gt;&#x202e;&#0;&#9999999;"],
    ["Law&lt;br&gt;&#8212;Based", "Law—Based"],
    [null, ""]
  ]) {
    assert.equal(publicationTitle(raw), expected);
    assert.equal(publicationTitle(expected), expected);
  }
});

test("A shortened byline cannot silently drop a verified contributor", () => {
  const old = { title:"A title", url:"https://doi.org/10.1234/example",
    authors:["A","B","C"], metadataReview:{scope:"Title and byline"} };
  const next = {title:old.title,url:old.url,authors:["A","C"],issue:"4"};
  const merged = retainByline(old,next);
  assert.deepEqual(merged.authors,old.authors);
  assert.equal(merged.issue,"4");
  assert.deepEqual(next.authors,["A","C"]);
  for(const change of [{url:"other"},{title:"Revised"},{authors:["C","A"]},
      {authors:["A","B","C","D"]},{authors:["A","X"]}]) {
    const revised = {...next,...change};
    assert.equal(retainByline(old,revised),revised);
  }
  assert.equal(retainByline({...old,metadataReview:{scope:"Title"}},next),next);
});
