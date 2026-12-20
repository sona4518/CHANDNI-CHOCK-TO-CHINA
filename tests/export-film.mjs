import { chromium } from "playwright";
import fs from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
const ff = execFileSync(
  "python",
  ["-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"],
  { encoding: "utf8" },
).trim();
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.setContent(
    "<style>body{margin:0}.film.crossing{position:absolute;inset:0;background:transparent!important}.dawn,button{display:none}</style>",
  );
  await p.addStyleTag({ path: "overture.css" });
  let s = fs
    .readFileSync("overture.js", "utf8")
    .replace("const scene = chooseScene();", 'const scene = "dawn";')
    .replace(
      "const ctx = new AC();",
      "const ctx = new OfflineAudioContext(2,48000*17,48000);",
    )
    .replace('ctx.state !== "running"', "false")
    .replace(
      "    wake();",
      "    orchestrate();mix.gain.setTargetAtTime(.0001,15,.32);window.audioOut=ctx.startRendering();",
    )
    .replace("setTimeout(() => finish(false), short ? 3100 : 15100)", "0")
    .replace('if (!short && scene === "dawn")', "if(false)")
    .replace("else if (!short) wind(film, scene);", "");
  await p.addScriptTag({ content: s });
  await p.evaluate(() => {
    cctcOpening(false);
    window.anims = document.getAnimations();
    anims.forEach((a) => a.pause());
  });
  let pcm = await p.evaluate(async () => {
    const buf = await window.audioOut,
      l = buf.getChannelData(0),
      r = buf.getChannelData(1);
    let arr = new Float32Array(l.length * 2);
    for (let i = 0; i < l.length; i++) {
      arr[2 * i] = l[i];
      arr[2 * i + 1] = r[i];
    }
    let text = "",
      bytes = new Uint8Array(arr.buffer);
    for (let i = 0; i < bytes.length; i += 16384)
      text += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return btoa(text);
  });
  fs.writeFileSync("qa/score.f32", Buffer.from(pcm, "base64"));
  const proc = spawn(
    ff,
    [
      "-loglevel",
      "error",
      "-y",
      "-i",
      "lake.mp4",
      "-f",
      "image2pipe",
      "-framerate",
      "24",
      "-i",
      "pipe:0",
      "-f",
      "f32le",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-i",
      "qa/score.f32",
      "-filter_complex",
      "[0:v][1:v]overlay=0:240,fade=out:st=15.35:d=1.65[v]",
      "-map",
      "[v]",
      "-map",
      "2:a",
      "-t",
      "17",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-threads",
      "3",
      "-crf",
      "18",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "qa/CCTC-Sunrise.mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = once(proc, "exit");
  for (let i = 0; i < 408; i++) {
    await p.evaluate(
      (t) => anims.forEach((a) => (a.currentTime = t)),
      (i * 1000) / 24,
    );
    const shot = await p.screenshot({
      clip: { x: 0, y: 240, width: 1920, height: 600 },
      omitBackground: true,
    });
    if (!proc.stdin.write(shot)) await once(proc.stdin, "drain");
    if (i % 96 === 0) console.log(i);
  }
  proc.stdin.end();
  if ((await done)[0]) throw Error("mux");
} finally {
  await b.close();
}
