import { mkdirSync, copyFileSync, writeFileSync } from "node:fs";
mkdirSync("docs", { recursive: true });
for (const name of [
  "index.html",
  "journey.js",
  "journey.css",
  "fuji.png",
  "sw.js",
  "atlas.js",
  "privacy.html",
  "terms.html",
  "config.js",
  "cloud.bundle.js",
  "app.js",
  "style.css",
  "landscape.svg",
  "updates.json",
  "studio.js",
  "studio.css",
  "jade.png",
  "manifest.webmanifest",
  "seal.svg",
  "cctc-120.png",
  "cctc-192.png",
  "cctc-512.png",
])
  copyFileSync(name, "docs/" + name);
writeFileSync("docs/.nojekyll", "");
