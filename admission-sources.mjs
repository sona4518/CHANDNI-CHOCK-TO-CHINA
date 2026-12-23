// Official admissions indexes reviewed on 23 December 2026. Use exact replacements
// only on legacy root pages, without redirecting individual notice URLs.
const sources = new Map([
  ["international.njau.edu.cn",["南京农业大学","https://coie.njau.edu.cn/"]],
  ["iso.nankai.edu.cn",["南开大学","https://sie.nankai.edu.cn/"]],
  ["study.nankai.edu.cn",["南开大学","https://sie.nankai.edu.cn/xlxm/bkxm/zsjz.htm"]],
  ["issc.pku.edu.cn",["北京大学","https://isd.pku.edu.cn/cn/"]],
  ["study.nwpu.edu.cn",["西北工业大学","https://studyat.nwpu.edu.cn/"]],
  ["study.bit.edu.cn",["北京理工大学","https://isc.bit.edu.cn/"]],
  ["admissions.szu.edu.cn",["深圳大学","https://lxs.szu.edu.cn/"]],
  ["sie.xmu.edu.cn",["厦门大学","https://admissions.xmu.edu.cn/cn/"]],
  ["study.xmu.edu.cn",["厦门大学","https://admissions.xmu.edu.cn/"]],
  ["iso.cuhk.edu.cn",["香港中文大学（深圳）","https://intladmissions.cuhk.edu.cn/"]],
  ["study.cau.edu.cn",["中国农业大学","https://admissions.cau.edu.cn/"]],
  ["study.hnu.edu.cn",["湖南大学","https://www-en.hnu.edu.cn/Admission/Scholarship_Programs_.htm"]],
  ["sie.hnu.edu.cn",["湖南大学","https://www-en.hnu.edu.cn/Admission/Scholarship_Programs_.htm"]],
  ["sie.gdufs.edu.cn",["广东外语外贸大学","https://iie.gdufs.edu.cn/"]],
  ["cucsie.cuc.edu.cn",["中国传媒大学","https://icuc.cuc.edu.cn/7289/list.htm"]],
  ["iso.ruc.edu.cn",["中国人民大学","https://pgs.ruc.edu.cn/gjxs.htm"]],
  ["iis.njnu.edu.cn",["南京师范大学","https://gjc.njnu.edu.cn/"]]
]);
export function admissionSource(address) {
  const original=new URL(address);
  const pair=sources.get(original.hostname);
  if (!pair || original.href!=="https://"+original.hostname+"/")return null;
  return {org:pair[0],url:pair[1]};
}
// Select calls only from the new indexes. Do not retroactively filter or
// classify older records as closed on the basis of age or publication date.
export function admissionCalls(rows,source) {
  if (!source)return rows;
  const origin=new URL(source.url).origin;
  const unique=new Map();
  for(const row of rows){
    const title=row.title.trim();
    const url=new URL(row.url);
    if(url.origin!==origin||url.username||url.password||/\.(xlsx?|docx?|zip|rar)$|\/download\.jsp/i.test(url.pathname))continue;
    if(/荣获|获奖|结果|颁奖|批复|名单|喜讯|仪式|动员|公示|开幕|爱知大学|preliminary|result|winner|award ceremony|safety|nomination list/i.test(title))continue;
    if(!/奖学金|招生简章|招生专业目录|申请指南|申请办法|招生指南|招生Q&A|【Admission】|scholarship|admission guide|application guide|fellowship|prospectus/i.test(title))continue;
    unique.set(JSON.stringify([row.url,title,row.posted]),{...row,org:source.org});
  }
  return [...unique.values()];
}
