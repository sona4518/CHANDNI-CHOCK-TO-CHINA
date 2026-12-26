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
export function reviewedAttachment(notice, url, bytes) {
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