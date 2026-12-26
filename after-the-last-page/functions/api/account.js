import {sameOrigin,fingerprint} from '../_shared/community-util.js';
import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {applyChanges,restoreReaderBackup} from '../_shared/reader-state.js';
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
 const bodyLimit=tokenOf(req)?800000:65000;
 if(Number(req.headers.get('Content-Length'))>bodyLimit)throw Error('Request too large.');
 const reader=req.body?.getReader();if(!reader)throw Error('Missing request.');
 const dec=new TextDecoder();let length=0,raw='';
 try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>bodyLimit){await reader.cancel();throw Error('Request too large.');}raw+=dec.decode(value,{stream:true});}raw+=dec.decode();}
 finally{reader.releaseLock();}
 const body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid request.');if(body.action!=='restore'&&length>65000)throw Error('Request too large.');return body;
}
async function limit(env,req,kind,cap){
 const bucket=Math.floor(now()/3600),key=await fingerprint(env,req,'reader:'+kind+':'+bucket);
 const row=await env.DB.prepare('INSERT INTO reader_limits(key,expires,used) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<? RETURNING used').bind(key,(bucket+1)*3600,cap).first();
 return !!row;
}
const byUser=(env,user)=>env.DB.prepare('SELECT id,username,login_hash,recovery_hash,auth_version,data,revision FROM reader_accounts WHERE username=?').bind(user).first();
async function auth(env,req){
 const token=tokenOf(req);if(!token)return null;
 const tokenHash=await hash(env,'session',token);
 return env.DB.prepare('SELECT a.id,a.username,a.login_hash,a.auth_version,a.data,a.revision FROM reader_sessions s JOIN reader_accounts a ON a.id=s.account_id AND s.auth_version=a.auth_version WHERE s.token_hash=? AND s.expires>?').bind(tokenHash,now()).first();
}
const state=a=>({enabled:true,account:{id:a.id,username:a.username},data:JSON.parse(a.data),revision:a.revision});
async function session(env,a,extra={},status=200){
 const token=secret(),h=await hash(env,'session',token);
 await env.DB.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) VALUES(?,?,?,?)').bind(h,a.id,a.auth_version,now()+LIFE).run();
 return respond({...state(a),...extra},status,setCookie(token));
}
export async function onRequest({request,env}){
 if(!ready(env))return respond({enabled:false,account:null},request.method==='GET'?200:503);
 try{
  if(request.method==='GET'){
   if(!tokenOf(request))return respond({enabled:true,account:null});
   await ensureReaderSchema(env.DB);const a=await auth(env,request);
   return a?respond(state(a)):respond({enabled:true,account:null},200,setCookie('',0));
  }
  if(request.method!=='POST')return error('Method not allowed.',405);
  if(!sameOrigin(request))return error('Invalid origin.',403);
  let body;try{body=await getBody(request);}catch(e){return error(e.message);}
  const action=body.action,user=normalize(body.username);
  if(!['signup','login','recover','logout','sync','delete','restore'].includes(action))return error('Unknown action.');
  await ensureReaderSchema(env.DB);
  if(action==='signup'||action==='login'||action==='recover'){
   if(!userValid(user))return error('Use 3–24 letters, numbers or underscores for your username.');
   if(!await limit(env,request,action==='signup'?'signup':'auth',action==='signup'?5:25))return error('Too many attempts. Try again in an hour.',429);
   await env.DB.batch([env.DB.prepare('DELETE FROM reader_limits WHERE expires<=?').bind(now()),env.DB.prepare('DELETE FROM reader_sessions WHERE expires<=?').bind(now())]);
   if(action==='signup'){
    const accessKey=secret(),recoveryKey=secret(),id=crypto.randomUUID();
    const loginHash=await hash(env,'login:'+id,accessKey),recoveryHash=await hash(env,'recovery:'+id,recoveryKey);
    const token=secret(),tokenHash=await hash(env,'session',token);
    const [created]=await env.DB.batch([
     env.DB.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,created) VALUES(?,?,?,?,?) ON CONFLICT(username) DO NOTHING').bind(id,user,loginHash,recoveryHash,now()),
     env.DB.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) SELECT ?,id,auth_version,? FROM reader_accounts WHERE id=?').bind(tokenHash,now()+LIFE,id)
    ]);
    if(!created.meta.changes)return error('That username is unavailable.',409);
    return respond({...state({id,username:user,data:'{}',revision:0}),accessKey,recoveryKey},201,setCookie(token));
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
   return respond({...state(restored),accessKey,recoveryKey},200,setCookie(token));
  }
  if(action==='logout'){
   const token=tokenOf(request);if(token)await env.DB.prepare('DELETE FROM reader_sessions WHERE token_hash=?').bind(await hash(env,'session',token)).run();
   return respond({enabled:true,account:null},200,setCookie('',0));
  }
  let a=await auth(env,request);
  if(!a)return error('Sign in again to continue.',401);
  if(body.owner!==a.id)return error('Account changed in another tab. Reload before continuing.',409);
  if(action==='delete'){
   const supplied=normalize(body.key);
   if(!validKey(supplied)||!equal(await hash(env,'login:'+a.id,supplied),a.login_hash))return error('Incorrect login key.',401);
   const removed=await env.DB.prepare('DELETE FROM reader_accounts WHERE id=? AND login_hash=? RETURNING id').bind(a.id,a.login_hash).first();
   if(!removed)return error('Account changed. Please sign in again.',409);
   return respond({enabled:true,account:null},200,setCookie('',0));
  }
  if(action==='restore'&&!await limit(env,request,'restore:'+a.id,8))return error('Too many restore attempts. Try again in an hour.',429);
  if(!await limit(env,request,'sync:'+a.id,400))return error('Too many saves this hour. Try again later.',429);
  // Apply independently keyed item changes, with optimistic compare-and-swap to prevent lost updates.
  for(let attempt=0;attempt<4;attempt++){
   let data;try{data=action==='restore'?restoreReaderBackup(JSON.parse(a.data),body.backup):applyChanges(JSON.parse(a.data),body.changes,body.mergeOnly===true);}catch(e){return error(e.message);}
   const updated=await env.DB.prepare('UPDATE reader_accounts SET data=?,revision=revision+1 WHERE id=? AND revision=? AND auth_version=? RETURNING id,username,data,revision').bind(JSON.stringify(data),a.id,a.revision,a.auth_version).first();
   if(updated)return respond(state(updated));
   a=await auth(env,request);if(!a)return error('Sign in again to continue.',401);
  }
  return error('Another device is saving. Please retry.',409);
 }catch{return error('Account service temporarily unavailable. Try again shortly.',503);}
}
