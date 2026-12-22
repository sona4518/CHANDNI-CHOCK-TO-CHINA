import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise, journalSummary, validate } from "../check-research-refresh.mjs";

test("Empty results are separate from inaccessible sources", () => {
  assert.deepEqual(summarise([{ state: "No match" }, { issue: "No matching metadata" },
    { state: "Matched" }, { issue: "Timeout" }, { state: "HTTP 403" }]),
    { total: 5, failed: 2 });
  assert.deepEqual(journalSummary([{ status: "No records returned" },
    { status: "Retry · 429" }, { status: "Review ISSN · mismatch" },
    { status: "Crossref · 10 records checked" }, { status: "OpenAlex · 1 records checked" },
    { status: "Crossref · topic search" }]),
    { checked: 5, retry: 1, review: 1, empty: 1, matched: 2 });
});

test("A failed collection is detected before the publication step", () => {
  const good = { checks: [{ state: "Matched" }, { issue: "Timeout" }] };
  const failed = { checks: [{ issue: "Unavailable" }] };
  const research = { articles: [{}], journals: [{ status: "No records returned" }], archive: good };
  const run = (d, f, r) => validate(d, f, r, () => {});
  assert.doesNotThrow(() => run(good, good, research));
  assert.throws(() => run({}, good, research), /Missing source checks/);
  assert.throws(() => run(failed, good, research), /Discovery/);
  assert.throws(() => run(good, failed, research), /Field/);
  assert.throws(() => run(good, good, { ...research, archive: failed }), /Archive/);
  assert.throws(() => run(good, good, { ...research, articles: [] }), /journals/);
  assert.throws(() => run(good, good, { ...research, journals: [{ status: "Retry · 429" }] }), /journals/);
});
