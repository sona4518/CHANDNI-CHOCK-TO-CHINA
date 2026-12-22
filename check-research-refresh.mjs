import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// A query that returned zero matches still reached its source.
export function summarise(checks) {
  if (!Array.isArray(checks) || !checks.length)
    throw new Error("Missing source checks");
  const failed = checks.filter(({ issue, state }) =>
    (issue && issue !== "No matching metadata") ||
    (state && !["Matched", "No match"].includes(state))
  ).length;
  return { total: checks.length, failed };
}

export function journalSummary(journals) {
  const result = { checked: 0, retry: 0, review: 0, empty: 0, matched: 0 };
  for (const { status = "" } of journals) {
    if (status.startsWith("Crossref · topic search")) continue;
    result.checked++;
    if (status.startsWith("No records returned")) result.empty++;
    else if (status.startsWith("Review ISSN")) result.review++;
    else if (/^(Crossref|OpenAlex) · \d+ records checked/.test(status)) result.matched++;
    else result.retry++;
  }
  return result;
}

export function validate(discovery, field, research, log = console.log) {
  const stats = journalSummary(research.journals);
  log("Journal queries", stats);
  const failures = [];
  if (!research.articles?.length || !stats.checked || stats.retry === stats.checked)
    failures.push("journals");
  for (const [name, checks] of [
    ["Discovery", discovery.checks],
    ["Field", field.checks],
    ["Archive", research.archive?.checks],
  ]) {
    const { total, failed } = summarise(checks);
    log(name, failed, "unavailable of", total);
    if (failed) log("::warning::" + name + " has unavailable sources. Check the source report.");
    if (failed === total) failures.push(name);
  }
  if (failures.length)
    throw new Error("Keep the last published snapshot. Check " + failures.join(", "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const load = name => JSON.parse(readFileSync(name + ".json", "utf8"));
  validate(load("discovery"), load("field"), load("research"));
}
