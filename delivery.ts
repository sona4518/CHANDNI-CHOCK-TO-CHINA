import {createClient} from 'npm:@supabase/supabase-js@2.120.1'
import push from 'npm:web-push@3.6.7'
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
const headers={'Access-Control-Allow-Origin':'*'}
const reply=(data:unknown,status=200)=>Response.json(data,{headers,status})
Deno.serve(async req=>{
 const table=db.from('cctc_delivery')
 const {data:cfg}=await table.select('*').eq('id',1).single()
 if(!cfg)return reply({},503)
 if(req.method==='GET')return reply({key:cfg.vapid?.publicKey})
 if(req.method!=='POST'||req.headers.get('x-pulse')!==cfg.token)return reply({},403)
 const vapid=cfg.vapid||push.generateVAPIDKeys()
 const now=new Date().toISOString()
 const {error}=await table.update({vapid,heartbeat:now}).eq('id',1)
 if(error)return reply({},500)
 const {data:devices}=await db.from('cctc_devices').select('*').order('since').limit(150)
 if(!devices)return reply({},503)
 if(!devices.length)return reply({count:0})
 const feed=devices.some(d=>d.news)?await fetch('https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/updates.json',{signal:AbortSignal.timeout(9000)}).then(r=>r.ok?r.json():null).catch(()=>null):null
 push.setVapidDetails('mailto:xipetwell@gmail.com',vapid.publicKey,vapid.privateKey)
 let sent=0
 for(let i=0;i<devices.length;i+=10)await Promise.all(devices.slice(i,i+10).map(async d=>{
 const device=db.from('cctc_devices')
 try{
 const u=new URL(d.endpoint)
 if(!/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com|web\.push\.apple\.com)\//.test(d.endpoint)||u.username||u.password)return
 const {count,error}=d.tasks?await db.from('cctc_plan').select('id',{head:true,count:'exact'}).eq('owner',d.owner).eq('done',false).gt('due',d.since).lte('due',now):{count:0,error:null}
 if(error)return
 const fresh=d.news&&feed?.items?.filter(x=>(x.country||'CN')===d.country&&x.discovered>d.since&&x.discovered<=now).length
 if(count||fresh){
 const body=[count&&'Study reminders due · '+count,fresh&&d.country+' updates · '+fresh].filter(Boolean).join(' | ')
 await push.sendNotification({endpoint:d.endpoint,keys:d.keys},JSON.stringify({body}),{TTL:43200,timeout:6000})
 sent++
 }
 await device.update({since:now}).eq('endpoint',d.endpoint).eq('owner',d.owner)
 }catch(e){if([404,410].includes(e.statusCode))await device.delete().eq('endpoint',d.endpoint)}
 }))
 return reply({sent,count:devices.length})
})
