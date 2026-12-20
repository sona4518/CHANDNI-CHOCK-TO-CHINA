import { load } from "cheerio";
import fs from "node:fs";
const allow = (url, domain) =>
  url.protocol === "https:" &&
  !url.username &&
  !url.password &&
  !url.port &&
  (url.hostname === domain || url.hostname.endsWith("." + domain));
import { parseIndex } from "./discovery.mjs";
const today = new Date().toISOString().slice(0, 10),
  file = "portals.json";
const schools = JSON.parse(fs.readFileSync("institutions.json")),
  previous = new Map(
    (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : []).map((x) => [
      x.ror,
      x,
    ]),
  );
import { request } from "./campus-http.mjs";
import { write } from "./acquire.mjs";
const progress = "portals-progress.local.json",
  resume = process.argv.includes("--resume");
let done = new Set(
  resume && fs.existsSync(progress)
    ? JSON.parse(fs.readFileSync(progress))
    : [],
);
if (process.argv.includes("--retry-failed")) {
  // Retry only failed reads from this UTC day. Do not skip a new day.
  done = new Set(
    [...previous.values()]
      .filter((x) => x.date === today && x.read > 0 && x.state !== "Partial")
      .map((x) => x.ror),
  );
}
const retry = process.argv.includes("--retry-failed");
const remaining = schools
  .filter((x) => !done.has(x.ror))
  .sort(
    (a, b) =>
      Number(!!previous.get(a.ror)?.last) - Number(!!previous.get(b.ror)?.last),
  );
schools.splice(0, schools.length, ...remaining);
let completed = 0;
function flush() {
  write(
    file,
    [...previous.values()].sort((a, b) => a.org.localeCompare(b.org)),
  );
  write(progress, [...done]);
}
async function worker() {
  while (schools.length) {
    const s = schools.shift(),
      old = previous.get(s.ror),
      domain = new URL(s.url).hostname.replace(/^www\./, "");
    const item = {
      ...s,
      date: today,
      last: old?.last,
      links: [],
      notices: (old?.notices || []).filter(
        (a) => Date.parse(today) - Date.parse(a.last) < 120 * 86400000,
      ),
      history: (old?.history || []).filter((x) => x.date !== today).slice(-29),
    };
    try {
      const queue = [
          new URL(s.url),
          ...(old?.links || [])
            .filter((x) => {
              try {
                return (retry || x.rank === 1) && allow(new URL(x.url), domain);
              } catch {
                return false;
              }
            })
            .sort((a, b) => a.rank - b.rank)
            .slice(0, retry ? 6 : 3)
            .map((x) => new URL(x.url)),
        ],
        seen = new Set();
      // On retry prioritise known official admissions pages over a failed homepage.
      if (retry && queue.length > 1) queue.push(queue.shift());
      if (retry && old?.failedPages) {
        for (const page of old.failedPages.slice(0, 3)) {
          try {
            const u = new URL(page);
            if (allow(u, domain)) queue.unshift(u);
          } catch {}
        }
      }
      item.failedPages = [];
      item.readPages = [];
      while (queue.length && seen.size < (retry ? 7 : 4)) {
        const u = queue.shift();
        if (seen.has(u.href)) continue;
        seen.add(u.href);
        let doc;
        try {
          doc = await request(u, domain);
        } catch (e) {
          item.failedPages.push(u.href);
          if (!queue.length && !item.read) throw e;
          item.sectionFailure = e.cause?.code || e.message;
          continue;
        }
        const { url, text } = doc,
          $ = load(text);
        if ($("a[href]").length < 3) {
          item.failedPages.push(u.href);
          if (!item.read && !queue.length) throw Error("No public index");
          item.sectionFailure = "No public index";
          continue;
        }
        item.readPages.push(u.href);
        item.read = item.readPages.length;
        item.last = today;
        for (let a of parseIndex(text, url.href, s.zh || s.org).items) {
          if (
            !/奖学金|獎學金|國際學生|留學生|来华留学|留学生招生|国际学生招生|scholarship|international student admissions/i.test(
              a.title,
            ) ||
            /颁奖|仪式|评选|报道|捐赠|访问|名单|结果|获奖|座谈|成功|故事|代表团/.test(
              a.title,
            )
          )
            continue;
          const prior = item.notices.find((x) => x.url === a.url);
          if (prior) prior.last = today;
          else item.notices.push({ ...a, last: today, seen: today });
        }
        let list = [];
        $("a[href]").each((_, node) => {
          try {
            let a = $(node),
              label = (a.attr("title") || a.text()).trim().replace(/\s+/g, " "),
              v = new URL(a.attr("href"), url);
            v.hash = "";
            if (v.protocol === "http:") v.protocol = "https:";
            if (
              !allow(v, domain) ||
              label.length > 58 ||
              !label ||
              seen.has(v.href) ||
              /\.(pdf|xlsx?|docx?|zip)$/i.test(v.pathname)
            )
              return;
            let rank =
              /奖学金|獎學金|國際學生|留學生|来华留学|留学生|国际学生|scholarship|study in|international student/i.test(
                label,
              )
                ? 1
                : /国际教育|国际合作|国际交流|招生简章|admissions/i.test(label)
                  ? 2
                  : /招生|international|通知公告/i.test(label)
                    ? 3
                    : 9;
            if (rank < 9) list.push({ label, url: v.href, rank });
          } catch {}
        });
        for (let a of list.sort((a, b) => a.rank - b.rank).slice(0, 6))
          if (!item.links.some((x) => x.url === a.url)) {
            item.links.push(a);
            queue.push(new URL(a.url));
          }
      }
      item.state = item.sectionFailure
        ? "Partial"
        : item.notices.some((x) => x.last === today)
          ? "Matched"
          : "No match";
    } catch (e) {
      item.state = String(e.cause?.code || e.message).slice(0, 65);
    }
    for (const link of old?.links || []) {
      if (item.links.length < 20 && !item.links.some((x) => x.url === link.url))
        item.links.push(link);
    }
    // Keep same-day successful reads while another region retries failures.
    if (retry && old?.date === today && old.read) {
      item.readPages = [
        ...new Set([...(old.readPages || []), ...item.readPages]),
      ];
      item.read = Math.max(old.read, item.readPages.length);
      item.failedPages = [
        ...new Set([...(old.failedPages || []), ...item.failedPages]),
      ].filter((u) => !item.readPages.includes(u));
      if (item.failedPages.length || (!old.readPages && old.sectionFailure)) {
        item.state = "Partial";
        item.sectionFailure ||= old.sectionFailure;
      } else {
        delete item.sectionFailure;
        item.state = item.notices.some((x) => x.last === today)
          ? "Matched"
          : "No match";
      }
    }
    item.history.push({ date: today, state: item.state });
    previous.set(s.ror, item);
    done.add(s.ror);
    if (++completed % 40 === 0) {
      flush();
      console.log(completed);
    }
  }
}
await Promise.all(Array.from({ length: retry ? 10 : 21 }, worker));
flush();
console.log("checked", completed);
