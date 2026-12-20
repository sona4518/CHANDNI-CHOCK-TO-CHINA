import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import editions from './editions.js';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:100*1024*1024});
const history=process.argv.includes('--history');
const files={'discovery.json':d=>d.notices,'field.json':d=>d.notes,'portals.json':d=>d.flatMap(v=>v.notices||[]),'updates.json':d=>d.items};
const report=['# Public notice retention review','','Snapshot before the v1.9.7 collector change. Current totals are distinct editions within each file. A change in wording, evidence or metadata can account for a difference. The same notice can occur in several files.','','Source | File versions checked | Current editions | Prior editions absent from this file | Absent across all four','---|---:|---:|---:|---:'];
const current=new Map(),recovery=[],all=new Set();
function parse(file,json){
 const rows=files[file](JSON.parse(json));
 if(!Array.isArray(rows))throw new Error('Invalid snapshot '+file);
 return new Map(rows.map(x=>[editions.key({...x,country:x.country||'CN'}),x]));
}
for(const f in files){
 const now=parse(f,readFileSync(f,'utf8'));
 if(!now.size)throw Error('Empty feed '+f);
 current.set(f,now);for(const key of now.keys())all.add(key);
}
for(const f in files){
 const now=current.get(f),missing=new Map();
 const revisions=history?git('log','--format=%H','--',f).trim().split(/\s+/):['HEAD'];
 let count=0;
 for(const ref of revisions){
  const content=git('show',ref+':'+f);
  const before=parse(f,content); count++;
  for(const [key,record] of before)if(!now.has(key)&&!missing.has(key))missing.set(key,{file:f,ref,record,otherFile:all.has(key)});
 }
 const values=[...missing.values()];
 recovery.push(...values);
 const line=[f,count,now.size,missing.size,values.filter(r=>!r.otherFile).length].join(' | ');
 console.log(line);report.push(line);
 if(!history&&missing.size){console.error('::error::Public editions lost in '+f+'. Inspect the snapshot before publishing.');process.exitCode=1}
}
if(history){
 mkdirSync('qa',{recursive:true});
 writeFileSync('qa/missing197.json',JSON.stringify(recovery,null,2));
 report.push('','## Review procedure','','Run node notice-audit.mjs --history in a full clone. The local recovery list in qa/missing197.json includes the source file, original commit and public row. It stays out of the website. Compare the official document, intake and route. Check whether the revised record already covers the same event. Restore only reviewed entries from the named commit, using editions.merge, then run node notice-audit.mjs --check.','','Previously, Finder used 185 days, some collectors 120 days, other ingestion paths 365 or 370 days and current-year limits. News also had a 180 item cap and a per-source cap. Missing historical rows cannot be attributed to a particular rule from counts alone. New runs compare all four local snapshots with HEAD before publication. This guard does not assess factual eligibility, missed source pages or content behind logins.');
 writeFileSync('manual/NOTICE-AUDIT.md',report.join('\n')+'\n');
}