import {revisions} from "./public-revisions.mjs";
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {isDeepStrictEqual as equal} from "node:util";

// A late review, correction or withdrawal takes precedence over a concurrent scan.
export function reconcile(base, latest, scan) {
  function byUrl(rows) {
    const index=new Map(rows.map(row=>[row.url,row]));
    if (!rows.length || index.size!==rows.length || rows.some(r=>!r.url || !r.title || !r.org)) throw Error("Invalid faculty snapshot");
    return index;
  }
  const before=byUrl(base), live=byUrl(latest), incoming=byUrl(scan);
  for(const url of new Set([...before.keys(),...incoming.keys()])) {
    if (!equal(live.get(url),before.get(url))) continue;
    if (incoming.has(url)) live.set(url,incoming.get(url));
    else live.delete(url);
  }
  if (!live.size) throw Error("Empty faculty snapshot");
  return [...live.values()];
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:128*1024*1024}).trim();
  const read=file=>JSON.parse(readFileSync(file,"utf8"));
  const base=git("rev-parse","HEAD");
  const snapshot=(ref,file)=>JSON.parse(git("show",ref+":"+file));
  const faculty="faculty-checks.json", feed="supplement.json";
  const original=snapshot(base,faculty), results=read(faculty), items=read(feed);
  if(!items.records?.length || !Array.isArray(items.checks))throw Error("Empty research feed");
  console.log(items.checks.filter(x=>x.failed).length,"failed requests");
  for(let i=1;i<=3;i++){
    git("fetch","--no-tags","origin","main");
    const head=git("rev-parse","FETCH_HEAD");
    const dir=process.env.RUNNER_TEMP+"/research-"+i;
    git("worktree","add","--detach",dir,head);
    const run=(...args)=>git("-C",dir,...args);
    const write=(name,text)=>{
      for(const path of [name,"docs/"+name])writeFileSync(dir+"/"+path,text);
      run("add","--",name,"docs/"+name);
    };
    const merged=reconcile(original,snapshot(head,faculty),results);
    write(faculty,JSON.stringify(merged,null,2)+"\n");
    if(git("rev-parse",base+":"+feed)===git("rev-parse",head+":"+feed)){
      write(feed,readFileSync(feed));
    }else console.log("::warning::Research index updated during scan. Preserved the newer publication.");
    writeFileSync(dir+"/revision-directory.json",JSON.stringify(revisions("directory",dir),null,2)+"\n");
    run("add","revision-directory.json");
    if(!run("diff","--cached","--name-only"))break;
    run("commit","-m","Refresh multidisciplinary sources");
    try { run("push","origin","HEAD:main"); break; }
    catch(error) { if(i===3)throw error; }
  }
}
