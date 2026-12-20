import editions from "./editions.js";
import { load } from "cheerio";
export const sources = [
  [
    "Zhejiang Admissions",
    "https://iczu.zju.edu.cn/admissionsen/",
    "CN",
    'a[href*="/admissionsen/20"]',
  ],
  [
    "Fudan International",
    "https://iso.fudan.edu.cn/isoenglish/",
    "CN",
    '.news_title a[href^="/isoenglish/"]',
  ],
  ["Zhejiang University", "https://www.zju.edu.cn/english/", "CN", "span.url"],
  [
    "Study in Japan",
    "https://www.studyinjapan.go.jp/en/",
    "JP",
    'a[href^="/en/news/"]',
  ],
  [
    "University of Tokyo",
    "https://www.u-tokyo.ac.jp/en/",
    "JP",
    'a[href*="/focus/en/"]',
  ],
  ["Waseda University", "https://www.waseda.jp/top/en/feed", "JP", "item"],
  [
    "Kyoto University",
    "https://www.kyoto-u.ac.jp/en",
    "JP",
    'a[href*="/en/news/20"]',
  ],
];
export async function extra([org, base, country, selector], items, checks) {
  const r = await fetch(base, {
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!r.ok) throw Error(org + " " + r.status);
  const xml = selector === "item",
    $ = load(await r.text(), { xmlMode: xml });
  let n = 0;
  for (const node of $(selector)) {
    const a = $(node),
      span = selector === "span.url";
    const href = xml ? a.find("link").text() : span ? a.text() : a.attr("href");
    if (!href) continue;
    const url = new URL(href, base);
    if (url.origin !== new URL(base).origin) continue;
    const raw = (
      xml
        ? a.find("title").text()
        : span
          ? a.parent().find(".title").text()
          : a.attr("title") || a.text()
    )
      .replace(/\s+/g, " ")
      .trim();
    const dated = raw.match(
      /^(?:\d{4}\.\d{2}\.\d{2}|[A-Z][a-z]+ \d{1,2}, 20\d{2})/,
    );
    const path = url.pathname.match(/(20\d{2})[/-](\d{2})-?(\d{2})/);
    const time = Date.parse(
      org === "Fudan International"
        ? a.parent().parent().find(".news_timer").first().text().trim()
        : xml
          ? a.find("pubDate").text()
          : dated
            ? dated[0].replaceAll(".", "-")
            : path?.slice(1).join("-"),
    );
    const title = raw
      .slice(dated?.[0].length || 0)
      .trim()
      .slice(0, 260);
    if (
      /student numbers?|admission list|name list/i.test(title) ||
      !title ||
      !Number.isFinite(time) ||
      time > Date.now() + 86400000
    )
      continue;
    url.hash = "";
    const article = {
      org,
      country,
      title,
      url: url.href,
      date: new Date(time).toISOString().slice(0, 10),
    };
    items.set(editions.key(article),article);
    n++;
  }
  if (!n) throw Error(org + " yielded no recent notices");
  checks[org] = new Date().toISOString();
}
