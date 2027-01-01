/* Share only public URLs; never share admin keys, reading-room data or tracking parameters. */
(()=>{
 const base='https://afterlastpage.com';
 const path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/';
 const privatePage=/^\/(?:moderate|curation|editor-studio|room|entry)(?:\/|$)/.test(path)||(!['/search','/author'].includes(path)&&document.querySelector('meta[name="robots"][content*="noindex"]'));
 if(privatePage)return;
 const get=id=>document.getElementById(id);
 function shareURL(anchor=''){
  const canonical=document.querySelector('link[rel="canonical"]')?.href;
  let route=path==='/'||path==='/index'?'/':path;
  if(canonical){try{const u=new URL(canonical);if(u.origin===base)route=u.pathname;}catch{}}
  const url=new URL(route,base);const source=new URLSearchParams(location.search);
  if(path==='/creators'&&/^[a-z0-9][a-z0-9-]{1,39}$/.test(source.get('by')||''))url.searchParams.set('by',source.get('by'));
  if(path==='/books'){
   const genre=document.querySelector('#genres [aria-pressed="true"]')?.dataset.genre;
   for(const [key,value] of [['genre',genre==='All'?'':genre],['trope',get('trope')?.value],['heat',get('heat')?.value],['q',get('search')?.value.trim()]])if(value)url.searchParams.set(key,value.slice(0,150));
   if(url.search)url.hash='shelf';
  }else if(path==='/daily'){const day=document.getElementById('daily-date')?.dateTime||source.get('day');if(day&&/^\d{4}-\d{2}-\d{2}$/.test(day))url.searchParams.set('day',day);
  }else if(path==='/search'||path==='/author'){
   const key=path==='/search'?'q':'name',value=source.get(key);
   if(value)url.searchParams.set(key,value.slice(0,150));
  }else if(path==='/'||path==='/index'||path==='/quizzes'){
   const result=source.get('result');if(result&&/^(?:twin-[a-z]+|[a-z-]+\.\d)$/.test(result))url.searchParams.set('result',result);
  }
  const section=anchor||location.hash;
  if(/^#(?:release-[a-z0-9-]+|book-[a-z0-9-]+|quiz|play|shelf|hangover|[a-z0-9-]+)$/.test(section)&&document.getElementById(section.slice(1)))url.hash=section;
  return url.href;
 }
 async function share(button){
  const url=shareURL(button.dataset.pageShare||''),slot=button.parentElement.querySelector('.page-share-status');
  const title=button.dataset.shareTitle||document.querySelector('h1')?.textContent.trim()||'After the Last Page';
  if(navigator.share){try{await navigator.share({title,url});slot.textContent='';return;}catch(err){if(err.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(url);slot.textContent='Link copied.';}
  catch{slot.replaceChildren();const label=document.createElement('label');label.textContent='Copy this link: ';const input=document.createElement('input');input.readOnly=true;input.type='url';input.value=url;label.append(input);slot.append(label);input.focus();input.select();}
 }
 function controls(label,anchor='',title=''){
  const wrap=document.createElement('span');wrap.className='page-share-control';
  const btn=document.createElement('button');btn.type='button';btn.className='page-share';btn.dataset.pageShare=anchor;btn.dataset.shareTitle=title;btn.textContent=label;
  const slot=document.createElement('span');slot.className='page-share-status';slot.setAttribute('role','status');
  wrap.append(btn,slot);btn.addEventListener('click',()=>share(btn));return wrap;
 }
 function mount(){
  const footer=document.querySelector('.footer-links')||document.querySelector('footer.footer');
  footer?.append(controls('Share page'));
  if(path==='/books')get('clear')?.after(controls('Share filters','#shelf'));
  else if(/^\/(?:books|journal|authors|read)\//.test(path)){
   const target=document.querySelector('.book-overview .actions,.article-meta,.author-heading,.article-page h1,main h1');
   target?.after(controls(path.startsWith('/books/')?'Share book':path.startsWith('/journal/')?'Share article':'Share this page'));
  }
  if(path==='/news'||path==='/events'){
   const addCards=()=>document.querySelectorAll(path==='/news'?'article[data-release][id]':'article[data-event-card][id]').forEach(card=>{
    if(card.querySelector('.page-share-control'))return;
    const target=card.querySelector('.event-actions,.card-body')||card;target.append(controls(path==='/news'?'Share release':'Share event','#'+card.id,card.querySelector('h2,h3')?.textContent.trim()||''));
   });addCards();
   const list=get('event-list');if(list)new MutationObserver(addCards).observe(list,{childList:true});
   document.addEventListener('atlp-catalog',addCards);
  }
 }
 window.atlpSharePage={shareURL};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
