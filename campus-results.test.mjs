import { test } from "node:test";
import assert from "node:assert/strict";
import { completedSites, combineAttempts as combine } from "./campus-results.mjs";
const a = {
  date: "2026-12-01",
  ror: "a",
  read: 1,
  readPages: ["index"],
  failedPages: ["admissions"],
  sectionFailure: "timeout",
  notices: [{ url: "award", last: "2026-12-01", seen: "2026-11-30" }],
};
const b = {
  ...a,
  read: 0,
  readPages: [],
  failedPages: ["index"],
  state: "Partial",
  notices: [],
};
test("zero readable pages never reported as partial", () => {
  const x = combine(undefined, b);
  assert.equal(x.state, "timeout");
  assert.equal(x.read, 0);
});
test("same-day successes cover retry failures, retain source history", () => {
  const x = combine(a, b);
  assert.equal(x.state, "Partial");
  assert.deepEqual(x.failedPages, ["admissions"]);
  const y = combine(x, { ...b, read: 1, readPages: ["admissions"] });
  assert.equal(y.read, 2);
  assert.equal(y.notices[0].seen, "2026-11-30");
  assert.equal(y.state, "Matched");
  assert.equal(y.history.length, 1);
  assert.deepEqual(combine(y, y), y);
});
test("never borrow yesterday or another university", () => {
  assert.equal(combine(a, { ...b, date: "2026-12-02" }).read, 0);
  assert.equal(combine(a, { ...b, ror: "b" }).read, 0);
});
test("legacy incomplete reads stay conservative", () => {
  const old = {
    ...a,
    read: 3,
    readPages: undefined,
    failedPages: undefined,
    state: "Partial",
  };
  const result = combine(combine(old, a), {
    ...b,
    read: 1,
    readPages: ["admissions"],
  });
  assert.equal(result.read, 3);
  assert.equal(result.state, "Partial");
});

test("Resume a retry without revisiting completed attempts or skipping a changed institution", () => {
  const day = "2026-12-01";
  const rows = [
    ["read", 2, "Matched"], ["clear", 1, "No match"],
    ["timeout", 0, "ETIMEDOUT"], ["partial", 2, "Partial"],
    ["old", 1, "Matched"], ["moved", 2, "Matched"], ["pending", 0, "HTTP 503"]
  ].map(([ror,read,state]) => ({ror, read, state, date:ror==="old"?"2026-11-30":day, url:"https://"+ror+".example/"}));
  const schools = rows.map(({ror,url}) => ({ror,url:ror==="moved"?url+"new":url}));
  const prev = new Map(rows.map(x => [x.ror,x]));
  const checkpoint = ["timeout", "partial", "old", "moved", "absent"];
  const list = opts => [...completedSites(schools, prev, day, opts)];
  assert.deepEqual(list({}), []);
  assert.deepEqual(list({retry:true}), ["read","clear"]);
  assert.deepEqual(list({checkpoint}), ["timeout","partial"]);
  assert.deepEqual(list({retry:true,checkpoint}), ["read","clear","timeout","partial"]);
});
