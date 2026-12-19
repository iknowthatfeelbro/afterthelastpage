import {json,ready,sameOrigin,getBody,adminOK} from '../_shared/community-util.js';
export async function onRequest({request,env}){
 if(!ready(env))return json({error:'Community is not configured.'},503);
 if(!await adminOK(env,request))return json({error:'Unauthorized.'},401);
 try{
  if(request.method==='GET'){
   const {results}=await env.DB.prepare("SELECT p.id,p.scope,p.kind,p.nickname,p.body,p.spoiler,p.rating,p.spice,p.emotion,p.appeal,p.status,p.created_at,(SELECT COUNT(*) FROM community_reports r WHERE r.post_id=p.id) AS reports FROM community_posts p WHERE p.status='pending' OR (p.status='approved' AND EXISTS (SELECT 1 FROM community_reports r WHERE r.post_id=p.id)) ORDER BY p.created_at ASC LIMIT 100").all();
   return json({posts:results});
  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!sameOrigin(request))return json({error:'Same origin required.'},403);
  let p;try{p=await getBody(request);}catch{return json({error:'Invalid request.'},400);}
  if(typeof p.id!=='string'||!/^[0-9a-f-]{36}$/.test(p.id)||!['approve','reject','dismiss'].includes(p.decision))return json({error:'Invalid moderation action.'},400);
  if(p.decision==='dismiss'){await env.DB.prepare('DELETE FROM community_reports WHERE post_id=?').bind(p.id).run();return json({success:true});}
  const status=p.decision==='approve'?'approved':'rejected';
  if(p.decision==='approve')await env.DB.prepare("UPDATE community_posts SET status=?,moderated_at=? WHERE id=? AND status='pending'").bind(status,new Date().toISOString(),p.id).run();
  else await env.DB.prepare("UPDATE community_posts SET status=?,moderated_at=? WHERE id=? AND status IN ('pending','approved')").bind(status,new Date().toISOString(),p.id).run();
  await env.DB.prepare('DELETE FROM community_reports WHERE post_id=?').bind(p.id).run();
  return json({success:true,message:'Moderation decision applied.'});
 }catch(error){console.error('Moderation failed',error?.message);return json({error:'Moderation unavailable.'},503);}
}
