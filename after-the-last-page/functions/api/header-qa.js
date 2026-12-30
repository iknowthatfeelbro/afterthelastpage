// Disposable isolated preview reader for testing the header. Never deploy to production.
import {createHash} from 'node:crypto';
import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {onRequest as account} from './account.js';
const digest="f3090179fc6d3658f5a421c56b0c41243a337101ee36d5dea6ab7bb278bae1dc",username='bookish_reader_'+digest.slice(0,8),encoder=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export async function onRequestGet({request,env}){
 const u=new URL(request.url),probe=u.searchParams.get('probe')||'';
 const reply=(body,status=200,cookie)=>new Response(JSON.stringify(body,null,2),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Robots-Tag':'noindex',...(cookie?{'Set-Cookie':cookie}:{})}});
 if(!env.DB||!u.hostname.endsWith('.pages.dev')||u.hostname==='after-the-last-page.pages.dev'||probe.length!==48||createHash('sha256').update(probe).digest('hex')!==digest||Date.now()>Date.parse('2026-12-31T12:00:00Z'))return reply({error:'Not found'},404);
 const db=env.DB;await ensureReaderSchema(db);
 const remove=async()=>{const a=await db.prepare('SELECT id FROM reader_accounts WHERE username=?').bind(username).first();if(a)await db.batch([db.prepare('DELETE FROM reader_sessions WHERE account_id=?').bind(a.id),db.prepare('DELETE FROM reader_accounts WHERE id=?').bind(a.id)]);};
 await remove();if(u.searchParams.get('mode')==='cleanup')return reply({cleaned:true},200,'__Host-atlp-reader=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0');
 try{
  const id=crypto.randomUUID(),token=hex(crypto.getRandomValues(new Uint8Array(24))),now=Math.floor(Date.now()/1000),key=await crypto.subtle.importKey('raw',encoder.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']),tokenHash=hex(await crypto.subtle.sign('HMAC',key,encoder.encode('reader-v1:session:'+token)));
  await db.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,created) VALUES(?,?,?,?,?)').bind(id,username,'preview-fixture-'+id,'preview-fixture-'+id,now).run();
  await db.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) VALUES(?,?,1,?)').bind(tokenHash,id,now+900).run();
  const call=async(cookie,path='/api/account?header=1')=>{const r=await account({env,request:new Request(u.origin+path,{headers:cookie?{Cookie:'__Host-atlp-reader='+cookie}:{}})});return {status:r.status,body:await r.json(),cache:r.headers.get('Cache-Control')};};
  const guest=await call(null),profile=await call(token),full=await call(token,'/api/account'),invalid=await call('0'.repeat(48));
  const checks={guest:guest.status===200&&guest.body.account===null,username:profile.status===200&&profile.body.account.username===username,onlyUsername:Object.keys(profile.body.account).length===1&&!('data' in profile.body),privateCache:profile.cache.includes('no-store'),fullAccountPreserved:full.body.account.username===username&&Object.hasOwn(full.body,'data'),invalidSession:invalid.body.account===null};
  if(!Object.values(checks).every(Boolean)){await remove();return reply({passed:false,checks},500);}
  return reply({passed:true,checks,username},200,'__Host-atlp-reader='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=900');
 }catch{await remove();return reply({passed:false},500);}
}