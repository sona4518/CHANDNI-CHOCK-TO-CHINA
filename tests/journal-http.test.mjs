import { test } from "node:test";
import assert from "node:assert/strict";
import { createJournalClient } from "../journal-http.mjs";

function source(replies) {
  let clock = 0, active = 0, maxActive = 0;
  const times = [];
  const get = createJournalClient({
    now: () => clock,
    sleep: async ms => { clock += ms; },
    request: async () => {
      times.push(clock);
      const [status, retryAfter] = replies.shift();
      if (!status) throw new Error("timeout");
      if (status === 200) {
        maxActive = Math.max(maxActive, ++active);
        return { ok: true, async json() {
          await new Promise(resolve => setImmediate(resolve));
          active--;
          return { count: 2 };
        }};
      }
      return new Response(null, {status, headers:retryAfter ? {"retry-after":retryAfter} : {}});
    },
  });
  return { get, times, peak: () => maxActive };
}

test("Two journal workers cannot overlap Crossref responses or start within one second", async () => {
  const s = source([[200], [200], [200]]);
  const result = await Promise.all([s.get("a"), s.get("b"), s.get("c")]);
  assert.equal(result[2].count, 2);
  assert.deepEqual(s.times, [0, 1100, 2200]);
  assert.equal(s.peak(), 1);
});

test("Respect server delays and timeouts, then let the next journal through", async () => {
  const s = source([[429, "7"], [503, "Thu, 01 Jan 1970 00:00:16 GMT"], [200], [0], [200]]);
  await Promise.all([s.get("first"), s.get("second")]);
  assert.deepEqual(s.times, [0, 7000, 16000, 17100, 19600]);
});

test("Avoid repeated permanent errors and defer a long hold", async () => {
  const s = source([[403], [404], [429, "1800"]]);
  await assert.rejects(s.get("forbidden"), /403/);
  assert.equal(await s.get("missing"), null);
  await assert.rejects(s.get("limit"), /longer pause/);
  await assert.rejects(s.get("pause"), /longer pause/);
  assert.equal(s.times.length, 3);
});

test("a slow provider leaves time for other collections and the next pass starts with the missed journals", async()=>{
  const {journalQueue,deferredJournal}=await import("../journal-http.mjs");
  let now=0;
  const rows=[{id:"A"},{id:"B",scope:"Chinese language"},{id:"C"}];
  const q=journalQueue(rows,[],()=>now,100);
  assert.equal(q.take().id,"A");
  now=100;
  assert.equal(q.take(),undefined);
  const rest=q.remaining();
  assert.deepEqual(rest.map(x=>x.provider),["OpenAlex","Crossref"]);
  assert.ok(rest.every(x=>x.error===deferredJournal&&!x.data.length));
  const next=journalQueue(rows,rest.map(x=>({id:x.id,status:"Retry · "+x.error})));
  assert.deepEqual([next.take().id,next.take().id,next.take().id],["B","C","A"]);
  assert.deepEqual(next.remaining(),[]);
});

import { journalBatchURL, partitionJournals } from "../journal-http.mjs";
const serials=[{scope:"International",name:"News & Media",id:"1234-567X"},{scope:"International",name:"Second",id:"2345-6789"}];
const paper={type:"journal-article",ISSN:["1234-567X"],"container-title":["News &amp; Media"]};
test("Batch checks separate exact ISSNs and retain genuine empty results",()=>{
  const url=journalBatchURL(serials,"2026-01-01","2026-02-15");
  assert.ok(url.includes("issn:1234-567X,issn:2345-6789,type:journal-article"));
  assert.throws(()=>journalBatchURL([serials[0],serials[0]]));
  const [a,b]=partitionJournals(serials,{"total-results":1,items:[paper]});
  assert.deepEqual(a.data,[paper]);assert.deepEqual(b.data,[]);
  assert.equal(b.meta,undefined);
});
test("A truncated page, ambiguous ISSN, missing title or title conflict requires individual checks",()=>{
  assert.throws(()=>partitionJournals(serials,{"total-results":101,items:[paper]}));
  for(const changed of [{ISSN:[]},{ISSN:serials.map(x=>x.id)},{"container-title":["Other"]},{"container-title":[]},{type:"book"}])
    assert.throws(()=>partitionJournals(serials,{"total-results":1,items:[{...paper,...changed}]}));
});
