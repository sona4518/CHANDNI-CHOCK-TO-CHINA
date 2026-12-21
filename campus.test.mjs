import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const url = process.argv[2] || "http://127.0.0.1:4187/";
const server = process.argv[2]
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, RADAR_DB: ":memory:" },
    });
let b;
try {
  if (server) await new Promise((r) => server.stdout.once("data", r));
  b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  let p = await b.newPage({ viewport: { width: 1400, height: 920 } });
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("requestfailed", (r) =>
    console.log("Failed", r.url().slice(0, 90), r.failure().errorText),
  );
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const shot = async (n) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: "qa/" + n + ".png" });
  };
  const noOverflow = async () =>
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("dialog[open]")].every(
            (d) => d.scrollWidth <= d.clientWidth + 2,
          ),
      ),
    );
  await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
  await p.goto(url);
  await p.waitForSelector("#money svg");
  await p.waitForSelector(".news");
  await click("7D");
  assert.equal(
    (await p.locator(".plot polyline").getAttribute("points")).split(" ")
      .length,
    7,
  );
  await p.fill("#money input", "20000");
  await click("Reverse conversion");
  await click("90D");
  await p
    .getByText(/Daily reference/)
    .first()
    .waitFor({ timeout: 15000 });
  await shot("home");
  console.log(await p.innerText("#money"));
  await click("Sources");
  await p.getByLabel("Filter sources or check status").fill("Peking");
  await p.click("#journey .close");
  await click("Alerts & install");
  await p.getByText("Test local notification").waitFor();
  await p.click("#journey .close");
  await click("Updates");
  assert(!(await p.isVisible(".hero")));
  await p.evaluate(()=>{account={name:"campus@example.test",records:{}};render()});
  await p.click(".dispatch article .actTrigger");
  await click("Use app-local folder");
  await p.locator("#activities").getByText("Folder connected",{exact:false}).first().waitFor();
  await p.locator("#activities").getByRole("button",{name:"Save",exact:true}).click();
  await p.locator("#activities").getByText("Updated in this folder",{exact:false}).waitFor();
  await click("Close My Activities");
  await click("Saved headlines");
  assert.equal(await p.locator(".dispatch article").count(), 1);
  await click("Show latest");
  await shot("updates");
  await click("My applications");
  assert(!(await p.isVisible(".hero")));
  await shot("apply");
  await p.goBack();
  await p.waitForSelector(".dispatch");
  await click("Explore");
  await click("Learn");
  await click("Show meaning");
  await click("I knew it  +10");
  await shot("language");
  await click("Ink");
  await p.waitForSelector(".inkPad svg");
  await click("Animate strokes");
  await click("Battle");
  await p.click(".answers button");
  await click("Continue");
  await click("Mock exam");
  await click("Finish round");
  await p.click(".lab .close");
  await click("Sanctuary");
  await shot("pond");
  await p.getByLabel("Scene").selectOption("3D study room");
  await p.waitForSelector(".lake div canvas");
  await shot("room");
  await click("Start focus");
  await click("Pause");
  await p.click(".sanctuary .close");
  await p.click(".country");
  assert.match(await p.innerText("#money"), /JPY/);
  await click("Learn");
  await click("Kana");
  await p.locator(".answers button").first().click();
  await p.click(".lab .close");
  await p.click("#tool4");
  await p.getByLabel("Colour theme").selectOption("Snow white");
  await shot("settings");
  await click("Tour");
  await shot("passport");
  await p.click("#journey .close");
  for (let width of [320, 375, 768, 1024, 1366]) {
    await p.setViewportSize({ width, height: 850 });
    for (let t of [
      "Explore",
      "Updates",
      "My applications",
      "Learn",
      "Sanctuary",
    ]) {
      console.log(width, t);
      await click(t);
      if (width === 375) await shot("phone" + t);
      await noOverflow();
      if (await p.isVisible(".experience")) await p.click(".experience .close");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Campus UI tests passed");
} finally {
  await b?.close();
  server?.kill();
}
