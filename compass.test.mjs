import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:4243/";
const srv = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: 4243, RADAR_DB: ":memory:" },
    });
if (srv) await new Promise((r) => srv.stdout.once("data", r));
try {
  for (const [engine, width, dest] of [
    [chromium, 1320, "CN"],
    [webkit, 390, "JP"],
    [firefox, 810, "CN"],
  ]) {
    const b = await engine.launch(
      engine === chromium ? { channel: "msedge" } : {},
    );
    const p = await b.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: "block",
    });
    try {
      p.on("console", (m) => {
        if (m.text().includes("Student tools")) console.log(m.text());
      });
      p.setDefaultTimeout(8500);
      const errors = [];
      p.on("pageerror", (e) => {
        console.log("ERROR", e.message);
        errors.push(e.message);
      });
      const shot = async (name) => {
        await p.waitForTimeout(250);
        const prefix = width === 1320 ? "" : "-" + width;
        await p.screenshot({ path: "qa/guide-" + name + prefix + ".png" });
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 2,
          ),
          true,
          name + " horizontal overflow",
        );
        assert.ok(
          await p.evaluate(() => {
            const d = document.querySelector("#compass");
            return !d.open || d.scrollWidth <= d.clientWidth + 1;
          }),
          name + " panel overflow",
        );
      };
      const click = (s) => p.locator(s).first().click();
      const open = async (key) => {
        if (await p.locator("#compass").isVisible()) await click("#cpClose");
        await click("#studentTools [data-view=" + key + "]");
        await p.waitForFunction(
          () => document.querySelector("#cpMain").textContent !== "Opening…",
        );
        console.log(width, key);
      };
      await p.goto(base + "?dest=" + dest, { waitUntil: "domcontentloaded" });
      await p.waitForSelector("#cards article");
      const bars = await p
        .locator("#researchLaunch button,#deadlineOpen")
        .evaluateAll((a) =>
          a.map((b) => [b.offsetWidth, b.offsetHeight, b.offsetTop]),
        );
      console.log("Bar sizes", bars);
      assert.equal(bars.length, 3);
      assert.equal(new Set(bars.map((x) => x[0])).size, 1);
      assert.ok(bars[0][1] > bars[1][1] && bars[1][1] > bars[2][1]);
      await p
        .locator("#researchLaunch")
        .evaluate((e) => e.scrollIntoView({ block: "center" }));
      await shot("toolbars");
      await open("funding");
      await p.selectOption("#cpLevel", "Master");
      await click("#cpPin");
      await p.waitForSelector("#cpHits article");
      await shot("finder");
      await open("draft");
      await p.fill(
        "#draftText",
        "My interest in digital media grew after a research project on online communities. I intend to study media ethics with the journalism faculty.",
      );
      await p.fill("#draftLimit", "250");
      await p.fill("#draftRules", "media ethics\nmethodology");
      await click("#draftRun");
      assert.match(await p.innerText("#draftResults"), /Review · methodology/);
      await shot("draft");
      await open("faculty");
      await p.fill("#facultySearch", "media");
      await click("[data-keep]");
      await shot("faculty");
      await open("costs");
      await p.fill("#stipend0", dest === "JP" ? "70000" : "3500");
      await p.fill("#stipend1", dest === "JP" ? "50000" : "2200");
      await p.fill("#fees0", "12000");
      assert.match(
        await p.innerText("#out0"),
        dest === "JP" ? /7,32,000/ : /42,000/,
      );
      await shot("costs");
      await open("academy");
      await p.waitForSelector("[data-answer]");
      await shot("academy");
      await click("[data-answer]");
      await click("#learnNext");
      await p.selectOption("#learnMode", "Reverse");
      await p.waitForSelector("[data-answer]");
      await open("stories");
      await p.waitForSelector("#storyLogin");
      await shot("stories");
      await open("health");
      await p.waitForSelector("[data-review]");
      await click("[data-review]");
      await p.selectOption("#sourceScope", "Reviewed by me");
      assert.equal(await p.locator("[data-review]").count(), 1);
      await p.selectOption("#sourceScope", "Check first");
      await shot("sources");
      await open("books");
      await p.waitForSelector("[data-book]");
      await click("[data-book]");
      await p.selectOption("#libSet", "Saved");
      assert.equal(await p.locator("[data-book]").count(), 1);
      await click("#libReset");
      await shot("books");
      await p.fill("#libTerm", "978-7-5657-4068-8");
      await p.waitForSelector("[data-book]");
      await p.selectOption("#libLang", "Chinese");
      assert.match(await p.innerText("#libCards"), /人工智能新闻传播实务/);
      await open("notices");
      await p.selectOption("#libLang", "Chinese");
      await p.waitForSelector("#libCards article");
      await shot("notices");
      await open("cnki");
      await p.waitForSelector("#libCards");
      await shot("cnki");
      await open("papers");
      await click("[data-paper]");
      await p.fill("#wgroup", "Platform governance");
      await p.fill("#wquote", "How does the article define user resistance?");
      await p.fill("#wpage", "Check the methods section");
      await shot("workspace");
      await click("#cpClose");
      await click("[data-rs=monitor]");
      await click('[data-do^="pick:"]');
      await click('[data-do="senddesk"]');
      assert.equal(await p.inputValue("#wgroup"), "Platform governance");
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        click("#paperDownload"),
      ]);
      assert.ok(
        fs
          .readFileSync(await download.path(), "utf8")
          .includes("Platform governance"),
      );
      await click("#cpClose");
      await click("[data-do=exit]");
      await open("draft");
      assert.equal(await p.inputValue("#draftText"), "");
      await click("#cpClose");
      // Keep this navigation adjacent to close. It exposes WebKit’s queued close event.
      await p.goto(base + "?dest=" + dest + "#tools/costs", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector("#compass[open] #fees0");
      assert.equal(await p.inputValue("#fees0"), "12000");
      assert.deepEqual(errors, []);
      console.log("COMPASS PASS", engine.name(), width);
    } catch (e) {
      console.error(e.message, p.url());
      console.error(
        (
          await p
            .locator("#cpMain")
            .innerText()
            .catch(() => "")
        ).slice(0, 180),
      );
      process.exitCode = 1;
    } finally {
      await b.close();
    }
  }
} finally {
  srv?.kill();
}
