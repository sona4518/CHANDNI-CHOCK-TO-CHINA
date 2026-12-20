import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4637, RADAR_DB: ":memory:" },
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
    await p.goto(process.argv[2] || "http://127.0.0.1:4637/", {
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
  const versions=await p.evaluate(async()=>{
    const original=fetch;
    const old={url:"https://example.edu.cn/a",title:"Scholarship test",org:"Archive sample",posted:"2019-01-01",country:"CN",type:"Funding",deadline:"2026-01-20"};
    const rows=[old,{...old,intake:"2027"},{...old,deadline:"2027-02-01"},{...old,round:"II"},{...old,quote:"Extended"}];
    window.fetch=async(url,...args)=>/^(discovery|field|portals)\.json$/.test(url)?new Response(JSON.stringify(url==="portals.json"?[{notices:rows}]:{notices:rows})):original(url,...args);
    try{await loadNotices()}finally{window.fetch=original}
    const result=notices.filter(x=>x.title===old.title);
    hub.open("All",old.title);
    return [result.length,new Set(result.map(x=>activities.item(x,"Opportunity").key)).size];
  });
  assert.deepEqual(versions,[5,5]);
  await row.getByText("Details",{exact:false}).first().click();
  await p.locator(".sourceProof summary").first().click();
  assert.match(await p.locator(".sourceProof").innerText(),/other records/);
  await p.keyboard.press("Escape");await quick();
  await click("Use app-local folder");await has("Folder connected");
  await click("Mark read & remove");await has("Removed only");await close();
  assert.equal(await p.locator("#cards article").count(),4);
  await p.click("#activityOpen");
  const manage=()=>modal.getByText("Manage this folder",{exact:true}).click();
  await manage();
  await modal.locator("#activitySecret").fill("qa - example passphrase");
  await modal.locator("#activityConfirm").fill("qa - example passphrase");
  await click("Enable encryption");await has("Encrypted.");
  await manage();
  const [download]=await Promise.all([p.waitForEvent("download"),click("Download backup")]);
  const path=await download.path();
  const file=(await import("node:fs")).readFileSync(path,"utf8");
  assert.equal(JSON.parse(file).vault,1);assert(!file.includes("Scholarship test"));
  await click("Lock now");await has("Locked.");
  await modal.locator("#unlockActivity").fill("incorrect");
  const reconnect=()=>modal.getByRole("button",{name:/^Reconnect /}).click();
  await reconnect();await has("No file was replaced");
  await modal.locator("#unlockActivity").fill("qa - example passphrase");
  await reconnect();await has("Folder connected");
  await manage();await click("Clear history");await has("Local history cleared");
  await manage();await modal.locator("input[type=file]").setInputFiles(path);
  await modal.locator("#backupSecret").fill("qa - example passphrase");
  await click("Restore backup");await has("Restored this profile");
  await close();
  assert.equal(await p.locator("#cards article").count(),4);
  await p.evaluate(()=>{
    window.recorded=[];
    window.cctcDB={auth:{getUser:async()=>({data:{user:{id:"sample",user_metadata:{}}}}),updateUser:async v=>{recorded.push(v);return {}}}};
    account={uid:"sample",name:"sample",records:{}};render();
    cctcBulletin.play();
  });
  await p.waitForFunction(()=>recorded.length>0);
  const saved=await p.evaluate(()=>recorded.at(-1).data);
  assert.deepEqual(Object.keys(saved),["cctcReadBulletins"]);assert(saved.cctcReadBulletins.length>=3);
  await p.keyboard.press("Escape");
  await p.evaluate(()=>{
    const ids=recorded.at(-1).data.cctcReadBulletins;
    window.cctcDB.auth.getUser=async()=>({data:{user:{id:"fresh",user_metadata:{cctcReadBulletins:ids}}}});
    account={uid:"fresh",name:"fresh",records:{}};render()
  });
  await p.waitForFunction(()=>!document.getElementById("announcements").classList.contains("unheard"));
  assert.deepEqual(errors,[]);
  console.log("PASS same URL, per-edition removal, lock, wrong password, encrypted backup, restore and simulated announcement sync");
}finally{await browser?.close();server.kill()}
