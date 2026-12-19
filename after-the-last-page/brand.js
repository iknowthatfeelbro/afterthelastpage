/* Local theme, responsive navigation and edition-specific cover thumbnails. */
(()=>{
 const root=document.documentElement;let saved;try{saved=localStorage.getItem('atlp-theme');}catch{}
 if(saved==='dark'||saved==='light')root.dataset.theme=saved;else root.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 function update(){const b=document.getElementById('theme-toggle');if(b){b.textContent=root.dataset.theme==='dark'?'☀ Light':'☾ Dark';b.setAttribute('aria-label','Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode');}document.querySelector('meta[name="theme-color"]')?.setAttribute('content',root.dataset.theme==='dark'?'#211e29':'#fffcfa');}

 // ISBNs correspond to identifiable editions in publisher listings (or library/book distribution catalogues).
 // Covers are loaded on demand from Open Library's public Covers API, linked back in the footer.
 // An absent cover never becomes a broken image or a fabricated jacket.
 const editions=Object.freeze({
  wing:'9781649377371',court:'9781635575569',serpent:'9781250343178',
  hypothesis:'9780593336823',ice:'9781668026038',lights:'9781638932239',
  daggermouth:'9798347122363',quicksilver:'9781538774212',heated:'9781335534637',
  vow:'9781638934769',shield:'9781649378514',throne:'9780316600408',
  zodiac:'9781916926257',veins:'9780316587600',spanish:'9781398515628',
  hate:'9781728274881',hating:'9780349414263',charlie:'9781464219351',
  butcher:'9781638931737',caught:'9781638932253',starside:'9781037202377',
  'mist-fury':'9781635575583','splintered-harmony':'9781639739134','long-game':'9781335534644'
 });
 const coverHref=isbn=>'https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false';
 const mounted=new WeakSet();
 function showCover(target){
  if(mounted.has(target))return;
  mounted.add(target);
  const isbn=editions[target.dataset.coverBook];if(!isbn)return;
  const img=document.createElement('img');img.className='edition-cover';img.alt=(target.dataset.coverTitle||'Book')+' cover';
  img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  img.addEventListener('load',()=>{
   if(img.naturalWidth<30||img.naturalHeight<45){img.remove();return;}
   target.classList.add('has-cover');const placeholder=target.querySelector('.cover-placeholder');if(placeholder)placeholder.setAttribute('aria-hidden','true');
   if(target.classList.contains('book-jacket-inner')){
    const caption=target.parentElement.querySelector(':scope > small');
    if(caption){const a=document.createElement('a');a.href='https://openlibrary.org/isbn/'+isbn;a.textContent='Edition cover via Open Library';caption.replaceChildren(a);}
   }
  },{once:true});
  img.addEventListener('error',()=>img.remove(),{once:true});img.src=coverHref(isbn);target.append(img);
 }
 function enhanceCoverTree(node){
  if(node.nodeType!==1)return;
  if(node.matches('[data-cover-book]'))showCover(node);
  node.querySelectorAll('[data-cover-book]').forEach(showCover);
 }
 document.addEventListener('DOMContentLoaded',()=>{
  update();document.getElementById('theme-toggle')?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('atlp-theme',root.dataset.theme);}catch{}update();});
  const menu=document.getElementById('nav-toggle'),nav=document.getElementById('site-nav');
  if(menu&&nav){
   menu.hidden=false;nav.classList.add('collapsible');
   const close=()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('open');};
   menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);};
   nav.addEventListener('click',e=>{if(e.target.closest('a')){close();nav.querySelector('details[open]')?.removeAttribute('open');}});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'){const wasOpen=menu.getAttribute('aria-expanded')==='true';close();const details=nav.querySelector('details[open]');if(details){details.open=false;details.querySelector('summary')?.focus();}else if(wasOpen)menu.focus();}});
   document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))nav.querySelector('details[open]')?.removeAttribute('open');});
  }
  const jacket=document.querySelector('.book-jacket-inner');
  if(jacket&&document.body.dataset.bookId){
   jacket.classList.add('cover-art');jacket.dataset.coverBook=document.body.dataset.bookId;jacket.dataset.coverTitle=document.querySelector('.book-overview h1')?.textContent||'Book';
  }
  enhanceCoverTree(document.body);
  // The filter, recommendations and published catalogue replace their book cards dynamically.
  for(const id of ['books','hangover-cards']){
   const list=document.getElementById(id);if(!list)continue;
   new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)enhanceCoverTree(node);}).observe(list,{childList:true,subtree:true});
  }
 });
})();
