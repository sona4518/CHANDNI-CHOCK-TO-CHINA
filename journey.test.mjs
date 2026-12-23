import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:4842/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: 4842, RADAR_DB: ":memory:" },
    });
let b;
try {
  if (server) await new Promise((r) => server.stdout.once("data", r));
  b = await chromium.launch({ channel: "msedge" });
  const page = await b.newPage({ viewport: { width: 375, height: 820 } });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const click = (t) =>
    page.getByRole("button", { name: t, exact: true }).first().click();
  const close = () => page.locator("#journey .close").click();
  await page.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  await page.goto(url);
  await page.waitForSelector(".news");
  await page.locator(".country").click();
  await page.click("#awardsOpen");await page.click("#tabs button:first-child");
  await page.getByText("MEXT Scholarships", { exact: true }).first().waitFor();
  assert.equal(
    await page
      .locator("#cards")
      .innerText()
      .then((t) => t.includes("UCAS")),
    false,
  );
  assert.match(await page.innerText("#news"), /Japan|Tokyo|Waseda|Kyoto/);
  await page.screenshot({ path: "qa/japan.png" });
  for (const size of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width: size, height: 820 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + size,
    );
  }
  await click("Japanese");
  await click("Next card →");
  await close();
  await click("Atlas");
  await click("● Kyoto");
  await close();
  await page.locator(".country").click();
  await click("Hide Explore Japan");
  assert.equal(await page.locator(".country").count(), 0);
  await page.click("#tool4");
  await page.getByLabel("Show Japan switch").check();
  await page.getByLabel("Surface").selectOption("Liquid crystal");
  await page.getByLabel("Colour theme").selectOption("Sepia");
  await click("Replay opening");
  assert.equal(await page.locator(".film button:not(.filmAudio)").count(), 1);
  await page.locator(".film button:not(.filmAudio)").click();
  await page.locator(".film").waitFor({ state: "detached" });
  await page.waitForFunction(
    () => navigator.serviceWorker.controller?.state === "activated",
  );
  assert(
    await page.evaluate(async () => !!(await caches.match(location.href))),
  );
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.click("#awardsOpen");await page.click("#tabs button:first-child");
  await page.waitForSelector("#cards article");
  await click("Mandarin");
  await close();
  await page.context().setOffline(false);
  await page.context().close();
  console.log("Offline, themes, tour entry, Japan, Atlas, phone passed");
  if (server) {
    // The offline tab has closed. Use a fresh context for the signed-in flow.
    const p = await b.newPage();
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.route("**/cloud.bundle.js", (r) =>
      r.fulfill({
        contentType: "application/javascript",
        body: `
let profile=null,rows=[],mockBoard=[]
window.cloudAccount=async()=>({uid:'demo',name:'demo@example.org',editor:true,records:{}})
window.cctcDB={from(name){return {select(){return this},maybeSingle(){return {data:profile}},upsert(x){profile=x;return this},single(){return {data:profile}},eq(){return this},order(){return {data:rows,limit(){return {data:name==='cctc_board'?mockBoard:[]}}}},insert(x){if(name==='cctc_board')mockBoard.push({...x,id:'qa-post',state:'pending',created:new Date().toISOString()});else rows.push(x);return {data:null}}}}}`,
      }),
    );
    await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
    const start = Date.now();
    const response = await p.goto(url, {waitUntil:"domcontentloaded"});
    assert(response.ok());
    await p.getByText("Make this space yours").waitFor();
    console.log("Profile ready in", Date.now() - start, "ms");
    await p.keyboard.press("Escape");
    assert(await p.isVisible("#journey"));
    assert(!await p.isVisible(".personalChoice"));
    await p.getByLabel("Target qualification").selectOption("Master");
    await p.getByLabel("Subjects ·").fill("Media");
    assert.equal(await p.getByLabel("Monthly budget").count(),0);
    await p.locator(".studyForm select").nth(1).selectOption({index:1});
    await p.getByLabel("Study language").selectOption("English");
    await p.getByLabel("Planned start").selectOption("Flexible");
    await p.locator(".interestGrid input").first().check();
    assert(!await p.isVisible(".personalChoice"));
    await p.getByLabel("Profile image").setInputFiles("cctc-120.png");
    await p.waitForSelector("#journey img");
    await p.getByText("Show everything",{exact:true}).click();
    await p.getByText("Save profile").click();
    await p.getByText("A note from the creator →").click();
    await p.getByText("Show me around →").click();
    for (let i = 0; i < 4; i++)
      await p.getByText("Next →", { exact: true }).click();
    await p.getByText("Enter CCTC").click();
    await p.locator("#journey .solid").click();
    assert.match(await p.innerText("#salute"), /Shubham Kumar/);
    await p.getByText("Planner", { exact: true }).click();
    await p
      .getByPlaceholder("e.g. Request a reference")
      .fill("Request transcript");
    await p.getByText("Add to planner").click();
    await p.getByText(/Request transcript ·/).waitFor();
    await p.click("#journey .close");
    await p.getByRole("button", { name: "Matches", exact: true }).click();
    await p.getByLabel("Filter suggestions").selectOption("Funding only");
    await p.getByLabel("Compare", { exact: true }).first().check();
    await p.getByText("Compare your choices").waitFor();
    await p.click("#journey .close");
    await p.getByRole("button", { name: "Community", exact: true }).click();
    await p
      .getByRole("combobox", { name: "Room", exact: true })
      .selectOption("Events");
    await p.getByLabel("Message", { exact: true }).fill("Campus open house");
    await p.getByText("Send for review").click();
    await p
      .locator("#journey article")
      .getByText("Campus open house")
      .waitFor();
    await p.click("#journey .close");
    await p.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      let saved = false;
      Object.defineProperty(window, "Notification", {
        value: {
          permission: "granted",
          requestPermission: async () => "granted",
        },
      });
      const device = {
        endpoint: "https://example.invalid/mock",
        toJSON() {
          return { endpoint: this.endpoint, keys: {} };
        },
      };
      Object.defineProperty(registration, "pushManager", {
        value: {
          getSubscription: async () => (saved ? device : null),
          subscribe: async () => device,
        },
      });
      const old = window.cctcDB.from;
      window.cctcDB.from = (name) =>
        name !== "cctc_devices"
          ? old(name)
          : {
              upsert() {
                saved = true;
                return { data: null };
              },
              select() {
                return this;
              },
              eq() {
                return this;
              },
              maybeSingle() {
                return {
                  data: saved
                    ? { news: true, tasks: true, country: "CN" }
                    : null,
                };
              },
            };
      window.cctcDB.functions = { invoke: async () => ({ data: { sent: 1 } }) };
      const oldFetch = window.fetch;
      window.fetch = (url, ...args) =>
        String(url).endsWith("/cctc-delivery")
          ? Promise.resolve(Response.json({ key: "fixture" }))
          : oldFetch(url, ...args);
    });
    await p
      .getByRole("button", { name: "Alerts & install", exact: true })
      .first()
      .click();
    await p.getByText(/Device not registered yet/).waitFor();
    await p.getByText("Save device alerts").click();
    await p.getByText(/Device saved on server/).waitFor();
    await p.getByText("Send server test").click();
    await p.getByText(/Push service accepted/).waitFor();
    await p.click("#journey .close");
    await p.getByRole("button", { name: "Review", exact: true }).click();
    await p.getByText("Approve", { exact: true }).waitFor();
    console.log(
      "Mock account photo, greeting, note, tour, planner, comparison, event post and review passed",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b?.close();
  server?.kill();
}
