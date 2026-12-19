import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isbn,
  coalesce,
  extractDate,
  parseIndex,
  crossBook,
  useful,
} from "./discovery.mjs";
test("English and Han notices preserve original date and drop results, awards and foreign links", () => {
  const yr = new Date().getFullYear();
  const feed = parseIndex(
    "<li>" +
      yr +
      '年1月02日<a href="/ok">中国政府奖学金申请指南</a></li><a href="/bad">中国政府奖学金录取名单</a><a href="https://etc.test">Chinese Scholarship Notice</a><a href="/winner">Scholarship Awardees</a><a href="/p">Scholarships</a>',
    "https://x.edu.cn/",
    "Test",
  );
  assert.deepEqual(
    feed.items.map((x) => x.url),
    ["https://x.edu.cn/ok"],
  );
  assert.equal(feed.items[0].posted, yr + "-01-02");
  assert.equal(extractDate("2025年2月29日"), null);
});
test("Book identifiers and dates retain precision", () => {
  assert.equal(isbn("978-7-5657-4068-8"), "9787565740688");
  assert.equal(isbn("978-7-5657-4068-9"), "");
  const b = crossBook({
    title: ["Chinese social media"],
    DOI: "10.3/test",
    type: "edited-book",
    published: { "date-parts": [[2025, 8]] },
    ISBN: ["9787565740688"],
    editor: [{ family: "Wang" }],
  });
  assert.equal(b.date, "2025-08");
  assert.equal(b.editors[0], "Wang");
  const res = coalesce([
    { ...b, seen: "2025-09-01" },
    { ...b, seen: "2025-08-01" },
  ]);
  assert.equal(res.length, 1);
  assert.equal(res[0].seen, "2025-08-01");
  assert.equal(useful("Wireless communication networks in China"), false);
  assert.equal(useful("数字媒体与新闻传播"), true);
});
