import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const url = process.argv[2] || "http://127.0.0.1:4841/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: 4841, RADAR_DB: ":memory:" },
    });
let browser;
try {
  if (server)
    await new Promise((resolve) => server.stdout.once("data", resolve));
  browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({
    viewport: { width: 1370, height: 925 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(8000);
  const click = (s) => page.locator(s).first().click();
  const close = () => click("#studio .close");
  await page.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  // Allow the production feed its own measured request window. Navigation
  // and the UI keep their original deadlines, even on slow connections.
  const start = Date.now();
  const endpoint = r => new URL(r.url()).pathname === "/rest/v1/radar_posts";
  const [home, posts] = await Promise.all([
    page.goto(url,{waitUntil:"domcontentloaded"}),
    page.waitForResponse(r => endpoint(r) && r.request().method() === "GET", { timeout: 30000 }),
  ]);
  assert(home.ok());
  assert(posts.ok(), "Public posts HTTP " + posts.status());
  assert(Array.isArray(await posts.json()),"Public posts must be an array");
  console.log("Public posts response after", Date.now()-start, "ms");
  await page.waitForSelector("#tool0");
  await page.waitForSelector(".news");
  await page.screenshot({ path: "qa/radar.png" });
  console.log(await page.innerText("#alerts"));
  await click("#tool0");
  await click("#panel .check input");
  await close();
  await click("#tool1");
  await page.fill("#panel input:first-of-type >> nth=0", "My note");
  await page.fill("#panel textarea", "Language study");
  await click("#panel .solid");
  await page.waitForSelector(".note");
  await page.reload();
  await click("#tool1");
  await click(".note");
  assert.equal(await page.inputValue("#panel textarea"), "Language study");
  await close();
  await click("#tool2");
  await click("#panel .solid");
  await page.waitForSelector('#panel button:has-text("Pause")');
  await close();
  await click("#tool3");
  await click("#panel .solid");
  await click('#panel button:has-text("Stop music")');
  await close();
  await click("#tool5");
  await click("#studio summary");
  await close();
  await click("#awardsOpen");
  await click(".actions button");
  const download = page.waitForEvent("download");
  await click('button:has-text("Add to calendar")');
  assert.equal((await download).suggestedFilename(), "deadline.ics");
  await click("#detail .close");
  await page.setViewportSize({ width: 375, height: 840 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "qa/radar-phone.png" });
  await click("#tool4");
  await page.locator("#panel select").nth(1).selectOption("Night");
  await page.locator("#panel select").nth(0).selectOption("हिन्दी");
  await close();
  assert.equal(await page.getAttribute("html", "lang"), "hi");
  assert.equal(await page.getAttribute("body", "data-theme"), "Night");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Studio tests passed");
} finally {
  await browser?.close();
  server?.kill();
}
