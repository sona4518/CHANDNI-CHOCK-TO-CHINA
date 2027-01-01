// Published online dates from Taylor & Francis and the University of Chicago Press. Crossref gives only issue months.
// Match an exact DOI. Keep registry days when available.
const reviewedOnlineDates=new Map(Object.entries({
  // https://www.journals.uchicago.edu/doi/abs/10.1086/686697
  "10.1086/686697": "2016-07-11",
  "10.1080/03637751.2010.499367": "2010-09-22",
  "10.1080/03637751.2011.646490": "2012-01-23",
  "10.1207/s15326926clp0503_2": "2010-06-08"
}));

// Taylor & Francis categorises these as book reviews on each DOI landing page.
// Crossref also indexes reviews as journal articles, sometimes with no subtype.
const bookReviews=new Set([
  "10.1080/1547402x.2021.1990534",
  "10.1080/1547402x.2022.2126066"
]);
export function reviewedArticle(doi){
  return !bookReviews.has(String(doi||"").trim().toLowerCase());
}
export function onlineDate(doi,parts){
  const [y,m=1,d=1]=parts;
  const verified=reviewedOnlineDates.get(String(doi).toLowerCase());
  if(verified && parts.length<3)return verified;
  return [y,String(m).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
}

// The journal distinguishes 出版日期 (Published) from 发布日期 (Issue Date).
// The year in a review title is the year it covers. The landing page carries
// the publication day. Do not extrapolate from the other items in the issue.
export const reviewedCjjc = [
  ["2024年中国的新闻学研究", ["《国际新闻界》新闻学年度综述课题组"], "2025-01-23", "47", "6-26"],
  ["2024年中国的传播学研究", ["《国际新闻界》传播学年度综述课题组"], "2025-01-23", "47", "27-52"],
  ["生成式人工智能时代的传播与人类新境遇——2024年新媒体研究述评", ["苏涛","彭兰"], "2025-01-23", "47", "53-70"],
  ["2025年中国的新闻学研究", ["《国际新闻界》新闻学年度综述课题组"], "2026-01-23", "48", "6-24"],
  ["2025年中国的传播学研究", ["《国际新闻界》传播学年度综述课题组"], "2026-01-23", "48", "25-49"],
  ["直面“数智化生存”：2025年新媒体与智能传播研究综述", ["苏涛","彭兰"], "2026-01-23", "48", "50-68"],
].map(([title,authors,date,volume,pages])=>{
  const url = "https://cjjc.ruc.edu.cn/CN/Y" + date.slice(0,4) + "/V" + volume + "/I1/" + pages.split("-")[0];
  return {title, authors, date, volume, pages, issue:"1", journal:"1002-5685", url, external:url, source:"Publisher"};
});

export function correctPublisherDate(article) {
  if (article.journal !== "1002-5685" || article.source !== "Publisher" || article.doi) return article;
  const entry = reviewedCjjc.find(row =>
    row.title === article.title && row.volume === article.volume && row.issue === article.issue &&
    row.pages === article.pages?.replace(/[–—]/g,"-") &&
    (article.url === row.url || article.url === row.url.slice(0,row.url.lastIndexOf("/"))) &&
    (article.date === row.date.slice(0,4) + "-01-01" || article.date === row.date)
  );
  if (!entry) return article;
  // Preserve existing IDs, user references, authors and first-seen timestamps.
  return {...article, date:entry.date, url:entry.url, external:entry.url, pages:entry.pages};
}
