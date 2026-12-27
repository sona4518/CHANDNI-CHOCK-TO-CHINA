import fs from "node:fs";
const dir = new Map();
for (let page = 1; page <= 130 && dir.size < 650; page++) {
  try {
    const resp = await fetch(
      "https://api.ror.org/v2/organizations?filter=country.country_code:CN,types:education&page=" +
        page,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!resp.ok) {
      console.log(resp.status);
      break;
    }
    for (let x of (await resp.json()).items) {
      let org = x.names.find((n) => n.types.includes("ror_display"))?.value,
        zh = x.names.find((n) => n.lang === "zh")?.value || "",
        u = x.links.find((l) => l.type === "website")?.value;
      if (
        !u ||
        !/University|College|Institute of Technology/i.test(org) ||
        /School|Hospital|Clinic|Attached|affiliated|department/i.test(org)
      )
        continue;
      let h = new URL(u).hostname;
      if (!/^[a-z0-9.-]+\.edu\.cn$/.test(h)) continue;
      dir.set(h, { org, zh, url: "https://" + h + "/", ror: x.id });
    }
  } catch (e) {
    console.log(e.message);
  }
  await new Promise((r) => setTimeout(r, 440));
}
if (dir.size < 600)
  throw Error("Incomplete directory. Keep the previous index.");
// ROR may retain the historic name and bbmc.edu.cn address until the next update.
// https://www.moe.gov.cn/srcsite/A03/s181/202312/t20231214_1094624.html
// Reapply confirmed website migrations only when the same institution still
// supplies the retired host. Do not override newer ROR changes.
// https://itsc.bnbu.edu.cn/en/info/1437/5427.htm
// https://en.bjtu.edu.cn/AboutBJTU/index.htm
const migrated = new Map([
  ["https://ror.org/01yj56c84", ["en.njtu.edu.cn", "https://en.bjtu.edu.cn/"]],
  ["https://ror.org/04snvc712", ["uic.edu.cn", "https://www.bnbu.edu.cn/en/"]],
]);
for(const school of dir.values()){
  const move = migrated.get(school.ror);
  if (move && new URL(school.url).hostname === move[0]) school.url = move[1];
  if(school.ror==="https://ror.org/01f8qvj05" && new URL(school.url).hostname==="www.bbmc.edu.cn")
    Object.assign(school,{org:"Bengbu Medical University",zh:"蚌埠医科大学",url:"https://www.bbmu.edu.cn/"});
}
fs.writeFileSync(
  "institutions.json",
  JSON.stringify([...dir.values()], null, 2),
);
console.log("schools", dir.size);
