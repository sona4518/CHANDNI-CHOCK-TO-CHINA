// One publication per independent workflow. Never overwrite another job's revision.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
export const groups={
  monitor:["research","field","discovery"],
  campus:["portals","shelf","updates16"],
  archive:["catalogue"],
  directory:["faculty-checks","supplement"]
};
export function revisions(group,dir="."){
  if(!Object.hasOwn(groups,group))throw Error("Unknown collection");
  return Object.fromEntries(groups[group].map(key=>{
    // Match the LF bytes served by GitHub even in a Windows checkout.
    const bytes=readFileSync(join(dir,key+".json"),"utf8").replaceAll("\r\n","\n");
    const data=JSON.parse(bytes);
    const stamp=Array.isArray(data)?data.map(x=>x.date).filter(Boolean).sort().at(-1):
      data.logs?.[0]?.time||data.day||data.updated;
    if(!Date.parse(stamp))throw Error("Missing observation date for "+key);
    return [key,{stamp,hash:createHash("sha256").update(bytes).digest("hex")}];
  }));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const group of process.argv.slice(2)){
    const file="revision-"+group+".json";
    writeFileSync(file,JSON.stringify(revisions(group),null,2)+"\n");
  }
}