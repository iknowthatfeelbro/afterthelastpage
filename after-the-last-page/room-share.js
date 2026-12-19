/* Monthly reading stats and optional share cards. Generated on this device; reading data syncs when signed in. */
(()=>{
 const $=id=>document.getElementById(id),root=$('room-summary');if(!root)return;
 const note=$('goal-status'),month=$('summary-month'),goal=$('monthly-goal'),nick=$('reader-nickname'),preview=$('summary-preview'),type=$('summary-type'),message=$('card-description');
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const current=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');};
 month.value=current();month.max=current();
 function read(key,def){try{return (window.ATLPStorage||localStorage).getItem(key)||def;}catch{return def;}}
 nick.value=read('atlp-reader-nickname','');
 function loadGoal(){goal.value=read('atlp-month-goal:'+month.value,'5');}
 loadGoal();
 const finished=()=>readingRoom.all().filter(x=>x.type!=='release'&&x.status==='Read'&&typeof x.finishedAt==='string'&&x.finishedAt.startsWith(month.value+'-'));
 const monthName=()=>new Date(month.value+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
 const titleList=n=>n.map(x=>x.title.length>65?x.title.slice(0,62)+'…':x.title).join(' · ');
 function card(){
  const list=readingRoom.all(),done=finished();
  if(type.value==='favorites'){
   const fav=list.filter(x=>x.type!=='release'&&x.loved).slice(0,5);
   return {label:'My favorite books',name:fav.length?'My top '+fav.length:'My favorites',description:fav.length?titleList(fav):'Mark books as favorites in My Room to build this card.',empty:!fav.length};
  }
  if(type.value==='anticipated'){
   const picks=list.filter(x=>x.type==='release'&&x.status==='Want to read').sort((a,b)=>(a.date||'').localeCompare(b.date||'')).slice(0,5);
   return {label:'My anticipated releases',name:'Next on my TBR',description:picks.length?titleList(picks):'Save upcoming books on Release Radar first.',empty:!picks.length};
  }
  return {label:monthName()+' reading wrap-up',name:done.length+' book'+(done.length===1?'':'s')+' finished',description:done.length?titleList(done.slice(0,5))+(done.length>5?' · and '+(done.length-5)+' more':''):'No books marked finished in this month yet.'};
 }
 function render(){
  const done=finished(),target=Math.max(1,Math.min(100,Number(goal.value)||5));
  $('goal-progress').max=target;$('goal-progress').value=Math.min(done.length,target);$('goal-progress-label').textContent=done.length+' of '+target+' books finished in '+monthName();
  const data=card();preview.replaceChildren(node('p',data.label),node('h3',data.name),node('p',data.description));$('share-reading-card').disabled=!!data.empty;
  message.textContent='Only the summary and the displayed titles are included in the image. Your full shelf, nickname and ratings stay private.';
 }
 $('reader-profile-form').onsubmit=e=>{e.preventDefault();try{(window.ATLPStorage||localStorage).setItem('atlp-reader-nickname',nick.value.trim().slice(0,40));$('profile-status').textContent='Nickname saved. You can edit it before posting.';}catch{$('profile-status').textContent='Browser storage unavailable.';}};
 $('goal-form').onsubmit=e=>{e.preventDefault();try{(window.ATLPStorage||localStorage).setItem('atlp-month-goal:'+month.value,String(Math.max(1,Math.min(100,Number(goal.value)||5))));note.textContent='Monthly goal saved.';render();}catch{note.textContent='Unable to save this goal.';}};
 month.onchange=()=>{if(!month.value)month.value=current();loadGoal();render();};
 goal.oninput=render;type.onchange=render;
 $('share-reading-card').onclick=()=>resultShare.download($('share-reading-card'),card());
 document.addEventListener('atlp-room-update',render);
 document.addEventListener('atlp-account-change',()=>{nick.value=read('atlp-reader-nickname','');loadGoal();render();});
 render();
})();
