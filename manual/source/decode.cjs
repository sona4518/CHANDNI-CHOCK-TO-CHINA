const qr = require("../../qa/qacheck/node_modules/jsqr"),
  { PNG } = require("../../qa/qacheck/node_modules/pngjs"),
  fs = require("fs");
const codes = JSON.parse(fs.readFileSync("qa/illustrated-links.json"));
let n = 0;
for (let p = 1; p <= codes.length; p++) {
  let list = codes[p - 1];
  if (!list.length) continue;
  const img = PNG.sync.read(
    fs.readFileSync("tmp/pdfs/page-" + String(p).padStart(2, "0") + ".png"),
  );
  for (const [x, y, size, url] of list) {
    const scale = img.width / 600,
      k = Math.round(size * scale),
      buf = new PNG({ width: k, height: k });
    PNG.bitblt(
      img,
      buf,
      Math.round(scale * x),
      Math.round(scale * (850 - y - size)),
      k,
      k,
      0,
      0,
    );
    let out = qr(new Uint8ClampedArray(buf.data), k, k);
    if (out?.data === url) n++;
    else console.log("failed", p, url);
  }
}
console.log("verified", n);
if (!n || n !== codes.flat().length) process.exitCode = 1;
