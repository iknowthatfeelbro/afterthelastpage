// Newsletter interest is not a verified mailing subscription. Never send a campaign to these records.
const enc=new TextEncoder(),dec=new TextDecoder(),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''),unhex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
export const newsletterReady=env=>!!(env.DB&&typeof env.COMMUNITY_SALT==='string'&&env.COMMUNITY_SALT.length>=24);
const schema=[
 "CREATE TABLE IF NOT EXISTS newsletter_interest (email_key TEXT PRIMARY KEY, email_cipher TEXT, status TEXT NOT NULL CHECK(status IN ('requested','withdrawn')), source TEXT NOT NULL CHECK(source IN ('page','account')), consent_version TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS newsletter_status_created ON newsletter_interest(status,created)",
 "CREATE TABLE IF NOT EXISTS newsletter_limits (key TEXT PRIMARY KEY, expires INTEGER NOT NULL, used INTEGER NOT NULL)"
];
export async function ensureNewsletterSchema(db){
 try{await db.prepare('SELECT email_key FROM newsletter_interest LIMIT 1').first();await db.prepare('SELECT key FROM newsletter_limits LIMIT 1').first();}
 catch{await db.batch(schema.map(s=>db.prepare(s)));}
}
async function keyFor(env,purpose){const h=await crypto.subtle.importKey('raw',enc.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);return await crypto.subtle.sign('HMAC',h,enc.encode('atlp-newsletter-v1:'+purpose));}
export async function emailKey(env,email){const key=await crypto.subtle.importKey('raw',await keyFor(env,'deduplication'),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,enc.encode(email)));}
async function cipherKey(env){return crypto.subtle.importKey('raw',await keyFor(env,'encryption'),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export function normalizeEmail(value){
 if(typeof value!=='string')return null;const email=value.trim().toLowerCase();if(email.length>254||email.length<5||email.split('@').length!==2)return null;
 const [local,domain]=email.split('@');if(local.length>64||!local||local.startsWith('.')||local.endsWith('.')||local.includes('..')||!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local))return null;
 if(!domain.includes('.')||domain.split('.').some(p=>!p||p.length>63||!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(p))||!/^[a-z]{2,63}$/.test(domain.split('.').pop()))return null;
 return email;
}
export async function encryptEmail(env,email,id){const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},await cipherKey(env),enc.encode(email));return hex(iv)+':'+hex(cipher);}
async function decryptEmail(env,cipher,id){const [iv,data]=cipher.split(':');return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(iv),additionalData:enc.encode(id)},await cipherKey(env),unhex(data)));}
export async function newsletterLimit(env,request,action){
 const day=Math.floor(Date.now()/86400000),ip=request.headers.get('CF-Connecting-IP')||'unknown',key=await emailKey(env,'limit:'+action+':'+day+':'+ip),expiry=(day+2)*86400;
 const row=await env.DB.prepare('INSERT INTO newsletter_limits(key,expires,used) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<8 RETURNING used').bind(key,expiry).first();
 if(!row)return false;
 if(action==='subscribe'){
  const global=await env.DB.prepare('INSERT INTO newsletter_limits(key,expires,used) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<500 RETURNING used').bind('global:'+day,expiry).first();if(!global)return false;
 }
 await env.DB.prepare('DELETE FROM newsletter_limits WHERE expires<?').bind(Math.floor(Date.now()/1000)).run();return true;
}
export async function saveInterest(env,email,source){
 const id=await emailKey(env,email),cipher=await encryptEmail(env,email,id),now=Math.floor(Date.now()/1000);
 // A previously withdrawn address cannot be reactivated without a future verified opt-in.
 await env.DB.prepare("INSERT INTO newsletter_interest(email_key,email_cipher,status,source,consent_version,created,updated) VALUES(?,?,'requested',?,'2026-12-30-v1',?,?) ON CONFLICT(email_key) DO NOTHING").bind(id,cipher,source,now,now).run();
}
export async function withdrawInterest(env,email){
 const id=await emailKey(env,email),now=Math.floor(Date.now()/1000);
 // Suppress the address and remove its encrypted value. Do not reveal if it existed.
 await env.DB.prepare("UPDATE newsletter_interest SET status='withdrawn',email_cipher=NULL,updated=? WHERE email_key=? AND status='requested'").bind(now,id).run();
}
export async function newsletterStats(env){
 await ensureNewsletterSchema(env.DB);const now=Math.floor(Date.now()/1000);
 return await env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN status='requested' THEN 1 ELSE 0 END),0) AS requested,COALESCE(SUM(CASE WHEN status='withdrawn' THEN 1 ELSE 0 END),0) AS withdrawn,COALESCE(SUM(CASE WHEN status='requested' AND created>=? THEN 1 ELSE 0 END),0) AS new7d,0 AS verified FROM newsletter_interest").bind(now-604800).first();
}
export async function newsletterOverview(env,offset){
 const stats=await newsletterStats(env);
 const {results}=await env.DB.prepare("SELECT email_key,email_cipher,status,source,created,updated FROM newsletter_interest ORDER BY created DESC,email_key LIMIT 51 OFFSET ?").bind(offset).all();
 const entries=await Promise.all(results.slice(0,50).map(async row=>{
  let address='Removed';if(row.status==='requested'&&row.email_cipher){try{const email=await decryptEmail(env,row.email_cipher,row.email_key),[local,domain]=email.split('@');address=local.slice(0,1)+'•••@'+domain.slice(0,1)+'•••.'+domain.split('.').pop();}catch{address='Unavailable';}}
  return {address,status:row.status,source:row.source,created:row.created,updated:row.updated};
 }));
 return {stats,entries,hasMore:results.length>50,offset,asOf:new Date().toISOString()};
}