// Shared by the browser and Edge Function. Dates are evaluated in the saved zone.
export interface Schedule { remind_at: string; snoozed_until?: string|null; schedule_timezone?: string|null; monthly_anchor?: number|null; recurrence?: {type?: string; weekdays?: number[]}|string; weekdays?: number[] }
function calendar(r: Schedule) {
  let fmt: Intl.DateTimeFormat;
  try { fmt = new Intl.DateTimeFormat('en-GB',{timeZone:r.schedule_timezone || 'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}); } catch { return null; }
  const wall = (t:number) => {const p=Object.fromEntries(fmt.formatToParts(t).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);};
  const instant = (target:number) => { let due=target; for(let i=0;i<4;i++){const delta=target-wall(due); if(!delta)return due; due+=delta;} return wall(due)<target?due+3600000:due; };
  const start=Date.parse(r.remind_at); if(!Number.isFinite(start))return null;
  const a=new Date(wall(start));
  const type=typeof r.recurrence==='string'?r.recurrence:r.recurrence?.type??'none';
  const weekdays=typeof r.recurrence==='string'?r.weekdays:r.recurrence?.weekdays;
  const atDay=(b:Date) => { const day=b.getUTCDate(),dow=b.getUTCDay();
    const valid=type==='daily'||(type==='weekly'&&dow===a.getUTCDay())||(type==='monthly'&&day===Math.min(r.monthly_anchor??a.getUTCDate(),new Date(Date.UTC(b.getUTCFullYear(),b.getUTCMonth()+1,0)).getUTCDate()))||(type==='custom_weekdays'&&weekdays?.includes(dow));
    if(!valid)return null;
    const due=instant(Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),day,a.getUTCHours(),a.getUTCMinutes(),a.getUTCSeconds()));
    return due>=start?due:null;
  };
  return {start,type,wall,atDay};
}
export function occurrence(r:Schedule,now:number):number|null {
  const c=calendar(r); if(!c||c.start>now)return null;
  const snooze=Date.parse(r.snoozed_until??'');
  if(Number.isFinite(snooze)&&snooze>now)return null;
  if(c.type==='none'||c.type==='once')return Number.isFinite(snooze)?snooze:c.start;
  const due=c.atDay(new Date(c.wall(now)));
  const regular=due!==null&&due<=now?due:null;
  return Number.isFinite(snooze)?Math.max(snooze,regular??0):regular;
}
export function nextOccurrence(r:Schedule,now:number):number|null {
  const c=calendar(r); if(!c||c.type==='none'||c.type==='once')return null;
  const b=new Date(c.wall(Math.max(now,c.start))); b.setUTCHours(0,0,0,0);
  for(let i=0;i<370;i++,b.setUTCDate(b.getUTCDate()+1)){const due=c.atDay(b);if(due!==null&&due>now&&due>c.start)return due;}
  return null;
}
export function calendarAlerts(e:{start_at:string;is_all_day?:boolean;notification_offsets?:number[]},now:number){
  if(e.is_all_day)return [];
  const start=Date.parse(e.start_at);
  return [...new Set(e.notification_offsets??[0])].filter(x=>[0,5,10,15,30,60,1440].includes(x)).map(offset=>({offset,due:start-offset*60000})).filter(x=>x.due<=now&&x.due>=now-3600000);
}
