// Offline 1080p camera pass. Requires Edge, Playwright and imageio-ffmpeg.
import { chromium } from "playwright";
import fs from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
const ff = execFileSync(
  "python",
  ["-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"],
  { encoding: "utf8" },
).trim();
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.setContent('<style>body{margin:0}</style><div class="dawn"></div>');
  await p.addScriptTag({
    content: fs
      .readFileSync("dawn.js", "utf8")
      .replace("1600 /", "1920 /")
      .replace("const start = epoch ?? performance.now();", "const start = 0;")
      .replace("requestAnimationFrame(frame);", "window.paintAt=frame;")
      .replace(
        "antialias: false",
        "antialias: true, preserveDrawingBuffer:true",
      ),
  });
  await p.evaluate(() => {
    paintDawn(document.body);
    if (!window.paintAt) throw Error("missing renderer");
  });
  const out = spawn(
    ff,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "24",
      "-i",
      "pipe:0",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-threads",
      "3",
      "-crf",
      "17",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "qa/lake-temp.mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const finished = once(out, "exit");
  for (let i = 0; i < 408; i++) {
    let data = await p.evaluate((i) => {
      window.paintAt((i * 1000) / 24);
      return document
        .querySelector("canvas")
        .toDataURL("image/jpeg", 0.96)
        .split(",")[1];
    }, i);
    if (!out.stdin.write(Buffer.from(data, "base64")))
      await once(out.stdin, "drain");
    if (i % 60 === 0) console.log(i);
  }
  out.stdin.end();
  if ((await finished)[0]) throw Error("ffmpeg failed");
  fs.copyFileSync("qa/lake-temp.mp4", "lake.mp4");
  execFileSync(ff, [
    "-v",
    "error",
    "-y",
    "-i",
    "lake.mp4",
    "-an",
    "-c:v",
    "libx264",
    "-crf",
    "24",
    "-preset",
    "fast",
    "-threads",
    "4",
    "-g",
    "48",
    "-movflags",
    "+faststart",
    "lake-web.mp4",
  ]);
} finally {
  await browser.close();
}
