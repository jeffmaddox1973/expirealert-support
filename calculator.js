'use strict';
const DAY = 86400000;
function dayNumber(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Choose a valid date.');
  const [y,m,d] = value.split('-').map(Number);
  if (y < 1900 || y > 9999) throw new Error('Choose a year from 1900 through 9999.');
  const date = new Date(Date.UTC(y,m-1,d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m-1 || date.getUTCDate() !== d) throw new Error('Choose a valid date.');
  return Math.floor(date.getTime()/DAY);
}
function isoDay(n) { return new Date(n*DAY).toISOString().slice(0,10); }
function todayLocal(now=new Date()) {
  return dayNumber([now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-'));
}
function reminderDates(value, offsets, today=todayLocal()) {
  const end = dayNumber(value);
  if (!offsets.length || offsets.some(n=>!Number.isInteger(n)||n<0||n>3650)) throw new Error('Choose at least one valid reminder offset.');
  return { remaining:end-today, items:[...new Set(offsets)].sort((a,b)=>b-a).map(offset=>({offset,day:end-offset,date:isoDay(end-offset),past:end-offset<today})) };
}
function calendarFile(items, now=new Date()) {
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ExpireAlert//Reminder Calculator//EN','CALSCALE:GREGORIAN'];
  for(const item of items) {
    const label=item.offset===0?'Expiration date':'Expiration reminder - '+item.offset+' day'+(item.offset===1?'':'s')+' before';
    lines.push('BEGIN:VEVENT','UID:'+item.date.replace(/-/g,'')+'-'+item.offset+'-'+stamp+'@expirealert.local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+item.date.replace(/-/g,''),'SUMMARY:'+label,'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n')+'\r\n';
}
if(typeof module!=='undefined') module.exports={dayNumber,isoDay,todayLocal,reminderDates,calendarFile};
if(typeof document!=='undefined') {
  const form=document.getElementById('calculator');
  const result=document.getElementById('result');
  const title=document.getElementById('result-title');
  const list=document.getElementById('result-list');
  const note=document.getElementById('calendar-note');
  const download=document.getElementById('calendar-download');
  let events=[];
  const formatDay=n=>new Intl.DateTimeFormat(undefined,{dateStyle:'full',timeZone:'UTC'}).format(new Date(n*DAY));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    result.hidden=false;list.replaceChildren();events=[];download.hidden=true;note.textContent='';
    try {
      const raw=document.getElementById('custom').value;
      const offsets=Array.from(form.querySelectorAll('input[name=offset]:checked'),el=>Number(el.value));
      if(raw!=='') offsets.push(Number(raw));
      const calculated=reminderDates(document.getElementById('expiration').value,offsets);
      const days=calculated.remaining;
      title.textContent=days===0?'Due today':days>0?days+' day'+(days===1?'':'s')+' remaining':Math.abs(days)+' day'+(days===-1?'':'s')+' past the target date';
      for(const item of calculated.items){
        const li=document.createElement('li');
        li.textContent=(item.offset===0?'On the date':item.offset+' day'+(item.offset===1?'':'s')+' before')+': '+formatDay(item.day)+(item.past?' (past)':'');
        list.append(li);
      }
      events=calculated.items.filter(item=>!item.past);
      download.hidden=events.length===0;
      note.textContent=events.length?'Calendar download includes only today and future dates.':'All selected dates have passed; choose a later target or adjust the offsets.';
    } catch(err) {title.textContent=err.message;}
  });
  download.addEventListener('click',()=>{
    if(!events.length)return;
    const url=URL.createObjectURL(new Blob([calendarFile(events)],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='expirealert-reminders.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
