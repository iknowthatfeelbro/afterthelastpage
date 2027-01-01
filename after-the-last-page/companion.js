/* Public discovery: date-aware briefing, event filters, calendar downloads and local shorts. */
(()=>{
 const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(title,url,external=false)=>{const a=el('a',title);a.href=url;if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;};
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const dateLabel=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
 const range=v=>dateLabel(v.start)+(v.end!==v.start?' – '+dateLabel(v.end):'');
 const validURL=str=>{try{const u=new URL(str);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
 let items=Array.isArray(window.eventData)?[...window.eventData]:[];
 const original={id:'stormside-original',title:'Stormside release watch',creator:'After the Last Page',summary:'Alex Aster’s Starside sequel is listed for April 20, 2027. Plot details remain unconfirmed in our sources.',url:'/journal/stormside.html',kind:'original',media:'/assets/stormside-short.mp4',captions:'/assets/stormside-short.vtt',poster:'/assets/video-poster.jpg'};
 const originals=[original,
 {id:'midnight-original',title:'Planning an ACOTAR midnight release',creator:'After the Last Page',summary:'January 11 release parties are listed by bookstores. Check local event timing, ticket requirements and book pickup details on our linked calendar.',url:'/events.html',kind:'original',media:'/assets/midnight-guide.mp4',captions:'/assets/midnight-guide.vtt'},
 {id:'yarros-original',title:'What to read after Fourth Wing',creator:'After the Last Page',summary:'The Empyrean begins with Fourth Wing, Iron Flame and Onyx Storm. Rebecca Yarros also wrote Flight & Glory and the Renegades trilogy; our author guide lists their order.',url:'/authors/rebecca-yarros.html#backlist',kind:'original',media:'/assets/yarros-guide.mp4',captions:'/assets/yarros-guide.vtt'}];
 let current=original,history=[];
 function createEvent(v){
  const row=el('article',undefined,'event-row');row.id=v.id;Object.assign(row.dataset,{eventCard:'',eventId:v.id,kind:v.kind,start:v.start,end:v.end});
  const date=el('div',undefined,'event-date');date.append(el('time',range(v)));date.firstChild.dateTime=v.start;
  const copy=el('div');copy.append(el('p',v.kind,'event-type'),el('h3',v.title),el('p',v.location+' · '+v.venue,'notes'),el('p',v.summary),el('p',v.time||'Check the organizer for local timing.','notes'));
  const action=el('div',undefined,'event-actions'),a=link('Organizer details ↗',v.url,true),b=el('button','Add to calendar','pill secondary');b.type='button';b.dataset.calendar=v.id;action.append(a,b);copy.append(action);row.append(date,copy);return row;
 }
 function renderEvents(){
  const root=$('event-list');if(root){const q=$('event-query').value.trim().toLowerCase(),kind=$('event-kind').value,when=$('event-when').value;const list=items.filter(v=>(when==='all'||v.end>=today())&&(!kind||v.kind===kind)&&q.split(/\s+/).every(w=>[v.title,v.location,v.venue,v.summary,v.kind].join(' ').toLowerCase().includes(w))).sort((a,b)=>a.start.localeCompare(b.start));root.replaceChildren(...list.map(createEvent));$('event-count').textContent=list.length+' event'+(list.length===1?'':'s');if(!list.length)root.append(el('p','No matching events. Try a broader search or all dates.'));}
  const home=$('home-events');if(home){home.replaceChildren();for(const v of items.filter(v=>v.end>=today()).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,1)){const row=el('article'),h=el('h3');h.append(link(v.title,'/events.html#'+encodeURIComponent(v.id)));row.append(el('p',v.kind,'event-type'),h,el('p',range(v)+' · '+v.location,'notes'));home.append(row);}if(!home.children.length)home.append(el('p','Explore the event calendar for listings and organizer links.'));}
 }
 const ice=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
 function downloadEvent(v){const dt=s=>s.replaceAll('-',''),end=new Date(v.end+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+1);const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//After The Last Page//Events//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+v.id+'@after-the-last-page.pages.dev','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+dt(v.start),'DTEND;VALUE=DATE:'+dt(end.toISOString().slice(0,10)),'SUMMARY:'+ice(v.title),'LOCATION:'+ice(v.venue+', '+v.location),'DESCRIPTION:'+ice((v.time||'')+' — '+v.summary+' Check organizer: '+v.url),'URL:'+v.url,'END:VEVENT','END:VCALENDAR',''].join('\r\n');const a=el('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));a.download=v.id+'.ics';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
 function renderBrief(){
  const root=$('home-releases'),base=window.directoryData;if(!root||!base)return;
  const releases=[...base.releases,...(window.ATLP?.entries||[]).filter(x=>x.kind==='release'&&x.date).map(x=>({...x,managed:true,status:x.releaseStatus}))].filter(x=>x.date&&x.precision!=='unknown'&&(x.precision==='month'?x.date.slice(0,7)>=today().slice(0,7):x.date>=today())).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  root.replaceChildren();for(const r of releases){const a=link('',r.managed?'/read/'+encodeURIComponent(r.id):'/news.html#release-'+r.id);a.className='brief-release';const d=el('time',r.precision==='month'?new Date(r.date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}):dateLabel(r.date));d.dateTime=r.date;const info=el('span');info.append(el('strong',r.title),el('small',r.author));a.append(d,info);root.append(a);}
  if(!releases.length)root.append(link('Check the complete release radar','/news.html'));
  const home=$('home-editorial');const latest=(window.ATLP?.entries||[]).filter(x=>x.kind==='article').sort((a,b)=>b.publishAt.localeCompare(a.publishAt));
  if(home&&latest.length){
   const lead=home.querySelector('.brief-lead'),list=home.querySelector('.brief-list'),a=latest[0];
   lead.href='/read/'+encodeURIComponent(a.id);lead.replaceChildren();const body=el('div');
   body.append(el('p',a.category||'Book news','event-type'),el('h3',a.title),el('p',a.summary||''));
   if(window.ATLP?.validImage(a.image)){const img=el('img');img.src=a.image;img.alt=a.imageAlt||'';img.loading='lazy';lead.append(img);lead.classList.remove('text-only');}
   else{lead.classList.add('text-only');}
   lead.append(body);list.replaceChildren();
   const others=[...latest.slice(1).map(v=>({category:v.category||'Book news',title:v.title,href:'/read/'+encodeURIComponent(v.id)})),...(base.articles||[]).map(v=>({category:v.category,title:v.title,href:'/journal/'+v.id+'.html'}))].slice(0,3);
   for(const item of others){const row=link('',item.href);row.append(el('span',item.category,'event-type'),el('strong',item.title));list.append(row);}
  }
 }
 function showClip(v){
  const player=$('clip-player'),source=$('clip-source');
  current=v;
  $('clip-title').textContent=v.title;
  $('clip-credit').textContent=v.creator+' · Original short';
  $('clip-description').textContent=v.summary;
  source.href=v.url;
  const video=el('video');video.controls=true;video.playsInline=true;video.preload='none';video.setAttribute('aria-label',v.title);
  if(v.poster)video.poster=v.poster;
  const s=el('source');s.src=v.media;s.type='video/mp4';
  const track=el('track');track.src=v.captions;track.kind='captions';track.srclang='en';track.label='English';track.default=true;
  video.append(s,track);player.replaceChildren(video);
  $('clip-inventory').textContent='Short '+(originals.indexOf(v)+1)+' of '+originals.length;
  $('shuffle-prev').disabled=!history.length;
 }
 function init(){
  if($('event-list')){const linked=items.find(v=>location.hash.slice(1)===v.id);if(linked&&linked.end<today())$('event-when').value='all';const form=$('event-filters');form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('input',renderEvents);form.addEventListener('change',renderEvents);$('event-list').addEventListener('click',e=>{const b=e.target.closest('[data-calendar]');if(b){const v=items.find(x=>x.id===b.dataset.calendar);if(v)downloadEvent(v);}});}
  renderEvents();renderBrief();
  if($('clip-player')){
   showClip(original);
   $('shuffle-next').onclick=()=>{history.push(current);if(history.length>80)history.shift();showClip(originals[(originals.indexOf(current)+1)%originals.length]);};
   $('shuffle-prev').onclick=()=>{if(history.length)showClip(history.pop());};
  }
  if($('event-list')||$('home-events'))fetch('/api/curation',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{const more=(data.events||[]).filter(v=>v.id&&validURL(v.url)&&v.start&&v.end);items=[...items,...more];renderEvents();if(location.hash&&$('event-list'))document.getElementById(location.hash.slice(1))?.scrollIntoView();}).catch(()=>{});
 }
 document.addEventListener('atlp-catalog',renderBrief);document.addEventListener('DOMContentLoaded',init);
})();
