import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4298", RADAR_DB: ":memory:" },
});
await new Promise((r) => server.stdout.once("data", r));
const b = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [1440, 390]) {
    const p = await b.newPage({
      viewport: { width, height: 920 },
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(7000);
    await p.addInitScript(() => {
      localStorage.setItem('cctcFilm','false');
      const now = Date.now;
      window.shift = 0;
      Date.now = () => now() + window.shift;
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:4298/", {
      waitUntil: "domcontentloaded",
    });
    await p.waitForTimeout(1600);
    const shot = async (name, selector) => {
      if (process.env.CCTC_PREVIEW)
        await p
          .locator(selector)
          .screenshot({ path: "qa/guide-" + name + width + ".png" });
    };
    await p.click("#toolsOpen");
    await shot("tools", "#chooseTools");
    for (const tile of await p.locator("#studentTools [data-view]").all()) {
      const id = await tile.getAttribute("data-view");
      await tile.click();
      await p.waitForFunction(
        () =>
          document.querySelector("#cpMain").textContent.trim() !== "Opening…",
      );
      assert(
        !/This tool could not open/.test(await p.innerText("#cpMain")),
        id,
      );
      assert(
        await p
          .locator("#compass")
          .evaluate((n) => n.scrollWidth <= n.clientWidth + 2),
        id,
      );
      await p.click(".toolGuide summary");
      await shot(id, "#compass");
      await p.click(".toolReturn");
    }
    await p.keyboard.press("Escape");
    await p.click("#getApp");
    await shot("packages", ".installer");
    assert.equal(await p.locator(".deviceShelf a").count(), 7);
    await p.keyboard.press("Escape");
    const advance = async (ms) => {
      await p.evaluate((x) => (window.shift += x), ms);
      await p.waitForTimeout(1150);
    };
    await p.evaluate(() => dispatchEvent(new Event("cctc-user-changed")));
    await advance(90000);
    assert(!(await p.isVisible("#lantern")));
    await advance(31000);
    await shot("prompt", "#lantern");
    await p.click(".lanternPlay");
    await shot("puzzle", "#lantern");
    const solve = async (i, answer) => {
      await p.locator("#lantern nav button").nth(i).click();
      if (typeof answer === "number")
        await p.fill("#lantern input", String(answer));
      else
        for (const j of answer)
          await p.locator("#lantern input").nth(j).check();
      await p.click("#lantern form button");
      assert(await p.locator("#lantern input").first().isDisabled(), String(i));
    };
    await p.fill("#lantern input", "13");
    await p.click("#lantern form button");
    assert(!(await p.locator("#lantern input").first().isDisabled()));
    await solve(9, 1);
    await solve(6, [0, 2]);
    assert.match(await p.innerText("#lantern"), /80%/);
    for (const [i, a] of [12, 23, [1], 5, [2], 5].entries()) await solve(i, a);
    await p.keyboard.press("Escape");
    await advance(121000);
    assert(await p.isVisible("#lantern"));
    await p.keyboard.press("Escape");
    await p.evaluate(() => {
      account = { uid: "demo", name: "demo", googleLinked:true };
      dispatchEvent(new Event("cctc-user-changed"));
    });
    await advance(290000);
    assert(!(await p.isVisible("#lantern")));
    await advance(11000);
    await p.click("#lantern .solid");
    await p.waitForSelector(".installer[open]");
    await p.keyboard.press("Escape");
    await advance(301000);
    await p.click(".lanternPlay");
    for (const [i, a] of [0, [1], 27, [2], 17, [1], 5].entries())
      await solve(i, a);
    await p.keyboard.press("Escape");
    await advance(301000);
    assert(!(await p.isVisible("#lantern")));
    await p.reload();
    await p.waitForTimeout(1500);
    await advance(121000);
    assert(await p.isVisible("#lantern"));
    await p.keyboard.press("Escape");
    await p.evaluate(() => {
      localStorage.removeItem("cctc.lantern.v1.install");
      window.cctcNative = true;
      account = { uid: "native", googleLinked:true };
      dispatchEvent(new Event("cctc-user-changed"));
    });
    await advance(301000);
    assert(!(await p.isVisible("#lantern")));
    assert.deepEqual(errors, []);
    console.log(width, "10 tools, device links, puzzle trails and timers pass");
    await p.close();
  }
} finally {
  await b.close();
  server.kill();
}
