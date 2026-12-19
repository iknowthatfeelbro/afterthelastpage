(()=>{
 let key=null,view='queue',offset=0,more=false,timer;
 const $=id=>document.getElementById(id),form=$('moderation-form'),input=$('moderation-key'),list=$('mod-list'),status=$('mod-status'),tools=$('mod-controls'),search=$('mod-search');
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const request=async (data,path='')=>{const response=await fetch('/api/moderate'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});const result=await response.json();if(!response.ok)throw Error(result.error||'Unauthorized.');return result;};
 function lock(message='Locked.'){key=null;input.value='';list.replaceChildren();tools.hidden=true;status.textContent=message;generation++;offset=0;search.value='';}
 let generation=0;
 async function load(){
  if(!key)return;const current=++generation;status.textContent='Loading…';
  try{const result=await request(null,'?'+new URLSearchParams({view,q:search.value,offset}));if(current!==generation||!key)return;list.replaceChildren();tools.hidden=false;
   const accounts=view==='accounts';$('mod-search-label').hidden=accounts;$('mod-pagination').hidden=accounts;$('mod-refresh').hidden=!accounts;
   if(accounts){
    const panel=node('section',undefined,'panel');panel.append(node('h2','Reader accounts'));
    const cards=node('div',undefined,'account-stat-grid');
    for(const [key,label] of [['total','Registered accounts'],['new24h','New · last 24 hours'],['new7d','New · last 7 days'],['new30d','New · last 30 days'],['activeAccounts','Accounts with active sessions'],['withSavedData','Accounts that have synced data']]){
     const card=node('div',undefined,'room-stat');card.append(node('strong',String(result.stats[key]||0)),node('span',label));cards.append(card);
    }
    panel.append(cards,node('p','Counts reflect existing accounts; deleted accounts are excluded. An active session means a valid login session, not a person currently online.','notes'),node('p','Updated '+new Date(result.asOf).toLocaleString(),'notes'));
    const recent=node('section',undefined,'panel');recent.append(node('h2','Recent signups (UTC)'));const rows=node('div',undefined,'account-signups');
    if(!result.signups.length)rows.append(node('p','No accounts registered in the last 14 days.','notes'));
    for(const day of result.signups){const row=node('div',undefined,'reader-post-meta');row.append(node('span',day.day),node('strong',String(day.count)));rows.append(row);}
    recent.append(rows);list.append(panel,recent);status.textContent='Account overview loaded.';return;
   }
   more=result.hasMore;status.textContent=result.posts.length+' items'+(offset?' (page '+(offset/50+1)+')':'')+'.';$('mod-prev').disabled=offset===0;$('mod-next').disabled=!more;
   if(!result.posts.length)list.append(node('p','No matching submissions.','notes'));
   for(const p of result.posts){
    const card=node('article',undefined,'panel');card.append(node('p',p.scope+' · '+p.kind+' · '+p.status,'kicker'),node('h3',p.nickname),node('p',p.body,'reader-copy'),node('p',(p.spoiler?'Spoiler flagged. ':'')+(p.rating?'Rating '+p.rating+'/5. ':'')+p.reports+' report(s). · '+new Date(p.created_at).toLocaleDateString(),'notes'));
    if(p.scope.startsWith('reply:'))card.append(node('p','Reply to '+(p.parent_status||'removed')+' post: '+(p.parent_body||'Original post unavailable.').slice(0,250),'notes'));
    const actions=node('div',undefined,'actions');const choices=p.status==='pending'?[['approve','Approve'],['reject','Reject']]:p.status==='approved'?[['reject','Remove from public view'],...(p.reports?[['dismiss','Dismiss reports']]:[])]:[['purge','Permanently delete']];
    for(const [decision,label] of choices){const b=node('button',label,'pill '+(decision==='approve'?'primary':'secondary'));b.type='button';b.onclick=async()=>{if(!key)return;if(decision==='purge'&&!window.confirm('Permanently delete this rejected submission? This cannot be undone.'))return;actions.querySelectorAll('button').forEach(x=>x.disabled=true);try{await request({id:p.id,decision});await load();}catch(err){status.textContent=err.message;actions.querySelectorAll('button').forEach(x=>x.disabled=false);}};actions.append(b);}
    card.append(actions);list.append(card);
   }
  }catch(err){lock(err.message||'Could not load moderation queue.');}
 }
 form.addEventListener('submit',e=>{e.preventDefault();key=input.value;input.value='';load();});$('mod-lock').onclick=()=>lock();
 $('mod-view').addEventListener('change',e=>{view=e.target.value;offset=0;load();});
 search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{offset=0;load();},250);});
 $('mod-refresh').onclick=()=>load();
 $('mod-prev').onclick=()=>{offset=Math.max(0,offset-50);load();};$('mod-next').onclick=()=>{if(more){offset+=50;load();}};
})();
