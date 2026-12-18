import fs from "node:fs";
import { topics } from "./scholar.ts";
globalThis.window = {};
globalThis.location = {};
await import("./config.js");
const { url, key } = window.radarConfig;
const { articles, journals, logs } = JSON.parse(
  fs.readFileSync("research.json"),
);
if (!process.env.CCTC_RESEARCH_SYNC) throw Error("Missing sync credential");
for (let i = 0; i < articles.length; i += 50) {
  const payload = {
    articles: articles.slice(i, i + 50),
    journals,
    topics,
    logs: i + 50 >= articles.length ? logs : [],
  };
  const r = await fetch(url + "/rest/v1/rpc/rs_import", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ secret: process.env.CCTC_RESEARCH_SYNC, payload }),
  });
  if (!r.ok)
    throw Error("Import failed " + r.status + " " + (await r.json()).code);
}
console.log(articles.length, "records synchronized");
