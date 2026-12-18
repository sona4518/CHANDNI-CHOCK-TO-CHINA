import { load } from "cheerio";
import fs from "node:fs";
import { z } from "zod";
export function xml(source) {
  const $ = load(source, { xml: true });
  return $("item,entry,metadata")
    .toArray()
    .map((el) => {
      const e = $(el),
        first = (s) => e.find(s).first().text().trim();
      const date = new Date(first("published,pubDate,dc\\:date,updated"));
      const url = e.find("link").attr("href") || first("link,dc\\:identifier");
      return {
        title: first("title,dc\\:title"),
        authors: e
          .find("author,dc\\:creator")
          .toArray()
          .map((x) => $(x).find("name").text() || $(x).text()),
        abstract: load(first("description,summary,dc\\:description")).text(),
        date: isNaN(+date) ? "" : date.toISOString().slice(0, 10),
        url,
        doi:
          first("dc\\:doi,prism\\:doi") || (/doi.org\//.test(url) ? url : ""),
        lang: first("language,dc\\:language") || "und",
        oa: false,
      };
    });
}
export async function extra(get) {
  const batches = [];
  for (const x of z
    .array(
      z.object({
        journal: z.string(),
        provider: z.enum([
          "Publisher",
          "RSS",
          "Atom",
          "OAI-PMH",
          "CNKI",
          "CQVIP",
          "CSSCI",
          "Wanfang",
        ]),
        url: z
          .url()
          .regex(/^https:\/\//)
          .optional(),
        file: z
          .string()
          .regex(/^[a-z0-9_-]+\.json$/i)
          .optional(),
      }),
    )
    .parse(JSON.parse(fs.readFileSync("connectors.json")))) {
    try {
      const data = x.file
        ? JSON.parse(fs.readFileSync(x.file))
        : xml(await get(x.url, true));
      if (!Array.isArray(data)) throw Error("Invalid feed");
      batches.push({
        provider: x.provider,
        id: x.journal,
        data: data.map((a) => ({
          ...a,
          external: a.external || a.cnkiId || a.id || "",
        })),
      });
    } catch {
      batches.push({
        id: x.journal,
        provider: x.provider,
        error: "Connection unavailable",
        data: [],
      });
    }
  }
  return batches;
}
