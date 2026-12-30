import { chromium, webkit, devices } from "playwright";
import { spawn } from "node:child_process";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, RADAR_DB: ":memory:", PORT: "4818" },
});
await new Promise((r) => server.stdout.once("data", r));
try {
  for (const [name, engine, base, w, height] of [
    ["Windows", chromium, null, 1380, 856],
    ["Mac", webkit, null, 1300, 815],
    ...(process.env.CCTC_SKIP_ANDROID ? [] : [["Android", chromium, "Pixel 7", 412, 890]]),
    ["iPhone", webkit, "iPhone 13", 390, 844],
    ["iPad", webkit, "iPad Pro 11", 834, 1100],
  ]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: "msedge" } : {},
    );
    try {
      const p = await browser.newPage({
        ...devices[base],
        viewport: { width: w, height },
        deviceScaleFactor: 1,
        serviceWorkers: "block",
        colorScheme: "light",
      });
      await p.addInitScript(() => {
        localStorage.setItem("cctcFilm","false");
        localStorage.setItem("trip:guest:rotateStyle","false");
      });
      await p.addLocatorHandler(p.locator("#lantern[open]"),async()=>p.getByLabel("Close for now",{exact:true}).click());
  p.setDefaultTimeout(40000);
      await p.route("**/*", r => ["http://127.0.0.1:4818/","data:","blob:"].some(prefix=>r.request().url().startsWith(prefix))? r.continue() : r.fulfill({status:503, headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
      await p.goto("http://127.0.0.1:4818/", { waitUntil: "domcontentloaded" });
      const click = (s) => p.locator(s).first().click();
      const shot = async (id) => {
        console.log("Guide image",id);
        await p.waitForTimeout(650);
        await p.screenshot({ path: "qa/guide-" + id + ".png" });
      };
      await p.waitForSelector("#awardsOpen");
      await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
      await shot(name);
      await click("#getApp");
      await shot(name + "-install");
      await click(".installer .close");
      if (name === "Windows") {
        await click("#login");
        await p.waitForSelector("#google");
        await shot("signin");
        await click("#auth .close");
        await p.locator("#researchLaunch").scrollIntoViewIfNeeded();
        await shot("tiles");
        await click("[data-rs=themes]");
        await p.waitForSelector("#results article");
        await p.evaluate(async()=>{const a=new Image();a.src="silk.png";await a.decode()});
        await shot("portrait");
        await p.locator("#topicMap").evaluate((n) => n.scrollIntoView());
        await shot("grid");
        await click("[data-do=timeline]");
        await p.locator("#trends").evaluate((n) => n.scrollIntoView());
        await shot("graph");
        await p.locator(".scroll").evaluate((n) => n.scrollIntoView());
        await shot("matrix");
        await click('[data-do="page:monitor"]');
        await p.locator("#results").evaluate((n) => n.scrollIntoView());
        await shot("feed");
        await click("#results h3 button");
        await shot("paper");
        await p.locator("#note").scrollIntoViewIfNeeded();
        await shot("note");
        await click("[data-do=back]");
        await click('[data-do="page:directory"]');
        await shot("directory");
        await click("[data-do=exit]");
        await click('[data-tab="Updates"]');
        await shot("updates");
        await click('[data-tab="Explore"]');
        await click(".country");
        await p.waitForSelector('#painting[src="fuji.webp"]');
        await shot("japan");
      }
      if (name === "Windows") await click(".country");
      await click("#minimalSwitch");
      await p.reload({waitUntil:"domcontentloaded"});
      await p.waitForSelector("#painting:not([hidden])");
      await p.evaluate(()=>scrollTo(0,0));
      if(name==="Windows") await p.setViewportSize({width:w,height:956});
      await p.waitForTimeout(1000);
      await shot(name+"-minimal");
      if(name==="Windows") await p.setViewportSize({width:w,height});
      if (name === "Windows") {
        await click("#awardsOpen");
        await click("#advancedAwards summary");
        await shot("filters");
        await click("#backHome");
        await p.fill("#q","journalism");
        await click("#goSearch");
        await p.waitForSelector("#searchResults details");
        await shot("search");
      }
      console.log(name);
    } catch (e) {
      process.exitCode = 1;
      console.error(e.message.slice(0, 180));
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
}
