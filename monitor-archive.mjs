// A local OpenAlex archive pass cannot turn a failed live request into a success.
import {norm,doi} from './scholar.ts';
export function archiveMatches(journals,rows,today){
  const index=new Map(), matches=new Map(), conflicts=new Set();
  for(const j of journals){
    if(/Review ISSN/.test(j.status||''))continue;
    for(const id of new Set([j.id,...(j.issns||[])])){
      if(/^\d{4}-\d{3}[\dX]$/.test(id))index.set(id,index.has(id)?null:j);
    }
  }
  for(const row of rows){
    const j=index.get(row.issn);
    if(!j || row.book || row.is_retracted || !row.title || !row.org ||
      norm(j.name)!==norm(row.org) || !Array.isArray(row.authors) || !row.authors.length ||
      !/^https:\/\/openalex\.org\/W\d+$/.test(row.source) ||
      !/^https:\/\/doi\.org\/10\.\d{4,9}\/\S+$/i.test(row.url) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || row.date>today || !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0,10)!==row.date ||
      /retract|withdrawn|correction to|erratum|expression of concern|撤稿/i.test(row.title))continue;
    const id=doi(row.url), prior=matches.get(id);
    if(prior && (prior.j!==j || norm(prior.row.title)!==norm(row.title) || prior.row.date!==row.date))conflicts.add(id);
    else matches.set(id,{j,row});
  }
  return [...matches].filter(([id])=>!conflicts.has(id)).map(([id,{j,row}])=>({
    id:j.id, provider:'OpenAlex archive', data:[{title:row.title,doi:id,url:row.url,
      authors:row.authors,abstract:'',lang:row.lang,date:row.date,volume:row.volume,issue:row.issue,
      oa:false,external:row.source}]
  }));
}