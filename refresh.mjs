import editions from "./editions.js";
import { load } from "cheerio";
import fs from "node:fs";
import net from "node:net";
import { setDefaultResultOrder } from "node:dns";
// Allow cross-region connections time to complete before switching IP families.
setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamilyAttemptTimeout(4000);
const old = fs.existsSync("updates.json")
  ? JSON.parse(fs.readFileSync("updates.json"))
  : { items: [], checks: {} };
let checks = { ...old.checks },
  items = new Map(old.items.map((x) => [editions.key({...x,country:x.country||"CN"}), x]));
const now = new Date(),
  day = 86400000;
const scan=(...args)=>retry(()=>readSource(...args));
async function retry(read) {
  try {
    return await read();
  } catch (error) {
    if (error.name==="TimeoutError"||["ETIMEDOUT","ECONNRESET","UND_ERR_CONNECT_TIMEOUT","EAI_AGAIN"].includes(error.cause?.code)||/ 5\d\d$/.test(error.message)) {
      await new Promise(resolve=>setTimeout(resolve,2000));
      return read();
    }
    throw error;
  }
}
async function readSource(org, url, selector, heading, date) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!response.ok) throw Error(org + " " + response.status);
  const $ = load(await response.text());
  let found = 0;
  for (const a of $(selector)) {
    const href = $(a).attr("href");
    if (!href) continue;
    const link = new URL(href, url);
    const title = (
      heading ? $(a).find(heading).first().text() : $(a).attr("title") || ""
    )
      .replace(/\s+/g, " ")
      .trim();
    const printed = (heading ? $(a) : $(a).parent())
      .find(date)
      .first()
      .text()
      .trim();
    const time = Date.parse(
      /^\d{4}-\d\d-\d\d$/.test(printed) ? printed : printed + " UTC",
    );
    if (
      link.origin !== new URL(url).origin ||
      !title ||
      !Number.isFinite(time) ||
      time > +now + day
    )
      continue;
    found++;
    const item = {country:"CN",
      org,
      title: title.slice(0, 260),
      date: new Date(time).toISOString().slice(0, 10),
      url: link.href,
    };
    items.set(editions.key(item),item);
  }
  if (!found) throw Error(org + " layout changed");
  checks[org] = now.toISOString();
}
import { sources, extra } from "./sources.mjs";
const results = await Promise.allSettled([
  scan(
    "Yenching Academy",
    "https://yenchingacademy.pku.edu.cn/",
    ".yd_list_t > a[title][href^='info/']",
    null,
    "span",
  ),
  scan(
    "Peking University",
    "https://www.isd.pku.edu.cn/en/scholarship.php",
    'a[href*="detail.php"]:has(.date)',
    ".tit",
    ".date",
  ),
  scan(
    "Schwarzman Scholars",
    "https://www.schwarzmanscholars.org/news/",
    'a[href*="/events-and-news/"]',
    "h5, h4, h3",
    '[class*="published"]',
  ),
  ...sources.map((x) => retry(()=>extra(x, items, checks))),
]);
const names = [
  "Yenching Academy",
  "Peking University",
  "Schwarzman Scholars",
  ...sources.map((x) => x[0]),
];
for (const [i, r] of results.entries())
  if (r.status === "rejected") {
    console.error("::warning::Unable to refresh " + names[i]);
    console.error(r.reason);
  }
const failedAll=results.every(r=>r.status==="rejected");
const first = new Map(old.items.map(x=>[editions.key({...x,country:x.country||"CN"}),x.discovered]));
const data = {
  attemptedAt:now.toISOString(),
  checks,
  failed: names.filter((_, i) => results[i].status === "rejected"),
  items: [...items.values()]
    .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))
    .map((x) => ({
      ...x,
      country: x.country || "CN",
      discovered:
        first.get(editions.key({...x,country:x.country||"CN"})) || now.toISOString(),
    })),
};
fs.writeFileSync("updates.json", JSON.stringify(data, null, 2) + "\n");
console.log(checks, data.items.length);
if(failedAll)throw Error("All sources failed");
