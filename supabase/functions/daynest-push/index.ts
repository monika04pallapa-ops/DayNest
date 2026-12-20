import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { occurrence, calendarAlerts } from './schedule.ts';
Deno.serve(async req=>{
 const secret=Deno.env.get('PUSH_CRON_SECRET');
 if(req.method!=='POST'||!secret||req.headers.get('x-cron-secret')!==secret) return new Response('Unauthorized',{status:401});
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!,Deno.env.get('VAPID_PUBLIC_KEY')!,Deno.env.get('VAPID_PRIVATE_KEY')!);
 const now=Date.now(), since=now-86400000;
 async function all(table:string, filter:(q:any)=>any){const rows:any[]=[];for(let i=0;;i+=500){const {data,error}=await filter(db.from(table).select('*')).range(i,i+499);if(error)throw error;rows.push(...data);if(data.length<500)return rows;}}
 try {
 const [devices,prefs,reminders,events]=await Promise.all([all('push_devices',q=>q.order('user_id').order('endpoint')),all('user_preferences',q=>q.order('user_id')),all('reminders',q=>q.eq('status','pending').lte('remind_at',new Date(now).toISOString()).order('id')),all('calendar_events',q=>q.gte('start_at',new Date(since).toISOString()).lte('start_at',new Date(now+86400000).toISOString()).order('id'))]);
 let sent=0,failed=0;
 for(const d of devices){const pref=prefs.find(p=>p.user_id===d.user_id);if(!pref?.notifications_enabled)continue;
 // Restrict outbound requests to known browser push services.
 let url:URL;try{url=new URL(d.endpoint);}catch{continue;}
 if(url.protocol!=='https:'||url.username||url.password||url.port||!(/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname))||d.subscription?.endpoint!==d.endpoint)continue;
 const jobs:{key:string,title:string,body:string,path:string}[]=[];
 for(const r of reminders){if(r.user_id!==d.user_id)continue;const due=occurrence(r,now);if(due===null||due<since||(r.last_triggered_at&&Date.parse(r.last_triggered_at)>=due))continue;jobs.push({key:`r:${r.id}:${due}`,title:`DayNest Reminder: ${r.title}`,body:r.description,path:'/reminders'});}
 for(const e of events){if(e.user_id!==d.user_id)continue;for(const {due,offset} of calendarAlerts(e,now)){jobs.push({key:`e:${e.id}:${due}:${offset}`,title:`Calendar: ${e.title}`,body:offset?`Scheduled advance reminder (${offset} minutes). ${e.description??''}`:e.description,path:'/calendar'});}}
 for(const j of jobs){const row={user_id:d.user_id,endpoint:d.endpoint,occurrence:j.key};const stamp=new Date().toISOString();let claim=await db.from('push_deliveries').insert({...row,created_at:stamp});if(claim.error){if(claim.error.code!=='23505') {failed++;continue;}const retry=await db.from('push_deliveries').update({created_at:stamp}).match(row).is('delivered_at',null).lt('created_at',new Date(Date.now()-300000).toISOString()).select('occurrence');if(retry.error||!retry.data?.length)continue;}
 try{await webpush.sendNotification(d.subscription,JSON.stringify({...j,title:pref.private_mode?'DayNest':j.title,body:pref.private_mode?'You have a notification.':j.body,tag:j.key,silent:!pref.reminder_sound}),{TTL:3600,timeout:10000});const result=await db.from('push_deliveries').update({delivered_at:new Date().toISOString()}).match(row).eq('created_at',stamp);if(result.error)failed++;else sent++;}catch(e){failed++;if([404,410].includes((e as {statusCode?:number}).statusCode??0))await db.from('push_devices').delete().match({user_id:d.user_id,endpoint:d.endpoint});}
 }
 }
 return Response.json({sent,failed});
 }catch(e){console.error('Push dispatch failed',e);return new Response('Dispatch failed',{status:500});}
});
