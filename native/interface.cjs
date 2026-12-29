// Only the static study interface can update here. Never unpack an executable,
// change the origin of the app or pass installer paths to the renderer.
const {createHash}=require("node:crypto");
const fs=require("node:fs/promises");
const path=require("node:path");
const repo="sona4518/CHANDNI-CHOCK-TO-CHINA";
const api="https://api.github.com/repos/"+repo+"/releases/latest";
const maxBytes=100*1024*1024;
function numbers(v){
  if(!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v))throw Error("Unknown version");
  return v.split(".").map(Number);
}
function newer(a,b){
  const x=numbers(a),y=numbers(b);
  return x[0]>y[0] || x[0]===y[0] && (x[1]>y[1] || x[1]===y[1] && x[2]>y[2]);
}
function inspect(data,meta,runtime,unzip){
  if(!newer(meta.version,runtime) || data.length!==meta.size || data.length>maxBytes ||
    "sha256:"+createHash("sha256").update(data).digest("hex")!==meta.digest)throw Error("Release check failed");
  const seen=new Set();
  let total=0;
  const files=unzip(data,{filter:file=>{
    if(file.name===".nojekyll")return false;
    if(seen.has(file.name))throw Error("Duplicate file");
    seen.add(file.name);
    total+=file.originalSize;
    if(!/^[\w-]+(?:\.\w+)+$/.test(file.name)||total>175*1024*1024||file.originalSize>55*1024*1024)
      throw Error("Unexpected file in interface");
    return true;
  }});
  for (const name of ["index.html","config.js","app.js","journey.js","install.js","upgrade.js","interface.json","style.css"])
    if(!files[name]?.length)throw Error("Incomplete interface");
  const contract=JSON.parse(Buffer.from(files["interface.json"]).toString());
  if(contract.shell!==1||contract.version!==meta.version)throw Error("Install the new desktop release");
  return files;
}
async function request(url,limit,ms,get=fetch){
  const response=await get(url,{signal:AbortSignal.timeout(ms),headers:{"User-Agent":"CCTC-Desktop"}});
  if(!response.ok||!response.url.startsWith("https://")||Number(response.headers.get("content-length"))>limit)
    throw Error("Unavailable release");
  const chunks=[];let total=0;
  for await (const chunk of response.body){
    total+=chunk.length;if(total>limit)throw Error("Release too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
// The digest also names the partial. Never join bytes from different releases.
async function resume(url, file, meta, status, get=fetch){
  const present=await fs.stat(file).catch(e=>{if(e.code!=="ENOENT")throw e});
  const offset=present && present.size<=meta.size ? present.size : 0;
  Object.assign(status,{bytes:offset,total:meta.size,resuming:offset>0});
  if(offset===meta.size)return;
  const fetchAsset=rangeStart=>get(url,{signal:AbortSignal.timeout(240000),headers:{
    "User-Agent":"CCTC-Desktop","Accept-Encoding":"identity",
    ...(rangeStart?{Range:"bytes="+rangeStart+"-"}:{})
  }});
  let response=await fetchAsset(offset);
  // Some mirrors explicitly reject Range. Retry once without it and require
  // a complete response before replacing the partial.
  if(offset && response.status===416 && response.url.startsWith("https://")){
    await response.body?.cancel().catch(()=>{});
    response=await fetchAsset(0);
    if(response.status!==200){
      await response.body?.cancel().catch(()=>{});
      throw Error("Full download unavailable");
    }
  }
  const range=response.status===206;
  const from=range?offset:0;
  const size=response.headers.get("content-length");
  if(!response.url.startsWith("https://") || (!range&&response.status!==200) ||
    (range && (!offset||response.headers.get("content-range")!=="bytes "+offset+"-"+(meta.size-1)+"/"+meta.size)) ||
    ![null,"identity"].includes(response.headers.get("content-encoding")) ||
    (size!==null && Number(size)!==meta.size-from)){
    await response.body?.cancel().catch(()=>{});
    throw Error("Unexpected release response");
  }
  const fd=await fs.open(file,range?"a":"w",0o600);
  status.resuming=range;
  status.bytes=from;
  try{
    for await(const chunk of response.body){
      if(status.bytes+chunk.length>meta.size)throw Error("Release too large");
      await fd.writeFile(chunk);
      status.bytes+=chunk.length;
    }
    if(status.bytes!==meta.size)throw Error("Interrupted download");
    await fd.sync();
  }finally{await fd.close()}
}

// Stage with a full decode. At launch verify the exact ZIP again and inflate only
// the shell first. Large, optional files stay compressed until a request arrives.
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
async function unpack({file,meta,runtime,activate,lazy}){
  const stat=await fs.stat(file);
  if(!stat.isFile()||stat.size!==meta.size||stat.size>maxBytes)throw Error("Unexpected archive size");
  const bytes=await fs.readFile(file);
  const {unzipSync}=require("fflate");
  const pending=new Set();
  const files=inspect(bytes,meta,runtime,(raw,{filter})=>unzipSync(raw,{filter:f=>{
    if(!filter(f))return false;
    if(lazy && f.originalSize>128*1024 && !/\.(js|css|html)$|^interface\.json$/.test(f.name)){
      pending.add(f.name);return false;
    }
    return true;
  }}));
  if(pending.size){
    parentPort.on("message",name=>{
      try{
        if(!pending.has(name))throw Error("Unknown file");
        const data=unzipSync(bytes,{filter:f=>f.name===name})[name];
        parentPort.postMessage({name,data},[data.buffer]);
      }catch{parentPort.postMessage({name,error:true})}
    });
  }
  const shell=activate?files:null;
  const transfer=[...new Set(Object.values(shell||{}).map(f=>f.buffer))];
  parentPort.postMessage({files:shell,pending:[...pending]},transfer);
}
if(!isMainThread && workerData?.cctcInterface){
  unpack(workerData).catch(()=>{parentPort.postMessage({error:true});parentPort.close()});
}
function verify(file,meta,runtime,activate=false,lazy=false,signal){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData:{cctcInterface:true,file,meta,runtime,activate,lazy}});
    const jobs=new Map();
    let initial=true,stopped=false;
    const timeout=setTimeout(()=>fail("timeout"),45000);
    const cancel=()=>fail("skipped");
    function cleanup(){clearTimeout(timeout);signal?.removeEventListener("abort",cancel)}
    function fail(code){
      if(stopped)return;
      stopped=true;
      cleanup();
      worker.terminate();
      const error=Object.assign(Error("Could not verify interface"),{code});
      if(initial)reject(error);
      for(const job of jobs.values())job.reject(error);
      jobs.clear();
    }
    worker.once("error",()=>fail("worker"));
    worker.once("exit",()=>fail("worker"));
    worker.on("message",result=>{
      if(stopped)return;
      if(!initial){
        const job=jobs.get(result.name);
        if(!job)return;
        jobs.delete(result.name);
        if(!jobs.size)worker.unref();
        if(result.error)job.reject(Error("Could not read interface asset"));
        else job.resolve(result.data);
        return;
      }
      if(result.error)return fail("invalid");
      initial=false;
      cleanup();
      const names=new Set(result.pending);
      if(names.size)worker.unref();
      // Coalesce parallel range requests. Keep only the last media file in memory.
      let media;
      async function asset(name){
        if(Object.hasOwn(result.files,name))return result.files[name];
        if(!names.has(name))return;
        if(media?.name===name)return media.data;
        if(stopped)throw Error("Interface unavailable");
        if(!jobs.has(name)){
          const job=Promise.withResolvers();
          jobs.set(name,job);
          worker.ref();
          worker.postMessage(name);
        }
        const data=await jobs.get(name).promise;
        if(/\.(mp4|mp3)$/.test(name))media={name,data};
        return data;
      }
      resolve({files:result.files,asset,close:()=>fail("closed")});
    });
    if(signal?.aborted)cancel();
    else signal?.addEventListener("abort",cancel,{once:true});
  });
}
async function start({folder,runtime,download=request,get=fetch,lazy=false,signal}){
  const pointer=path.join(folder,"current.json");
  let active=runtime,files=null,loaded,task,checked=0;
  const status={runtime,active,state:"checking"};
  const filename=meta=>{
    numbers(meta.version);
    if(!/^sha256:[a-f0-9]{64}$/.test(meta.digest))throw Error("Missing release digest");
    return path.join(folder,meta.digest.slice(7)+".zip");
  };
  try{
    const meta=JSON.parse(await fs.readFile(pointer,{encoding:"utf8",signal}));
    if(newer(meta.version,runtime)){
      loaded=await verify(filename(meta),meta,runtime,true,lazy,signal);
      files=loaded.files;
      status.active=active=meta.version;
    }
  }catch(e){if(e.code!=="ENOENT"){status.recovered=true;status.reason=signal?.aborted?"skipped":e.code||"invalid"}}
  async function refresh(){
    status.state="checking";
    const release=JSON.parse((await download(api,2*1024*1024,15000,get)).toString());
    if(release.draft||release.prerelease||!release.tag_name?.startsWith("v"))throw Error("Not a stable release");
    const version=release.tag_name.slice(1);
    numbers(version);status.latest=version;
    if(!newer(version,active)){status.state="current";return}
    const url="https://github.com/"+repo+"/releases/download/v"+version+"/CCTC-web.zip";
    const asset=release.assets.find(a=>a.name==="CCTC-web.zip"&&a.browser_download_url===url);
    if(!asset||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>maxBytes)throw Error("Bad asset");
    const meta={version,size:asset.size,digest:asset.digest};
    const zip=filename(meta);
    status.state="downloading";
    Object.assign(status,{total:meta.size,bytes:0,resuming:false});
    await fs.mkdir(folder,{recursive:true});
    const part=zip+".partial";
    try{
      const prior=await fs.stat(zip);
      if(prior.size!==meta.size)throw Error("Incomplete archive");
      await verify(zip,meta,runtime);
    }catch(error){
      if(["worker","timeout"].includes(error.code))throw error;
      if(download===request)await resume(url,part,meta,status,get);
      else await fs.writeFile(part,await download(url,meta.size,240000));
      status.state="verifying";
      try{await verify(part,meta,runtime)}
      catch(e){
        // A failed checksum invalidates this partial. A transient timeout can retry it.
        if(e.code==="invalid"){await fs.truncate(part);status.bytes=0}
        throw e;
      }
      await fs.rename(part,zip);
    }
    const tmp="."+process.pid+".part";
    await fs.writeFile(pointer+tmp,JSON.stringify(meta));await fs.rename(pointer+tmp,pointer);
    status.state="ready";
    status.bytes=meta.size;
  }
  let retry,failures=0;
  function check(force=false){
    if(!task && status.state!=="ready" && (!checked|| Date.now()-checked>=(force?5000:status.state==="failed"?300000:3600000))){
      checked=Date.now();
      clearTimeout(retry);
      delete status.retryAt;
      task=refresh().then(()=>{failures=0}).catch(()=>{
        status.state="failed";
        const delay=Math.min(300000,20000 * 2**Math.min(failures++,4));
        status.retryAt=Date.now()+delay;
        retry=setTimeout(()=>check(true),delay);
        retry.unref();
      }).finally(()=>task=null);
    }
    return task;
  }
  return {files,status,check,asset:loaded?.asset,close(){clearTimeout(retry);loaded?.close()}};
}
module.exports={start,inspect,newer,resume};
