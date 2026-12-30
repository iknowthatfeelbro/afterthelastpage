// Synthetic test-only route for the isolated preview database.
import {createHash} from 'node:crypto';
import {onRequest as newsletter} from './newsletter.js';
import {onRequest as moderate} from './moderate.js';
import {emailKey,ensureNewsletterSchema} from '../_shared/newsletter.js';
export async function onRequestGet({request,env}){
 const u=new URL(request.url),probe=u.searchParams.get('probe')||'',reply=(body,status=200)=>new Response(JSON.stringify(body,null,2),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 if(!env.DB||!u.hostname.endsWith('.pages.dev')||u.hostname==='after-the-last-page.pages.dev'||probe.length!==48||createHash('sha256').update(probe).digest('hex')!=="640865665e1afefe85e4e5b80f32c835f3319ee4d9ece07fba38f99cbfb4d031"||Date.now()>Date.parse('2026-12-31T12:00:00Z'))return reply({error:'Not found'},404);
 const db=env.DB,checks={},id=crypto.randomUUID().slice(0,8),email='preview-'+id+'@example.invalid',other='withdraw-'+id+'@example.invalid',key=crypto.randomUUID()+crypto.randomUUID(),env2={...env,MODERATION_KEY:key};let ip='qa-'+id;
 const call=async(body,origin=u.origin)=>{const r=await newsletter({env:env2,request:new Request(u.origin+'/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'CF-Connecting-IP':ip},body:JSON.stringify(body)})});return {status:r.status,body:await r.json()};};
 const desk=async(auth=key)=>{const r=await moderate({env:env2,request:new Request(u.origin+'/api/moderate?view=newsletter',{headers:{Authorization:'Bearer '+auth}})});return {status:r.status,body:await r.json()};};
 const subscribe={action:'subscribe',email,source:'account',consent:true};
 try{
  await ensureNewsletterSchema(db);const id1=await emailKey(env,email);
  checks.noConsent=(await call({...subscribe,consent:false})).status===400;
  checks.invalidEmail=(await call({...subscribe,email:'broken'})).status===400;
  checks.csrf=(await call(subscribe,'https://wrong.example')).status===403;
  checks.getBlocked=(await newsletter({env:env2,request:new Request(u.origin+'/api/newsletter')})).status===405;
  checks.validSignup=(await call(subscribe)).status===200;
  const saved=await db.prepare('SELECT * FROM newsletter_interest WHERE email_key=?').bind(id1).first();checks.encryptedAtRest=saved?.status==='requested'&&saved?.source==='account'&&saved?.consent_version==='2026-12-30-v1'&&saved?.email_cipher?.includes(':')&&!JSON.stringify(saved).includes(email);
  checks.duplicate=(await call({...subscribe,email:email.toUpperCase()})).status===200&&(await db.prepare('SELECT COUNT(*) AS c FROM newsletter_interest WHERE email_key=?').bind(id1).first()).c===1;
  checks.honeypot=(await call({...subscribe,email:other,website:'spam'})).status===200&&!(await db.prepare('SELECT email_key FROM newsletter_interest WHERE email_key=?').bind(await emailKey(env,other)).first());
  checks.unauthorized=(await desk('wrong')).status===401;
  const r=await desk();checks.adminStats=r.status===200&&r.body.stats.requested>=1&&r.body.stats.verified===0;checks.masked=r.status===200&&r.body.entries.some(x=>x.address==='p•••@e•••.invalid'&&x.source==='account')&&!JSON.stringify(r.body).includes(email)&&r.body.entries.every(x=>Object.keys(x).every(k=>['address','source','status','created','updated'].includes(k)));
  checks.withdraw=(await call({action:'withdraw',email})).status===200;
  const withdrawn=await db.prepare('SELECT status,email_cipher FROM newsletter_interest WHERE email_key=?').bind(id1).first();checks.erased=withdrawn.status==='withdrawn'&&withdrawn.email_cipher===null;
  checks.noResubscribeWithoutVerification=(await call(subscribe)).status===200&&(await db.prepare('SELECT status FROM newsletter_interest WHERE email_key=?').bind(id1).first()).status==='withdrawn';
  checks.unknownWithdraw=(await call({action:'withdraw',email:other})).status===200;
  ip='ratelimit-'+id;
  // Requests against the same withdrawn fixture still count against rate limits.
  let statuses=[];for(let i=0;i<9;i++)statuses.push((await call(subscribe)).status);checks.rateLimited=statuses.slice(0,8).every(x=>x===200)&&statuses[8]===429;
  return reply({passed:Object.values(checks).every(Boolean),checks});
 }catch(e){return reply({passed:false,checks,error:String(e.message)},500);}
 finally{await db.prepare('DELETE FROM newsletter_interest WHERE email_key IN (?,?)').bind(await emailKey(env,email),await emailKey(env,other)).run().catch(()=>{});}
}