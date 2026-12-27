/* Global discovery across the editorial catalog, plus live additions. */
(()=>{
 const $=id=>document.getElementById(id);
 function all(){
  const base=window.directoryData||{books:[],releases:[],articles:[],authors:[],series:[],quizzes:[]};
  const items=[
   ...base.books.map(x=>({type:'Book',title:x.title,author:x.author,summary:x.hook,tags:x.tags.join(' ')+' '+x.genre,href:ATLP.bookHref(x)})),
   ...base.releases.map(x=>({type:'Release',title:x.title,author:x.author,summary:x.description,tags:x.genre+' '+x.date,href:'/news.html#release-'+x.id})),
   ...base.articles.map(x=>({type:'Article',title:x.title,author:x.category,summary:x.dek,tags:x.status,href:'/journal/'+x.id+'.html'})),
   ...base.authors.map(x=>({type:'Author',title:x.name,summary:'Books, releases and coverage',href:'/authors/'+x.id+'.html'})),
   ...base.series.map(x=>({type:'Series',title:x.name,summary:x.items.map(i=>i[0]).join(' · '),href:'/series.html#'+x.id})),
   ...(base.events||[]).map(x=>({type:'Event',title:x.title,author:x.location,summary:x.summary,tags:x.kind+' '+x.start,href:'/events.html#'+x.id})),
   ...Object.entries(base.bibliographies||{}).flatMap(([author,b])=>b.groups.filter(g=>!g.unordered).flatMap(g=>g.titles.filter(t=>!base.books.some(x=>x.title.toLowerCase()===t.toLowerCase()&&x.author===author)).map(t=>({type:'Backlist',title:t,author,summary:g.name,tags:'Previous work '+g.name,href:'/authors/'+ATLP.slug(author)+'.html#backlist'})))),
   ...base.quizzes.map(x=>({type:'Quiz',title:x,summary:'Interactive reading club quiz',href:'/quizzes.html'+({'Which ACOTAR character are you?':'?quiz=acotar-character','Which Throne of Glass character are you?':'?quiz=throne-of-glass','Which Quicksilver character are you?':'?quiz=quicksilver-character'}[x]||'')})),
   {type:'Feature',title:'Daily BookTok',summary:'Daily poll, book of the day and weekly character matchups',href:'/daily.html'},
   {type:'Feature',title:'Book Match',summary:'Swipe right to discover and save your next read',href:'/match.html'},
   {type:'Feature',title:'Blind Date with a Book',summary:'Choose a mystery book by its genre and clues, reveal the cover and save to your shelf',href:'/blind-date.html'},
   {type:'Feature',title:"What's new",summary:'Changelog, app installation and feature suggestions',href:'/whats-new.html'}
  ];
  for(const x of ATLP.entries){items.push({type:x.kind==='book'?'Book':x.kind==='article'?'Article':'Release',title:x.title,author:x.author,summary:x.summary,tags:[x.genre,x.category,x.series,...(x.tags||[])].filter(Boolean).join(' '),href:ATLP.entryHref(x.id)});}
  const known=new Set(base.authors.map(a=>ATLP.slug(a.name)));for(const e of ATLP.entries){if(e.kind==='article')continue;const id=ATLP.slug(e.author);if(!known.has(id)){known.add(id);items.push({type:'Author',title:e.author,summary:'Published catalog entries',href:ATLP.authorHref(e.author)});}}
  return items;
 }
 function renderSearch(){
  const root=$('search-results');if(!root)return;const q=$('global-query').value.trim().toLowerCase(),type=$('search-type').value;
  const words=q.split(/\s+/).filter(Boolean),entries=all().filter(x=>(!type||type===x.type)&&words.every(word=>[x.title,x.author,x.summary,x.tags].join(' ').toLowerCase().includes(word)));
  entries.sort((a,b)=>(b.title.toLowerCase().includes(q)?1:0)-(a.title.toLowerCase().includes(q)?1:0)||a.title.localeCompare(b.title));
  root.replaceChildren();$('search-status').textContent=entries.length+' result'+(entries.length===1?'':'s')+(q?' for “'+q+'”':'');
  for(const e of entries.slice(0,100)){const row=ATLP.node('article',undefined,'search-result');const label=ATLP.node('p',e.type,'kicker'),h=ATLP.node('h3');h.append(ATLP.link(e.title,e.href));row.append(label,h);if(e.author)row.append(ATLP.node('p',e.author,'notes'));if(e.summary)row.append(ATLP.node('p',e.summary));root.append(row);}
  if(!entries.length)root.append(ATLP.node('p','No matches. Try an author, title or trope.','notes'));if(entries.length>100)root.append(ATLP.node('p','Showing first 100 results. Narrow your search for more.','notes'));
 }
 function authors(){
  const directory=$('managed-authors');if(directory){const known=new Set((window.directoryData?.authors||[]).map(a=>ATLP.slug(a.name)));for(const e of ATLP.entries.filter(x=>x.kind!=='article')){const id=ATLP.slug(e.author);if(known.has(id))continue;known.add(id);const tile=ATLP.node('a',e.author,'author-tile');tile.href=ATLP.authorHref(e.author);tile.dataset.author=e.author;directory.append(tile);}}
  const text=$('author-filter');if(text){const filter=()=>{const q=text.value.trim().toLowerCase();document.querySelectorAll('[data-author]').forEach(el=>el.hidden=!el.dataset.author.toLowerCase().includes(q));};text.addEventListener('input',filter);filter();}
  const managed=$('author-managed');if(managed){
   const author=managed.dataset.authorName||new URLSearchParams(location.search).get('name')||'';if(!author){managed.textContent='Choose an author from the directory.';return;}
   const heading=$('dynamic-author-name');if(heading){heading.textContent=author;document.title=author+' | After the Last Page';const f=$('dynamic-follow');f.dataset.follow='author:'+ATLP.slug(author);f.dataset.followName=author;f.dataset.followType='author';f.dataset.followHref=ATLP.authorHref(author);f.hidden=false;}
   const slug=ATLP.slug(author),entries=ATLP.entries.filter(x=>ATLP.slug(x.kind==='article'?x.relatedAuthor:x.author)===slug);
   managed.replaceChildren();for(const e of entries)managed.append(ATLP.card(e,ATLP.entryHref(e.id),e.kind==='book'?'Book':e.kind==='article'?'Article':'Release'));if(!entries.length)managed.hidden=true;
   ATLP.refreshFollows();
  }
 }
 function editorial(){
  const root=$('managed-articles');if(root){const entries=ATLP.entries.filter(x=>x.kind==='article');root.replaceChildren();for(const e of entries)root.append(ATLP.card(e,ATLP.entryHref(e.id),e.category||'Article'));root.closest('section').hidden=!entries.length;}
  const trend=$('trending-books');if(trend){const set=typeof books!=='undefined'?books:[],valid=ATLP.trending.filter(t=>set.some(b=>b.id===t.id));trend.replaceChildren();for(const item of valid){const b=set.find(x=>x.id===item.id);const row=ATLP.node('div',undefined,'follow-row');row.append(ATLP.link(b.title,ATLP.bookHref(b)),ATLP.node('span',item.posts+' approved post'+(item.posts===1?'':'s'),'notes'));trend.append(row);}if($('home-trending'))$('home-trending').hidden=!valid.length;else if(!valid.length)trend.append(ATLP.node('p','No approved reader activity to rank yet. Explore books and start the conversation.','notes'));}
 }
 function releasesView(){
  const root=$('managed-release-groups'),watch=$('managed-watchlist');if(!root||!watch)return;
  const entries=ATLP.entries.filter(e=>e.kind==='release');root.replaceChildren();watch.replaceChildren();const months=new Map();
  for(const e of entries){if(!e.date||e.precision==='unknown'){watch.append(ATLP.card(e,ATLP.entryHref(e.id),e.releaseStatus));continue;}const m=e.date.slice(0,7);if(!months.has(m))months.set(m,[]);months.get(m).push(e);}
  for(const [month,entries] of [...months.entries()].sort((a,b)=>a[0].localeCompare(b[0]))){let group=document.querySelector('[data-release-group="'+month+'"]');if(!group){group=ATLP.node('section',undefined,'release-section');group.dataset.releaseGroup=month;group.append(ATLP.node('h2',new Date(month+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})));group.append(ATLP.node('div',undefined,'release-grid'));root.append(group);}const grid=group.querySelector('.release-grid');for(const e of entries){const card=ATLP.card(e,ATLP.entryHref(e.id),e.releaseStatus);card.id='release-'+e.id;card.dataset.release='';card.dataset.genre=e.genre;card.dataset.month=month;card.dataset.precision=e.precision;card.dataset.date=e.date;const d=ATLP.node('p',e.precision==='month'?month:e.date,'notes'),count=ATLP.node('p',undefined,'countdown'),b=ATLP.node('button','Add to My Room +','pill secondary');b.type='button';b.dataset.saveRelease=e.id;card.querySelector('.card-body').append(d,count,b,ATLP.node('p'));card.querySelector('.card-body p:last-child').dataset.saveFeedback='';grid.append(card);}
   const select=$('release-month');if(![...select.options].some(x=>x.value===month))select.add(new Option(month,month));
  }for(const e of entries){const select=$('release-genre');if(e.genre&&![...select.options].some(x=>x.value===e.genre))select.add(new Option(e.genre,e.genre));}
  for(const group of [...document.querySelectorAll('[data-release-group]')].sort((a,b)=>a.dataset.releaseGroup.localeCompare(b.dataset.releaseGroup))){const grid=group.querySelector('.release-grid');for(const card of [...grid.querySelectorAll('[data-release]')].sort((a,b)=>Number(a.dataset.precision==='month')-Number(b.dataset.precision==='month')||a.dataset.date.localeCompare(b.dataset.date)))grid.append(card);root.append(group);}watch.hidden=!watch.children.length;if(typeof filterReleases==='function'){updateCountdowns();filterReleases();}if(typeof readingRoom!=='undefined')readingRoom.refreshButtons();
 }
 function boot(){if($('global-query')){const q=$('global-query');q.value=new URLSearchParams(location.search).get('q')||'';const type=$('search-type');const selected=new URLSearchParams(location.search).get('type');if([...type.options].some(o=>o.value===selected))type.value=selected;$('global-search-form').addEventListener('submit',e=>{e.preventDefault();renderSearch();});q.addEventListener('input',renderSearch);type.addEventListener('change',renderSearch);renderSearch();}authors();editorial();releasesView();}
 document.addEventListener('atlp-catalog',boot);
})();

