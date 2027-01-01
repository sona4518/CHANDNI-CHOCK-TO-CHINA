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

// Daily journal matching must not discard the public archive when it has
// no abstract or when the same journal search is empty the next day.
test("An archived paper from a broad journal survives an empty refresh", async t => {
  const { mkdtemp, writeFile, readFile, rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const { execFileSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const cwd = await mkdtemp(join(tmpdir(), "cctc-archive-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const journal = { id: "1234-5678", scope: "International", broad: true, name: "Sample Journal" };
  const paper = {
    title: "China in Chilean Op-Eds", date: "2023-04-03", journal: journal.id,
    source: "Crossref", doi: "10.1234/test.1", id: "archived-paper", authors: ["A. Author"],
    url: "https://doi.org/10.1234/test.1", external: "https://doi.org/10.1234/test.1",
    added: "2025-02-01T12:00:00Z", abstract: "", tags: [], scores: [],
  };
  await writeFile(join(cwd, "research.json"), JSON.stringify({ articles: [paper], logs: [], archive:{date:"2026-12-20",checks:[]} }));
  await writeFile(join(cwd, "journals.json"), JSON.stringify([journal]));
  await writeFile(join(cwd, "research.tmp"), JSON.stringify([
    {id: journal.id, provider: "Crossref", data: [], meta: { title:journal.name }}
  ]));
  execFileSync(process.execPath, [fileURLToPath(new URL("../normalize.mjs", import.meta.url))], {cwd});
  const result = JSON.parse(await readFile(join(cwd, "research.json"), "utf8"));
  assert.deepEqual(result.archive,{date:"2026-12-20",checks:[]});
  assert.equal(result.articles.length, 1);
  assert.equal(result.articles[0].id, paper.id);
  assert.equal(result.articles[0].added, paper.added);
  assert.equal(result.journals[0].status, "No records returned");
  const other={id:"2345-6789",scope:"International",name:"Second Journal"};
  await writeFile(join(cwd,"journals.json"),JSON.stringify([journal,other]));
  result.journals.push({...other,status:"Retry · timeout"});
  await writeFile(join(cwd,"research.json"),JSON.stringify(result));
  await writeFile(join(cwd,"research.tmp"),JSON.stringify([{id:other.id,provider:"Crossref",data:[],meta:{title:other.name}}]));
  const retry=()=>execFileSync(process.execPath,[fileURLToPath(new URL("../normalize.mjs", import.meta.url)),"--targeted"],{cwd,stdio:"pipe"});
  retry();
  const after=JSON.parse(await readFile(join(cwd,"research.json"),"utf8"));
  assert.equal(after.journals[1].status,"No records returned");
  assert.deepEqual(after.journals[0],result.journals[0]);
  assert.deepEqual(after.articles,result.articles);
  assert.deepEqual(after.logs[1],result.logs[0]);
  assert.equal(after.logs[0].checked,1);
  await writeFile(join(cwd,"journals.json"),JSON.stringify([journal]));
  assert.throws(retry);
  assert.deepEqual(JSON.parse(await readFile(join(cwd,"research.json"),"utf8")),after);
});

test("Platform titles in broad journals still require geography and valid article metadata", async t => {
  const { mkdtemp, writeFile, readFile, rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const { fileURLToPath } = await import("node:url");
  const { execFileSync } = await import("node:child_process");
  const cwd = await mkdtemp(join(tmpdir(), "cctc-scope-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const j = {id:"1234-5678", name:"Sample Journal", scope:"International", broad:true};
  const titles = ["Encountering China on TikTok", "Trust building on Xiaohongshu",
    "Livestreaming in China", "Chinese podcasts and culture", "China in op-eds",
    "Livestreaming in Peru", "The water quality of rivers in China",
    "Soil conservation in China", "Chinese poverty measures", "Book review of TikTok in China",
    "Retracted TikTok study in China", "Podcasts in China in the future"];
  const data = titles.map((title,i) => ({DOI:"10.1234/abc."+i, type:"journal-article",
    title:[title], author:[{name:"Test author"}], published:{"date-parts":[[i===11 ? 2099 : 2024,1,2]]},
    abstract:i===6?"A passing mention of TikTok":"", "update-to":i===10?[{type:"retraction"}]:[]}));
  await writeFile(join(cwd,"journals.json"), JSON.stringify([j]));
  await writeFile(join(cwd,"research.tmp"),JSON.stringify([{id:j.id,provider:"Crossref",data,meta:{title:j.name}}]));
  execFileSync(process.execPath,[fileURLToPath(new URL("../normalize.mjs",import.meta.url))],{cwd,stdio:"pipe"});
  const actual = JSON.parse(await readFile(join(cwd,"research.json"), "utf8"));
  assert.deepEqual(actual.articles.map(r=>r.title).sort(),titles.slice(0,5).sort());
});
