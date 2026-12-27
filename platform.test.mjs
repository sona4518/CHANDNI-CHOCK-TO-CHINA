import { chromium, firefox, webkit } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const root = process.argv[2] || "http://127.0.0.1:4196/";
const local = !process.argv[2];
fs.mkdirSync("qa", { recursive: true });
const server = local
  ? spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, RADAR_DB: ":memory:", PORT: "4196" },
    })
  : null;
if (server) await new Promise((r) => server.stdout.once("data", r));
const targets = [
  ["Edge", chromium, { channel: "msedge" }, 1235],
  ["Chrome", chromium, { channel: "chrome" }, 393],
  ["Firefox", firefox, {}, 1280],
  ["WebKit", webkit, {}, 390],
  ["Tablet", webkit, {}, 820],
];
try {
  for (const [name, engine, opt, width] of targets) {
    let b;
    try {
      console.log("Testing", name);
      b = await engine.launch({ ...opt, timeout: 15000 });
      const p = await b.newPage({
        viewport: { width, height: 820 },
        hasTouch: width < 900,
        ...(width < 900
          ? {
              userAgent:
                name === "Chrome"
                  ? "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36"
                  : "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
            }
          : {}),
        colorScheme: "dark",
        serviceWorkers: "block",
        ...(width < 900 && engine !== firefox ? { isMobile: true } : {}),
      });
      p.setDefaultTimeout(10000);
      const errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(name, e.message);
      });
      await p.route("**/cloud.bundle.js", (r) =>
        r.fulfill({
          body: "window.cloudAccount=async()=>({})",
          contentType: "text/javascript",
        }),
      );
      await p.addInitScript(() =>
        localStorage.setItem(
          "radar:prefs",
          JSON.stringify({
            theme: "Night",
            reading: "Standard",
            motion: false,
            lang: "English",
          }),
        ),
      );
      await p.addInitScript(() => localStorage.setItem("cctcFilm", "false"));
      await p.goto(root);
      const click = (selector) => p.locator(selector).first().click();
      await p.waitForSelector("#awardsOpen");
      if (
        name === "Edge" &&
        fs.existsSync("qa/node_modules/darkreader/darkreader.js")
      ) {
        await p.addScriptTag({
          path: "qa/node_modules/darkreader/darkreader.js",
        });
        await p.evaluate(() => DarkReader.enable());
      }
      await click("#dayView");
      await p.waitForSelector("#painting");
      if(await p.isVisible("#rateToggle")&&!await p.isVisible("#money"))await p.click("#rateToggle");
      await p.waitForSelector("#money svg");
      await p.waitForTimeout(400);
      assert.equal(
        await p
          .locator("body > header")
          .evaluate((h) => getComputedStyle(h).backgroundColor),
        "rgb(255, 255, 255)",
      );
      const fit = async () =>
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "overflow",
        );
      await fit();
      await p.screenshot({ path: "qa/" + name + "-home.png" });
      await click("#getApp");
      await p.waitForSelector(".installer[open]");
      assert.equal(
        await p.inputValue(".shareKit input"),
        "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/",
      );
      await p.waitForFunction(
        () => document.querySelector(".shareKit img").naturalWidth > 0,
      );
      await p.screenshot({ path: "qa/" + name + "-share.png" });
      assert(
        await p
          .locator(".installer")
          .evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
      );
      await click(".installer .close");
      await click("#awardsOpen");
      await click("#tabs button:nth-child(2)");
      await click("#tabs button:first-child");
      await click("#cards .actions button");
      await click("#detail .close");
      await click("#alerts");
      await click("#inbox .close");
      for (const t of ["Updates", "My applications", "Explore"]) {
        await click('nav [data-tab="' + t + '"]');
        await fit();
      }
      await click(".country");
      await p.waitForSelector('#painting[src="fuji.webp"]');
      assert.match(await p.innerText("#destinationClock"), /Tokyo/);
      await click("#tool4");
      await click("#studio .close");
      await click("#learn");
      await p.waitForSelector(".lab");
      await click(".lab .close");
      await click("#garden");
      await p.waitForSelector(".sanctuary");
      await click(".sanctuary .close");
      await p.evaluate(() => {
        const ev = new Event("beforeinstallprompt", { cancelable: true });
        ev.prompt = async () => {
          window.prompted = true;
        };
        ev.userChoice = Promise.resolve({ outcome: "accepted" });
        window.dispatchEvent(ev);
      });
      await click("#getApp");
      await p.getByText("Install CCTC", { exact: true }).click();
      assert(await p.evaluate(() => window.prompted));
      assert.deepEqual(errors, []);
      console.log(name, b.version(), width, "passed");
    } catch (e) {
      console.error(name, e.message.slice(0, 370));
      process.exitCode = 1;
    } finally {
      await b?.close();
    }
  }
} finally {
  server?.kill();
}
