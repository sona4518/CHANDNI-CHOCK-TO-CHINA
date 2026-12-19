import fs from "node:fs";
import assert from "node:assert/strict";
const read = (f) => JSON.parse(fs.readFileSync(f + ".json"));
const campuses = read("portals");
const indexes = [...read("discovery").checks, ...read("field").checks].filter(
  (x) =>
    (x.kind === "Admissions" || x.group === "Notices") &&
    x.url?.startsWith("https://") &&
    new URL(x.url).hostname.endsWith(".edu.cn"),
);
let linked = 0,
  offices = new Set();
for (const p of campuses) {
  const domain = new URL(p.url).hostname.replace(/^www\./, "");
  assert(domain.endsWith(".edu.cn") && domain !== "edu.cn");
  const links = new Map();
  for (const x of indexes) {
    const h = new URL(x.url).hostname;
    if (h !== domain && !h.endsWith("." + domain)) continue;
    const prior = links.get(x.url);
    if (prior?.date && (!x.last || prior.date > x.last)) continue;
    links.set(x.url, {
      label:
        "Admissions · " +
        h +
        " · " +
        (x.last ? "last read " + x.last : "check manually"),
      url: x.url,
      date: x.last || "",
      office: true,
    });
    offices.add(h);
  }
  const matched = [...links.values()];
  if (matched.length) linked++;
  p.links = [
    ...matched,
    ...p.links.filter((x) => !x.office && !links.has(x.url)),
  ];
}
console.log(
  "Universities with an independent admissions index",
  linked,
  "office hosts",
  offices.size,
);
console.log(
  "Universities with readable admissions links",
  campuses.filter((x) => x.links.some((a) => a.office && a.date)).length,
);
fs.writeFileSync("portals.json", JSON.stringify(campuses));
