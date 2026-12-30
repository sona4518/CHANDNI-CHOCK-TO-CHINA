// Match public catalogue identifiers locally. The source CSV stays out of the release.
import Papa from "papaparse";
import {Readable} from "node:stream";
import Trust from "./trust.js";
export const dataset="https://gitlab.com/crossref/retraction-watch-data/-/raw/main/retraction_watch.csv";
function day(value){
  const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: |$)/.exec(value||"");
  if(!m)return "";
  const iso=m[3]+"-"+m[1].padStart(2,"0")+"-"+m[2].padStart(2,"0");
  return Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso)?iso:"";
}
export function readWatch(stream,keys,minRows=50000){
  const notices=new Map();
  let rows=0;
  return new Promise((resolve,reject)=>{
    stream.once("error",reject);
    Papa.parse(stream,{header:true,delimiter:",",skipEmptyLines:true,
      step({data:r,errors},parser){
        if(errors.length||!Object.hasOwn(r,"OriginalPaperDOI")||!r.RetractionNature||!r["Record ID"]){
          reject(Error("Unrecognised record in retraction file at "+(rows+1)));parser.abort();stream.destroy();return;
        }
        rows++;
        const key=Trust.key(r.OriginalPaperDOI);
        if(!keys.has(key))return;
        const doi=Trust.key(r.RetractionDOI);
        const notes=notices.get(key)||[];
        notes.push({type:r.RetractionNature.trim().toLowerCase().slice(0,60),source:"Retraction Watch",
          doi:/^10\.\d{4,9}\/\S+$/.test(doi)?doi:"",date:day(r.RetractionDate),record:r["Record ID"]});
        notices.set(key,notes);
      },
      error:reject,complete(){
        if(rows<minRows)return reject(Error("Incomplete watch file"));
        resolve({notices,rows});
      }
    });
  });
}
// A long transfer may keep making progress on a slow connection. Stop stalled
// reads independently of the absolute cap. Never publish a partial CSV.
export async function loadWatch(keys){
  const stall=new AbortController();
  const signal=AbortSignal.any([stall.signal,AbortSignal.timeout(360000)]);
  let timer;
  const progress=()=>{clearTimeout(timer);timer=setTimeout(()=>stall.abort(),60000);timer.unref?.()};
  progress();
  try{return await downloadWatch(keys,signal,progress)}
  finally{clearTimeout(timer)}
}
async function downloadWatch(keys,signal,progress){
  const r=await fetch(dataset,{signal});
  progress();
  if(!r.ok||!r.body)throw Error("Retraction Watch unavailable");
  // The HTTP response can start with a one-byte frame. Present the
  // complete header and UTF-8 characters to the CSV parser.
  const body=Readable.fromWeb(r.body);
  async function* frames(){
    let size=0,header="";
    body.setEncoding("utf8");
    for await(const chunk of body){
      progress();
      size+=Buffer.byteLength(chunk);
      if(size>150*1024*1024)throw Error("Unexpected archive size");
      if(header!==null){
        header+=chunk;
        if(header.length<65536)continue;
        yield header.replace(/^\uFEFF/,"");
        header=null;
      }else yield chunk;
    }
    if(header)yield header;
  }
  try{return await readWatch(Readable.from(frames()),keys)}finally{body.destroy()}
}
export function mergeNotices(prior,found,at){
  const key=n=>JSON.stringify([n.type.toLowerCase(),n.doi||n.date||n.record||""]);
  const current=new Map();
  for(const item of [...prior,...found]){
    const id=key(item),first=current.get(id);
    const merged={...first,...item,firstSeen:first?.firstSeen||item.firstSeen||at};
    if(first&&first.source!==item.source)merged.also=first.source;
    if(!merged.date&&first?.date)merged.date=first.date;
    current.set(id,merged);
  }
  return [...current.values()];
}
export function applyWatch(papers,ids,report,at){
  for(const id of ids){
    const entry=papers[id]??={};
    const hits=report.notices.get(id)||[];
    if(entry.archiveRecords?.some(old=>!hits.some(x=>x.record===old)))entry.archiveReview=true;
    if(hits.length||entry.archiveRecords){
      entry.archiveRecords=hits.map(x=>x.record);
      entry.notes=mergeNotices(entry.notes||[],hits,at);
    }
  }
  return {attempt:at,checked:at,rows:report.rows,compared:ids.length,hits:report.notices.size};
}
