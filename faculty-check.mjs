import {mergeProfiles} from "./faculty-directories.mjs";
// Read public academic role statements. Do not store contact details.
import { load } from "cheerio";
import { request } from "./campus-http.mjs";
import fs from "node:fs";
const date = new Date().toISOString().slice(0, 10);
const file = "faculty-checks.json";
const rows = new Map(
  (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : []).map((x) => [
    x.url,
    x,
  ]),
);
const base = "https://tvs.cuc.edu.cn";
const delay = () => new Promise((resolve) => setTimeout(resolve, 950));
const queue = new Map();
for (let page = 1; page <= 6; page++) {
  const source = base + "/238/list" + (page === 1 ? "" : page) + ".htm";
  try {
    const html = process.argv.includes("--snapshot")
      ? fs.readFileSync("qa/tvs" + page + ".htm", "utf8")
      : (await request(new URL(source), "cuc.edu.cn")).text;
    const $ = load(html);
    $("a[href*='/page.htm']").each((_, a) => {
      const title = $(a)
        .find("h4")
        .clone()
        .children()
        .remove()
        .end()
        .text()
        .replace(/\s/g, "");
      const rank = $(a).find("h4 span").text().trim();
      const url = new URL($(a).attr("href"), source);
      if (
        url.origin !== base ||
        !/^[\u3400-\u9fff·]{2,12}$/.test(title) ||
        !rank
      )
        return;
      queue.set(url.href, { title, rank, source });
    });
  } catch (e) {
    console.log("Directory unavailable", page, e.message);
  }
  await delay();
}
let checked = 0;
for (const [url, { title, rank, source }] of queue) {
  try {
    const response = await request(new URL(url), "cuc.edu.cn");
    const $ = load(response.text);
    const bio = $(".wp_articlecontent").text().replace(/\s/g, "");
    if (!bio.includes(title)) continue;
    const roles = (t) =>
      [
        /博士生导师|博士研究生导师|博导/.test(t) ? "Doctoral supervisor" : "",
        /硕士生导师|硕士研究生导师|硕导/.test(t) ? "Master’s supervisor" : "",
      ].filter(Boolean);
    const labels = roles(bio.slice(0, 400));
    const listed = roles(rank);
    const both = labels.filter((x) => listed.includes(x));
    const area = [
      "电视新闻",
      "新闻传播",
      "纪录片",
      "广播电视",
      "新媒体",
      "国际传播",
      "新闻学",
      "传播学",
      "网络传播",
      "视听传播",
      "舆论",
      "融合媒体",
      "短视频",
      "数据新闻",
      "人工智能",
    ]
      .filter((t) => bio.includes(t))
      .slice(0, 5);
    if (labels.length) {
      const fresh = {
        title,
        url,
        org: "Communication University of China · School of Television",
        date,
        info: [
          labels.join(" / "),
          both.length
            ? "Role also listed in the school directory"
            : "Role found on profile",
          area.join(" · "),
          "Confirm current intake.",
        ]
          .filter(Boolean)
          .join(" · "),
        links: [{ label: "School directory", url: source }],
      };
      const previous=rows.get(url);
      rows.set(url, previous ? mergeProfiles([previous],[fresh])[0] : fresh);
    } else rows.delete(url);
    checked++;
  } catch (e) {
    console.warn("Profile unavailable", title, e.message);
  } finally {
    await delay();
  }
}
console.log({ listed: queue.size, checked, roles: rows.size });
if (!checked) throw Error("No profiles could be checked");
fs.writeFileSync(file, JSON.stringify([...rows.values()], null, 2) + "\n");
