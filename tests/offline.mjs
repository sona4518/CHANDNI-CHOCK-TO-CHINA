import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawn } from "node:child_process";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4277, RADAR_DB: ":memory:" },
});
await new Promise((r) => server.stdout.once("data", r));
const b = await chromium.launch({ channel: "msedge" });
try {
  const c = await b.newContext();
  const p = await c.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("cctcFilm","false"));
  p.setDefaultTimeout(30000);
  const home = process.argv[2] || "http://127.0.0.1:4277/";
  await p.goto(home + "#field", { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#fdTabs button");
  await p
    .locator("#fieldDesk summary")
    .filter({ hasText: "Workspace" })
    .first()
    .click();
  const dl = p.waitForEvent("download");
  await p.getByText("Daily calendar check", { exact: true }).click();
  const file = await dl;
  const text = fs.readFileSync(await file.path(), "utf8");
  assert(text.includes("RRULE:FREQ=DAILY") && text.includes("T090000"));
  console.log("Calendar PASS");
  await p.getByText("Save to Notebook", { exact: true }).click();
  await p
    .locator("#fieldDesk")
    .getByText(/sign in to use/i)
    .waitFor();
  console.log("Guest check PASS");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  console.log(
    await p.evaluate(async () => [
      location.href,
      navigator.serviceWorker.controller.scriptURL,
      await caches.keys(),
      !!(await caches.match(location.href)),
    ]),
  );
  await c.setOffline(true);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#fdTabs button").first().waitFor();
  await p.locator("#fdTabs").getByText("Library", { exact: true }).click();
  console.log(
    "Offline PASS",
    await p.locator("#fdCount").textContent(),
    errors,
  );
  assert.equal(errors.length, 0);
} finally {
  await b.close();
  server.kill();
}
