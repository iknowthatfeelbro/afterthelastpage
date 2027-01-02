/* Public, moderated reviews and community discussions. All submitted text is rendered as text, never HTML. */
(()=>{
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const button=(text,primary=false)=>{const b=node('button',text,'pill '+(primary?'primary':'secondary'));b.type='button';return b;};
 const get=async params=>{const response=await fetch('/api/community?'+new URLSearchParams(params),{headers:{Accept:'application/json'},cache:'no-store'});const data=await response.json();if(!response.ok||!data.enabled)throw Error(data.error||'Community unavailable.');return data;};
 const post=async data=>{const response=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(result.error||'Unable to submit.');return result;};
 const modes={review:['Leave a review or comment','What did you think of the book?'],comment:['Join the conversation','Share your reaction or theory.'],opinion:['Share a hot take','Tell us your bookish opinion.'],confession:['Leave a confession','A bookish confession, no real names needed.'],suggestion:['Suggest an indie title','Book title, author, and a short spoiler-free pitch.']};
 function disabled(root){root.replaceChildren(node('div','Community submissions are not open right now. There are no sample reviews or simulated vote counts.','community-unavailable'));}
 function scoreSummary(totals){
  const summary=node('div',undefined,'community-ratings');
  if(!totals||!Number(totals.count)){summary.append(node('p','No approved ratings yet. Be the first to leave an honest review.','notes'));return summary;}
  for(const [key,name] of [['rating','Overall'],['spice','Spice'],['emotion','Emotional damage'],['appeal','Love interest appeal']]){
   if(totals[key]===null)continue;
   const div=node('div',undefined,'community-rating');div.append(node('strong',Number(totals[key]).toFixed(1)+' / 5'),node('span',name));summary.append(div);
  }
  summary.append(node('p',totals.count+' approved rating'+(totals.count===1?'':'s')+'. Optional category averages use the ratings supplied for that category.','notes'));return summary;
 }
 function renderPost(p,scope){
  const item=node('article',undefined,'reader-post');const meta=node('div',undefined,'reader-post-meta');meta.append(node('strong',p.nickname),node('span',p.kind==='review'?'Reader review':p.kind==='suggestion'?'Reader suggestion':'Reader comment','notes'));item.append(meta);
  if(p.rating)item.append(node('p','★ '+p.rating+' / 5'+(p.spice?' · Spice '+p.spice+' / 5':'')+(p.emotion?' · Emotional damage '+p.emotion+' / 5':'')+(p.appeal?' · Love interest '+p.appeal+' / 5':''),'spice'));
  const copy=node('p',p.body,'reader-copy');
  if(p.spoiler){const details=node('details');details.append(node('summary','Contains spoilers — tap to reveal'),copy);item.append(details);}else item.append(copy);
  const footer=node('div',undefined,'reader-post-meta');const stamp=new Date(p.created_at);footer.append(node('span',Number.isFinite(stamp.valueOf())?stamp.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}):'','notes'));
  const useful=button('Helpful · '+Number(p.helpful||0));useful.className='small-action';useful.onclick=async()=>{
   useful.disabled=true;
   try{const result=await post({action:'helpful',id:p.id});useful.textContent='Helpful ✓ · '+result.count;useful.setAttribute('aria-pressed','true');}
   catch(e){useful.disabled=false;useful.textContent=e.message;}
  };footer.append(useful);
  if(!scope.startsWith('reply:')){
   const reply=button('Replies ('+Number(p.replies||0)+')');reply.className='small-action';reply.setAttribute('aria-expanded','false');
   const thread=node('div',undefined,'reply-thread');thread.hidden=true;thread.dataset.communityScope='reply:'+p.id;thread.dataset.communityMode='comment';initialized.add(thread);
   reply.onclick=()=>{const open=thread.hidden;thread.hidden=!open;reply.setAttribute('aria-expanded',String(open));if(open&&!thread.hasChildNodes())loadDiscussion(thread);};footer.append(reply);
   item.append(footer,thread);
  }
  const report=button('Report');report.className='small-action';report.onclick=async()=>{report.disabled=true;try{const r=await post({action:'report',id:p.id});report.textContent=r.message||'Reported';}catch{report.textContent='Could not report. Try again.';report.disabled=false;}};footer.append(report);if(!footer.parentNode)item.append(footer);return item;
 }
 function makeInput(labelText,type,name,max,placeholder){
  const label=node('label',undefined,'form-field'),input=node('input');input.type=type;input.name=name;input.maxLength=max;input.placeholder=placeholder||'';label.append(node('span',labelText),input);return label;
 }
 function ratingField(name,labelText){
  const label=node('label',undefined,'form-field'),select=node('select');select.name=name;const opt=node('option','Not rated');opt.value='';select.append(opt);
  for(let i=1;i<=5;i++){const o=node('option',String(i)+' / 5');o.value=String(i);select.append(o);}label.append(node('span',labelText),select);return label;
 }
 async function loadDiscussion(root){
  const scope=root.dataset.communityScope,mode=root.dataset.communityMode||'comment',reply=scope.startsWith('reply:');
  root.replaceChildren(node('p','Loading community…','notes'));
  let data;try{data=await get({scope});}catch{disabled(root);return;}
  root.replaceChildren();
  if(mode==='review')root.append(scoreSummary(data.totals));
  const form=node('form',undefined,'panel community-form');
  const nickname=makeInput('Nickname (optional)','text','nickname',40,'Anonymous reader');
  form.append(node('h3',reply?'Write a reply':scope==='club:feedback'?'Suggest an improvement':modes[mode]?.[0]||'Join the conversation'),nickname);
  if(mode==='review'){
   form.append(node('p','Choose ratings for a review, or leave them all blank to write a comment.','notes'));
   const fields=node('div',undefined,'rating-fields');
   for(const [id,l] of [['rating','Overall'],['spice','Spice (optional)'],['emotion','Emotional damage (optional)'],['appeal','Love interest appeal (optional)']])fields.append(ratingField(id,l));
   form.append(fields);
  }
  const textLabel=node('label',undefined,'form-field'),text=node('textarea');text.name='body';text.required=true;text.maxLength=1800;text.minLength=12;text.rows=5;text.placeholder=scope==='club:feedback'?'What should we add, change or fix?':reply?'Reply to this reader.':modes[mode]?.[1]||'What do you think?';textLabel.append(node('span','Your thoughts'),text);form.append(textLabel);
  const spoiler=node('label',undefined,'check-field'),checkbox=node('input');checkbox.type='checkbox';checkbox.name='spoiler';spoiler.append(checkbox,node('span','Contains plot spoilers'));form.append(spoiler);
  const honeypot=makeInput('Leave blank','text','website',100,'');honeypot.hidden=true;honeypot.querySelector('input').tabIndex=-1;honeypot.querySelector('input').autocomplete='off';form.append(honeypot);
  const policy=node('p','Keep private details, links and explicit excerpts out of posts. ','notes');const rules=node('a','Community guidelines ↗');rules.href='/community-policy.html';policy.append(rules);form.append(policy);
  const submit=button('Submit for review',true);submit.type='submit';const status=node('p','', 'notes');status.setAttribute('role','status');form.append(submit,status);
  const identity=node('p',undefined,'post-as'),login=node('a','Sign in to comment instantly →');
  login.href='/account';form.insertBefore(identity,nickname);
  let reader=null;
  function update(){
   const acc=window.ATLPAccount;
   reader=mode==='confession'?null:acc?.current;
   nickname.hidden=!!reader;nickname.querySelector('input').disabled=!!reader;
   const instant=reader&&(mode==='comment'||(mode==='review'&&!form.elements.rating?.value));
   identity.textContent=reader?'Posting publicly as @'+reader.username+(instant?' · Posts immediately':' · Reviewed before posting'):mode==='confession'?'Confessions use a guest nickname and are reviewed.':'Guest posts go to review. ';
   if(!reader&&['comment','review'].includes(mode))identity.append(login);
   submit.textContent=instant?(reply?'Post reply':'Post comment'):'Submit for review';
  }
  document.addEventListener('atlp-account-change',update);form.addEventListener('change',update);update();
  form.addEventListener('submit',async e=>{e.preventDefault();const values=new FormData(form);const value=x=>values.get(x)?Number(values.get(x)):null;submit.disabled=true;status.textContent='Submitting…';try{const result=await post({action:'post',scope,readerId:reader?.id||null,nickname:values.get('nickname')||'',body:values.get('body'),spoiler:checkbox.checked,rating:value('rating'),spice:value('spice'),emotion:value('emotion'),appeal:value('appeal'),website:values.get('website')||''});status.textContent=result.message||'Submitted for moderation.';form.reset();update();
   if(result.live){
    try{
     const fresh=await get({scope});
     list.replaceChildren(list.firstElementChild);
     fresh.posts.forEach(p=>list.append(renderPost(p,scope)));
     if(reply){const b=root.parentElement.querySelector('[aria-expanded]');if(b)b.textContent='Replies ('+fresh.posts.length+')'}
    }catch{status.textContent+=' Refresh to see the discussion.'}
   }
  }catch(err){status.textContent=err.message||'Could not submit.';}finally{submit.disabled=false;}});
  root.append(form);
  const list=node('section',undefined,'reader-list');list.append(node('h3',reply?'Replies':mode==='review'?'Reader reviews & comments':'Reader comments'));
  if(!data.posts?.length)list.append(node('p','No posts yet. Start the conversation.','notes'));
  else data.posts.forEach(p=>list.append(renderPost(p,scope)));
  root.append(list);
 }
 async function loadPoll(root){
  const poll=root.dataset.poll;
  root.replaceChildren(node('p','Loading votes…','notes'));
  let data;try{data=await get({poll});}catch{root.replaceChildren(node('p','Community voting is not open right now.','notes'));return;}
  root.replaceChildren();const rows=node('div',undefined,'poll-rows');const status=node('p',data.total?data.total+' recorded votes.':'No votes recorded yet.','notes');status.setAttribute('role','status');
  for(const choice of data.choices){
   const row=node('div',undefined,'poll-row');const title=node('strong',choice),count=Number(data.counts[choice]||0),pct=data.total?Math.round(count/data.total*100):0;
   const info=node('div',undefined,'reader-post-meta');info.append(title,node('span',count+' · '+pct+'%','notes'));
   const meter=node('progress');meter.max=100;meter.value=pct;meter.setAttribute('aria-label',choice+' percentage');
   const vote=button(data.canVote===false?'Voting closed':'Vote');vote.disabled=data.canVote===false;vote.onclick=async()=>{root.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Recording vote…';try{await post({action:'vote',poll,choice});await loadPoll(root);}catch(err){status.textContent=err.message;root.querySelectorAll('button').forEach(b=>b.disabled=false);}};
   row.append(info,meter,vote);rows.append(row);
  }root.append(rows,status,node('p',(data.canVote===false?'Final recorded totals. ':'One vote per network for this poll; ')+'These are not verified unique-person counts.','notes'));
 }
 const initialized=new WeakSet();
 window.ATLPCommunity={init(root=document){
  if(!root)return;
  root.querySelectorAll('[data-community-scope]').forEach(slot=>{
   if(initialized.has(slot)||!slot.dataset.communityScope)return;
   initialized.add(slot);
   const details=slot.hasAttribute('data-community-lazy')&&slot.closest('details');
   if(details&&!details.open){const open=()=>{if(details.open){details.removeEventListener('toggle',open);loadDiscussion(slot);}};details.addEventListener('toggle',open);}
   else loadDiscussion(slot);
  });
  root.querySelectorAll('[data-poll]').forEach(slot=>{if(!initialized.has(slot)&&slot.dataset.poll){initialized.add(slot);loadPoll(slot);}});
 }};
 ATLPCommunity.init();
})();
