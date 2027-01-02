/* Local theme, responsive navigation and edition-specific cover thumbnails. */
(()=>{
 if((location.pathname==='/'||location.pathname==='/index.html')&&/^(#shelf|#hangover|#trope|#books|#book-[a-z0-9-]+)$/.test(location.hash)){location.replace('/books.html'+location.hash);return;}
 const root=document.documentElement;let saved;try{saved=localStorage.getItem('atlp-theme');}catch{}
 if(saved==='dark'||saved==='light')root.dataset.theme=saved;else root.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 function update(){const b=document.getElementById('theme-toggle');if(b){b.textContent=root.dataset.theme==='dark'?'☀ Light':'☾ Dark';b.setAttribute('aria-label','Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode');}document.querySelector('meta[name="theme-color"]')?.setAttribute('content',root.dataset.theme==='dark'?'#211e29':'#fffcfa');}

 // ISBNs correspond to identifiable editions in publisher listings (or library/book distribution catalogues).
 // Covers use independently hosted publisher/distributor thumbnails and Open Library fallbacks.
 // An absent cover never becomes a broken image or a fabricated jacket.
 const editions=Object.freeze({
  'release-until-stars-burn-out':'9780063460126','release-such-familiar-magic':'9780593642092','release-dragon-of-the-deep':'9781464241352',
  'one-dark-window':'9780316312486','two-twisted-crowns':'9780316312714','bridge-kingdom':'9780593975206','fate-inked-blood':'9780593599853','ashes-star-cursed':'9781250343161','blood-hercules':'9781335474728','bonds-hercules':'9781335629456','the-coven':'9781250344267','mate':'9780593955017','seven-year-slip':'9780593638842','release-songbird-sorrows':'9798217153831','release-dawn-wolf-knight':'9798217093366','release-hedgewitch':'9798217190577','release-firstdawn':'9780593955789','release-saint-silence':'9780593982600','release-hunger-blood':'9798217375592','release-what-light-breaks':'9780593854693','release-the-divine':'9781250365262','release-six-bullets-crown':'9781649378736','release-ashes-fallen':'9798217299997','release-battle-hercules':'9781488241505','release-unknowable':'9780486858241','release-forgotten-melody':'9798260200568',
  wing:'9781649377371',court:'9781635575569',serpent:'9781250343178',
  hypothesis:'9780593336823',ice:'9781668026038',lights:'9781638932239',
  daggermouth:'9798347122363',quicksilver:'9781538774212',heated:'9781335534637',
  vow:'9781638934769',shield:'9781649378514',throne:'9780316600408',
  zodiac:'9781916926257',veins:'9780316587600',spanish:'9781398515628',
  hate:'9781728274881',hating:'9780349414263',charlie:'9781464219351',
  butcher:'9781638931737',caught:'9781638932253',starside:'9781037202377',
  'mist-fury':'9781635575583','splintered-harmony':'9781639739134','long-game':'9781335534644',
  'iron-flame':'9781649374172','onyx-storm':'9781649377159','rites-starling':'9781649378095',
  'wings-ruin':'9781635575606','frost-starlight':'9781635575620','silver-flames':'9781681196282',
  gothikana:'9781250334206',firebird:'9781250339966',bloodsinger:'9781250339881',brimstone:'9781538776001',
  'knight-moth':'9780316573757',alchemised:'9780593972700',bride:'9780593641033','divine-rivals':'9781250857439'
 });
 const coverHref=isbn=>'https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false';
 const publisherCovers=Object.freeze({
  "release-such-familiar-magic":{url:"https://images.penguinrandomhouse.com/cover/9780593642092",page:"https://www.penguinrandomhouse.com/books/742280/such-familiar-magic-by-natasha-ngan/",credit:"Penguin Random House"},
  "one-dark-window":{url:"https://img.raincoastgroup.com/Covers/ecatalogue/978031631/9780316312486_cfl.jpg",page:"https://www.raincoastgroup.com/item/9780316312486",credit:"Raincoast / publisher"},
  "two-twisted-crowns":{url:"https://img.raincoastgroup.com/Covers/ecatalogue/978031631/9780316312714_cfl.jpg",page:"https://www.raincoastgroup.com/item/9780316312714",credit:"Raincoast / publisher"},
  "bridge-kingdom":{url:"https://images.penguinrandomhouse.com/cover/9780593975206",page:"https://www.penguinrandomhouse.com/books/773273/the-bridge-kingdom-deluxe-edition-by-danielle-l-jensen/",credit:"Penguin Random House"},
  "fate-inked-blood":{url:"https://images.penguinrandomhouse.com/cover/9780593599853",page:"https://www.penguinrandomhouse.com/books/722235/a-fate-inked-in-blood-by-danielle-l-jensen/paperback/",credit:"Penguin Random House"},
  "ashes-star-cursed":{url:"https://mpd-biblio-covers.imgix.net/9781250343161.jpg",page:"https://us.macmillan.com/books/9781250343161/theashesthestarcursedking/",credit:"Macmillan"},
  "the-coven":{url:"https://img.raincoastgroup.com/Covers/ecatalogue/978125034/9781250344267_cfl.jpg",page:"https://www.raincoastgroup.com/item/9781250344267",credit:"Raincoast / publisher"},
  "mate":{url:"https://images.penguinrandomhouse.com/cover/9780593955017",page:"https://www.penguinrandomhouse.com/books/775877/mate-by-ali-hazelwood/",credit:"Penguin Random House"},
  "seven-year-slip":{url:"https://images.penguinrandomhouse.com/cover/9780593638842",page:"https://www.penguinrandomhouse.com/books/673063/the-seven-year-slip-by-ashley-poston/9780593638842/",credit:"Penguin Random House"},
  "release-songbird-sorrows":{url:"https://images.penguinrandomhouse.com/cover/9798217153831",page:"https://www.penguinrandomhouse.com/books/801339/songbird-of-the-sorrows-by-braidee-otto/",credit:"Penguin Random House"},
  "release-dawn-wolf-knight":{url:"https://images.penguinrandomhouse.com/cover/9798217093366",page:"https://www.penguinrandomhouse.com/books/801250/a-dawn-with-the-wolf-knight-by-elise-kova/9798217093366/",credit:"Penguin Random House"},
  "release-hedgewitch":{url:"https://images.penguinrandomhouse.com/cover/9798217190577",page:"https://www.penguinrandomhouse.com/books/813911/hedgewitch-by-brigitte-knightley/",credit:"Penguin Random House"},
  "release-firstdawn":{url:"https://images.penguinrandomhouse.com/cover/9780593955789",page:"https://www.penguinrandomhouse.com/books/788254/firstdawn-by-lana-harper/",credit:"Penguin Random House"},
  "release-saint-silence":{url:"https://images.penguinrandomhouse.com/cover/9780593982600",page:"https://www.penguinrandomhouse.com/books/778532/the-saint-of-silence-by-heba-al-wasity/",credit:"Penguin Random House"},
  "release-hunger-blood":{url:"https://images.penguinrandomhouse.com/cover/9798217375592",page:"https://www.penguinrandomhouse.com/books/833849/hunger-in-his-blood-by-zoey-draven/",credit:"Penguin Random House"},
  "release-what-light-breaks":{url:"https://images.penguinrandomhouse.com/cover/9780593854693",page:"https://www.penguinrandomhouse.com/books/773269/what-light-breaks-by-falon-ballard/9780593854709/",credit:"Penguin Random House"},
  "release-the-divine":{url:"https://mpd-biblio-covers.imgix.net/9781250365262.jpg",page:"https://us.macmillan.com/books/9781250365279/thedivine/",credit:"Macmillan"},
  "release-six-bullets-crown":{url:"https://img.raincoastgroup.com/Covers/ecatalogue/978164937/9781649378736_cfl.jpg",page:"https://entangledpublishing.com/books/six-bullets-and-a-crown",credit:"Raincoast / Entangled"},
  "release-ashes-fallen":{url:"https://images.penguinrandomhouse.com/cover/9798217299997",page:"https://www.penguinrandomhouse.com/books/817784/ashes-of-the-fallen-by-olivia-rose-darling/9798217299997/",credit:"Penguin Random House"},
  "release-forgotten-melody":{url:"https://res.cloudinary.com/bloomsbury-atlas/image/upload/w_360,c_scale,dpr_1.5/jackets/9798260200568.jpg",page:"https://www.bloomsbury.com/us/court-of-forgotten-melody-9798260200568/",credit:"Bloomsbury"},
  wing:{url:'https://img.raincoastgroup.com/Covers/ecatalogue/978164937/9781649377371_cfl.jpg',page:'https://www.raincoastgroup.com/item/9781649377371',credit:'Raincoast / Entangled'},
  hypothesis:{url:'https://images.penguinrandomhouse.com/cover/9780593336823',page:'https://www.penguinrandomhouse.com/books/840944/the-love-hypothesis-by-ali-hazelwood/',credit:'Penguin Random House'},
  court:{url:'https://res.cloudinary.com/bloomsbury-atlas/image/upload/w_360,c_scale,dpr_1.5/jackets/9781635575569.jpg',page:'https://www.bloomsbury.com/us/court-of-thorns-and-roses-9781635575569/',credit:'Bloomsbury'},
  ice:{url:'https://d28hgpri8am2if.cloudfront.net/book_images/onix/cvr9781668026038/icebreaker-9781668026038_lg.jpg',page:'https://www.simonandschuster.biz/books/Icebreaker/Hannah-Grace/The-Maple-Hills-Series/9781668026038',credit:'Simon & Schuster'},
  lights:{url:'https://images.penguinrandomhouse.com/cover/9781638932239',page:'https://www.penguinrandomhouseretail.com/book/?isbn=9781638932239',credit:'Penguin Random House / Zando'},
  bride:{url:'https://images.penguinrandomhouse.com/cover/9780593641033',page:'https://www.penguinrandomhouse.com/books/721699/bride-by-ali-hazelwood/',credit:'Penguin Random House'},
  alchemised:{url:'https://images.penguinrandomhouse.com/cover/9780593972700',page:'https://www.penguinrandomhouse.com/books/769257/alchemised-by-senlinyu/9780593972700/',credit:'Penguin Random House'},
  heated:{url:'https://harlequin.com/cdn/shop/files/9781335534637.jpg?v=1781821450&width=250',page:'https://harlequin.com/products/heated-rivalry?variant=44992799637680',credit:'Harlequin'},
  'long-game':{url:'https://harlequin.com/cdn/shop/files/9780369704436_5269399f-4df6-4fce-9fc0-f078cce3f371.jpg?v=1781821449&width=200',page:'https://harlequin.com/products/the-long-game',credit:'Harlequin'}
 });
 const mounted=new WeakSet();
 // Don't start a timeout on a lazy image far below the fold: observe it first.
 const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   observer.unobserve(entry.target);loadCover(entry.target);
  }
 },{rootMargin:'300px'}):null;
 function showCover(target){
  if(mounted.has(target))return;
  mounted.add(target);
  if(!editions[target.dataset.coverBook])return;
  if(target.classList.contains('radar-cover')||target.classList.contains('book-jacket-inner')||!observer)loadCover(target);
  else observer.observe(target);
 }
 function loadCover(target){
  if(!target.isConnected)return;
  const id=target.dataset.coverBook,isbn=editions[id];if(!isbn)return;
  const library={url:coverHref(isbn),page:'https://openlibrary.org/isbn/'+isbn,credit:'Open Library'};
  const sources=publisherCovers[id]?[publisherCovers[id],library]:[library];
  if(["alchemised", "ashes-star-cursed", "bonds-hercules", "bride", "bridge-kingdom", "butcher", "caught", "charlie", "court", "divine-rivals", "fate-inked-blood", "frost-starlight", "gothikana", "hate", "hating", "heated", "hypothesis", "ice", "iron-flame", "lights", "long-game", "mate", "mist-fury", "one-dark-window", "onyx-storm", "serpent", "seven-year-slip", "shield", "silver-flames", "splintered-harmony", "the-coven", "two-twisted-crowns", "wing", "wings-ruin", "zodiac"].includes(id))sources.unshift({...sources[0],url:'/assets/preview/'+id+'.webp'});
  function attempt(n){
   if(!target.isConnected||n>=sources.length)return;
   const source=sources[n],img=document.createElement('img');
   img.className='edition-cover';img.alt=(target.dataset.coverTitle||'Book')+' cover';
   img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';
   let finished=false;let timer;
   const failure=()=>{
    if(finished)return;finished=true;clearTimeout(timer);
    img.remove();attempt(n+1);
   };
   img.addEventListener('error',failure,{once:true});
   img.addEventListener('load',()=>{
    if(finished)return;
    if(img.naturalWidth<30||img.naturalHeight<45){failure();return;}
    finished=true;clearTimeout(timer);
    target.classList.add('has-cover');
    const placeholder=target.querySelector('.cover-placeholder');
    if(placeholder)placeholder.setAttribute('aria-hidden','true');
    if(target.classList.contains('book-jacket-inner')){
     const caption=target.parentElement.querySelector(':scope > small');
     if(caption){const a=document.createElement('a');a.href=source.page;a.textContent='Edition cover via '+source.credit;caption.replaceChildren(a);}
    }
   },{once:true});
   timer=setTimeout(failure,12000);
   target.append(img);img.src=source.url;
  }
  attempt(0);
 }
 function enhanceCoverTree(node){
  if(node.nodeType!==1)return;
  if(node.matches('[data-cover-book]'))showCover(node);
  node.querySelectorAll('[data-cover-book]').forEach(showCover);
 }
 window.ATLPBrand={enhance:enhanceCoverTree};
 // Shared account control lives in the actual header on every branded page.
 function mountAccountHeader(){
  const header=document.querySelector('.site-header .nav'),actions=header?.querySelector('.header-actions');
  if(!header||!actions||header.querySelector('.header-account'))return;
  header.classList.add('has-header-account');
  const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  const link=(label,href)=>{const n=node('a',null,label);n.href=href;return n;};
  const root=node('div','header-account'),guest=link('Sign in','/account'),details=node('details','header-account-details'),summary=node('summary','header-account-trigger'),avatar=node('span','header-account-avatar'),name=node('span','header-account-name'),chevron=node('span','header-account-chevron','▾'),menu=node('div','header-account-menu'),label=node('p','header-account-fullname'),links=node('div','header-account-links'),signout=node('button','header-account-signout','Sign out'),message=node('p','header-account-message');
  guest.className='header-account-signin';guest.setAttribute('aria-label','Sign in or create a reader account');
  avatar.setAttribute('aria-hidden','true');chevron.setAttribute('aria-hidden','true');
  signout.type='button';message.setAttribute('role','status');message.hidden=true;
  summary.append(avatar,name,chevron);label.setAttribute('aria-label','Signed in username');links.append(link('My Reading Room','/room'),link('My Bookshelf','/room#room-list'),link('Account settings','/account'),link('Newsletter','/newsletter'),signout);menu.append(label,links,message);details.append(summary,menu);details.hidden=true;root.append(guest,details);actions.append(root);
  let busy=false,generation=0,latest=null;
  function render(profile){
   const username=typeof profile?.username==='string'&&/^[a-z0-9_]{3,24}$/i.test(profile.username)?profile.username:'';
   latest=username||null;guest.hidden=!!username;details.hidden=!username;
   if(!username){details.open=false;name.textContent='';avatar.textContent='';label.textContent='';summary.removeAttribute('aria-label');summary.removeAttribute('title');return;}
   avatar.textContent=username[0].toUpperCase();name.textContent=username;label.textContent=username;
   summary.setAttribute('aria-label','Reader account: '+username);summary.title=username;
  }
  async function refreshHeader(){
   const store=window.ATLPAccount;
   if(store){generation++;render(store.current);return;}
   const current=++generation;
   try{const r=await fetch('/api/account?header=1',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error();const result=await r.json();if(current===generation&&!busy)render(result.account);}
   catch{if(current===generation&&!busy)render(null);}
  }
  document.addEventListener('atlp-account-change',refreshHeader);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!window.ATLPAccount)refreshHeader();});
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshHeader();});
  document.addEventListener('pointerdown',e=>{if(details.open&&!root.contains(e.target))details.open=false;});
  details.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){e.preventDefault();e.stopPropagation();details.open=false;summary.focus();}});
  details.addEventListener('toggle',()=>{if(details.open){const nav=document.getElementById('site-nav');nav?.classList.remove('open');document.getElementById('nav-toggle')?.setAttribute('aria-expanded','false');nav?.querySelector('details[open]')?.removeAttribute('open');}});
  links.addEventListener('click',e=>{if(e.target.closest('a'))details.open=false;});
  signout.addEventListener('click',async()=>{
   if(busy||!latest)return;busy=true;generation++;signout.disabled=true;message.hidden=false;message.textContent='Signing out…';
   try{
    const store=window.ATLPAccount;
    if(store)await store.action({action:'logout'});
    else{const r=await fetch('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(!r.ok){let result={};try{result=await r.json();}catch{}throw Error(result.error||'Unable to sign out. Please try again.');}}
    render(null);location.reload();
   }catch(e){message.textContent=e.message||'Unable to sign out. Please try again.';signout.disabled=false;busy=false;}
  });
  // Load a small standalone stylesheet; the shared brand script covers static and dynamic pages.
  if(!document.querySelector('link[href^="/header-account.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/header-account.css?v=nav-2';document.head.append(css);}
  refreshHeader();
 }

 // Promote the storefront into the main navigation and the mobile quick-access dock.
 function promoteShop(){
  const nav=document.getElementById('site-nav');
  if(nav){
   const more=nav.querySelector('.nav-more>div'),shop=more?.querySelector('a[href="/shop.html"],a[href="/shop"]'),today=nav.querySelector(':scope > a[href="/daily.html"],:scope > a[href="/daily"]');
   if(shop){if(today){today.replaceWith(shop);more.prepend(today);}else nav.insertBefore(shop,nav.querySelector('.nav-more'));}
  }
  if(nav){
   const extra=nav.querySelector('.nav-more'),menu=extra?.querySelector('div');
   if(menu){
    const pick=slug=>nav.querySelector('a[href="/'+slug+'"],a[href="/'+slug+'.html"]');
    pick('whats-new')?.remove();
    for(const slug of ['club','events','authors','series','watch','videos']){const a=pick(slug);if(a)menu.append(a)}
    for(const slug of ['books','match','quizzes','news','editorial','shop','room']){const a=pick(slug);if(a)nav.insertBefore(a,extra)}
    for(const [slug,title] of [['contributors','Contribute'],['valentines','Valentine’s gifts']]){
     if(!pick(slug)){const a=document.createElement('a');a.href='/'+slug;a.textContent=title;menu.prepend(a)}
    }
    const creator=pick('contributors');if(creator)nav.insertBefore(creator,extra);
   }
  }
  const dock=document.querySelector('.mobile-dock');
  if(dock&&!dock.querySelector('a[href="/shop.html"],a[href="/shop"]')){
   const replaced=dock.querySelector('a[href="/daily.html"],a[href="/daily"]');
   if(replaced){const shop=document.createElement('a'),icon=document.createElement('span');shop.href='/shop.html';icon.setAttribute('aria-hidden','true');icon.textContent='🛍';shop.append(icon,document.createTextNode('Shop'));if(/^\/shop(?:\.html)?\/?$/.test(location.pathname))shop.setAttribute('aria-current','page');replaced.replaceWith(shop);}
  }
 }
 function init(){
  promoteShop();
  mountAccountHeader();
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
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

