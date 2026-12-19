(()=>{
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const clean=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
 function exactDay(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s;}
 function makeCalendar(r){
  if(r.precision!=='day'||!exactDay(r.date))return null;
  const end=new Date(r.date+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+1);
  const start=r.date.replaceAll('-',''),stop=end.toISOString().slice(0,10).replaceAll('-','');
  const path=r.managed?'/read/'+encodeURIComponent(r.id):'/news.html#release-'+encodeURIComponent(r.id);
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//After The Last Page//Release Radar//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+clean(r.id)+'@after-the-last-page.pages.dev','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+start,'DTEND;VALUE=DATE:'+stop,'SUMMARY:'+clean(r.title+' — listed release'),'DESCRIPTION:'+clean('Listed publication date; check the publisher for changes. '+r.author),'URL:https://after-the-last-page.pages.dev'+path,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+clean('Release reminder: '+r.title),'END:VALARM','END:VEVENT','END:VCALENDAR',''].map(line=>{
   const bytes=new TextEncoder();let part='',result='';for(const c of line){if(bytes.encode(part+c).length>73){result+=part+'\r\n';part=' ';}part+=c;}return result+part;
  }).join('\r\n');
 }
 function calendarButton(r){
  if(r.precision!=='day'||!exactDay(r.date))return null;
  const b=el('button','Add release to calendar','pill secondary');b.type='button';b.onclick=()=>{const body=makeCalendar(r);if(!body)return;const a=el('a');const url=URL.createObjectURL(new Blob([body],{type:'text/calendar;charset=utf-8'}));a.href=url;a.download=r.id+'.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};return b;
 }
 function retailLink(r){
  const config=window.ATLP_RETAIL||{},raw=config.enabled&&config.links?.[r.id];
  let href='https://www.amazon.com/s?k='+encodeURIComponent(r.title+' '+r.author),paid=false;
  if(raw){try{const u=new URL(raw);if(u.protocol==='https:'&&['amazon.com','www.amazon.com'].includes(u.hostname)&&!u.username&&!u.password&&u.searchParams.get('tag')){href=u.href;paid=true;}}catch{}}
  const wrap=el('span',undefined,'retail-link');const a=el('a',paid?'View on Amazon (paid link)':'Find on Amazon','pill secondary');a.href=href;a.target='_blank';a.rel=paid?'sponsored noopener noreferrer':'noopener noreferrer';wrap.append(a);
  if(paid){wrap.append(el('small','As an Amazon Associate I earn from qualifying purchases.','notes'));}
  return wrap;
 }
 function mount(){
  const catalog=typeof books!=='undefined'?books:(window.directoryData?.books||[]);
  const rs=typeof releases!=='undefined'?releases:(window.directoryData?.releases||[]);
  const detail=document.body.dataset.bookId;
  if(detail){const b=catalog.find(x=>x.id===detail),actions=document.querySelector('.book-overview .actions');if(b&&actions&&!actions.querySelector('.retail-link'))actions.append(retailLink(b));}
  document.querySelectorAll('article[data-release][id]').forEach(card=>{
   const r=rs.find(x=>card.id==='release-'+x.id);const target=card.querySelector('.release-actions')||card.querySelector('.card-body');if(!r||!target||target.querySelector('.release-extras'))return;
   const group=el('div',undefined,'release-extras');const button=calendarButton(r);if(button)group.append(button);group.append(retailLink(r));target.append(group);
  });
  document.querySelectorAll('[data-room-calendar]').forEach(slot=>{
   if(slot.children.length)return;
   const r=rs.find(x=>x.id===slot.dataset.roomCalendar)||{id:slot.dataset.roomCalendar,date:slot.dataset.date,precision:slot.dataset.precision,title:slot.dataset.title,author:slot.dataset.author};const button=calendarButton(r);if(button)slot.append(button);
  });
  const dynamic=document.querySelector('[data-retail-id]');
  if(dynamic&&!dynamic.children.length){
   const r={id:dynamic.dataset.retailId,title:dynamic.dataset.title,author:dynamic.dataset.author,date:dynamic.dataset.date,precision:dynamic.dataset.precision,managed:true};dynamic.append(retailLink(r));const button=calendarButton(r);if(button)dynamic.append(button);
  }
 }
 window.ATLPReleaseTools={makeCalendar,retailLink};
 document.addEventListener('atlp-catalog',mount);document.addEventListener('atlp-room-update',()=>setTimeout(mount,0));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
