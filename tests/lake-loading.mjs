import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4826, RADAR_DB: ":memory:" },
});
await once(server.stdout, "data");
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const kind of ["slow", "missing", "narrow", "early", "normal"]) {
    const p = await b.newPage({
      viewport: {
        width: kind === "narrow" ? 390 : 960,
        height: kind === "narrow" ? 844 : 540,
      },
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    let calls = 0;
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
    await p.route("**/lake-web.mp4", async (r) => {
      calls++;
      if (kind === "missing") return r.abort();
      if ((kind === "early" || kind === "slow") && calls === 1)
        await delay(2600);
      if (!p.isClosed()) await r.continue().catch(() => {});
    });
    await p.goto((process.argv[2] || "http://127.0.0.1:4826/") + "?intro=1", {
      waitUntil: "domcontentloaded",
    });
    const film = p.locator(".film");
    await film.waitFor();
    if (["slow", "missing", "narrow"].includes(kind)) {
      await p.waitForSelector('[data-camera="live"] .dawn canvas', {
        timeout: 4200,
      });
      if (kind === "narrow") assert.equal(calls, 0);
    }
    if (["normal", "slow"].includes(kind)) {
      await p.waitForSelector('[data-camera="film"] video', { timeout: 10000 });
      await p.waitForTimeout(650);
      const m = await p
        .locator(".dawn video")
        .evaluate((e) => [e.videoWidth, e.videoHeight, e.currentTime]);
      console.log(kind, m);
      assert.equal(m[0], 1920);
      assert.equal(m[1], 1080);
      assert(m[2] > (kind === "slow" ? 2 : 0.35));
      assert.equal(await p.locator(".dawn canvas").count(), 0);
    }
    await p.keyboard.press("Escape");
    await film.waitFor({ state: "detached", timeout: 2200 });
    if (kind === "early") await p.waitForTimeout(2850);
    assert.equal(
      await p.locator(".film, .dawn canvas, .dawn video").count(),
      0,
    );
    assert.deepEqual(errors, []);
    console.log("PASS", kind, calls);
    await p.close();
  }
} finally {
  await b.close();
  server.kill();
}
