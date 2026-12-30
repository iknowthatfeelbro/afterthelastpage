// Isolated preview-only synthetic moderation tests.
import {onRequest as moderate} from './moderate.js';
import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {createHash} from 'node:crypto';
const expected="fc47d09c54aa3bc30fc7ac5dac478e26e2dc16b65ae958944ae4ca7916d40e21";
export async function onRequestGet({request,env}){
 const u=new URL(request.url),probe=u.searchParams.get('probe')||'';
 const reply=(x,status=200)=>new Response(JSON.stringify(x,null,2),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 if(!env.DB||probe.length!==48||createHash('sha256').update(probe).digest('hex')!==expected||Date.now()>Date.parse('2026-12-31T06:00:00Z')||!u.hostname.endsWith('.pages.dev')||u.hostname==='after-the-last-page.pages.dev')return reply({error:'Not found'},404);
 const db=env.DB,checks={},secret=crypto.randomUUID()+crypto.randomUUID(),context={...env,MODERATION_KEY:secret},id=crypto.randomUUID(),legacy=crypto.randomUUID(),pending=crypto.randomUUID(),reported=crypto.randomUUID(),rejected=crypto.randomUUID(),prefix='qatest_'+id.slice(0,8),now=Math.floor(Date.now()/1000),stamp=new Date().toISOString();
 const call=async(view,action,auth=secret)=>{const r=await moderate({env:context,request:new Request(u.origin+'/api/moderate?'+view,{method:action?'POST':'GET',headers:{Authorization:'Bearer '+auth,Origin:u.origin,'Content-Type':'application/json'},...(action?{body:JSON.stringify(action)}:{})})});return {status:r.status,body:await r.json()};};
 try{
  await ensureReaderSchema(db);await db.batch(["CREATE TABLE IF NOT EXISTS community_posts (  id TEXT PRIMARY KEY,  scope TEXT NOT NULL,  kind TEXT NOT NULL CHECK(kind IN ('review','comment','opinion','confession','suggestion')),  nickname TEXT NOT NULL,  body TEXT NOT NULL,  spoiler INTEGER NOT NULL CHECK(spoiler IN (0,1)),  rating INTEGER CHECK(rating BETWEEN 1 AND 5),  spice INTEGER CHECK(spice BETWEEN 1 AND 5),  emotion INTEGER CHECK(emotion BETWEEN 1 AND 5),  appeal INTEGER CHECK(appeal BETWEEN 1 AND 5),  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),  created_at TEXT NOT NULL,  moderated_at TEXT )","CREATE TABLE IF NOT EXISTS community_reports (  post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,  reporter TEXT NOT NULL,  created_at TEXT NOT NULL,  PRIMARY KEY(post_id,reporter) )"].map(sql=>db.prepare(sql)));
  for(const [a,name,revision] of [[id,prefix+'p',1],[legacy,prefix+'l',0]])await db.prepare('INSERT INTO reader_accounts(id,username,login_hash,recovery_hash,revision,created) VALUES(?,?,?,?,?,?)').bind(a,name,'synthetic','synthetic',revision,now).run();
  await db.prepare('INSERT INTO reader_passwords(account_id,salt,verifier) VALUES(?,?,?)').bind(id,'synthetic','synthetic').run();
  await db.prepare('INSERT INTO reader_sessions(token_hash,account_id,auth_version,expires) VALUES(?,?,?,?)').bind('synthetic-'+id,id,1,now+3600).run();
  for(const [pid,status] of [[pending,'pending'],[reported,'approved'],[rejected,'rejected']])await db.prepare('INSERT INTO community_posts(id,scope,kind,nickname,body,spoiler,status,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(pid,'book:qa','comment',prefix,'Synthetic moderation fixture',0,status,stamp).run();
  await db.prepare('INSERT INTO community_reports(post_id,reporter,created_at) VALUES(?,?,?)').bind(reported,'synthetic-'+id,stamp).run();
  const unauth=await call('view=overview',null,'wrong');checks.unauthenticated=unauth.status===401;
  const overview=await call('view=overview');checks.overview=overview.status===200&&overview.body.posts.pending>=1&&overview.body.posts.reported>=1&&overview.body.stats.passwordAccounts>=1&&overview.body.stats.legacyAccounts>=1;
  const readers=await call('view=accounts&q='+prefix);checks.readerSearch=readers.status===200&&readers.body.readers.length===2&&readers.body.readers.some(x=>x.method==='password'&&x.synced&&x.active)&&readers.body.readers.some(x=>x.method==='legacy');checks.noCredentials=readers.status===200&&readers.body.readers.every(x=>Object.keys(x).every(k=>['username','created','method','synced','active'].includes(k)));
  for(const [view,ids] of [['pending',[pending]],['reported',[reported]],['queue',[pending,reported]],['published',[reported]],['history',[rejected]],['all',[pending,reported,rejected]]]){
   const r=await call('view='+view+'&q='+prefix);checks[view]=r.status===200&&r.body.posts.length===ids.length&&ids.every(a=>r.body.posts.some(p=>p.id===a));
  }
  const approve=await call('',{id:pending,decision:'approve'});checks.approve=approve.status===200;
  const dismiss=await call('',{id:reported,decision:'dismiss'});checks.dismiss=dismiss.status===200&&(await call('view=reported&q='+prefix)).body.posts.length===0;
  const blocked=await call('',{id:reported,decision:'purge'});checks.protectedPurge=blocked.status===409;
  const reject=await call('',{id:reported,decision:'reject'});checks.reject=reject.status===200;
  const purge=await call('',{id:rejected,decision:'purge'});checks.purge=purge.status===200;
  return reply({passed:Object.values(checks).every(Boolean),checks});
 }catch(e){return reply({passed:false,checks,error:String(e.message)},500);}
 finally{await db.batch([db.prepare('DELETE FROM community_reports WHERE post_id IN (?,?,?)').bind(pending,reported,rejected),db.prepare('DELETE FROM community_posts WHERE id IN (?,?,?)').bind(pending,reported,rejected),db.prepare('DELETE FROM reader_sessions WHERE account_id IN (?,?)').bind(id,legacy),db.prepare('DELETE FROM reader_passwords WHERE account_id IN (?,?)').bind(id,legacy),db.prepare('DELETE FROM reader_accounts WHERE id IN (?,?)').bind(id,legacy)]).catch(()=>{});}
}
