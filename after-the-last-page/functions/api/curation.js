import {json,ready,adminOK,sameOrigin,getBody} from '../_shared/community-util.js';
const kinds=['Midnight release','Author signing','Convention','Virtual event','Book club','Other'];
function field(v,max,min=1){if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)throw Error('Check the required fields and length limits.');return v.trim();}
function url(raw){try{const u=new URL(field(raw,900));if(u.protocol!=='https:'||u.username||u.password)throw Error();return u;}catch{throw Error('Enter a valid HTTPS source link.');}}
function date(raw){const v=field(raw,10,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('Use a valid date.');return v;}
export function validateCuration(p){
 const title=field(p.title,180),summary=field(p.summary,700,5);
 if(p.reviewed!==true)throw Error('Review the source and confirm that it is suitable before publishing.');
 if(p.kind==='clip'){
  const u=url(p.url),m=u.pathname.match(/^\/@([A-Za-z0-9_.]{1,40})\/video\/(\d{15,22})\/?$/);
  if(!['www.tiktok.com','tiktok.com'].includes(u.hostname)||!m)throw Error('Use the full public TikTok video link (www.tiktok.com/@creator/video/…). Short links are not accepted.');
  return {id:'clip-'+m[2],kind:'clip',title,summary,creator:'@'+m[1],videoId:m[2],url:'https://www.tiktok.com/@'+m[1]+'/video/'+m[2]};
 }
 if(p.kind==='event'){
  const start=date(p.start),end=date(p.end||start);if(end<start)throw Error('End date must be on or after the start date.');
  if(!kinds.includes(p.eventKind))throw Error('Select an event type.');
  return {id:'event-'+crypto.randomUUID(),kind:p.eventKind,recordType:'event',title,summary,start,end,location:field(p.location,150),venue:field(p.venue,160),time:field(p.time??'',150,0),source:field(p.source,150),url:url(p.url).href};
 }
 throw Error('Unsupported entry type.');
}
async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS companion_curation (id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('clip','event')), active INTEGER NOT NULL CHECK(active IN (0,1)), payload TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
}
export async function onRequest({request,env}){
 const u=new URL(request.url),privateAccess=u.searchParams.get('admin')==='1'||request.method==='POST';
 if(!env.DB)return privateAccess?json({error:'D1 database is not configured.'},503):json({events:[],clips:[]});
 if(privateAccess&&(!ready(env)||!await adminOK(env,request)))return json({error:'Unauthorized.'},401);
 try{
  if(privateAccess)await ensure(env.DB);
  if(request.method==='GET'){
   let result;try{result=await env.DB.prepare('SELECT id,kind,active,payload,updated_at FROM companion_curation'+(privateAccess?'':' WHERE active=1')+' ORDER BY updated_at DESC LIMIT 400').all();}catch(e){if(!privateAccess&&/no such table/i.test(String(e.message)))return json({events:[],clips:[]});throw e;}
   const records=result.results.map(r=>({...JSON.parse(r.payload),recordType:r.kind,active:!!r.active,updatedAt:r.updated_at}));
   return privateAccess?json({records}):json({events:records.filter(r=>r.recordType==='event'),clips:records.filter(r=>r.recordType==='clip')});
  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!sameOrigin(request))return json({error:'Same origin required.'},403);
  let p;try{p=await getBody(request);}catch(e){return json({error:e.message},400);}
  if(p.action==='archive'){
   if(typeof p.id!=='string'||!/^clip-\d{15,22}$|^event-[0-9a-f-]{36}$/.test(p.id))return json({error:'Invalid entry.'},400);
   const result=await env.DB.prepare('UPDATE companion_curation SET active=0,updated_at=? WHERE id=?').bind(new Date().toISOString(),p.id).run();
   return result.meta.changes?json({success:true}):json({error:'Entry not found.'},404);
  }
  if(p.action!=='publish')return json({error:'Invalid action.'},400);
  let value;try{value=validateCuration(p);}catch(e){return json({error:e.message},400);}
  const count=await env.DB.prepare('SELECT COUNT(*) AS count FROM companion_curation WHERE active=1').first();if(count.count>=400)return json({error:'Archive an existing listing before adding another.'},409);
  await env.DB.prepare('INSERT INTO companion_curation (id,kind,active,payload,updated_at) VALUES (?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET active=1,payload=excluded.payload,updated_at=excluded.updated_at').bind(value.id,p.kind,JSON.stringify(value),new Date().toISOString()).run();
  return json({success:true,id:value.id},201);
 }catch(e){console.error('Curation error',e?.message);return json({error:'Curation service temporarily unavailable.'},503);}
}
