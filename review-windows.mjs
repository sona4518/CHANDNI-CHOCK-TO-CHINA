// Recheck only previously reviewed public notices. Any page change requires editorial review.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {load} from 'cheerio';
import {request} from './campus-http.mjs';

import {due,applicationFailure,applicationRetryWait,cleanText,parts,observe,digest} from './review-policy.mjs';
const retryOnly=process.argv.includes("--retry-failed");
import Trust from './trust.js';
const sources=JSON.parse(fs.readFileSync('windows.json'));
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
if(retryOnly){
  const delay=applicationRetryWait(sources);
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay+50));
}
const byHost=Map.groupBy(sources,s=>new URL(s.url).hostname);
await Promise.all([...byHost].map(async ([host,rows])=>{
  for(const source of rows){
    if(!due(source)||retryOnly&&!source.unavailable)continue;
    if(source.calls.every(x=>x.date<day))continue;
    const checkedAt=new Date().toISOString();
    source.attemptedAt=checkedAt;
    try{
      const page=await request(new URL(source.url),host);
      const $=load(page.text);
      const visible=cleanText($), fields=parts(visible);
      let guide='';
      function report(signature){
        delete source.retry;
        observe(source,signature,fields,checkedAt);
      }
      // A stable landing page can silently replace a PDF. Require both its link and its exact bytes.
      if(source.attachment){
        const attachment=new URL(source.attachment,source.url);
        if(attachment.host!==host||!page.text.includes(attachment.pathname)){
          fields.Attachment='missing';report(digest(visible+'|missing'));
          source.changed=true;
          delete source.unavailable;
          delete source.issue;
          console.warn("::warning::Review linked application guide "+source.url);
          continue;
        }
        const pdf=await request(attachment,host,false,true);
        if(!pdf.bytes.subarray(0,5).equals(Buffer.from("%PDF-")))throw Error("Invalid attachment");
        guide=fields.Attachment=digest(pdf.bytes);
        if(guide!==source.attachmentHash){
          report(digest(visible+'|'+guide));
          source.changed=true;
          delete source.unavailable;
          delete source.issue;
          console.warn("::warning::Review linked application guide "+source.url);
          continue;
        }
      }
      $('script,style').remove();
      const text=$('body').text().replace(/\s+/g,'');
      if(!text||/captcha|access denied|请完成验证/i.test(visible.slice(0,160)))throw Error('Empty response');
      // Some official guides publish their dates in versioned images only.
      const panels=$('img').map((i,e)=>$(e).attr('src')).get().filter(x=>x.includes('__local/'));
      const evidence=source.imageGuide?text+'\n'+panels.join('\n'):text;
      if(source.imageGuide)fields.Images=digest(panels.join('\n'));
      report(digest(evidence+'|'+guide));
      if(createHash('sha256').update(evidence).digest('hex')!==source.hash){
        source.changed=true;
        delete source.unavailable;
        delete source.issue;
      }else{
        source.checked=day;
        source.confirmedAt=checkedAt;
        delete source.issue;
        delete source.changed;
        delete source.unavailable;
      }
    }catch(error){
      const code=error?.cause?.code||error?.message||'';
      source.issue=/^HTTP [0-9]{3}$|^Site policy$|^Review redirect$|^ENOTFOUND$|^ECONNRESET$|^ETIMEDOUT$|^Empty response$/.test(code)?code:/timeout/i.test(error?.name+code)?'Timed out':'Unable to read';
      source.unavailable=day;
      source.retry=applicationFailure(source,source.issue);
    }
    if(source.changed||source.unavailable) console.warn('::warning::Check application window '+source.url);
  }
}));
const evidence=JSON.parse(fs.readFileSync("deadline-claims.json","utf8"));
const disputed=new Set(Trust.conflicts([...evidence,...sources.flatMap(s=>s.calls.map(c=>({...c,url:s.url})))]).map(x=>x.id));
for(const s of sources)for(const call of s.calls){
  if(disputed.has(call.id))call.conflict=true;
  else delete call.conflict;
}
fs.writeFileSync('windows.json',JSON.stringify(sources,null,2)+'\n');
if(process.env.GITHUB_OUTPUT&&!retryOnly){
  const retry=applicationRetryWait(sources)!==null;
  fs.appendFileSync(process.env.GITHUB_OUTPUT,"retry="+retry+"\n");
}
