// Preview-only synthetic test harness. Never deploy this file to production.
import {onRequest as account} from './account.js';
import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {createHash} from 'node:crypto';
const expected='fc47d09c54aa3bc30fc7ac5dac478e26e2dc16b65ae958944ae4ca7916d40e21';
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const hash=async (env,purpose,value)=>{
 const e=new TextEncoder(),key=await crypto.subtle.importKey('raw',e.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,e.encode('reader-v1:'+purpose+':'+value)));
};
export async function onRequestGet({request,env}){
 const u=new URL(request.url),supplied=u.searchParams.get('probe')||'';
 const respond=(value,status=200)=>new Response(JSON.stringify(value,null,2),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 if(!env.DB||supplied.length!==48||createHash('sha256').update(supplied).digest('hex')!==expected||Date.now()>Date.parse('2026-12-31T06:00:00Z'))return respond({error:'Not found'},404);
 if(!u.hostname.endsWith('.pages.dev')||u.hostname==='after-the-last-page.pages.dev')return respond({error:'Not found'},404);
 const legacy=u.searchParams.get('stage')==='legacy',username='qa_'+secret().slice(0,14),pw='Synthetic '+secret(),pw2='Replacement '+secret(),pw3='Recovered '+secret();let owner=null;
 const checks={};
 const call=async(body,cookie='')=>{
  const headers={Origin:u.origin,'CF-Connecting-IP':legacy?'203.0.113.217':'203.0.113.216','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})};
  const res=await account({request:new Request(u.origin+'/api/account',{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),env});
  return {status:res.status,data:await res.json(),cookie:(res.headers.get('Set-Cookie')||'').split(';')[0]};
 };
 try{
  await ensureReaderSchema(env.DB);
  if(legacy){
   owner=crypto.randomUUID();const key=secret(),recovery=secret(),lh=await hash(env,'login:'+owner,key),rh=await hash(env,'recovery:'+owner,recovery);
   await env.DB.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,data,created) VALUES(?,?,?,?,?,?)').bind(owner,username,lh,rh,JSON.stringify({'atlp-reader-nickname':'Legacy reader'}),Math.floor(Date.now()/1000)).run();
   let sign=await call({action:'login',username,password:key});checks.legacyLogin=sign.status===200&&sign.data.account?.id===owner&&!sign.data.account.hasPassword;
   if(!checks.legacyLogin)throw Error('legacy login failed: '+sign.status);
   let upgraded=await call({action:'change-password',owner,currentPassword:key,newPassword:pw},sign.cookie);checks.migration=upgraded.status===200&&upgraded.data.account?.hasPassword&&upgraded.data.data?.['atlp-reader-nickname']==='Legacy reader';
   if(!checks.migration)throw Error('legacy upgrade failed: '+upgraded.status+' '+(upgraded.data.error||''));
   checks.oldKeyRejected=(await call({action:'login',username,password:key})).status===401;
   checks.oldSessionRevoked=(await call(null,sign.cookie)).data.account===null;
   let login=await call({action:'login',username,password:pw});checks.passwordLogin=login.status===200&&login.data.data?.['atlp-reader-nickname']==='Legacy reader';
   checks.deleteAccount=(await call({action:'delete',owner,currentPassword:pw},login.cookie)).status===200;
  }else{
   checks.shortRejected=(await call({action:'signup',username,password:'short'})).status===400;
   const signup=await call({action:'signup',username,password:pw});checks.signup=signup.status===201&&!!signup.data.recoveryKey&&signup.data.account?.hasPassword;
   if(!checks.signup)throw Error('signup failed: '+signup.status+' '+(signup.data.error||''));
   owner=signup.data.account.id;const recovery=signup.data.recoveryKey;
   const stored=await env.DB.prepare('SELECT salt,verifier,version FROM reader_passwords WHERE account_id=?').bind(owner).first();
   checks.hashed=stored?.salt?.length===32&&stored?.verifier?.length===64&&!JSON.stringify(stored).includes(pw);
   checks.cookieSecure=signup.cookie.startsWith('__Host-atlp-reader=')&&!!signup.cookie.split('=')[1];
   const saved=await call({action:'sync',owner,changes:[{key:'atlp-reader-nickname',value:'QA Reader'}]},signup.cookie);
   checks.sync=saved.status===200&&saved.data.data?.['atlp-reader-nickname']==='QA Reader'&&saved.data.account?.hasPassword;
   checks.wrongPassword=(await call({action:'login',username,password:'incorrect synthetic password'})).status===401;
   let sign=await call({action:'login',username,password:pw});checks.login=sign.status===200&&sign.data.data?.['atlp-reader-nickname']==='QA Reader';
   let changed=await call({action:'change-password',owner,currentPassword:pw,newPassword:pw2},sign.cookie);checks.change=changed.status===200&&changed.data.account?.hasPassword;
   if(!checks.change)throw Error('change failed: '+changed.status+' '+(changed.data.error||''));
   checks.oldSessionRevoked=(await call(null,signup.cookie)).data.account===null;
   checks.oldPasswordRejected=(await call({action:'login',username,password:pw})).status===401;
   let recovered=await call({action:'recover',username,key:recovery,password:pw3});checks.recovery=recovered.status===200&&!!recovered.data.recoveryKey&&recovered.data.recoveryKey!==recovery&&recovered.data.data?.['atlp-reader-nickname']==='QA Reader';
   if(!checks.recovery)throw Error('recovery failed: '+recovered.status+' '+(recovered.data.error||''));
   checks.oldRecoveryRejected=(await call({action:'recover',username,key:recovery,password:pw2})).status===401;
   let finalLogin=await call({action:'login',username,password:pw3});checks.recoveredLogin=finalLogin.status===200&&finalLogin.data.account?.id===owner;
   checks.deleteAccount=(await call({action:'delete',owner,currentPassword:pw3},finalLogin.cookie)).status===200;
   checks.credentialDeleted=!(await env.DB.prepare('SELECT 1 FROM reader_passwords WHERE account_id=?').bind(owner).first());
  }
  return respond({ok:Object.values(checks).every(Boolean),stage:legacy?'legacy':'new',checks});
 }catch(e){return respond({ok:false,stage:legacy?'legacy':'new',checks,error:String(e.message).slice(0,180)});}
 finally{if(owner)await env.DB.prepare('DELETE FROM reader_accounts WHERE id=? AND username=?').bind(owner,username).run();}
}