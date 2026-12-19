import {json,ready,sameOrigin,adminOK} from '../_shared/community-util.js';
import {ensureCatalog,isEditorId,validateEntry,now} from '../_shared/catalog-store.js';
export async function onRequest({request,env}){
 if(!ready(env))return json({error:'Editor backend is not configured.'},503);
 if(!await adminOK(env,request))return json({error:'Unauthorized.'},401);
 try{
  await ensureCatalog(env.DB);
  if(request.method==='GET'){
   const id=new URL(request.url).searchParams.get('id');
   if(id){if(!isEditorId(id))return json({error:'Invalid entry.'},400);const entry=await env.DB.prepare('SELECT id,kind,status,title,author,summary,body,meta,image_mime,publish_at,updated_at FROM editorial_entries WHERE id=?').bind(id).first();return entry?json({entry:{...entry,meta:JSON.parse(entry.meta)}}):json({error:'Not found.'},404);}
   const {results}=await env.DB.prepare('SELECT id,kind,status,title,author,publish_at,updated_at FROM editorial_entries ORDER BY updated_at DESC LIMIT 500').all();return json({entries:results});
  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!sameOrigin(request)||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Same origin JSON required.'},403);
  if(Number(request.headers.get('Content-Length')||0)>520000)return json({error:'Submission too large.'},413);
  let p;try{const raw=await request.text();if(raw.length>520000)throw Error();p=JSON.parse(raw);if(!p||typeof p!=='object'||Array.isArray(p))throw Error();}catch{return json({error:'Invalid or oversized submission.'},400);}
  if(p.id&&!isEditorId(p.id))return json({error:'Invalid entry.'},400);
  if(p.action==='archive'){
   if(!p.id||typeof p.updatedAt!=='string')return json({error:'Choose an entry.'},400);
   const r=await env.DB.prepare("UPDATE editorial_entries SET status='archived',updated_at=? WHERE id=? AND updated_at=?").bind(now(),p.id,p.updatedAt).run();
   return r.meta.changes?json({success:true}):json({error:'This entry changed. Reload the list.'},409);
  }
  if(p.action!=='save')return json({error:'Unknown action.'},400);
  let v;try{v=validateEntry(p);}catch(e){return json({error:e.message},400);}
  const id=p.id||'editor-'+crypto.randomUUID(),stamp=now(),meta=JSON.stringify(v.meta);
  if(p.id){
   const old=await env.DB.prepare('SELECT kind,image_mime,updated_at FROM editorial_entries WHERE id=?').bind(id).first();
   if(!old||old.kind!==v.kind||old.updated_at!==p.updatedAt)return json({error:'Entry changed or type is invalid. Reload before saving.'},409);
   if(v.status==='published'&&(v.image||old.image_mime&&p.keepImage)&&(!v.meta.imageAlt||!v.meta.imageCredit))return json({error:'Published images need credit and alt text.'},400);
   const keep=!!p.keepImage&&!v.image;
   const result=await env.DB.prepare('UPDATE editorial_entries SET status=?,title=?,author=?,summary=?,body=?,meta=?,publish_at=?,updated_at=?,image_mime=CASE WHEN ? THEN image_mime ELSE ? END,image_data=CASE WHEN ? THEN image_data ELSE ? END WHERE id=? AND updated_at=?')
    .bind(v.status,v.title,v.author,v.summary,v.body,meta,v.publishAt,stamp,keep?1:0,v.image?.mime||null,keep?1:0,v.image?.data||null,id,p.updatedAt).run();
   if(!result.meta.changes)return json({error:'Entry changed. Reload before saving.'},409);
  }else{
   const limit=await env.DB.prepare("SELECT COUNT(*) AS count FROM editorial_entries").first();if(limit.count>=500)return json({error:'Editor limit reached. Contact the site maintainer to expand the catalog.'},409);
   await env.DB.prepare('INSERT INTO editorial_entries (id,kind,status,title,author,summary,body,meta,image_mime,image_data,publish_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,v.kind,v.status,v.title,v.author,v.summary,v.body,meta,v.image?.mime||null,v.image?.data||null,v.publishAt,stamp,stamp).run();
  }
  return json({success:true,id,updatedAt:stamp},201);
 }catch(e){console.error('Editor request failed',e?.message);return json({error:'Editor temporarily unavailable.'},503);}
}
