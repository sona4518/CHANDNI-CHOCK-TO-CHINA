import fs from "node:fs";
import { isbn, coalesce } from "./discovery.mjs";
const file = process.argv[2] || "discovery.json",
  day = new Date().toISOString().slice(0, 10);
const topics = [
  "journalism",
  '"mass media"',
  "newspapers",
  '"freedom of the press"',
  '"mass communication"',
  "television",
  "radio",
  '"social media"',
  "propaganda",
  "censorship",
  '"digital media"',
  '"public opinion"',
  '"online journalism"',
  '"periodicals"',
];
const queries = topics.flatMap((t) => [
  "subject:" + t + " AND language:chi",
  "subject:" + t + " AND subject:China",
]);
const geo =
  /china|chinese|zhong guo|zhōngguó|zhongguo|hong kong|taiwan|beijing|shanghai|中国|中國|臺灣|香港/i;
const subject =
  /新闻|新聞|传媒|傳媒|媒体|媒體|報業|报业|傳播|传播|輿論|舆论|廣播|广播|電視|电视|出版|報紙|报纸|journalis|mass media|newspaper|press freedom|censorship|propaganda|television|broadcast|media studies|public opinion|social media|digital media|\b(xin ?wen|chuan ?mei|mei ?ti|chuan ?bo|bao ?ye|bao ?zhi|dian ?shi|guang ?bo|yu ?lun|xin ?mei ?ti|ji ?zhe|wang ?luo ?mei|chu ?ban)\b/i;
const shelf = JSON.parse(fs.readFileSync(file)),
  state = (shelf.archive ??= {});
const start = shelf.books.length;
for (let q of queries) {
  let page = state[q]?.next || 1;
  if (page === 1 && state[q]?.day === day) continue;
  for (let i = 0; i < (process.argv.includes("--deep") ? 16 : 1); i++) {
    const params = new URLSearchParams({
      q,
      fields:
        "key,title,language,author_name,isbn,first_publish_year,publisher,edition_count",
      limit: 100,
      page,
    });
    await new Promise((r) => setTimeout(r, 1250));
    try {
      const res = await fetch("https://openlibrary.org/search.json?" + params, {
        headers: {
          "User-Agent":
            "CCTC-Research/1.8 (https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)",
        },
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        if (res.status === 429) {
          console.warn("Open Library rate limit. Preserving progress.");
          process.exit(0);
        }
        throw Error(res.status);
      }
      const { docs, numFound } = await res.json();
      const found = [];
      for (const x of docs) {
        const title = x.title?.trim(),
          date = String(x.first_publish_year),
          zh = x.language?.length === 1 && x.language[0] === "chi";
        if (
          !title ||
          !subject.test(title.normalize("NFD").replace(/\p{M}/gu, "")) ||
          (!geo.test(title) && !zh) ||
          !/^\/works\/OL\d+W$/.test(x.key) ||
          !/^\d{4}$/.test(date) ||
          date < "1850" ||
          date > day.slice(0, 4) ||
          x.edition_count !== 1 ||
          x.publisher?.length !== 1 ||
          !x.author_name?.length
        )
          continue;
        const codes = [...new Set((x.isbn || []).map(isbn).filter(Boolean))];
        if (!codes.length) continue;
        found.push({
          title,
          authors: x.author_name,
          editors: [],
          date,
          lang: zh
            ? "zh"
            : x.language?.[0] === "eng" && x.language.length === 1
              ? "en"
              : "und",
          isbn: codes,
          publisher: x.publisher[0],
          url: "https://openlibrary.org" + x.key,
          source: "Open Library",
          seen: day,
          kind: "book",
          description:
            "Library catalogue lead. Verify the edition and scope before citing.",
        });
      }
      shelf.books = coalesce([...shelf.books, ...found]);
      state[q] = {
        day,
        page,
        next: page * 100 >= numFound ? 1 : page + 1,
        numFound,
        accepted: found.length,
      };
      fs.writeFileSync(file + ".tmp", JSON.stringify(shelf));
      fs.renameSync(file + ".tmp", file);
      console.log(q, page, found.length, shelf.books.length - start);
      if (page * 100 >= numFound) break;
      page++;
    } catch (e) {
      console.warn(q, e.message);
      break;
    }
  }
}
