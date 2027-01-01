(async()=>{
 const list=document.querySelector('#creators'),profile=document.querySelector('#public-profile');
 const handle=new URLSearchParams(location.search).get('by');
 if(!list&&!handle)return;
 function add(root,tag,text,url){
  const el=document.createElement(tag);el.textContent=text;if(url)el.href=url;root.append(el);return el
 }
 try{
  if(profile)profile.textContent='Loading contributor…';
  const r=await fetch('/api/catalog',{cache:'no-store'});if(!r.ok)throw Error();
  const items=(await r.json()).entries.filter(x=>x.kind==='article'&&x.contributor);
  const people=new Map();for(const x of items)if(!people.has(x.contributor))people.set(x.contributor,x);
  if(list){for(const [id,x] of people)add(add(list,'h3',''),'a',x.author,'/creators?by='+encodeURIComponent(id));return}
  const x=people.get(handle);
  profile.replaceChildren();
  if(!x){add(profile,'h1','Profile unavailable');add(profile,'a','Browse contributors','/contributors');return}
  document.title=x.author+' | After the Last Page';
  document.querySelector('[rel=canonical]').href='https://afterlastpage.com/creators?by='+encodeURIComponent(handle);
  if(x.portrait){const img=add(profile,'img','');img.src=x.portrait;img.alt='';img.width=120}
  add(profile,'h1',x.author);add(profile,'p',x.bio);
  if(x.social&&new URL(x.social).protocol==='https:')add(profile,'a','Visit social profile ↗',x.social).rel='noopener noreferrer ugc';
  if(x.picks){add(profile,'h2','Reading list');const ul=add(profile,'ul','');for(const book of x.picks.split(/\r?\n/).filter(Boolean))add(add(ul,'li',''),'a',book,'/search?q='+encodeURIComponent(book))}
  add(profile,'h2','Published stories');
  for(const story of items.filter(v=>v.contributor===handle))add(add(profile,'p',''),'a',story.title,'/read/'+encodeURIComponent(story.id));
 }catch{if(profile)profile.textContent='Could not load this contributor. Please refresh.'}
})();
