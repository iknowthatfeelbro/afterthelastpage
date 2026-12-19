import {ensureReaderSchema} from '../_shared/reader-schema.js';
import {json,ready,sameOrigin,getBody,adminOK} from '../_shared/community-util.js';
export async function onRequest({request,env}){
 if(!ready(env))return json({error:'Community is not configured.'},503);
 if(!await adminOK(env,request))return json({error:'Unauthorized.'},401);
 try{
  if(request.method==='GET'){
   const url=new URL(request.url),view=url.searchParams.get('view')||'queue',q=(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,100),offset=Math.max(0,Math.min(10000,Number.parseInt(url.searchParams.get('offset')||'0',10)||0));
   if(view==='accounts'){
    await ensureReaderSchema(env.DB);
    const now=Math.floor(Date.now()/1000);
    const stats=await env.DB.prepare(`SELECT COUNT(*) AS total,
     COALESCE(SUM(CASE WHEN created>=? THEN 1 ELSE 0 END),0) AS new24h,
     COALESCE(SUM(CASE WHEN created>=? THEN 1 ELSE 0 END),0) AS new7d,
     COALESCE(SUM(CASE WHEN created>=? THEN 1 ELSE 0 END),0) AS new30d,
     COALESCE(SUM(CASE WHEN revision>0 THEN 1 ELSE 0 END),0) AS withSavedData,
     (SELECT COUNT(DISTINCT s.account_id) FROM reader_sessions s JOIN reader_accounts a ON a.id=s.account_id AND a.auth_version=s.auth_version WHERE s.expires>?) AS activeAccounts
     FROM reader_accounts`).bind(now-86400,now-7*86400,now-30*86400,now).first();
    const {results}=await env.DB.prepare("SELECT strftime('%Y-%m-%d',created,'unixepoch') AS day, COUNT(*) AS count FROM reader_accounts WHERE created>=? GROUP BY day ORDER BY day DESC").bind(now-14*86400).all();
    return json({stats,signups:results,asOf:new Date(now*1000).toISOString()});
   }
   const filters={queue:"(p.status='pending' OR (p.status='approved' AND EXISTS (SELECT 1 FROM community_reports r WHERE r.post_id=p.id)))",published:"p.status='approved'",history:"p.status='rejected'",all:"1=1"};
   if(!Object.hasOwn(filters,view))return json({error:'Unknown moderation view.'},400);
   const {results}=await env.DB.prepare("SELECT p.id,p.scope,p.kind,p.nickname,p.body,p.spoiler,p.rating,p.spice,p.emotion,p.appeal,p.status,p.created_at,p.moderated_at,(SELECT COUNT(*) FROM community_reports r WHERE r.post_id=p.id) AS reports,(SELECT x.body FROM community_posts x WHERE p.scope='reply:'||x.id) AS parent_body,(SELECT x.status FROM community_posts x WHERE p.scope='reply:'||x.id) AS parent_status FROM community_posts p WHERE "+filters[view]+" AND (?='' OR instr(lower(p.scope||' '||p.nickname||' '||p.body),?)>0) ORDER BY p.created_at "+(view==='queue'?'ASC':'DESC')+" LIMIT 51 OFFSET ?").bind(q,q,offset).all();
   return json({posts:results.slice(0,50),hasMore:results.length>50,offset});

  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!sameOrigin(request))return json({error:'Same origin required.'},403);
  let p;try{p=await getBody(request);}catch{return json({error:'Invalid request.'},400);}
  if(typeof p.id!=='string'||!/^[0-9a-f-]{36}$/.test(p.id)||!['approve','reject','dismiss','purge'].includes(p.decision))return json({error:'Invalid moderation action.'},400);
  if(p.decision==='purge'){
   // Only rejected entries can be deleted permanently. Reports are already cleared on rejection.
   const result=await env.DB.prepare("DELETE FROM community_posts WHERE id=? AND status='rejected'").bind(p.id).run();
   return result.meta.changes?json({success:true}):json({error:'Reject the post before permanently deleting it.'},409);
  }
  if(p.decision==='dismiss'){await env.DB.prepare('DELETE FROM community_reports WHERE post_id=?').bind(p.id).run();return json({success:true});}
  const status=p.decision==='approve'?'approved':'rejected';
  if(p.decision==='approve'){
   const current=await env.DB.prepare('SELECT scope FROM community_posts WHERE id=?').bind(p.id).first();
   if(current?.scope?.startsWith('reply:')){
    const parent=await env.DB.prepare("SELECT id FROM community_posts WHERE id=? AND status='approved' AND scope NOT LIKE 'reply:%'").bind(current.scope.slice(6)).first();
    if(!parent)return json({error:'Approve the original comment first, or reject this reply.'},409);
   }
   await env.DB.prepare("UPDATE community_posts SET status=?,moderated_at=? WHERE id=? AND status='pending'").bind(status,new Date().toISOString(),p.id).run();
  }
  else await env.DB.prepare("UPDATE community_posts SET status=?,moderated_at=? WHERE id=? AND status IN ('pending','approved')").bind(status,new Date().toISOString(),p.id).run();
  await env.DB.prepare('DELETE FROM community_reports WHERE post_id=?').bind(p.id).run();
  return json({success:true,message:'Moderation decision applied.'});
 }catch(error){console.error('Moderation failed',error?.message);return json({error:'Moderation unavailable.'},503);}
}
