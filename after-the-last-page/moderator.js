(()=>{
 let key=null;
 const form=document.getElementById('moderation-form'),input=document.getElementById('moderation-key'),list=document.getElementById('mod-list'),status=document.getElementById('mod-status');
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const request=async data=>{const response=await fetch('/api/moderate',{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});const result=await response.json();if(!response.ok)throw Error(result.error||'Unauthorized.');return result;};
 function lock(message='Locked.'){key=null;input.value='';list.replaceChildren();status.textContent=message;}
 async function load(){
  if(!key)return;status.textContent='Loading…';
  try{const result=await request();list.replaceChildren();status.textContent=result.posts.length+' items to review.';for(const p of result.posts){
   const card=node('article',undefined,'panel');card.append(node('p',p.scope+' · '+p.kind+' · '+p.status,'kicker'),node('h3',p.nickname),node('p',p.body,'reader-copy'),node('p',(p.spoiler?'Spoiler flagged. ':'')+(p.rating?'Rating '+p.rating+'/5. ':'')+p.reports+' report(s).','notes'));
   const actions=node('div',undefined,'actions');const choices=p.status==='pending'?[['approve','Approve'],['reject','Reject']]:[['reject','Remove from public view'],['dismiss','Dismiss reports']];
   for(const [decision,label] of choices){const b=node('button',label,'pill '+(decision==='approve'?'primary':'secondary'));b.type='button';b.onclick=async()=>{if(!key)return;actions.querySelectorAll('button').forEach(x=>x.disabled=true);try{await request({id:p.id,decision});await load();}catch(err){status.textContent=err.message;actions.querySelectorAll('button').forEach(x=>x.disabled=false);}};actions.append(b);}
   card.append(actions);list.append(card);
  }}catch(err){lock(err.message||'Could not load moderation queue.');}
 }
 form.addEventListener('submit',e=>{e.preventDefault();key=input.value;input.value='';load();});document.getElementById('mod-lock').onclick=()=>lock();
})();
