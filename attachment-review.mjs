import {createHash} from "node:crypto";

// Only the exact reviewed brochure can supply these fields. A title, year,
// host name or link alone is insufficient. No automatic Open status.
const cust = "https://sie.cust.edu.cn/";
const pages = new Map([
  ["Notice/9d48aab44dce401783c4971ff2ec64b1.htm",
    ["Admission Guide for 2027 Chinese Government Scholarship Graduate Program","61ff7fb60b6b4ad89d1918f92dd95648"]],
  ["scholarship_pages/74616.htm",
    ["2027 Chinese Government Scholarship Graduate Program for International students","66dfd2f542fc4289b4f4a7a1b3de12d3"]],
]);
// JXNU uses a PDF viewer inside the article instead of ordinary anchor links.
// Only read the precise public brochure for the matching intake. Do not run
// page scripts or collect unrelated lists of student names in other embeds.
const jxnu = "https://laihua.jxnu.edu.cn/";
const brochures = [
  {
    page: "2025/1119/c5944a286238/page.htm",
    title: "2026-2027学年中国政府奖学金“高水平研究生”项目招生简章-江西师范大学",
    file: "32/31/4043ce4142a291c1d50b41055963/c886aed5-5637-4004-b2ab-819548e9bd4b.pdf",
    hash: "48269ba028be0f4683aacc72004654b15ea48ea7b6742eef69abe0d74336057c",
    intake: "2026–27",
    cutoff: "13 Mar 2026",
  },
  {
    page: "2026/1123/c5944a299821/page.htm",
    title: "江西师范大学2027-2028学年中国政府奖学金“高水平研究生”项目招生简章",
    file: "f1/6b/39c0349d4cbbbde651d2642d9fd4/f26d1463-96ca-473e-b56d-9924e6da9913.pdf",
    hash: "a0e85237b10c6aaa4554e26ea9908230c8a18e9cd5cb708550a27632f725d164",
    intake: "2027–28",
    cutoff: "12 Mar 2027",
  },
];
function brochureFor(x) {
  if (x.org !== "江西师范大学" || x.type !== "Funding") return;
  return brochures.find(b => x.url === jxnu + b.page && x.title === b.title);
}
const documentUrl = b => jxnu + "_upload/article/files/" + b.file;
export function embeddedBrochure(x, $) {
  const b = brochureFor(x);
  if (!b) return;
  const url = documentUrl(b);
  const found = $(".wp_articlecontent [pdfsrc]").toArray().some(el => {
    try { return new URL($(el).attr("pdfsrc"), x.url).href === url; }
    catch { return false; }
  });
  if (found) return url;
}

export function reviewedAttachment(notice, url, bytes) {
  const b = brochureFor(notice);
  if (b && url === documentUrl(b) && createHash("sha256").update(bytes).digest("hex") === b.hash) {
    return {
      Funding: "Jiangxi Normal University · Chinese Government Scholarship (Type B) · " + b.intake,
      Degree: "Master’s and doctoral study.",
      Deadline: "PDF p. 1 · Chinese text lists " + b.cutoff + ". English text says before " + b.cutoff + ". Confirm the final day and time with JXNU.",
      Evidence: url,
    };
  }
  const match=pages.get(notice.url?.slice(cust.length));
  if (!notice.url?.startsWith(cust) || !match || notice.title!==match[0] ||
      notice.org!=="长春理工大学" || notice.type!=="Funding" ||
      url!==cust+"docs/2026-11/"+match[1]+".pdf" ||
      createHash("sha256").update(bytes).digest("hex")!=="a1bf69c4069795bdb63a7a4554fe991ddc28979bc71ae1f520b50bb65554de62")
    return null;
  return {
    Funding:"CUST Chinese Government Scholarship 2027 · tuition, accommodation, medical insurance and stipend.",
    Degree:"Master’s and doctoral programmes in selected disciplines.",
    Route:"Apply through the Chinese Government Scholarship Information System.",
    Deadline:"Check cutoff with CUST. The English text says before 28 Feb 2027 (PDF p. 2). The Chinese text lists 28 Feb (p. 6). No closing hour specified.",
    Evidence:url
  };
}