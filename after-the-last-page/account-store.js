/* Guest data remains in localStorage. Authenticated reading data is kept in memory and synced to D1. */
(()=>{
 const lists=['atlp-room-v1','atlp-follows','atlp-match-v1','atlp-challenge-v1'];
 const valid=k=>lists.includes(k)||k==='atlp-reader-nickname'||/^atlp-month-goal:\d{4}-\d{2}$/.test(k);
 const id=(k,x)=>k==='atlp-challenge-v1'?String(x):x.id;
 let mode='loading',managedAuth=false,account=null,server={},revision=-1,pending=[],running=null,problem='',retryTimer=null,refreshing=false;
 const event=()=>document.dispatchEvent(new Event('atlp-account-change'));
 const status=()=>{
  const copy=mode==='loading'?'Checking account…':mode==='error'?'Account connection unavailable. Guest data stays on this device.':account?(problem?problem:pending.length?'Saving to your account…':'Saved to your account'):'Guest mode · saved on this device';
  document.querySelectorAll('[data-account-status]').forEach(n=>n.textContent=copy);
  document.querySelectorAll('[data-account-link]').forEach(n=>{n.textContent=account?'Account':'Sign in';n.setAttribute('aria-label',account?'Reader account':'Sign in or create an account');});
  document.querySelectorAll('[data-account-retry]').forEach(n=>n.hidden=!problem);
 };
 const data=()=>{
  const result={...server};
  for(const {changes,mergeOnly} of pending)for(const op of changes){
   const k=op.key;
   if(lists.includes(k)){
    const map=new Map((result[k]||[]).map(x=>[id(k,x),x]));
    if(!mergeOnly)for(const key of op.remove)map.delete(key);
    for(const x of op.put)if(!mergeOnly||!map.has(id(k,x)))map.set(id(k,x),x);
    result[k]=[...map.values()];
   }else if(!mergeOnly||!(k in result)){if(op.value===null)delete result[k];else result[k]=op.value;}
  }
  return result;
 };
 const parse=(key,value)=>lists.includes(key)?JSON.parse(value||'[]'):value;
 const serialized=(key,value)=>value===undefined?null:lists.includes(key)?JSON.stringify(value):value;
 function apply(response){
  const next=response.account||null,changed=account?.id!==next?.id;
  if(changed){pending=[];problem='';server={};revision=-1;}
  account=next;if(typeof response.managedAuth==='boolean')managedAuth=response.managedAuth;
  mode=account?'account':'guest';
  if(account&&(response.revision??-1)>=revision){server=response.data||{};revision=response.revision;}
  status();event();
 }
 async function api(body){
  const r=await fetch('/api/account',{method:body?'POST':'GET',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:JSON.stringify(body).length<45000}:{}),credentials:'same-origin',cache:'no-store'});
  const response=await r.json();if(!r.ok)throw Object.assign(Error(response.error||'Account service unavailable.'),{status:r.status});return response;
 }
 async function refresh(){
  if(refreshing||running||pending.length)return;refreshing=true;
  try{const response=await api();if(pending.length){if(account?.id===response.account?.id&&response.revision>=revision){server=response.data||{};revision=response.revision;event();}}else apply(response);}
  catch{if(!account)mode='error';status();event();}
  finally{refreshing=false;}
 }
 function schedule(){clearTimeout(retryTimer);retryTimer=setTimeout(()=>flush(),5000);}
 function flush(){
  if(running)return running;
  if(!pending.length||!account)return Promise.resolve(!pending.length);
  const owner=account.id;
  running=(async()=>{
   while(pending.length&&account?.id===owner){
    const op=pending[0];
    try{
     const response=await api({action:'sync',owner,changes:op.changes,mergeOnly:op.mergeOnly});
     if(account?.id!==owner)return false;
     pending.shift();if(response.revision>=revision){server=response.data;revision=response.revision;}
     problem='';status();event();
    }catch(e){
     problem=e.status===401?'Session expired; unsaved changes remain in this tab. Export before signing in again.':e.status===409?'Could not sync yet. Retry or reload after exporting.':e.status===400?'A change could not be saved: '+e.message:'Changes not yet synced. Reconnect or retry.';
     status();event();if(!e.status||e.status>=500)schedule();return false;
    }
   }return true;
  })().finally(()=>{running=null;status();});
  return running;
 }
 function enqueue(changes,mergeOnly=false){
  if(!account||mode!=='account')throw Error('Sign in first.');
  if(pending.length>=50)throw Error('Too many unsaved changes. Retry sync first.');
  pending.push({changes,mergeOnly});status();flush();
 }
 function setItem(key,value){
  if(!valid(key))return localStorage.setItem(key,value);
  if(mode==='loading'||mode==='error')throw Error('Account connection not ready. Please retry.');
  if(!account)return localStorage.setItem(key,value);
  const before=data()[key],next=parse(key,String(value));
  if(lists.includes(key)){
   const old=new Map((before||[]).map(x=>[id(key,x),x])),latest=new Map(next.map(x=>[id(key,x),x]));
   const put=[...latest.values()].filter(x=>JSON.stringify(old.get(id(key,x)))!==JSON.stringify(x));
   const remove=[...old.keys()].filter(x=>!latest.has(x));
   if(put.length||remove.length)enqueue([{key,put,remove}]);
  }else if(before!==next)enqueue([{key,value:next}]);
 }
 function getItem(key){if(valid(key)&&account)return serialized(key,data()[key]);return localStorage.getItem(key);}
 function guestData(){
  const result={};try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(valid(key)){try{const val=parse(key,localStorage.getItem(key));if(val!==null)result[key]=val;}catch{}}}}catch{}return result;
 }
 function importGuest(){
  if(!account)throw Error('Sign in first.');
  const guest=guestData(),changes=[];
  for(const [key,value] of Object.entries(guest)){
   if(lists.includes(key)&&Array.isArray(value)){for(let i=0;i<value.length;i+=20)changes.push({key,put:value.slice(i,i+20),remove:[]});}
   else if(!lists.includes(key))changes.push({key,value});
  }
  if(changes.length+pending.length>50)throw Error('This device has too much data to import in one go.');
  for(const change of changes)enqueue([change],true);
  return flush();
 }
 async function action(body){
  if(pending.length&&!await flush())throw Error('Resolve or export unsaved reading changes before switching accounts.');
  const response=await api(body);apply(response);return response;
 }
 window.ATLPStorage={getItem,setItem};
 window.ATLPAccount={get current(){return account;},get managedAuth(){return managedAuth;},get mode(){return mode;},get pending(){return pending.length;},get problem(){return problem;},get snapshot(){return account?data():guestData();},discardPending(){if(running)throw Error('Wait for the current save to finish.');pending=[];problem='';clearTimeout(retryTimer);status();event();refresh();},get hasGuestData(){return Object.values(guestData()).some(x=>Array.isArray(x)?x.length:!!x);},action,refresh,flush,importGuest};
 document.addEventListener('DOMContentLoaded',status);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(pending.length)flush();else refresh();}});
 window.addEventListener('online',()=>{if(pending.length)flush();else refresh();});
 window.addEventListener('beforeunload',e=>{if(pending.length){e.preventDefault();e.returnValue='';}});
 document.addEventListener('click',e=>{if(e.target.closest('[data-account-retry]')){if(pending.length)flush();else refresh();}});
 refresh();
})();

