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
  let total=0;
  const files=unzip(data,{filter:file=>{
    if(file.name===".nojekyll")return false;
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
async function request(url,limit,ms){
  const response=await fetch(url,{signal:AbortSignal.timeout(ms),headers:{"User-Agent":"CCTC-Desktop"}});
  if(!response.ok||!response.url.startsWith("https://")||Number(response.headers.get("content-length"))>limit)
    throw Error("Unavailable release");
  const chunks=[];let total=0;
  for await (const chunk of response.body){
    total+=chunk.length;if(total>limit)throw Error("Release too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
// Both staged launches and background downloads use a worker. Only an active
// launch transfers the inspected files back to the protocol handler.
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
async function unpack({file, meta, runtime, activate}){
  const stat = await fs.stat(file);
  if (!stat.isFile() || stat.size !== meta.size || stat.size > maxBytes) throw Error("Unexpected archive size");
  const files = inspect(await fs.readFile(file),meta,runtime,require("fflate").unzipSync);
  return activate ? files : null;
}
if (!isMainThread && workerData?.cctcInterface) {
  unpack(workerData).then(files=>{
    const transfer = [...new Set(Object.values(files || {}).map(f=>f.buffer))];
    parentPort.postMessage({files},transfer);
  }).catch(()=>parentPort.postMessage({error:true}));
}
function verify(file, meta, runtime, activate=false) {
  return new Promise((resolve,reject)=>{
    const worker = new Worker(__filename,{workerData:{cctcInterface:true,file,meta,runtime,activate}});
    let finished=false;
    const timeout=setTimeout(()=>{ worker.terminate(); fail(); },activate ? 6500 : 45000);
    function fail(){
      if(finished)return;
      finished=true;
      clearTimeout(timeout);
      reject(Error("Could not verify interface"));
    }
    worker.once("error",fail);
    worker.once("exit",fail);
    worker.once("message",result=>{
      if(result.error)return fail();
      finished=true;
      clearTimeout(timeout);
      resolve(result.files);
    });
  });
}
async function start({folder,runtime,download=request}){
  const pointer=path.join(folder,"current.json");
  let active=runtime,files=null,task,checked=0;
  const status={runtime,active,state:"checking"};
  const filename=meta=>{
    numbers(meta.version);
    if(!/^sha256:[a-f0-9]{64}$/.test(meta.digest))throw Error("Missing release digest");
    return path.join(folder,meta.digest.slice(7)+".zip");
  };
  try{
    const meta=JSON.parse(await fs.readFile(pointer,"utf8"));
    if(newer(meta.version,runtime)){
      files=await verify(filename(meta),meta,runtime,true);
      status.active=active=meta.version;
    }
  }catch(e){if(e.code!=="ENOENT")status.recovered=true}
  async function refresh(){
    status.state="checking";
    const release=JSON.parse((await download(api,2*1024*1024,15000)).toString());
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
    try{
      await verify(zip,meta,runtime);
    }catch{
      const data=await download(url,meta.size,240000);
      await fs.mkdir(folder,{recursive:true});
      const part=zip+"."+process.pid+".part";
      await fs.writeFile(part,data);
      await verify(part,meta,runtime);
      await fs.rename(part,zip);
    }
    const tmp="."+process.pid+".part";
    await fs.writeFile(pointer+tmp,JSON.stringify(meta));await fs.rename(pointer+tmp,pointer);
    status.state="ready";
  }
  function check(force=false){
    if(!task && status.state!=="ready" && Date.now()-checked>=(force?30000:status.state==="failed"?300000:3600000)){
      checked=Date.now();
      task=refresh().catch(()=>status.state="failed").finally(()=>task=null);
    }
    return task;
  }
  return {files,status,check};
}
module.exports={start,inspect,newer};
