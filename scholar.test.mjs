import test from "node:test";
import assert from "node:assert/strict";
import { classify, duplicate, cite, exportRefs, doi } from "./scholar.ts";
const a = {
  authors: ["Lin Xu"],
  date: "2026-01-02",
  title: "中国，新闻",
  doi: "10.1/a",
  url: "https://doi.org/10.1/a",
};
test("Chinese aliases, DOI and names", () => {
  assert.equal(doi("https://doi.org/10.1/A"), a.doi);
  assert(
    duplicate({ ...a, title: "中国 新闻", doi: "", url: "" }).some((k) =>
      duplicate(a).includes(k),
    ),
  );
});
test("multi-label and relevance", () => {
  for (const s of [
    "AI-generated political misinformation on Douyin",
    "抖音政治虚假信息与人工智能",
  ])
    assert.deepEqual(classify(s, "").tags, [2, 3, 6, 16]);
  assert.equal(classify("Chinatown in Toronto", "").relevance, 0);
});
test("citations and exports", () => {
  assert.match(cite(a, "News", "APA 7"), /Xu, L/);
  for (const fmt of ["bib", "ris", "csv"])
    assert(exportRefs([a], () => "News", fmt).includes(a.title));
});

import { xml } from "./adapters.mjs";
import { norm } from "./scholar.ts";
test("Traditional and Simplified indexing", () =>
  assert.equal(norm("國際新聞界"), norm("国际新闻界")));
test("atom records", () =>
  assert.equal(
    xml(
      '<feed><entry><title>新闻传播</title><link href="https://example.org"/><updated>2025-10-01</updated></entry></feed>',
    )[0].title,
    "新闻传播",
  ));
