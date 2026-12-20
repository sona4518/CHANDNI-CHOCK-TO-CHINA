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
  p.setDefaultTimeout(60000);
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
  const lights = () => btn.evaluate((x) => {
    const style=getComputedStyle(x), led=getComputedStyle(x, "::after");
    return [style.animationName,led.animationName,led.backgroundColor,getComputedStyle(x,"::before").content];
  });
  assert.equal((await lights())[2], "rgb(97, 255, 165)");
  await p.locator("#rail").screenshot({ path: "qa/rail-new196.png" });
  await btn.screenshot({path:"qa/button-new196.png"});
  await btn.click();
  assert(!(await fresh()));
  assert.equal(await btn.getAttribute("aria-label"),"Announcements");
  assert.deepEqual((await lights()).slice(0,2),["none","none"]);
  assert.equal((await lights())[3], "none");
  await p.waitForTimeout(900);
  assert(!(await panel.isVisible()));
  await p.click("#bulletinAudio button:last-child");
  assert(!(await fresh()));
  await p.mouse.move(810,362);
  await p.waitForTimeout(450);
  await p.locator("#rail").screenshot({ path: "qa/rail-seen196.png" });
  await btn.screenshot({path:"qa/button-seen196.png"});
  await p.reload({ waitUntil: "domcontentloaded" });
  await btn.waitFor();
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector(".film button")?.click());
  assert(!(await fresh()));
  await btn.click();
  await p.waitForTimeout(1200);
  assert((await p.isVisible("#bulletinAudio")) && !(await panel.isVisible()));
  await panel.waitFor({ timeout: 37000 });
  assert.match(await p.innerText("#newsVoice"), /Audio complete/);
  assert(!(await fresh()));
  await p.waitForFunction(()=>document.querySelectorAll("#bulletinBoard b").length>=3,{},{timeout:9000});
  assert.match(await panel.textContent(),/185-day/);
  assert.equal(await panel.locator("time").count(), 4);
  assert.match(await panel.innerText(), /25 December 2026/);
  for (const [i, n] of [10, 9, 12].entries())
    assert.equal(
      await panel.locator(".roadList").nth(i).locator("li").count(),
      n,
    );
  assert.equal(await panel.locator("#reviewSteps details").count(),4);
  assert.match(await panel.textContent(),/Shadow check after approval/);
  await panel.screenshot({ path: "qa/guide-announcements.png" });
  for (const id of ["freshPlan", "activityPlan"]) {
    await panel.locator("#" + id + " > summary").click();
    const card = panel.locator("article:has(#" + id + ")");
    await card.evaluate((el) => {
      el.closest("dialog").scrollTop +=
        el.getBoundingClientRect().top -
        el.closest("dialog").querySelector("header").getBoundingClientRect()
          .bottom -
        6;
    });
    await panel.screenshot({ path: "qa/guide-" + id + ".png" });
    await panel.locator("#" + id + " > summary").click();
  }
  await p.keyboard.press("Escape");
  await p.reload({ waitUntil: "domcontentloaded" });
  await btn.waitFor();
  assert(!(await fresh()));
  console.log("Audio ended, opened, persisted");
  await p.evaluate(() => {
    account = {
      uid: "reader194",
      display: "Maya Sen",
      name: "private@example.test",
    };
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [
          { name: "Remote", lang: "en-US", localService: false },
          { name: "Zira", lang: "en-US", localService: true },
        ],
        speak(u) {
          window.greeting = u.text;
          u.onend();
        },
        cancel() {},
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    dispatchEvent(new Event("cctc-user-changed"));
  });
  assert(await fresh());
  await p.route("**/bulletin-195.mp3", (r) => r.abort());
  await p.setViewportSize({ width: 390, height: 800 });
  await btn.click();
  await panel.waitFor();
  assert(!(await fresh()));
  assert(await panel.evaluate((x) => x.scrollWidth <= x.clientWidth + 1));
  assert.equal(await p.evaluate(() => window.greeting), "Hello, Maya");
  assert.equal(await p.locator("#newsRead").count(),0);
  assert(!(await fresh()));
  await p.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "Profile isolation, offline fallback, first-click reset and narrow layout pass",
  );
} finally {
  await b.close();
  server.kill();
}
