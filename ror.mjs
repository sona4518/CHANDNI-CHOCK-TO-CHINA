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
fs.writeFileSync(
  "institutions.json",
  JSON.stringify([...dir.values()], null, 2),
);
console.log("schools", dir.size);
