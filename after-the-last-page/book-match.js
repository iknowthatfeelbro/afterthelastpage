/* A private recommendation deck with optional cross-device sync. */
(()=>{
 const KEY='atlp-match-v1',$=id=>document.getElementById(id),root=$('match-card');
 if(!root)return;
 let history=[],current=null,drag=null,undo=null,owner=window.ATLPAccount?.current?.id||null;
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 function load(){try{const saved=JSON.parse((window.ATLPStorage||localStorage).getItem(KEY)||'[]');history=Array.isArray(saved)?saved.filter(x=>x&&typeof x.id==='string'&&['save','pass'].includes(x.choice)).slice(-200):[];}catch{history=[];}}load();
 const store=()=>{try{(window.ATLPStorage||localStorage).setItem(KEY,JSON.stringify(history));return true;}catch{return false;}};
 const pool=()=>typeof books!=='undefined'?books:[];
 const trope=$('match-trope'),heat=$('match-spice');
 function options(){
  const value=trope.value;
  trope.replaceChildren(new Option('Any trope',''));
  for(const tag of [...new Set(pool().flatMap(x=>x.tags||[]))].sort())trope.add(new Option(tag,tag));
  trope.value=value;
  if(![...pool()].some(b=>b.spice&&b.spice<=2))heat.querySelector('[value=mild]')?.remove();
 }
 options();trope.onchange=heat.onchange=render;
 document.addEventListener('atlp-catalog',options);
 function fits(b){return (!trope.value||b.tags?.includes(trope.value))&&(!heat.value||heat.value===(!b.spice?'unknown':b.spice<=2?'mild':b.spice===3?'medium':'hot'))}
 const remaining=()=>pool().filter(b=>fits(b)&&!history.some(x=>x.id===b.id)&&!readingRoom.hasBook(b.id)&&(!$('match-genre').value||b.genre===$('match-genre').value));
 function score(b){
  return readingRoom.all().reduce((sum,row)=>{
   const a=pool().find(x=>x.id===row.sourceId);
   if(!a||row.status==='Did not finish')return sum;
   return sum+(row.loved?3:1)*((a.genre===b.genre?2:0)+(a.author===b.author?2:0)+(b.tags||[]).filter(t=>a.tags?.includes(t)).length*3);
  },0)
 }
 function render(){
  let offered=remaining();current=offered.sort((a,b)=>score(b)-score(a)||Number(!!b.spice)-Number(!!a.spice)||a.title.localeCompare(b.title))[0]||null;
  root.replaceChildren();root.style.transform='';$('match-count').textContent=offered.length+' available · '+history.filter(x=>x.choice==='save').length+' saved from Book Match';
  const actions=['match-pass','match-save','match-info'];for(const id of actions)$(id).hidden=!current;
  $('match-undo').disabled=!undo;
  if(!current){root.append(node('h2','You’re caught up'),node('p','Change the genre, trope or spice level, or reset the deck to see books again. Your saved books stay in My Room.'));return;}
  const b=current,cover=node('div',undefined,'match-cover cover-art');Object.assign(cover.dataset,{coverBook:b.id,coverTitle:b.title,coverGenre:b.genre});
  if(b.image&&window.ATLP?.validImage(b.image)){const img=node('img');img.src=b.image;img.alt=b.imageAlt||b.title;img.className='match-managed-image';cover.append(img);}
  else{const fallback=node('span',undefined,'cover-placeholder');fallback.append(node('span',b.genre),node('strong',b.title),node('small',b.author));cover.append(fallback);}
  const info=node('div',undefined,'match-copy');info.append(node('p',b.genre+' · '+(b.spice?'Spice '+b.spice+'/5':'Spice unrated'),'notes'),node('h2',b.title),node('p',b.author,'author'),node('p',b.hook));const tags=node('ul',undefined,'tags');for(const tag of b.tags||[])tags.append(node('li',tag));info.append(tags);root.append(cover,info);window.ATLPBrand?.enhance(cover);
  $('match-info').href=window.ATLP?.bookHref(b)||'/books/'+encodeURIComponent(b.id)+'.html';
 }
 function choose(choice){
  if(!current)return;const b=current;const wasSaved=readingRoom.hasBook(b.id);
  if(choice==='save'){try{readingRoom.addBook(b);}catch{$('match-status').textContent='Could not save this book. Check browser storage settings.';return;}}
  if(choice==='save')window.atlpEvent?.('book_saved');history.push({id:b.id,choice});undo={id:b.id,wasSaved,choice};const saved=store();$('match-status').textContent=choice==='save'?b.title+' saved to My Room.':b.title+' passed.';if(!saved)$('match-status').textContent+=' Deck preferences could not be saved. Check account or browser storage.';render();
 }
 $('match-pass').onclick=()=>choose('pass');$('match-save').onclick=()=>choose('save');
 $('match-undo').onclick=()=>{if(!undo)return;try{if(undo.choice==='save'&&!undo.wasSaved)readingRoom.removeBook(undo.id);history=history.filter(x=>x.id!==undo.id);undo=null;store();$('match-status').textContent='Last choice undone.';render();}catch{$('match-status').textContent='Unable to undo.';}};
 $('match-reset').onclick=()=>{history=[];undo=null;store();$('match-status').textContent='Deck reset; saved books remain in your room.';render();};
 $('match-genre').onchange=render;
 // A predominantly horizontal swipe responds; vertical movement remains scrolling.
 root.addEventListener('pointerdown',e=>{if(!current||e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};root.setPointerCapture(e.pointerId);});
 root.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)>Math.abs(dy)*1.25)root.style.transform='translateX('+Math.min(72,Math.max(-72,dx*.36))+'px) rotate('+Math.min(5,Math.max(-5,dx*.025))+'deg)';});
 root.addEventListener('pointercancel',()=>{drag=null;root.style.transform='';});
 root.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;root.style.transform='';if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.25)choose(dx>0?'save':'pass');});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(e.key==='ArrowRight'?'save':'pass');}});
 document.addEventListener('atlp-catalog',()=>{const select=$('match-genre');for(const genre of [...new Set(pool().map(b=>b.genre))].sort())if(![...select.options].some(o=>o.value===genre)){select.add(new Option(genre,genre));}render();});
 document.addEventListener('atlp-account-change',()=>{const next=window.ATLPAccount?.current?.id||null;if(next!==owner){undo=null;owner=next;}load();render();});
 render();
})();
