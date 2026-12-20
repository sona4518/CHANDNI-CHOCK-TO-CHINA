import {read,doi,normalize} from './acquire.mjs'
const a=read('catalogue.json'),p=read('portals.json'),r=read('research.json'),h=read('shelf.json'),s=read('supplement.json'),d=read('discovery.json'),u=read('updates16.json'),f=read('field.json');
const day=new Date().toISOString().slice(0,10);
function summarize(list){
 const keys=new Set(),items=[];
 for(let x of list){
 const ids=[x.url?.toLowerCase(),doi(x.url)||doi(x.doi),...(x.isbn||[]).map(t=>t.replace(/[^\dX]/gi,'')),normalize(x.title)+'|'+String(x.date).slice(0,4)].filter(Boolean);
 if(!ids.some(k=>keys.has(k)))items.push(x);
 ids.forEach(k=>keys.add(k));
 }
 return {rows:list.length,distinctCandidates:items.length,chineseLanguageTag:items.filter(x=>['zh','zho','chi','zh-cn'].includes(x.lang?.toLowerCase())).length,doi:items.filter(x=>doi(x.url)||doi(x.doi)).length}
}
const stats={day,openAlex:{items:a.records.length,pages:a.checks.length,beyondFirst:a.checks.filter(x=>x.page>1&&!x.failed).length,failures:a.checks.filter(x=>x.failed).length},institutions:p.length,readable:p.filter(x=>x.read).length,unreadable:p.filter(x=>!x.read).length,partial:p.filter(x=>x.read&&x.state==='Partial').length,completeOrNoMatch:p.filter(x=>['Matched','No match'].includes(x.state)).length,articles:summarize([...r.articles,...a.records.filter(x=>!x.book&&x.date<=day),...h.records,...s.records]),books:summarize([...d.books,...f.books,...h.books,...s.books,...a.records.filter(x=>x.book)]),dossiers:Object.keys(u.dossiers).length,updates:u.corrections.length,providers:[...new Set(s.checks.filter(x=>!x.failed).map(x=>x.source))]};
console.log(JSON.stringify(stats,null,2));
if(!a.records.length||p.length!==655||new Set(p.map(x=>x.ror)).size!==655||!s.records.length)throw Error("Review coverage before release");
