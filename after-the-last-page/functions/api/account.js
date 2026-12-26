import {sameOrigin,fingerprint} from '../_shared/community-util.js';
import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {applyChanges} from '../_shared/reader-state.js';
import {managedEnabled,emailAddress,passwordValid,register,identify,resend,resetPassword,removeIdentity,ProviderError} from '../_shared/firebase-auth.js';
const MANAGED_LIFE=24*3600,PROVIDER='firebase',MANAGED_ONLY='managed-only';
const encoder=new TextEncoder(),COOKIE='__Host-atlp-reader',LIFE=30*86400;
const now=()=>Math.floor(Date.now()/1000);
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const validKey=x=>typeof x==='string'&&/^[0-9a-f]{48}$/.test(x);
const normalize=x=>typeof x==='string'?x.trim().toLowerCase():'';
const userValid=x=>/^[a-z0-9_]{3,24}$/.test(x);
const ready=env=>!!(env.DB&&typeof env.COMMUNITY_SALT==='string'&&env.COMMUNITY_SALT.length>=24);
const respond=(value,status=200,cookie)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(cookie?{'Set-Cookie':cookie}:{})}});
const setCookie=(token,age=LIFE)=>COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const tokenOf=req=>{const t=(req.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);return validKey(t)?t:null;};
const error=(msg,status=400)=>respond({error:msg},status);
async function hash(env,purpose,value){
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,encoder.encode('reader-v1:'+purpose+':'+value)));
}
function equal(a,b){let diff=a.length^b.length;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^(b.charCodeAt(i)||0);return diff===0;}
async function getBody(req){
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('JSON required.');
 if(Number(req.headers.get('Content-Length'))>65000)throw Error('Request too large.');
 const reader=req.body?.getReader();if(!reader)throw Error('Missing request.');
 const dec=new TextDecoder();let length=0,raw='';
 try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>65000){await reader.cancel();throw Error('Request too large.');}raw+=dec.decode(value,{stream:true});}raw+=dec.decode();}
 finally{reader.releaseLock();}
 const body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid request.');return body;
}
async function limit(env,req,kind,cap){
 const bucket=Math.floor(now()/3600),key=await fingerprint(env,req,'reader:'+kind+':'+bucket);
 const row=await env.DB.prepare('INSERT INTO reader_limits(key,expires,used) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<? RETURNING used').bind(key,(bucket+1)*3600,cap).first();
 return !!row;
}
const byUser=(env,user)=>env.DB.prepare('SELECT a.id,a.username,a.login_hash,a.recovery_hash,a.auth_version,a.data,a.revision,EXISTS(SELECT 1 FROM reader_identities i WHERE i.account_id=a.id) AS managed FROM reader_accounts a WHERE a.username=?').bind(user).first();
async function auth(env,req){
 const token=tokenOf(req);if(!token)return null;
 const tokenHash=await hash(env,'session',token);
 return env.DB.prepare('SELECT a.id,a.username,a.login_hash,a.auth_version,a.data,a.revision,EXISTS(SELECT 1 FROM reader_identities i WHERE i.account_id=a.id) AS managed FROM reader_sessions s JOIN reader_accounts a ON a.id=s.account_id AND s.auth_version=a.auth_version WHERE s.token_hash=? AND s.expires>?').bind(tokenHash,now()).first();
}
const state=a=>({enabled:true,account:{id:a.id,username:a.username,managed:!!a.managed,hasLegacyKey:a.login_hash!==MANAGED_ONLY},data:JSON.parse(a.data),revision:a.revision});
async function session(env,a,extra={},status=200,lifetime=LIFE){
 const token=secret(),h=await hash(env,'session',token);
 await env.DB.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) VALUES(?,?,?,?)').bind(h,a.id,a.auth_version,now()+lifetime).run();
 return respond({...state(a),managedAuth:managedEnabled(env),...extra},status,setCookie(token,lifetime));
}
const byIdentity=(env,subject)=>env.DB.prepare('SELECT a.id,a.username,a.login_hash,a.auth_version,a.data,a.revision,1 AS managed FROM reader_identities i JOIN reader_accounts a ON a.id=i.account_id WHERE i.provider=? AND i.subject=?').bind(PROVIDER,subject).first();
async function managedAction(env,request,body){
 if(!managedEnabled(env))return error('Email sign-in is not available yet.',503);
 const action=body.action,email=emailAddress(body.email);
 if(!email)return error('Enter a valid email address.');
 const signup=action==='managed-signup',reset=action==='managed-reset';
 if(!reset&&!passwordValid(body.password,signup))return error(signup?'Use a password of 15–256 characters.':'Enter your password.');
 if(signup&&(!userValid(normalize(body.username))||body.accepted!==true))return error('Choose a username and accept the terms.');
 const purpose=signup||reset||action==='managed-resend'?'managed-email':'managed-auth';
 if(!await limit(env,request,purpose,purpose==='managed-email'?6:25))return error('Too many attempts. Try again in an hour.',429);
 // Another bucket keyed by email limits abuse distributed across different IPs.
 const bucket=Math.floor(now()/3600),key=await hash(env,purpose+':'+bucket,email);
 const used=await env.DB.prepare('INSERT INTO reader_limits(key,expires,used) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<? RETURNING used').bind(key,(bucket+1)*3600,purpose==='managed-email'?4:15).first();
 if(!used)return error('Too many attempts. Try again in an hour.',429);
 await env.DB.batch([env.DB.prepare('DELETE FROM reader_limits WHERE expires<=?').bind(now()),env.DB.prepare('DELETE FROM reader_sessions WHERE expires<=?').bind(now())]);
 const a=await auth(env,request);
 const status=message=>respond({...(a?state(a):{enabled:true,account:null}),managedAuth:true,message});
 if(action==='managed-login'&&a)return error('Sign out of your current account before signing into another.',409);
 if(action==='managed-signup'&&a&&a.managed)return error('Your account already has email sign-in.',409);
 if(action==='managed-signup'){
  try{await register(env,email,body.password,normalize(body.username));}
  catch(e){if(e instanceof ProviderError&&e.code==='EMAIL_EXISTS')return status('If this email already has an account, sign in or reset its password. If not, check for a verification email.');throw e;}
  return status('Check your email for the verification link before signing in.');
 }
 if(action==='managed-reset'){
  try{await resetPassword(env,email);}catch(e){if(!(e instanceof ProviderError)||!['EMAIL_NOT_FOUND','USER_DISABLED','INVALID_EMAIL','INVALID_LOGIN_CREDENTIALS'].includes(e.code))throw e;}
  return status('If this email has an account, a password reset link will be sent.');
 }
 if(action==='managed-resend'){
  await resend(env,email,body.password);
  return status('Check your inbox for a verification link if your email is not verified.');
 }
 const identity=await identify(env,email,body.password);
 if(!identity.verified)return error('Verify your email before continuing. You can request another verification email below.',403);
 const subjectHash=await hash(env,'deleted-firebase-uid',identity.subject);
 const deleted=await env.DB.prepare('SELECT 1 AS deleted FROM reader_identity_deletions WHERE provider=? AND subject_hash=?').bind(PROVIDER,subjectHash).first();
 if(deleted){
  if(action!=='managed-login')return error('This reader account was deleted.',409);
  try{await removeIdentity(env,identity);}catch{return error('This reader account was deleted. Its email login is still being removed; try signing in again later or contact support.',503);}
  return respond({enabled:true,account:null,managedAuth:true,message:'The previously deleted account and its email login have now been removed.'},200,setCookie('',0));
 }
 let existing=await byIdentity(env,identity.subject);
 if(action==='managed-link'){
  if(!a||body.owner!==a.id)return error('Sign in to your existing account first.',401);
  if(existing&&existing.id!==a.id)return error('This email already belongs to a different reading account. No data was changed.',409);
  if(existing&&existing.id===a.id)return status('This email is already linked to your account.');
  if(a.managed)return error('This account already has another email sign-in.',409);
  const supplied=normalize(body.key);
  if(!validKey(supplied)||!equal(await hash(env,'login:'+a.id,supplied),a.login_hash))return error('Enter your existing login key to link this account.',401);
  const linked=await env.DB.prepare('INSERT INTO reader_identities(provider,subject,account_id,linked) VALUES(?,?,CASE WHEN EXISTS(SELECT 1 FROM reader_identity_deletions WHERE provider=? AND subject_hash=?) THEN NULL ELSE ? END,?) ON CONFLICT DO NOTHING').bind(PROVIDER,identity.subject,PROVIDER,subjectHash,a.id,now()).run();
  if(!linked.meta.changes)return error('An identity was linked in another tab. Sign in again.',409);
  return session(env,{...a,managed:1},{message:'Email sign-in linked. Your existing reading data and username are unchanged.'},200,MANAGED_LIFE);
 }
 if(action==='managed-delete'){
  if(!a||body.owner!==a.id||!existing||existing.id!==a.id||body.confirmed!==true)return error('Sign in using the email linked to this account.',401);
  // Atomically remove D1 reading data/sessions and retain only a keyed deletion marker.
  // If provider deletion is interrupted, the marker prevents recreating an empty account.
  await env.DB.batch([
   env.DB.prepare('INSERT INTO reader_identity_deletions(provider,subject_hash,requested) VALUES(?,?,?) ON CONFLICT DO NOTHING').bind(PROVIDER,subjectHash,now()),
   env.DB.prepare('DELETE FROM reader_accounts WHERE id=?').bind(a.id)
  ]);
  try{await removeIdentity(env,identity);}
  catch{return respond({enabled:true,account:null,managedAuth:true,message:'Your private reading data was deleted. Email login removal is incomplete; sign in again to retry it, or contact support.'},200,setCookie('',0));}
  return respond({enabled:true,account:null,managedAuth:true},200,setCookie('',0));
 }
 if(!existing){
  // A D1 transaction creates only the stable account and its verified provider identity together.
  // Existing accounts are never matched or overwritten by email or username.
  const id=crypto.randomUUID(),preferred=normalize(identity.username);
  const available=userValid(preferred)&&!await byUser(env,preferred);
  const username=available?preferred:'reader_'+id.replaceAll('-','').slice(0,16);
  try{
   await env.DB.batch([
    env.DB.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,created) VALUES(?,?,?,?,?)').bind(id,username,MANAGED_ONLY,MANAGED_ONLY,now()),
    env.DB.prepare('INSERT INTO reader_identities(provider,subject,account_id,linked) VALUES(?,?,CASE WHEN EXISTS(SELECT 1 FROM reader_identity_deletions WHERE provider=? AND subject_hash=?) THEN NULL ELSE ? END,?)').bind(PROVIDER,identity.subject,PROVIDER,subjectHash,id,now())
   ]);
  }catch{
   existing=await byIdentity(env,identity.subject);
   if(!existing)return error('Another reader claimed that username. Please sign in again.',409);
  }
  existing=existing||await byIdentity(env,identity.subject);
 }
 if(!existing)return error('Unable to open your reader account.',503);
 return session(env,existing,{},200,MANAGED_LIFE);
}
export async function onRequest({request,env}){
 if(!ready(env))return respond({enabled:false,account:null},request.method==='GET'?200:503);
 try{
  if(request.method==='GET'){
   if(!tokenOf(request))return respond({enabled:true,account:null,managedAuth:managedEnabled(env)});
   await ensureReaderSchema(env.DB);const a=await auth(env,request);
   return a?respond({...state(a),managedAuth:managedEnabled(env)}):respond({enabled:true,account:null,managedAuth:managedEnabled(env)},200,setCookie('',0));
  }
  if(request.method!=='POST')return error('Method not allowed.',405);
  if(!sameOrigin(request))return error('Invalid origin.',403);
  let body;try{body=await getBody(request);}catch(e){return error(e.message);}
  const action=body.action,user=normalize(body.username);
  const managed=['managed-signup','managed-login','managed-reset','managed-resend','managed-link','managed-delete'].includes(action);
  if(!managed&&!['signup','login','recover','logout','sync','delete'].includes(action))return error('Unknown action.');
  await ensureReaderSchema(env.DB);
  if(managed){
   try{return await managedAction(env,request,body);}catch(e){
    if(e instanceof ProviderError){if(['INVALID_LOGIN_CREDENTIALS','EMAIL_NOT_FOUND','INVALID_PASSWORD','USER_DISABLED','INVALID_EMAIL'].includes(e.code))return error('Email or password is incorrect.',401);if(e.code==='WEAK_PASSWORD'||e.code==='PASSWORD_DOES_NOT_MEET_REQUIREMENTS')return error('Choose a stronger password.');if(e.code==='TOO_MANY_ATTEMPTS_TRY_LATER')return error('Too many attempts. Try later.',429);}
    return error('Email sign-in is temporarily unavailable. Try again shortly.',503);
   }
  }
  if(action==='signup'||action==='login'||action==='recover'){
   if(!userValid(user))return error('Use 3–24 letters, numbers or underscores for your username.');
   if(!await limit(env,request,action==='signup'?'signup':'auth',action==='signup'?5:25))return error('Too many attempts. Try again in an hour.',429);
   await env.DB.batch([env.DB.prepare('DELETE FROM reader_limits WHERE expires<=?').bind(now()),env.DB.prepare('DELETE FROM reader_sessions WHERE expires<=?').bind(now())]);
   if(action==='signup'){
    if(managedEnabled(env))return error('New accounts use email and password.',409);
    const accessKey=secret(),recoveryKey=secret(),id=crypto.randomUUID();
    const loginHash=await hash(env,'login:'+id,accessKey),recoveryHash=await hash(env,'recovery:'+id,recoveryKey);
    const token=secret(),tokenHash=await hash(env,'session',token);
    const [created]=await env.DB.batch([
     env.DB.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,created) VALUES(?,?,?,?,?) ON CONFLICT(username) DO NOTHING').bind(id,user,loginHash,recoveryHash,now()),
     env.DB.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) SELECT ?,id,auth_version,? FROM reader_accounts WHERE id=?').bind(tokenHash,now()+LIFE,id)
    ]);
    if(!created.meta.changes)return error('That username is unavailable.',409);
    return respond({...state({id,username:user,data:'{}',revision:0}),managedAuth:false,accessKey,recoveryKey},201,setCookie(token));
   }
   const supplied=normalize(body.key);if(!validKey(supplied))return error('Incorrect username or key.',401);
   const a=await byUser(env,user);
   const h=await hash(env,(action==='login'?'login:':'recovery:')+(a?.id||'missing'),supplied);
   if(!a||!equal(h,action==='login'?a.login_hash:a.recovery_hash))return error('Incorrect username or key.',401);
   if(action==='login')return session(env,a);
   const accessKey=secret(),recoveryKey=secret();
   const lh=await hash(env,'login:'+a.id,accessKey),rh=await hash(env,'recovery:'+a.id,recoveryKey);
   const token=secret(),tokenHash=await hash(env,'session',token);
   const [updated]=await env.DB.batch([
    env.DB.prepare('UPDATE reader_accounts SET login_hash=?,recovery_hash=?,auth_version=auth_version+1 WHERE id=? AND recovery_hash=?').bind(lh,rh,a.id,a.recovery_hash),
    env.DB.prepare('DELETE FROM reader_sessions WHERE account_id=? AND auth_version<(SELECT auth_version FROM reader_accounts WHERE id=? AND recovery_hash=?)').bind(a.id,a.id,rh),
    env.DB.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) SELECT ?,id,auth_version,? FROM reader_accounts WHERE id=? AND recovery_hash=?').bind(tokenHash,now()+LIFE,a.id,rh)
   ]);
   if(!updated.meta.changes)return error('Recovery key already used.',409);
   const restored=await byUser(env,user);
   return respond({...state(restored),managedAuth:managedEnabled(env),accessKey,recoveryKey},200,setCookie(token));
  }
  if(action==='logout'){
   const token=tokenOf(request);if(token)await env.DB.prepare('DELETE FROM reader_sessions WHERE token_hash=?').bind(await hash(env,'session',token)).run();
   return respond({enabled:true,account:null,managedAuth:managedEnabled(env)},200,setCookie('',0));
  }
  let a=await auth(env,request);
  if(!a)return error('Sign in again to continue.',401);
  if(body.owner!==a.id)return error('Account changed in another tab. Reload before continuing.',409);
  if(action==='delete'){
   if(a.managed)return error('Use your linked email and password to delete this account.',400);
   const supplied=normalize(body.key);
   if(!validKey(supplied)||!equal(await hash(env,'login:'+a.id,supplied),a.login_hash))return error('Incorrect login key.',401);
   const removed=await env.DB.prepare('DELETE FROM reader_accounts WHERE id=? AND login_hash=? RETURNING id').bind(a.id,a.login_hash).first();
   if(!removed)return error('Account changed. Please sign in again.',409);
   return respond({enabled:true,account:null,managedAuth:managedEnabled(env)},200,setCookie('',0));
  }
  if(!await limit(env,request,'sync:'+a.id,400))return error('Too many saves this hour. Try again later.',429);
  // Apply independently keyed item changes, with optimistic compare-and-swap to prevent lost updates.
  for(let attempt=0;attempt<4;attempt++){
   let data;try{data=applyChanges(JSON.parse(a.data),body.changes,body.mergeOnly===true);}catch(e){return error(e.message);}
   const updated=await env.DB.prepare('UPDATE reader_accounts SET data=?,revision=revision+1 WHERE id=? AND revision=? AND auth_version=? RETURNING id,username,data,revision').bind(JSON.stringify(data),a.id,a.revision,a.auth_version).first();
   if(updated)return respond({...state({...updated,login_hash:a.login_hash,managed:a.managed}),managedAuth:managedEnabled(env)});
   a=await auth(env,request);if(!a)return error('Sign in again to continue.',401);
  }
  return error('Another device is saving. Please retry.',409);
 }catch{return error('Account service temporarily unavailable. Try again shortly.',503);}
}

