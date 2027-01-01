(()=>{
 const $=id=>document.getElementById(id),year=String(new Date().getFullYear()),key='atlp-year-goal-'+year;
 const store=window.ATLPStorage,account=window.ATLPAccount;
 let owner,dirty=false,stats='';
 function render(){
  if(account.mode==='loading')return;
  const id=account.current?.id||'guest',data=account.snapshot;
  if(owner!==id){owner=id;dirty=false;$('profile-status').textContent=''}
  const shelf=readingRoom.all(),count=shelf.filter(b=>b.status==='Read'&&b.finishedAt?.startsWith(year+'-')).length;
  const goal=data[key]||'12';
  if(!dirty){$('year-goal').value=goal;$('characters').value=data['atlp-character']||''}
  $('year-stats').textContent=count+' of '+goal+' books in '+year;
  stats='I’ve finished '+count+' of my '+goal+' books for '+year+' on After the Last Page. How’s your reading year going?';
  const loved=shelf.filter(b=>b.loved).map(b=>b.title);
  $('favorite-books').textContent=loved.length?'Favorites · '+loved.join(' · '):'Mark books you love on your shelf to feature them here.';
  const list=$('my-results');list.replaceChildren();
  for(const [k,v] of Object.entries(data))if(k.startsWith('atlp-quiz-')){
   const row=document.createElement('li');row.textContent=v;list.append(row)
  }
  if(!list.childElementCount){const a=document.createElement('a');a.href='/quizzes';a.textContent='Take your first quiz →';const row=document.createElement('li');row.append(a);list.append(row)}
 }
 $('personal-goals').oninput=()=>dirty=true;
 $('personal-goals').onsubmit=e=>{
  e.preventDefault();
  try{store.setItem(key,String(Number($('year-goal').value)));store.setItem('atlp-character',$('characters').value.trim());dirty=false;render();
   $('profile-status').textContent=account.current?'Profile updated. Check sync status.':'Saved on this device.'}
  catch{$('profile-status').textContent='Unable to save yet. Check your account connection.'}
 };
 $('share-year').onclick=async()=>{
  try{
   if(navigator.share)await navigator.share({text:stats,url:'https://afterlastpage.com/room'});
   else{await navigator.clipboard.writeText(stats+' https://afterlastpage.com/room');$('profile-status').textContent='Reading stats copied.'}
   window.atlpEvent?.('share',{content_type:'annual_reading_stats'});
  }catch(e){if(e.name!=='AbortError')$('profile-status').textContent=stats}
 };
 for(const event of ['atlp-account-change','atlp-room-update'])document.addEventListener(event,render);
 render();
})();
