import fs from 'node:fs';
import {load} from 'cheerio';
import {request} from './campus-http.mjs';
import {due, failure, cleanText, measureFaculty} from './review-policy.mjs';
import programmes from './intakes.js';
const file="intake-watch.json",start=Date.now();
const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).rows:[];
const records=new Map(old.map(x=>[x.url,x]));
const targets=new Map();
function add(url,name,programme=false){
 url=url.split("#")[0];
 if(!/^https:\/\/[a-z0-9.-]+\.(?:edu|ac)\.cn\//i.test(url))return;
 if(!targets.has(url))targets.set(url,{...records.get(url),url,names:[],programme});
 const row=targets.get(url);
 if(!row.names.includes(name))row.names.push(name);
}
for(const p of programmes)for(const n of p.names)add(p.source,n,true);
for(const p of JSON.parse(fs.readFileSync('faculty-checks.json')))add(p.url,p.title);
const rows=[...targets.values()];
const paused=new Set(rows.filter(r=>!due(r,start)&&r.retry&&/HTTP (403|412|429|444)|Site policy/.test(r.retry.reason)).map(r=>new URL(r.url).hostname));
const queue=rows.filter(r=>!paused.has(new URL(r.url).hostname)&&due(r,start)&&(!r.last||r.retry||start-Date.parse(r.last)>(r.programme?24:120)*3600000))
 .sort((a,b)=>Number(b.programme)-Number(a.programme)||(a.attempt||'').localeCompare(b.attempt||'')).slice(0,Number(process.argv[2]||60));
let n=0;
function save(){
 fs.writeFileSync(file+'.next',JSON.stringify({asOf:new Date().toISOString(),rows}));
 fs.renameSync(file+'.next',file);
}
const hosts=[...Map.groupBy(queue,r=>new URL(r.url).hostname)];
async function worker(){
 while(hosts.length){
  const [host,list]=hosts.shift();
  let failures=0;
  for(const row of list){
   if(Date.now()-start>32*60000)return;
   if(failures>=3)break;
   row.attempt=new Date().toISOString();
   try{
    const page=await request(new URL(row.url),host);
    const $=load(page.text);
    measureFaculty(row,cleanText($),row.names,row.attempt);failures=0;
   }catch(e){
    const reason=/^HTTP \d+|^(Site policy|Review redirect|Identity requires review|Check page response)$/.test(e.message)?e.message:"Unavailable or timed out";
    if(reason!=="Identity requires review")failures++;
    row.retry=failure(row,reason);
    if(/HTTP (403|412|429|444)|Site policy/.test(reason))failures=3;
   }
   if(++n%25===0){save();console.log(n,"attempts")}
  }
 }
}
await Promise.all(Array.from({length:4},worker));save();
console.log({attempted:n,targets:rows.length,matched:rows.filter(r=>r.last).length,retry:rows.filter(r=>r.retry).length,waiting:rows.filter(r=>!r.attempt).length});
