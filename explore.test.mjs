import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const url = process.argv[2] || "http://127.0.0.1:4840/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: 4840, RADAR_DB: ":memory:" },
    });
let b;
try {
  if (server) await new Promise((r) => server.stdout.once("data", r));
  b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  let p = await b.newPage({
    viewport: { width: 1235, height: 641 },
    colorScheme: "dark",
    serviceWorkers: "block",
  });
  await p.route("**/cloud.bundle.js", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: `
window.cloudAccount=async()=>({uid:'sample',name:'sample@example.org',editor:true,records:{}})
window.cctcDB={from(){return {select(){return this},maybeSingle(){return {data:{display_name:'Shubham Kumar',level:'Master',subject:'journalism',budget:100,photo:'cctc-120.png'}}}}}}`,
    }),
  );

  p.setDefaultTimeout(8500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const shot = async (name) => p.screenshot({ path: "qa/" + name + ".png" });
  await p.addInitScript(() => {
    if (sessionStorage.getItem("hello:sample")) return;
    sessionStorage.setItem("hello:sample", "1");
    localStorage.setItem("trip:sample:discoveryProfile",JSON.stringify({interests:["Media"],language:"English",intake:"Flexible",personal:false}));
    localStorage.setItem("trip:sample:hideJapan", "true");
    localStorage.setItem("trip:sample:lite", "true");
    localStorage.setItem(
      "trip:sample:finish",
      JSON.stringify("Liquid crystal"),
    );
    localStorage.setItem(
      "radar:prefs",
      JSON.stringify({
        motion: false,
        theme: "Night",
        reading: "Quiet",
        lang: "English",
      }),
    );
  });
  async function ready() {
    await p.waitForSelector("#salute img");
    await p.waitForSelector("#admin");
    await p.waitForSelector(".country");
    if(await p.isVisible("#rateToggle")&&!await p.isVisible("#money"))await p.click("#rateToggle");
      await p.waitForSelector("#money svg");
    await p.waitForFunction(
      () => document.querySelector("#painting")?.naturalWidth > 0,
    );
    await p.waitForSelector("#painting");
    await p.waitForSelector("#news .news");
    assert.equal(
      await p
        .locator("body > header")
        .evaluate((x) => getComputedStyle(x).backgroundColor),
      "rgb(255, 255, 255)",
    );
    assert.equal(
      await p
        .locator("#welcome")
        .evaluate((x) => getComputedStyle(x).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
  }
  await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  await p.goto(url);
  await p.waitForSelector("#salute img");
  assert.equal(await p.locator("body").getAttribute("data-theme"), "Night");
  assert.equal(await p.locator(".country").count(), 0);
  const injected = await p.addStyleTag({
    content:
      "header,h1,#times span{background-color:#141516 !important;color:#ccc !important}",
  });
  await p.click("#dayView");
  await ready();
  await injected.evaluate((n) => n.remove());
  await p.reload();
  await ready();
  await shot("day-laptop");
  assert.equal(await p.innerText("#welcome"), "CHANDNI CHOWK TO CHINA");
  assert.equal(await p.locator(".hero p,.hero small").count(), 0);
  await p.getByRole("button", { name: "Read creator note" }).click();
  await p.waitForSelector(".welcomeNote");
  assert.match(await p.innerText(".welcomeNote"), /khud bhi regularly/);
  assert.doesNotMatch(await p.innerText(".welcomeNote"), /I built|humein/i);
  await p.waitForFunction(
    () => document.querySelector(".founderPortrait")?.naturalWidth > 0,
  );
  assert.equal(await p.innerText(".founder figcaption"), "SHUBHAM KUAMR");
  await shot("creator-note");
  await p.getByRole("button", { name: "Skip tour" }).click();
  await p.waitForSelector("#journey", { state: "hidden" });
  for (const width of [320, 375, 768, 1024, 1051, 1235, 1370]) {
    await p.setViewportSize({ width, height: width < 800 ? 820 : 925 });
    await p.waitForTimeout(180);
    assert(
      await p.evaluate(() => {
        const [heading, clocks, search] = ["welcome", "times", "finder"].map(
          (k) => document.getElementById(k).getBoundingClientRect(),
        );
        return heading.bottom <= clocks.top && clocks.bottom <= search.top;
      }),
    );
    if (width === 375) await shot("day-phone");
    if (width === 1370) await shot("day-admin");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Page overflow " + width,
    );
  }
  await p.click("#newsLens button:last-child");
  assert.match(await p.innerText("#news"), /headline keywords/);
  await p.click("#awardsOpen");await p.click("#tabs button:first-child");
  await p.locator(".pin").nth(0).click();
  await p.locator(".pin").nth(1).click();
  await p.click("#compareStrip button");
  assert.doesNotMatch(
    await p.innerText(".comparison"),
    /Three programmes selected/,
  );
  assert.equal(await p.locator(".compareGrid section").count(),2);
  assert.equal(await p.locator(".budgetTools").count(),0);
  await p.setViewportSize({ width: 375, height: 820 });
  assert(
    await p
      .locator(".comparison")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  );
  await p.setViewportSize({ width: 1370, height: 925 });
  await p.keyboard.press("Escape");
  await p.click(".country");
  await p.waitForFunction(
    () =>
      document.querySelector("#painting").src.endsWith("fuji.webp") &&
      document.querySelector("#painting").naturalWidth > 0,
  );
  assert.match(await p.innerText("#money"), /JPY/);
  assert.match(await p.innerText("#destinationClock"), /Tokyo/);
  assert.equal(await p.innerText("#welcome"), "STUDY IN JAPAN");
  assert(await p.isHidden("#compareStrip"));
  await p.click(".country");
  await p.click("#awardsOpen");await p.waitForSelector("#compareStrip");
  await p.evaluate(() => {
    localStorage.setItem("trip:sample:hideJapan", "true");
    localStorage.setItem("trip:sample:lite", "true");
  });
  await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  await p.goto(url + "?view=day&dest=CN");
  await ready();await p.click("#awardsOpen");
  await p.click("#compareStrip button");
  assert.equal(await p.locator(".compareGrid section").count(),2);
  await p.keyboard.press("Escape");
  await p.route("**/jade.webp*", (route) => route.abort());
  await p.reload();
  await p.waitForSelector("#viewNotice button");
  assert.match(await p.innerText("#viewNotice"), /landscape/);
  await p.unroute("**/jade.webp*");
  await p.getByText("Reload artwork", { exact: true }).click();
  await ready();
  assert(await p.isHidden("#viewNotice"));
  const [beijing, delhi] = await p.evaluate(() => {
    studioUI.tick(new Date("2026-12-17T16:25:00Z"));
    return ["destinationClock", "indiaClock"].map(
      (id) => document.getElementById(id).innerText,
    );
  });
  assert.match(beijing, /Beijing\s*00:25\s*Fri, Dec 18/);
  assert.match(delhi, /New Delhi\s*21:55\s*Thu, Dec 17/);
  assert.deepEqual(errors, []);
  console.log(
    "Signed-in fixture, restored artwork, responsive layout, headlines, persisted estimates, country switch and Day view link passed",
  );
} finally {
  await b?.close();
  server?.kill();
}
