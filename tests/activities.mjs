import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4549, RADAR_DB: ":memory:" },
});
await once(server.stdout, "data");
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
  const p = await browser.newPage({
    viewport: { width: 1390, height: 900 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(9500);
  const errors = [],
    posts = [];
  p.on("pageerror", (err) => {
    console.log(err.message);
    errors.push(err.message);
  });
  p.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  p.on("dialog", (d) => d.accept());
  const modal = p.locator("#activities");
  const click = (name) =>
    modal.getByRole("button", { name, exact: true }).first().click();
  const close = () => click("Close My Activities");
  const sign = async (id) => {
    await p.evaluate((id) => {
      account = { name: id + "@example.test", records: {} };
      render();
    }, id);
    await p.waitForTimeout(500);
  };
  const start = async () => {
    await p.goto(process.argv[2] || "http://127.0.0.1:4549/", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await p.waitForSelector("#activityOpen", { state: "attached" });
    await p.waitForTimeout(1150);
    await p.evaluate(() => document.querySelector(".film button")?.click());
  };
  const shot = async (s) => {
    if (!process.argv[2])
      await modal.screenshot({ path: "qa/guide-" + s + ".png" });
  };
  const has = async (s) =>
    modal.getByText(s, { exact: false }).first().waitFor();
  const row = p.locator("#cards article").first();
  const quick = () => row.locator(".actTrigger").click();
  await start();
  await p.click("#activityOpen");
  await has("Please sign in");
  await close();
  await sign("test-activity-one");
  await p.click("#awardsOpen");await p.click("#tabs button:first-child");
  const base = await p.locator("#cards h3").allTextContents();
  assert.equal(base.length, 10);
  await quick();
  await has("Connect a folder");
  await shot("folder");
  await click("Use app-local folder");
  await has("Folder connected");
  await click("Save");
  await has("Updated in this folder");
  await click("Shortlist");
  await has("Remove from shortlist");
  await click("Mark read");
  await has("Mark unread");
  await shot("record");
  await click("Mark read & remove");
  await has("Removed only");
  assert(!(await p.locator("#cards h3").allTextContents()).includes(base[0]));
  await click("Undo removal");
  await has("Mark read & remove");
  assert.equal(await row.locator("h3").innerText(), base[0]);
  await close();
  await p.evaluate(() => navigate("My applications"));
  await p.waitForTimeout(200);
  assert.equal(await row.locator("h3").innerText(), base[0]);
  await p.evaluate(() => navigate("Explore"));await p.click("#awardsOpen");await p.click("#tabs button:first-child");
  await quick();
  await click("Mark read & remove");
  await has("Removed only");
  await close();
  await sign("test-activity-two");
  assert.equal(await row.locator("h3").innerText(), base[0]);
  await p.click("#activityOpen");
  await click("Use app-local folder");
  await has("No matching activities");
  await close();
  await start();
  await sign("test-activity-one");
  await p.click("#activityOpen");
  await has("Removed");
  await click("Removed");
  await has(base[0]);
  await click("Restore");
  await has("No matching activities");
  await click("History");
  assert.equal(await modal.locator("article").count(), 7);
  await shot("timeline");
  await close();
  const fake = () =>
    p.evaluate(() => {
      const x = {
        org: "Campus demo",
        url: "https://example.org/call",
        title: "New call",
        date: "2026-12-01",
      };
      feed = { ...feed, items: [x, { ...x, date: "2026-12-10" }] };
      navigate("Updates");
    });
  await fake();
  await quick();
  await click("Mark read & remove");
  await has("Removed only");
  await close();
  assert.equal(await p.locator("#cards article").count(), 1);
  assert.match(await row.innerText(), /10 Dec/);
  await p.setViewportSize({ width: 375, height: 760 });
  await p.evaluate(() => activities.open());
  await click("Saved");
  await has(base[0]);
  await shot("activitiesMobile");
  assert(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await click("Delete record");
  await has("Activity deleted");
  await modal.locator("summary").first().click();
  await click("Clear history");
  await has("Local history cleared");
  await close();
  assert.equal(await p.locator("#cards article").count(), 2);
  await p.evaluate(() => {
    account = {};
    render();
    activities.open();
  });
  await has("Please sign in");
  await close();
  // Simulate picker acceptance using a real origin-private directory in the test context.
  await sign("test-activity-picker");
  await p.evaluate(()=>{
    window.showDirectoryPicker=async()=> (await navigator.storage.getDirectory()).getDirectoryHandle("Mock-drive",{create:true});
  });
  await p.evaluate(()=>navigate("Explore"));await p.click("#awardsOpen");await p.click("#tabs button:first-child");
  await quick();
  await click("Choose or create folder");
  await has("Folder connected");
  await click("Save");await has("Updated in this folder");
  await click("Browse My Activities");
  await modal.locator("summary").first().click();await click("Disconnect folder");await has("Connect a folder");
  await click("Choose or create folder");await has(base[0]);await close();
  await p.evaluate(async()=>{
    const dir=await window.showDirectoryPicker();
    const file=await dir.getFileHandle((await dir.keys().next()).value);
    const data=JSON.parse(await (await file.getFile()).text());
    if(data.history.length!==1 || !data.entries[0].saved)throw Error("Missing history");
    const stream=await file.createWritable();await stream.write("broken-file");await stream.close();
  });
  await quick();await click("Mark read");
  await has("Could not save");
  assert.equal(await p.evaluate(async()=>{
    const dir=await window.showDirectoryPicker();
    return (await (await dir.getFileHandle((await dir.keys().next()).value)).getFile()).text();
  }),"broken-file");
  await close();
  assert.deepEqual(errors, []);
  assert(
    !posts.some((u) => u.includes("/applications") || u.endsWith("/account")),
  );
  console.log(
    "PASS guest, device folder, save, local shortlist, read, hide, undo, restore, account isolation, reload, new version, delete/clear, mobile layout",
  );
} finally {
  await browser?.close();
  server.kill();
}
