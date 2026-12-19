import {json} from '../_shared/community-util.js';
import {publicList,publicDetail} from '../_shared/catalog-store.js';
export async function onRequest({request,env}){
 if(request.method!=='GET')return json({error:'Method not allowed.'},405);
 if(!env.DB)return json({entries:[],available:false});
 try{
  const id=new URL(request.url).searchParams.get('id');
  if(id){const entry=await publicDetail(env,id);return entry?json({entry}):json({error:'Entry not found.'},404);}
  const entries=await publicList(env);
  let trending=[];try{const {results}=await env.DB.prepare("SELECT scope,COUNT(*) AS posts FROM community_posts WHERE status='approved' AND scope LIKE 'book:%' AND created_at>=? GROUP BY scope ORDER BY posts DESC LIMIT 8").bind(new Date(Date.now()-30*86400000).toISOString()).all();trending=results.map(x=>({id:x.scope.slice(5),posts:x.posts}));}catch{}
  return json({entries,trending,available:true});
 }catch(e){console.error('Catalog request failed',e?.message);return json({entries:[],error:'Catalog temporarily unavailable.'},503);}
}
