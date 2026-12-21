import { chromium, webkit, firefox } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:4204/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4204", RADAR_DB: ":memory:" },
    });
if (server) await new Promise((r) => server.stdout.once("data", r));
try {
  for (const [engine, width] of [
    [chromium, 1360],
    [webkit, 390],
    [firefox, 768],
  ]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: "msedge" } : {},
    );
    try {
      const p = await browser.newPage({
        viewport: { width, height: 820 },
        serviceWorkers: "block",
      });
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.route("**/main/research.json", (r) => r.abort());
      await p.goto(base + "?intro=1", { waitUntil: "domcontentloaded" });
      const film = p.locator(".film");
      await film.waitFor();
      await p.waitForTimeout(3200);
      if (await film.locator(".filmAudio").isVisible()) await film.locator(".filmAudio").click();
      else await film.click({ position: { x: 10, y: 110 } });
      if (width === 1360) await p.waitForSelector('.film[data-score="playing"]', { timeout: 5000 });
      await p.screenshot({ path: "qa/guide-cross" + width + ".png" });
      console.log(engine.name(), await film.getAttribute("data-score"));
      assert.equal(await film.locator("button:not(.filmAudio)").count(), 1);
      if (width === 1360) {
        assert.equal(await film.getAttribute("data-score"), "playing");
        await p.waitForTimeout(3850);
        await p.screenshot({ path: "qa/guide-han.png" });
      } else await p.keyboard.press("Escape");
      await film.waitFor({ state: "detached" });
      await p.click("#deadlineOpen");
      await p.fill("#deskDate", "2030-01-01");
      await p.fill("#deskTime", "01:30");
      await p.keyboard.press("Tab");
      await p.waitForSelector("#deskPlan label");
      assert.match(await p.innerText("#deskClock"), /31 Dec 2029, 23:00/);
      await p.locator("#deskPlan input").first().check();
      await p.click("#deskClose");
      await p.click("#deadlineOpen");
      assert(await p.locator("#deskPlan input").first().isChecked());
      await p.screenshot({ path: "qa/guide-schedule" + width + ".png" });
      const get = async (selector) => {
        const ready = p.waitForEvent("download");
        await p.locator(selector).first().click();
        const d = await ready;
        return fs.readFileSync(await d.path(), "utf8");
      };
      const ics = await get("#deskFile");
      assert.match(ics, /DTSTART:20291231T173000Z/);
      assert.equal(ics.match(/BEGIN:VEVENT/g).length, 5);
      await p.click("#deskClose");
      await p.click("[data-rs=monitor]");
      const pick = p.locator('#results article button[data-do^="pick:"]');
      await pick.first().click();
      await pick.nth(1).click();
      assert.equal(await p.locator(".bench section").count(), 2);
      assert.match(await get("[data-do=brief]"), /Synthesis/);
      await p.click('[data-do="page:themes"]');
      await p.locator('[data-do^="bucket:"]').first().click();
      assert.equal(await p.locator(".bench section").count(), 2);
      await p.screenshot({ path: "qa/guide-study" + width + ".png" });
      await p.click('[data-do="page:directory"]');
      await p.click("[data-do=gaps]");
      assert.ok((await p.locator("#journals article").count()) > 0);
      assert.equal(
        await p
          .locator("#journals small")
          .filter({ hasNotText: "Manual check" })
          .count(),
        0,
      );
      await p.click("[data-do=exit]");
      await p.goto(base + "?dest=JP", { waitUntil: "domcontentloaded" });
      await p.locator(".film button:not(.filmAudio)").click();
      await film.waitFor({state:"detached"});
      await p.click("#deadlineOpen");
      await p.fill("#deskDate", "2030-01-01");
      await p.fill("#deskTime", "01:30");
      await p.keyboard.press("Tab");
      await p.waitForSelector("#deskPlan label");
      assert.match(await p.innerText("#deskClock"), /31 Dec 2029, 22:00/);
      assert.deepEqual(errors, []);
      console.log(
        "Crossing, local plan, UTC export, research set and date filters verified",
        width,
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server?.kill();
}
