// Recheck only previously reviewed public notices. Any page change requires editorial review.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {load} from 'cheerio';
import {request} from './campus-http.mjs';

const sources=JSON.parse(fs.readFileSync('windows.json'));
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
const byHost=Map.groupBy(sources,s=>new URL(s.url).hostname);
await Promise.all([...byHost].map(async ([host,rows])=>{
  for(const source of rows){
    if(source.calls.every(x=>x.date<day))continue;
    try{
      const page=await request(new URL(source.url),host);
      const $=load(page.text);
      $('script,style').remove();
      const text=$('body').text().replace(/\s+/g,'');
      if(!text)throw Error('Empty response');
      // Some official guides publish their dates in versioned images only.
      const panels=$('img').map((i,e)=>$(e).attr('src')).get().filter(x=>x.includes('__local/'));
      const evidence=source.imageGuide?text+'\n'+panels.join('\n'):text;
      if(createHash('sha256').update(evidence).digest('hex')!==source.hash){
        source.changed=true;
      }else{
        source.checked=day;
        delete source.changed;
        delete source.unavailable;
      }
    }catch{
      source.unavailable=day;
    }
    if(source.changed||source.unavailable)console.warn('::warning::Check application window '+source.url);
  }
}));
fs.writeFileSync('windows.json',JSON.stringify(sources,null,2)+'\n');