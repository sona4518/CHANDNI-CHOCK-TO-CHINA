import { chromium, webkit, firefox } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const url = process.argv[2] || "http://127.0.0.1:4199/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: 4199, RADAR_DB: ":memory:" },
    });
if (server) await new Promise((r) => server.stdout.once("data", r));
fs.mkdirSync("qa", { recursive: true });
try {
  for (const [engine, width] of [
    [chromium, 1380],
    [webkit, 390],
    [firefox, 820],
  ]) {
    const b = await engine.launch(
      engine === chromium ? { channel: "msedge" } : {},
    );
    try {
      const p = await b.newPage({
        viewport: { width, height: 860 },
        serviceWorkers: "block",
      });
      p.setDefaultTimeout(14000);
      const errors = [];
      p.on("pageerror", (e) => {
        console.log(e.message);
        errors.push(e.message);
      });
      if (server) await p.route("**/main/research.json", (r) => r.abort());
      await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
      await p.goto(url, { waitUntil: "domcontentloaded" });
      const click = async (s) => p.locator(s).first().click();
      await p.locator("[data-rs=monitor]").scrollIntoViewIfNeeded();
      await p.screenshot({ path: "qa/home" + width + ".png" });
      await click("[data-rs=monitor]");
      await p.waitForSelector("#results article");
      await p.screenshot({ path: "qa/research" + width + ".png" });
      await click('[data-do="lang:Chinese (original)"]');
      await p.locator("#results > article h3 button").first().waitFor({state:"visible"});
      assert.match(
        await p.locator("#results > article h3 button").first().innerText(),
        /\p{Script=Han}/u,
      );
      await click("#results > article h3 button");
      await p.fill("#note", "**Private**");
      await click("[data-do=store]");
      await click('[data-do="page:library"]');
      await click("#results > article h3 button");
      assert.equal(await p.inputValue("#note"), "**Private**");
      await click("[data-do=back]");
      await click('[data-do="page:themes"]');
      assert.equal(await p.locator(".grid button").count(), 18);
      const matches = async () => parseInt(await p.locator("#matchCount").innerText());
      const chinese = await matches();
      await click(".mixBar [data-do=clear]");
      const total = await matches();
      assert.ok(total >= chinese);
      assert.equal(await p.locator("#topicMap .weekBars").count(), 18);
      await click(".grid button");
      const first = await matches();
      await p.locator(".grid button").nth(1).click();
      assert.ok((await matches()) >= first);
      await click("[data-do=mode]");
      assert.ok((await matches()) <= first);
      assert.equal(await p.locator('#topicMap button[aria-pressed="true"]').count(), 2);
      await p.screenshot({ path: "qa/themes" + width + ".png" });
      await click("[data-do=clear]");
      assert.equal(await matches(),total);
      await click("#refine>summary");
      await click("#ageSlot summary");
      await p.locator('#ageSlot input[value="1"]').check();
      assert.ok((await matches()) <= total);
      await click(".mixBar [data-do=clear]");
      assert.equal(await matches(),total);
      await click('[data-do="page:directory"]');
      await p.fill("#directory", "国际新闻界");
      await p.waitForTimeout(400);
      assert.equal(await p.locator("#journals article").count(), 1);
      await click('[data-do="page:digest"]');
      await click("[data-do=exit]");
      assert.deepEqual(errors, []);
      console.log(width, "passed");
    } finally {
      await b.close();
    }
  }
} finally {
  server?.kill();
}
