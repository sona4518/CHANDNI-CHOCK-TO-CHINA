const { chromium } = require("playwright"),
  fs = require("fs"),
  { spawn } = require("child_process");
const posters = process.argv.includes("--art");
if (posters) fs.mkdirSync("manual/art", { recursive: true });
const srv = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4244, RADAR_DB: ":memory:" },
});
(async () => {
  await new Promise((r) => srv.stdout.once("data", r));
  const b = await chromium.launch({
    channel: "msedge",
    args: posters
      ? [
          "--disable-gpu",
          "--disable-gpu-compositing",
          "--disable-accelerated-2d-canvas",
        ]
      : [],
  });
  try {
    const p = await b.newPage({
      viewport: posters
        ? { width: 1920, height: 1080 }
        : { width: 1320, height: 794 },
      deviceScaleFactor: posters ? 4 : 1,
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(7000);
    p.on("pageerror", console.error);
    const shot = async (name) => {
      await p.waitForTimeout(380);
      await p.screenshot({ path: "qa/guide-" + name + ".png" });
    };
    for (const [n, code] of [
      [0, "dawn"],
      [0.49, "silk"],
      [0.95, "sentinel"],
    ]) {
      await p.addInitScript(() => {
        const orig = window.setTimeout;
        window.setTimeout = (fn, t, ...args) =>
          orig(fn, t === 15100 ? 120000 : t, ...args);
        localStorage.removeItem("cctc:lastScene");
        localStorage.setItem("cctc:filmQueue",JSON.stringify([["dawn","silk","sentinel"][Math.round(2*Number(new URLSearchParams(location.search).get("stub")))]]));
        Math.random = () =>
          Number(new URLSearchParams(location.search).get("stub"));
      });
      await p.goto("http://127.0.0.1:4244/?intro=1&stub=" + n, {
        waitUntil: "domcontentloaded",
      });
      const film = p.locator(".film");
      await film.waitFor();
      if ((await film.getAttribute("data-scene")) !== code)
        throw Error("Unexpected scene " + code);
      for (const [name, t] of [
        ["zh14", 3200],
        ["ja14", 7750],
        ["hi14", 13600],
      ]) {
        await film.evaluate(
          (f, t) =>
            f.getAnimations({ subtree: true }).forEach((a) => {
              a.pause();
              a.currentTime = t;
            }),
          t,
        );
        if (!posters) await shot((n === 0 ? "" : code) + name);
        else if (
          { dawn: "zh14", silk: "ja14", sentinel: "hi14" }[code] === name
        ) {
          await p.evaluate(() => {
            const film = document.querySelector(".film");
            document
              .querySelectorAll("body > *:not(.film)")
              .forEach((e) => (e.style.visibility = "hidden"));
            film.style.background = "#0b2026";
            window.requestAnimationFrame = () => 1;
          });
          await p.waitForTimeout(500);

          await p.addStyleTag({
            content:
              ".film button{visibility:hidden!important}.film,.film *{will-change:auto!important}",
          });
          await p.evaluate(async () => {
            await document.fonts.ready;
            for (let a of document
              .querySelector(".film")
              .getAnimations({ subtree: true })) {
              if (!a.effect.pseudoElement) {
                a.commitStyles();
                a.cancel();
              }
            }
          });
          await p.waitForTimeout(700);
          if (code !== "dawn") {
            await p.screenshot({
              path: "manual/art/CCTC-" + code + ".jpg",
              quality: 95,
            });
            continue;
          }
          const tiles = [];
          for (let row = 0; row < 3; row++)
            for (let col = 0; col < 3; col++) {
              const clip = {
                x: col * 640,
                y: row * 360,
                width: 640,
                height: 360,
              };
              const part = await p.screenshot({ type: "png", clip });
              tiles.push("data:image/png;base64," + part.toString("base64"));
            }
          const jpeg = await p.evaluate(async (tiles) => {
            const out = document.createElement("canvas");
            out.width = 7680;
            out.height = 4320;
            const ctx = out.getContext("2d");
            for (let i = 0; i < tiles.length; i++) {
              const im = new Image();
              im.src = tiles[i];
              await im.decode();
              ctx.drawImage(im, (i % 3) * 2560, Math.floor(i / 3) * 1440);
            }
            return out.toDataURL("image/jpeg", 0.95).split(",")[1];
          }, tiles);
          fs.writeFileSync(
            "manual/art/CCTC-" + code + ".jpg",
            Buffer.from(jpeg, "base64"),
          );
          console.log(code);
        }
      }
      if (posters) continue;
      await p.click(".film button");
      await film.waitFor({ state: "detached" });
    }
    if (posters) return;
    await p
      .locator("#researchLaunch")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    if (!posters) await shot("bars14");
  } finally {
    await b.close();
  }
})()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => srv.kill());
