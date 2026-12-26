/* Spoiler-light discovery; selection and sharing never expose reading-account data. */
(()=>{
 const $=id=>document.getElementById(id),root=$('blind-card');if(!root)return;
 // Curated series starters and standalones only. Exclude sequels to avoid a surprise spoiler.
 const eligible=new Set(['wing','court','serpent','hypothesis','ice','lights','daggermouth','quicksilver','heated','vow','shield','zodiac','veins','spanish','hating','butcher','starside','gothikana','firebird','knight-moth','bride','divine-rivals','alchemised','one-dark-window','bridge-kingdom','fate-inked-blood','blood-hercules','the-coven','seven-year-slip']);
 const intense=new Set(['lights','daggermouth','butcher','gothikana','alchemised','blood-hercules','the-coven','zodiac','vow']);
 const pool=typeof books==='undefined'?[]:books.filter(b=>eligible.has(b.id));
 const genre=b=>intense.has(b.id)||b.genre==='Dark romance'?'dark':(['Contemporary','Sports romance'].includes(b.genre)?'romance':'romantasy');
 const stack=[];let current=null,revealed=false;
 const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
 const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const seed=s=>Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 function candidates(){const mood=$('blind-genre').value;return pool.filter(b=>mood==='all'?genre(b)!=='dark':genre(b)===mood);}
 function next(){let choices=candidates().filter(b=>!stack.includes(b.id));if(!choices.length){stack.length=0;choices=candidates();}const unsaved=choices.filter(b=>!readingRoom.hasBook(b.id));if(unsaved.length)choices=unsaved;current=choices.length?choices[seed(localDay()+':'+$('blind-genre').value+':'+stack.length)%choices.length]:null;if(current)stack.push(current.id);revealed=false;render();}
 function render(){
  root.replaceChildren();$('blind-status').textContent='';
  for(const id of ['blind-reveal','blind-share','blind-next'])$(id).disabled=!current;
  $('blind-reveal').hidden=revealed;$('blind-save').hidden=!revealed;$('blind-details').hidden=!revealed;
  if(!current){root.append(el('p','No books in this category. Try another mood.'));return;}
  const b=current,copy=el('div',undefined,'blind-copy');
  if(!revealed){const packet=el('div',undefined,'blind-packet');packet.setAttribute('aria-hidden','true');packet.append(el('span','A mystery read'),el('strong','?'),el('small','AFTER THE LAST PAGE'));root.append(packet);
   copy.append(el('p',b.genre,'notes'),el('h2','Your clues'));const tags=el('ul',undefined,'tags');for(const t of b.tags||[])tags.append(el('li',t));copy.append(tags,el('p',intense.has(b.id)?'Darker themes; check the reading notes before reading.':'Choose the book by its premise and tropes, not the cover.','notes'));
  }else{const cover=el('div',undefined,'blind-cover cover-art');Object.assign(cover.dataset,{coverBook:b.id,coverTitle:b.title,coverGenre:b.genre});const placeholder=el('span',undefined,'cover-placeholder');placeholder.append(el('span',b.genre),el('strong',b.title),el('small',b.author));cover.append(placeholder);root.append(cover);
   copy.append(el('p','Your mystery book','notes'),el('h2',b.title),el('p',b.author,'author'),el('p',b.hook),el('p',b.notes,'notes'));
   $('blind-details').href='/books/'+encodeURIComponent(b.id)+'.html';updateSave();
  }root.append(copy);if(revealed)window.ATLPBrand?.enhance(root);
 }
 function updateSave(){if(!current)return;const saved=readingRoom.hasBook(current.id);$('blind-save').textContent=saved?'Saved ✓':'Save to My Room';$('blind-save').disabled=saved;}
 $('blind-next').onclick=next;$('blind-genre').onchange=()=>{stack.length=0;next();};
 $('blind-reveal').onclick=()=>{revealed=true;render();$('blind-details').focus();};
 $('blind-save').onclick=()=>{try{readingRoom.addBook(current);updateSave();$('blind-status').textContent='Saved to My Room.';}catch{$('blind-status').textContent='Could not save. Check your account or browser storage.';}};
 $('blind-share').onclick=async()=>{if(!current)return;const url=new URL('/blind-date.html',location.origin);url.searchParams.set('pick',current.id);const data={title:'Blind date with a book',text:'Can you guess the book from its clues?',url:url.href};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard){await navigator.clipboard.writeText(url.href);$('blind-status').textContent='Mystery link copied.';}else throw Error();}catch(e){if(e.name==='AbortError')return;$('blind-status').replaceChildren(el('span','Copy and share this link: '));const a=el('a',url.href);a.href=url.href;$('blind-status').append(a);}};
 document.addEventListener('atlp-account-change',()=>{if(revealed)updateSave();});
 const shared=pool.find(b=>b.id===new URLSearchParams(location.search).get('pick'));if(shared){current=shared;stack.push(shared.id);$('blind-genre').value=genre(shared);render();}else next();
})();
