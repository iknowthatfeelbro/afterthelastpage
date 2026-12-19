/* Private reading room: local guest storage or signed-in account sync. */
const readingRoom = (() => {
 const KEY='atlp-room-v1', CHALLENGE='atlp-challenge-v1';
 const statuses=['Want to read','Reading','Read','Did not finish'];
 const challenges=['A book with dragons','A slow burn','An indie author','A sports romance','A book from your TBR','A new-to-you author','A book with magic','A standalone','A reread'];
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 let storage;
 try{storage=window.ATLPStorage||localStorage;}catch{}
 const read=(key,fallback)=>{try{return JSON.parse(storage?.getItem(key)||'null')??fallback;}catch{return fallback;}};
 const save=(key,value)=>{if(!storage)throw Error('Private storage is unavailable.');storage.setItem(key,JSON.stringify(value));};
 const all=()=>{const raw=read(KEY,[]);return Array.isArray(raw)?raw.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&statuses.includes(x.status)):[];};
 const findBook=id=>typeof books==='undefined'?undefined:books.find(x=>x.id===id);
 const findRelease=id=>typeof releases==='undefined'?undefined:releases.find(x=>x.id===id);
 function refreshButtons(){
  const owned=new Set(all().map(x=>x.id));
  document.querySelectorAll('[data-save-book],[data-save-release]').forEach(b=>{
   const id=b.dataset.saveBook?'book:'+b.dataset.saveBook:'release:'+b.dataset.saveRelease;
   const present=owned.has(id);b.textContent=present?'Saved ✓':(b.dataset.saveBook&&b.closest('.book-card-actions')?'Save +':'Add to My Room +');b.setAttribute('aria-pressed',String(present));
  });
 }
 function add(item){let list=all();if(!list.some(x=>x.id===item.id)){list.push({...item,status:'Want to read'});save(KEY,list);}refreshButtons();render();}
 function feedback(button,msg){const target=button.closest('.card,.book-overview')?.querySelector('[data-save-feedback]');if(target)target.textContent=msg;}
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-save-book],[data-save-release]');if(!button)return;
  const book=button.dataset.saveBook?findBook(button.dataset.saveBook):findRelease(button.dataset.saveRelease);
  if(!book)return;
  try{const type=button.dataset.saveBook?'book':'release';add({id:type+':'+book.id,type,sourceId:book.id,title:book.title,author:book.author,date:book.date||null,precision:book.precision||null});feedback(button,'Saved in My Room. Check your account sync status there.');}catch{feedback(button,'Could not save. Check your browser storage settings.');}
 });
 const listEl=document.getElementById('room-list'), stats=document.getElementById('room-stats'), status=document.getElementById('room-status');
 const localDate=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
 const update=(id,next)=>{let list=all();list=list.map(x=>x.id===id?{...x,status:next,finishedAt:next==='Read'?(x.finishedAt||localDate()):null}:x);save(KEY,list);render();};
 const favorite=id=>{save(KEY,all().map(x=>x.id===id?{...x,loved:!x.loved}:x));render();};
 const remove=id=>{save(KEY,all().filter(x=>x.id!==id));render();};
 function render(){
  if(!listEl)return;
  const list=all();listEl.replaceChildren();stats.replaceChildren();
  for(const s of statuses){const card=node('div',undefined,'room-stat');card.append(node('strong',String(list.filter(x=>x.status===s).length)),node('span',s));stats.append(card);}
  queueMicrotask(()=>document.dispatchEvent(new Event('atlp-room-update')));
  if(!storage)status.textContent='Browser storage is unavailable; enable it to keep your reading room.';
  if(!list.length){listEl.append(node('p','An empty shelf is just a future TBR. Add a book from the Spice Shelf or enter your own title.','notes'));return;}
  for(const s of statuses){
   const entries=list.filter(x=>x.status===s);if(!entries.length)continue;
   const section=node('section',undefined,'panel room-group');section.append(node('h3',s));
   for(const item of entries){
    const row=node('div',undefined,'room-entry');const info=node('div',undefined,'room-entry-info');
    if(item.type==='book'||item.type==='release'){
     const a=node('a',item.title);a.href=item.type==='book'?(item.sourceId.startsWith('editor-')?'/read/'+encodeURIComponent(item.sourceId):'/books/'+encodeURIComponent(item.sourceId)+'.html'):'/news.html#release-'+encodeURIComponent(item.sourceId);info.append(a);
    }else info.append(node('strong',item.title));
    info.append(node('p',item.author||'','notes'));
    if(item.date)info.append(node('p','Listed release: '+(item.precision==='month'?item.date.slice(0,7):item.date),'notes'));
    if(item.type==='release'&&item.precision==='day'&&item.date){const calendar=node('div',undefined,'room-calendar');Object.assign(calendar.dataset,{roomCalendar:item.sourceId,date:item.date,precision:item.precision,title:item.title,author:item.author||''});info.append(calendar);}
    if(item.finishedAt)info.append(node('p','Finished '+item.finishedAt,'notes'));
    row.append(info);
    const change=node('select');change.setAttribute('aria-label','Reading status for '+item.title);for(const value of statuses){const option=node('option',value);option.value=value;option.selected=value===item.status;change.append(option);}
    change.addEventListener('change',()=>{try{update(item.id,change.value);status.textContent='Reading status updated.';}catch{status.textContent='Unable to save this update.';}});
    const del=node('button','Remove','pill secondary');del.type='button';del.setAttribute('aria-label','Remove '+item.title);del.onclick=()=>{try{remove(item.id);status.textContent='Removed from your list.';}catch{status.textContent='Unable to remove.';}};
    const controls=node('div',undefined,'room-entry-controls');const love=node('button',item.loved?'♥ Loved':'♡ Favorite','pill secondary');love.type='button';love.setAttribute('aria-pressed',String(!!item.loved));love.setAttribute('aria-label',(item.loved?'Unfavorite ':'Favorite ')+item.title);love.onclick=()=>{try{favorite(item.id);}catch{status.textContent='Unable to save favorite.';}};
    controls.append(change,love,del);row.append(controls);section.append(row);
   }listEl.append(section);
  }
 }
 if(listEl){
  document.getElementById('custom-book-form').addEventListener('submit',e=>{e.preventDefault();const title=document.getElementById('custom-title').value.trim(),author=document.getElementById('custom-author').value.trim();if(!title)return;try{add({id:'custom:'+crypto.randomUUID(),type:'custom',title,author});e.target.reset();status.textContent='Added to your reading room.';}catch{status.textContent='Unable to save your book.';}});
  document.getElementById('room-roulette').addEventListener('click',()=>{const pool=all().filter(x=>x.status==='Want to read'&&x.type!=='release');document.getElementById('room-pick').textContent=pool.length?'Tonight’s pick: '+pool[Math.floor(Math.random()*pool.length)].title:'Add at least one released book to your want-to-read list first.';});
  document.getElementById('room-export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(all(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='after-the-last-page-reading-room.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);});
  const challengeGrid=document.getElementById('challenge-grid');const checked=()=>{const d=read(CHALLENGE,[]);return Array.isArray(d)?d:[];};
  challenges.forEach((prompt,i)=>{const label=node('label');const check=node('input');check.type='checkbox';check.checked=checked().includes(i);check.onchange=()=>{const done=checked(),updated=check.checked?[...done,i]:done.filter(x=>x!==i);try{save(CHALLENGE,updated);}catch{check.checked=done.includes(i);status.textContent='Unable to save challenge progress.';}};document.addEventListener('atlp-account-change',()=>{check.checked=checked().includes(i);});label.append(check,node('span',prompt));challengeGrid.append(label);});
  document.getElementById('print-challenge').onclick=()=>window.print();
  render();
 }
 refreshButtons();
 document.addEventListener('atlp-catalog',()=>{refreshButtons();render();});
 document.addEventListener('atlp-account-change',()=>{refreshButtons();render();});
 return {refreshButtons,all,addBook(book){add({id:'book:'+book.id,type:'book',sourceId:book.id,title:book.title,author:book.author,date:null,precision:null});},hasBook(id){return all().some(x=>x.id==='book:'+id);},removeBook(id){remove('book:'+id);refreshButtons();}};
})();
