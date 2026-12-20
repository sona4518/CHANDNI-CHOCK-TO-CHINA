import assert from "node:assert/strict";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
const s = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4297, RADAR_DB: ":memory:" },
});
await once(s.stdout, "data");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 790 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:4297/", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelector(".film button")?.click());
  await p.waitForTimeout(1500);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const deck = JSON.parse(fs.readFileSync("cn.json")).filter(
    (x) => x[3] === "1",
  );
  await p.evaluate(() => window.openLab());
  await click("Study path");
  await p.waitForSelector(".studyCards");
  await p.screenshot({ path: "qa/guide-path.png" });
  await click("Start practice");
  await p
    .locator(".lesson .tripRow button")
    .filter({ hasNotText: deck[0][2] })
    .first()
    .click();
  await click("Save & return");
  await p.keyboard.press("Escape");
  await p.evaluate(() => window.openLab());
  await click("Study path");
  const unit = p.getByLabel("Choose unit", { exact: true });
  await unit.selectOption("1");
  await click("Pinyin");
  await click("Start practice");
  await p.locator(".lesson input").fill(deck[8][1]);
  await click("Check");
  await click("Save & return");
  await unit.selectOption("0");
  await click("Resume · 1 answered");
  for (let i = 1; i < 8; i++) {
    if (i % 3 === 2) {
      await p.locator(".lesson input").fill(deck[i][1]);
      await click("Check");
    } else
      await p
        .locator(".lesson")
        .getByText(deck[i][i % 3 === 0 ? 2 : 0], { exact: true })
        .click();
    await click("Continue →");
  }
  assert.match(await p.innerText(".lesson"), /7 \/ 8/);
  await click("Return to study path");
  await unit.selectOption("1");
  await click("Resume · 1 answered");
  assert.match(await p.innerText(".lesson"), /Type the pinyin/);
  await click("Save & return");
  await unit.selectOption("0");
  await click("Mixed");
  await click("Retry missed · 1");
  await p.locator(".lesson").getByText(deck[0][2], { exact: true }).click();
  await click("Continue →");
  assert.match(await p.innerText(".lesson"), /All correct/);
  await click("Return to study path");
  await click("Tones");
  await click("Start practice");
  await p.locator(".lesson button").filter({ hasText: "Falling" }).click();
  assert.match(await p.innerText(".lesson"), /Correct/);
  await click("Continue →");
  await p.locator(".lesson button").filter({ hasText: "High" }).click();
  assert.match(await p.innerText(".lesson"), /Review/);
  await click("Campus stories");
  await click("Before class");
  await click("Next story →");
  await click("Sleeps");
  await p.waitForTimeout(1250);
  await p.screenshot({ path: "qa/guide-stories.png" });
  await click("Rebuild sentence");
  const pieces = p.locator(".phraseBank button");
  await pieces.first().click();
  await click("Undo");
  assert.equal(
    await p.locator(".phraseBank button:enabled").count(),
    await pieces.count(),
  );
  await pieces.first().click();
  await p.locator(".sentenceTray button").first().click();
  for (const word of ["图书馆门口", "有", "一只猫", "它", "不看书", "只睡觉"])
    await p.locator(".phraseBank").getByText(word, { exact: true }).click();
  await click("Check sentence");
  assert.match(await p.innerText(".lesson"), /Sentence complete/);
  await click("Back to story");
  await click("✓ Rebuild sentence");
  await click("Back to story");
  await p.setViewportSize({ width: 390, height: 800 });
  for (let i = 0; i < 7; i++) {
    await p
      .getByLabel("Study level", { exact: true })
      .selectOption({ index: i });
    await click("Study path");
    const n = await p.locator(".lesson select option").count();
    console.log(i + 1, n);
    assert(n > 0);
    const overflow = await p
      .locator("dialog.lab")
      .evaluate((x) => x.scrollWidth - x.clientWidth);
    assert(overflow < 3, "overflow " + overflow);
    await click("Campus stories");
    const rebuild = p
      .locator(".lesson button")
      .filter({ hasText: "Rebuild sentence" });
    for (let k = 0; k < 2; k++) {
      if (k === 1) await p.locator(".lesson .tripRow button").nth(1).click();
      const source = await p.locator(".lesson h2[lang]").textContent();
      try {
        await rebuild.click({ timeout: 8000 });
      } catch (e) {
        await p.screenshot({ path: "qa/stuck191.png" });
        console.log(
          await rebuild.evaluate((x) => [
            x.getBoundingClientRect().toJSON(),
            x.closest("dialog").scrollTop,
            document
              .getAnimations()
              .slice(0, 6)
              .map((a) => a.animationName),
          ]),
        );
        throw e;
      }
      const bank = await pieces.allTextContents();
      const chars = (str) => [...str.replace(/[，。]/g, "")].sort().join("");
      assert.equal(chars(bank.join("")), chars(source));
      assert(
        await p
          .locator("dialog.lab")
          .evaluate((x) => x.scrollWidth <= x.clientWidth + 2),
      );
      await click("Back to story");
    }
  }
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1280, height: 790 });
  await p.click("#fdLaunch");
  for (const tab of ["Citation checks", "Campus gaps", "Funding gaps"]) {
    await p.locator('[data-section="' + tab + '"]').click({ timeout: 28000 });
    console.log(tab, await p.innerText("#fdCount"));
  }
  const panel = p
    .locator("#fdRows details")
    .filter({ hasText: "My source check" })
    .first();
  await panel.locator("summary").click();
  await panel.getByLabel("I checked Funding", { exact: true }).check();
  await p.locator('[data-section="Citation checks"]').click();
  await p.locator('[data-section="Funding gaps"]').click();
  assert.match(await panel.innerText(), /1\/5/);
  await p.locator('[data-section="Library"]').click();
  await p.getByLabel("Search scope", { exact: true }).selectOption("all");
  await p.fill("#fdSearch", "मीडिया + wechat");
  await p.waitForTimeout(550);
  console.log("multilingual", await p.innerText("#fdCount"));
  assert.match(await p.innerText("#fdCount"), /^[1-9]/);
  await p.fill("#fdSearch", "media + improbableZZZexample");
  await p.waitForTimeout(550);
  assert.match(await p.innerText("#fdCount"), /^0 /);
  await p.getByRole("button", { name: "Reset filters", exact: true }).click();
  for (const value of ["both", "zh", "checkisbn"]) {
    await p.getByLabel("Record filter", { exact: true }).selectOption(value);
    console.log(value, await p.innerText("#fdCount"));
  }
  assert.deepEqual(
    await p.evaluate(() =>
      ["9780306406157", "0-8044-2957-X", "9780306406158", "112"].map(
        CCTCLens.validISBN,
      ),
    ),
    [true, true, false, false],
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  s.kill();
}
