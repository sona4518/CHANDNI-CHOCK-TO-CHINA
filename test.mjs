import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, RADAR_DB: ":memory:" },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await new Promise((resolve) => server.stdout.once("data", resolve));
  browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ serviceWorkers: "block" });
  // Keep local SQLite tests isolated from the live project.
  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.radarConfig = null;",
    }),
  );
  page.setDefaultTimeout(4000);
  page.on("pageerror", (err) => console.log(err));
  await page.goto("http://127.0.0.1:4187");
  await page.waitForSelector(".news");
  const click = (s) => page.locator(s).first().click();
  async function auth(name, create) {
    await click("#login");
    if (create) await click("#switch");
    await page.fill("[name=email]", name + "@example.org");
    await page.fill("[name=password]", "test-password-42");
    await click("#form button");
    await page.waitForSelector("#auth", { state: "hidden" });
  }
  async function out() {
    await click("#login");
    await click("#logout");
    await page.waitForSelector("#auth", { state: "hidden" });
  }
  assert.equal(await page.isVisible("#admin"), false);
  await click("#alerts");
  await click("#notices button");
  assert.equal(await page.innerText("#alerts"), "Alerts");
  await page.keyboard.press("Escape");
  await auth("one", true);
  await click(".actions button:last-child");
  await page.selectOption(".actions select", "Submitted");
  await page.waitForFunction(
    () => document.querySelector(".actions select")?.disabled === false,
  );
  await out();
  await auth("two", true);
  assert.equal(await page.locator(".actions select").count(), 0);
  await out();
  await auth("one", false);
  await page.reload();
  await click('[data-tab="My applications"]');
  await page.waitForSelector(".actions select");
  await page.locator("#cards details summary").first().click();
  await page.locator("#cards details input").first().check();
  await page.reload();
  await page.waitForSelector("#cards details input:checked", {
    state: "attached",
  });
  await page.screenshot({ path: "qa/tracked.png" });
  assert.equal(await page.inputValue(".actions select"), "Submitted");
  await click("[data-tab=Explore]");
  await page.fill("#q", "ANSO");
  assert.equal(await page.locator("article").count(), 1);
  await click(".actions button");
  await page.waitForSelector("#detail a");
  await page.keyboard.press("Escape");
  await page.fill("#q", "");
  await page.setViewportSize({ width: 375, height: 810 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: "qa/mobile.png" });
  await page.setViewportSize({ width: 1340, height: 900 });
  await page.screenshot({ path: "qa/desktop.png" });
  // Mock the editor UI separately from live SQL policy checks.
  await page.evaluate(() => {
    let rows = [];
    window.radarStore = {
      posts: async () => rows,
      publish: async (row) => {
        rows = [{ ...row, id: "qa", updated_at: new Date().toISOString() }];
      },
    };
    account.editor = true;
    render();
  });
  await click("#admin");
  await click("#review button");
  await page.fill("#edit textarea", "Test funding conditions");
  await page.fill("#edit [name=title]", "Test opportunity");
  await click("#edit [value=draft]");
  await page.waitForSelector("#managed button");
  assert.equal(
    await page
      .locator("article")
      .filter({ hasText: "Test opportunity" })
      .count(),
    0,
  );
  await click("#managed button");
  await click("#edit [value=publish]");
  await page.waitForSelector('article:has-text("Test opportunity")');
  await click('#managed button:has-text("Unpublish")');
  await page.waitForSelector('article:has-text("Test opportunity")', {
    state: "detached",
  });
  console.log("Browser tests passed");
} finally {
  await browser?.close();
  server.kill();
}
