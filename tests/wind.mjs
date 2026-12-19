import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const s = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4296, RADAR_DB: ":memory:" },
});
await new Promise((r) => s.stdout.once("data", r));
const b = await chromium.launch({ channel: "msedge" });
try {
  for (let scene of ["sentinel", "silk"]) {
    const p = await b.newPage({
      viewport: { width: 1440, height: 810 },
      serviceWorkers: "block",
    });
    await p.route("**/overture.js", async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body: (await res.text()).replace(
          "const scene = chooseScene();",
          'const scene = "' + scene + '";',
        ),
      });
    });
    await p.addInitScript(() => {
      const orig = WebGLRenderingContext.prototype.drawElements;
      let last = 0,
        first;
      WebGLRenderingContext.prototype.drawElements = function (...a) {
        orig.call(this, ...a);
        if (
          !this.canvas.dataset.surface ||
          window.diff ||
          performance.now() - last < 1400
        )
          return;
        const w = this.canvas.width,
          h = this.canvas.height;
        const buffer = new Uint8Array(w * h * 4);
        this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, buffer);
        if (!first) {
          first = buffer;
          last = performance.now();
          return;
        }
        let diff = [];
        for (const [x0, y0, x1, y1] of [
          [0.467, 0.18, 0.53, 0.29],
          [0.466, 0.57, 0.54, 0.77],
          [0.16, 0.26, 0.35, 0.45],
          [0.15, 0.54, 0.28, 0.73],
          [0.43, 0.43, 0.57, 0.53],
        ]) {
          let n = 0;
          for (let x = Math.floor(x0 * w); x < x1 * w; x++)
            for (let y = Math.floor(y0 * h); y < y1 * h; y++) {
              const idx = ((h - y - 1) * w + x) * 4;
              if (Math.abs(buffer[idx] - first[idx]) > 3) n++;
            }
          diff.push(n);
        }
        window.diff = diff;
      };
    });
    await p.goto("http://127.0.0.1:4296/?intro=1", {
      waitUntil: "domcontentloaded",
    });
    await p.waitForFunction(() => window.diff, {}, { timeout: 13500 });
    let d = await p.evaluate(() => window.diff);
    console.log(scene, d);
    assert(d[0] === 0);
    assert(
      scene === "sentinel" ? d[1] > 100 && d[4] > 0 : d[2] > 100 && d[3] > 100,
    );
    await p.close();
  }
} finally {
  await b.close();
  s.kill();
}
