import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const s = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4293, RADAR_DB: ":memory:" },
});
await new Promise((r) => s.stdout.once("data", r));
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    serviceWorkers: "block",
    viewport: { width: 960, height: 540 },
  });
  p.on("console", (m) => {
    if (m.text().includes("painted")) console.log(m.text());
  });
  await p.route("**/overture.js", async (r) => {
    const res = await r.fetch();
    await r.fulfill({
      response: res,
      body: (await res.text()).replace(
        "const scene = chooseScene();",
        'const scene = "dawn";',
      ),
    });
  });
  await p.goto((process.argv[2] || "http://127.0.0.1:4293/") + "?intro=1", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForSelector(".film[data-camera=film] video", { timeout: 6500 });
  await p.waitForTimeout(2700);
  const a = await p.screenshot({ path: "qa/dawn-first.png" });
  await p.waitForTimeout(8100);
  const c = await p.screenshot({ path: "qa/dawn-last.png" });
  assert(!a.equals(c));
  await p.click(".film button:not(.filmAudio)");
  await p.waitForSelector(".film", { state: "detached" });
  console.log("Dawn pass");
} finally {
  await b.close();
  s.kill();
}
