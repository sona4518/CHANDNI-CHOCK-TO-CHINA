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
