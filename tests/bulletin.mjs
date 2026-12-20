import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4694, RADAR_DB: ":memory:" },
});
await once(server.stdout, "data");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1360, height: 850 },
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.setDefaultTimeout(7500);
  await p.goto(process.argv[2] || "http://127.0.0.1:4694/", {
    waitUntil: "domcontentloaded",
  });
  const btn = p.locator("#announcements"),
    panel = p.locator("#bulletin");
  await btn.waitFor();
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector(".film button")?.click());
  assert.equal(
    await btn.evaluate((x) => x.previousElementSibling.textContent.trim()),
    "Sources",
  );
  const fresh = () => btn.evaluate((x) => x.classList.contains("unheard"));
  assert(await fresh());
  await p.locator("#rail").screenshot({ path: "qa/rail193.png" });
  await btn.click();
  await p.waitForTimeout(900);
  assert(!(await panel.isVisible()));
  await p.click("#bulletinAudio button:last-child");
  assert(await fresh());
  await btn.click();
  await p.waitForTimeout(1200);
  assert((await p.isVisible("#bulletinAudio")) && !(await panel.isVisible()));
  await panel.waitFor({ timeout: 37000 });
  assert.match(await p.innerText("#newsVoice"), /Audio complete/);
  assert(!(await fresh()));
  assert.equal(await panel.locator("time").count(), 4);
  await panel.screenshot({ path: "qa/guide-announcements.png" });
  await p.keyboard.press("Escape");
  await p.reload({ waitUntil: "domcontentloaded" });
  await btn.waitFor();
  assert(!(await fresh()));
  console.log("Audio ended, opened, persisted");
  await p.evaluate(() => {
    account = { uid: "reader193" };
    dispatchEvent(new Event("cctc-user-changed"));
  });
  assert(await fresh());
  await p.route("**/bulletin-193.mp3", (r) => r.abort());
  await p.setViewportSize({ width: 390, height: 800 });
  await btn.click();
  await panel.waitFor();
  assert(await fresh());
  assert(await panel.evaluate((x) => x.scrollWidth <= x.clientWidth + 1));
  await p.click("#newsRead");
  assert(!(await fresh()));
  await p.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "Profile isolation, offline fallback, explicit read and narrow layout pass",
  );
} finally {
  await b.close();
  server.kill();
}
