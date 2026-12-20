import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const s = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4294, RADAR_DB: ":memory:" },
});
await new Promise((r) => s.stdout.once("data", r));
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    serviceWorkers: "block",
    viewport: { width: 1280, height: 720 },
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:4294/", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForTimeout(1100);
  await p.evaluate(() => document.querySelector(".film button")?.click());
  await p.waitForTimeout(1400);
  const bars = () =>
    p.evaluate(() =>
      [
        ...document.querySelectorAll(
          "#researchLaunch button,#fdLaunch,#deadlineOpen",
        ),
      ].map((e) => [e.offsetWidth, e.offsetHeight]),
    );
  console.log(await bars());
  const top = p.getByRole("button", { name: "Back to top", exact: true });
  const rail = p.locator("#rail");
  assert.deepEqual(
    await rail.evaluate((e) => Array.from(e.children, (b) => b.id)),
    ["appearance", "minimalSwitch", "routes", "dock", "findTool", "destinations"],
  );
  await rail.screenshot({ path: "qa/rail192.png" });
  const country = p.locator("#destinations .country");
  assert(
    await country.evaluate(
      (b) => b.offsetHeight <= 36 && b.scrollWidth <= b.clientWidth + 1,
    ),
  );
  await p.click("#destinations .hideRoute");
  assert.equal(await country.count(), 0);
  await p.click("#destinations .showRoute");
  await country.click();
  await p.getByRole("button", { name: "Explore China", exact: true }).click();
  await p.click("#awardsOpen");await p.click("#tabs button:first-child");
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const move = async (y) => {
    await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
    await p.waitForTimeout(110);
  };
  for (const y of [80, 200, 300, 400, 500]) {
    await move(y);
    assert(!(await top.isVisible()));
  }
  await move(1500);
  assert(!(await top.isVisible()));
  await move(0);
  const scrollSteps = async (count, dy) => {
    for (let i = 1; i <= count; i++) {
      await p.mouse.wheel(0, dy);
      await p.waitForTimeout(185);
      if (i < 12)
        assert(!(await top.isVisible()), "early TOP after " + i + " gestures");
    }
  };
  await p.mouse.move(700, 510);
  await scrollSteps(12, 120);
  await top.waitFor();
  await move(0);
  await top.waitFor({ state: "hidden" });
  await scrollSteps(12, 120);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await top.waitFor();
  await p.waitForTimeout(1150);
  await p.screenshot({ path: "qa/ascent.png" });
  await top.click();
  await p.waitForTimeout(1000);
  assert(await p.evaluate(() => scrollY > 0));
  await top.waitFor({ state: "hidden" });
  assert.equal(await p.evaluate(() => scrollY), 0);
  await p.evaluate(() => window.openLab());
  await p.getByText("⛶ Full screen").click();
  await p.getByText("Tea house", { exact: true }).click();
  await p.locator(".lesson .studyCue button").first().click();
  await p.getByText("Sentence tiles", { exact: true }).click();
  await p.locator(".lesson .studyCue button").first().click();
  await p.getByText("Undo", { exact: true }).click();
  await p.getByText("↙ Minimize").click();
  await p.keyboard.press("Escape");
  await p.click("#backHome");await p.click("#deadlineOpen");
  await p.fill("#deskDate", "2031-04-01");
  await p.fill("#deskTime", "12:00");
  await p.selectOption("#deskLead", "5");
  await p.check("#deskPlan input >> nth=0");
  assert.match(await p.innerText("#deskCue"), /1\/4/);
  await p.keyboard.press("Escape");
  await p.click("#fdLaunch");
  await p.waitForSelector("#fdRows article", { timeout: 25000 });
  await p.fill("#fdSearch", "media");
  await p.getByText("Search across collections", { exact: true }).click();
  console.log(await p.innerText("#fieldDesk .studyCue"));
  await p.locator("#fieldDesk .studyCue button").nth(2).click();
  await p.evaluate(
    () => (document.querySelector("#fieldDesk").scrollTop = 380),
  );
  await p.waitForTimeout(180);
  assert(!(await top.isVisible()));
  await p.evaluate(
    () => (document.querySelector("#fieldDesk").scrollTop = 1500),
  );
  assert(!(await top.isVisible()));
  await p.evaluate(() => (document.querySelector("#fieldDesk").scrollTop = 0));
  await p.waitForTimeout(200);
  await p.mouse.move(610, 525);
  await scrollSteps(12, 65);
  await top.waitFor();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await top.click();
  assert.equal(
    await p.evaluate(() => document.querySelector("#fieldDesk").scrollTop),
    0,
  );
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 390, height: 780 });
  console.log(await bars());
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  s.kill();
}
