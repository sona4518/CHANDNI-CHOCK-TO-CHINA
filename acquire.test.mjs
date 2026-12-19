import test from "node:test";
import assert from "node:assert/strict";
import { unique, doi, budget, safeMessage, get } from "./acquire.mjs";
test("deduplicate DOI forms without merging editions", () => {
  let x = { url: "https://doi.org/10.1234/test", title: "Study" };
  assert.equal(
    unique([
      x,
      { ...x, url: "https://DX.doi.org/10.1234/TEST" },
      { ...x, url: "https://example.com/book" },
    ]).length,
    2,
  );
  assert.equal(doi("oops"), "");
});
test("reject unknown or exhausted budget", () => {
  assert.equal(budget({}), 0);
  assert.equal(budget({ daily_budget_usd: 1, daily_remaining_usd: 0.01 }), 0);
  assert.equal(budget({ daily_budget_usd: 1, daily_remaining_usd: 1 }), 0.98);
});
test("retry transient errors only", async () => {
  let n = 0;
  let result = await get("test", {
    wait: async () => {},
    fetcher: async () => new Response(null, { status: n++ ? 200 : 503 }),
  });
  assert.ok(result.ok);
  await assert.rejects(
    get("test", { fetcher: async () => new Response(null, { status: 403 }) }),
    /403/,
  );
  assert.equal(safeMessage(new Error("secret")), "Request failed");
});
