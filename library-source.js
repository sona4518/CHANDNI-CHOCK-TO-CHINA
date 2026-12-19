import Papa from "papaparse";
import bib from "./vendor/bibtex.cjs";
export function parse(s, fmt) {
  let all = [];
  if (/^(?:RT |%0 |Title-题名:)/m.test(s)) {
    for (const chunk of s.split(/(?=^(?:RT |%0 |Title-题名:))/m)) {
      const tags = {};
      for (const line of chunk.split(/\r?\n/)) {
        const match = line.match(
          /^([%\w]{2}|[A-Za-z]+-[^\s:：]+)(?:[:：]|\s)\s*(.+)$/,
        );
        if (match) (tags[match[1]] ??= []).push(match[2].trim());
      }
      const field = (...keys) => keys.flatMap((k) => tags[k] || []).join("; ");
      all.push({
        title: field("T1", "%T", "Title-题名"),
        authors: field("A1", "%A", "Author-作者"),
        date: field("YR", "%D", "Year-年"),
        org: field("JF", "%J", "Source-文献来源"),
        doi: field("DO", "%R", "DOI-DOI"),
        link: field("UL", "%U"),
      });
    }
  } else if (fmt === "ris" || /^TY\s+-/m.test(s)) {
    for (let chunk of s.split(/^ER\s*-/m)) {
      let d = {};
      for (let line of chunk.split(/\r?\n/)) {
        let a = line.match(/^([A-Z0-9]{2})\s*-\s*(.+)/);
        if (a) d[a[1]] = (d[a[1]] ? d[a[1]] + "; " : "") + a[2].trim();
      }
      all.push({
        title: d.TI || d.T1,
        authors: d.AU || d.A1,
        date: d.PY || d.Y1,
        org: d.JO || d.JF || d.T2 || d.PB,
        doi: d.DO,
        link: d.UR,
      });
    }
  } else if (/^(?:bib|bibtex)$/.test(fmt) || /^\s*@\w+\s*[{(]/.test(s)) {
    all = bib.toJSON(s).map((x) => {
      let d = Object.fromEntries(
        Object.entries(x.entryTags || {}).map(([k, v]) => [k.toLowerCase(), v]),
      );
      return {
        title: d.title,
        authors: d.author || d.editor,
        date: d.year,
        org: d.journal || d.publisher,
        doi: d.doi,
        link: d.url,
      };
    });
  } else {
    all = Papa.parse(s, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (x) => x.toLowerCase().trim(),
    }).data.map((d) => ({
      title: d.title || d.题名 || d.篇名 || d.标题 || d["title-题名"],
      authors: d.author || d.authors || d.作者 || d["author-作者"],
      date: d.year || d.date || d.年份 || d.年 || d["year-年"],
      org: d.journal || d.来源 || d.来源期刊 || d["source-文献来源"],
      doi: d.doi,
      link: d.url || d.链接,
    }));
  }
  let map = new Map();
  for (let x of all) {
    const t = x.title?.trim();
    if (!t || t.length > 700) continue;
    let doi = (x.doi || "")
      .replace(/^https?:\/\/(dx\.)?doi.org\//i, "")
      .trim()
      .toLowerCase();
    if (!/^10\.\d{4,9}\/\S+$/.test(doi)) doi = "";
    const link = doi
      ? "https://doi.org/" + doi
      : /^https:\/\/[^\s]+$/i.test(x.link || "")
        ? x.link
        : "";
    let date = x.date?.match(/\b(?:19|20)\d\d/)?.[0] || "",
      org = x.org || "Personal catalogue";
    map.set(doi || t + date, {
      title: t,
      org,
      date,
      doi,
      url: link || "local:" + t + date,
      authors: (x.authors || "").split(/\s+and\s+|;|；|、/).filter(Boolean),
      info: "Private session · " + doi,
    });
  }
  return [...map.values()];
}
export function attach({ dialog, $, button, el, get, select }) {
  let box = document.createElement("details");
  box.id = "localFile";
  box.innerHTML =
    '<summary>Private import　·　CNKI / Wanfang / CQVIP · Tagged text, RIS, BibTeX, CSV</summary><p>Use a permitted bibliographic export. Records stay in this tab until you clear, close or reload the desk. No database password is needed. Open original links only if you trust the destination.</p><input aria-label="Local references" type="file" accept=".ris,.bib,.bibtex,.csv,.txt"><select aria-label="File encoding"><option>UTF-8</option><option>GB18030</option></select><button type="button">Read file</button><button type="button">Clear private records</button><p role="status"></p>';
  dialog.querySelector("section").prepend(box);
  let [read, clear] = box.querySelectorAll("button"),
    pick = box.querySelector("input"),
    status = box.querySelector("[role=status]");
  const reset = () => {
    if (get()) get().Private = [];
    status.textContent = "";
    pick.value = "";
    if (get()) select("Briefing");
  };
  clear.onclick = reset;
  dialog.addEventListener("close", reset);
  read.onclick = async () => {
    const f = pick.files[0];
    if (!f || f.size > 4e6 || !get()) {
      status.textContent = "Choose an export under 4 MB once the desk loads.";
      return;
    }
    try {
      let s = new TextDecoder(box.querySelector("select").value, {
        fatal: true,
      }).decode(await f.arrayBuffer());
      let list = parse(s, f.name.split(".").pop().toLowerCase());
      if (!dialog.open || pick.files[0] !== f) return;
      if (!list.length) throw Error();
      get().Private = list;
      $("#fdSearch").value = "";
      select("Private");
      status.textContent = list.length + " records in this tab";
    } catch {
      status.textContent =
        "Check encoding and title column, or choose another export.";
    }
  };
}
