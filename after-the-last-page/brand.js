/* Local theme, responsive navigation and edition-specific cover thumbnails. */
(()=>{
 if((location.pathname==='/'||location.pathname==='/index.html')&&/^(#shelf|#hangover|#trope|#books|#book-[a-z0-9-]+)$/.test(location.hash)){location.replace('/books.html'+location.hash);return;}
 const root=document.documentElement;let saved;try{saved=localStorage.getItem('atlp-theme');}catch{}
 if(saved==='dark'||saved==='light')root.dataset.theme=saved;else root.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 function update(){const b=document.getElementById('theme-toggle');if(b){b.textContent=root.dataset.theme==='dark'?'☀ Light':'☾ Dark';b.setAttribute('aria-label','Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode');}document.querySelector('meta[name="theme-color"]')?.setAttribute('content',root.dataset.theme==='dark'?'#211e29':'#fffcfa');}

 // ISBNs correspond to identifiable editions in publisher listings (or library/book distribution catalogues).
 // Covers are loaded on demand from Open Library or selected publisher listings.
 // An absent cover never becomes a broken image or a fabricated jacket.
 const editions=Object.freeze({
  wing:'9781649377371',court:'9781635575569',serpent:'9781250343178',
  hypothesis:'9780593336823',ice:'9781668026038',lights:'9781638932239',
  daggermouth:'9798347122363',quicksilver:'9781538774212',heated:'9781335534637',
  vow:'9781638934769',shield:'9781649378514',throne:'9780316600408',
  zodiac:'9781916926257',veins:'9780316587600',spanish:'9781398515628',
  hate:'9781728274881',hating:'9780349414263',charlie:'9781464219351',
  butcher:'9781638931737',caught:'9781638932253',starside:'9781037202377',
  'mist-fury':'9781635575583','splintered-harmony':'9781639739134','long-game':'9781335534644',
  'iron-flame':'9781649374172','onyx-storm':'9781649377159','rites-starling':'9781649378095'
 });
 const coverHref=isbn=>'https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false';
 const publisherCovers=Object.freeze({
  heated:{url:'https://harlequin.com/cdn/shop/files/9781335534637.jpg?v=1781821450&width=250',page:'https://harlequin.com/products/heated-rivalry?variant=44992799637680',credit:'Harlequin'},
  'long-game':{url:'https://harlequin.com/cdn/shop/files/9780369704436_5269399f-4df6-4fce-9fc0-f078cce3f371.jpg?v=1781821449&width=200',page:'https://harlequin.com/products/the-long-game',credit:'Harlequin'}
 });
 const mounted=new WeakSet();
 function showCover(target){
  if(mounted.has(target))return;
  mounted.add(target);
  const id=target.dataset.coverBook,isbn=editions[id];if(!isbn)return;
  const library={url:coverHref(isbn),page:'https://openlibrary.org/isbn/'+isbn,credit:'Open Library'};
  const sources=publisherCovers[id]?[publisherCovers[id],library]:[library];let n=0;
  const img=document.createElement('img');img.className='edition-cover';img.alt=(target.dataset.coverTitle||'Book')+' cover';
  img.loading=target.classList.contains('radar-cover')?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  function next(){if(++n<sources.length)img.src=sources[n].url;else img.remove();}
  img.addEventListener('load',()=>{
   if(img.naturalWidth<30||img.naturalHeight<45){next();return;}
   target.classList.add('has-cover');const placeholder=target.querySelector('.cover-placeholder');if(placeholder)placeholder.setAttribute('aria-hidden','true');
   if(target.classList.contains('book-jacket-inner')){
    const caption=target.parentElement.querySelector(':scope > small');
    if(caption){const a=document.createElement('a');a.href=sources[n].page;a.textContent='Edition cover via '+sources[n].credit;caption.replaceChildren(a);}
   }
  });
  img.addEventListener('error',next);img.src=sources[0].url;target.append(img);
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
  document.querySelectorAll('.cover-credit a[href="https://openlibrary.org/"], .footer a[href="https://openlibrary.org/"]').forEach(a=>{a.after(document.createTextNode(' and publisher listings'));});
  // The filter, recommendations and published catalogue replace their book cards dynamically.
  for(const id of ['books','hangover-cards']){
   const list=document.getElementById(id);if(!list)continue;
   new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)enhanceCoverTree(node);}).observe(list,{childList:true,subtree:true});
  }
 });
})();
