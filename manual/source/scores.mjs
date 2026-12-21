// Render the exact oscillator scores for engines without Web Audio.
import { chromium } from "playwright";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const ff=execFileSync("python",["-c","import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"],{encoding:"utf8"}).trim();
const browser=await chromium.launch({channel:"msedge"});
try {
  for(const scene of ["dawn","silk","sentinel"]){
    const p=await browser.newPage();
    const js=fs.readFileSync("overture.js","utf8")
      .replace("const scene = chooseScene();","const scene = '"+scene+"';")
      .replace("const ctx = new AC();","const ctx = new OfflineAudioContext(2,44100*17,44100);")
      .replace('ctx.state !== "running"', "false")
      .replace("    wake();","    orchestrate();mix.gain.setTargetAtTime(.0001,15,.32);window.audioOut=ctx.startRendering();");
    await p.addScriptTag({content:js});
    const raw=await p.evaluate(async()=>{
      cctcOpening(false,true);
      const result=await window.audioOut, l=result.getChannelData(0),r=result.getChannelData(1);
      const samples=new Int16Array(l.length*2);
      for(let i=0;i<l.length;i++) {
        samples[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;
        samples[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767;
      }
      const a=new Uint8Array(samples.buffer);let bytes="";
      for(let i=0;i<a.length;i+=8192)bytes+=String.fromCharCode(...a.subarray(i,i+8192));
      return btoa(bytes);
    });
    const pcm=Buffer.from(raw,'base64');
    if(!pcm.some(v=>v>0))throw Error("silent score");
    execFileSync(ff,["-loglevel","error","-f","s16le","-ar","44100","-ac","2","-i","-","-b:a","128k","-y","opening-"+scene+".mp3"],{input:pcm});
    console.log(scene,pcm.length);
    await p.close();
  }
}finally{await browser.close()}
