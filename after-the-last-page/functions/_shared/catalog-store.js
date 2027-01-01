import {json} from './community-util.js';
export const kinds=['book','article','release'];
const idPattern=/^editor-[0-9a-f-]{36}$/;
export const isEditorId=x=>typeof x==='string'&&idPattern.test(x);
export const now=()=>new Date().toISOString();
const visible="status='published' AND publish_at<=?";
export async function ensureCatalog(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS editorial_entries (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('book','article','release')),
 status TEXT NOT NULL CHECK(status IN ('draft','published','archived')),
 title TEXT NOT NULL, author TEXT NOT NULL, summary TEXT NOT NULL,
 body TEXT NOT NULL, meta TEXT NOT NULL, image_mime TEXT, image_data TEXT,
 publish_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
 )`).run();
 await db.prepare('CREATE INDEX IF NOT EXISTS idx_editorial_visibility ON editorial_entries(status,publish_at,kind)').run();
}
export function missingTable(err){return /no such table.*editorial_entries/i.test(String(err?.message));}
function text(v,max,min=0){if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)throw Error('Please check the required fields and length limits.');return v.trim();}
function secureUrl(raw,optional=false){let v=text(raw??'',800);if(!v&&optional)return '';try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password)throw Error();return u.href;}catch{throw Error('Use a valid HTTPS link.');}}
const enums=(v,list,label)=>{if(!list.includes(v))throw Error('Invalid '+label+'.');return v;};
const genres=['Romantasy','Contemporary','Sports romance','Dark romance','Fantasy','Romance','Other'];
const categories=['Book news','Rumor watch','Editorial','Adaptation','Special edition'];
const statuses=['Publisher/author confirmed','Retailer listed','In development','Unverified / speculation','Editorial opinion'];
function validateDate(raw,precision){if(precision==='unknown')return '';let value=text(raw??'',10,7);if(precision==='month'){if(!/^\d{4}-\d{2}$/.test(value))throw Error('Choose a release month.');value+='-01';}if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value)throw Error('Choose a valid release date.');return value;}
export function validateEntry(p){
 const kind=enums(p.kind,kinds,'content type'),status=enums(p.status,['draft','published','archived'],'publication status');
 const title=text(p.title,180,2),author=text(p.author,120,2),summary=text(p.summary,700,12),body=text(p.body??'',18000,kind==='article'&&status==='published'?30:0);
 const meta={source:secureUrl(p.source,kind==='article'&&p.category==='Editorial'||status!=='published'),imageAlt:text(p.imageAlt??'',200),imageCredit:text(p.imageCredit??'',200)};
 if(kind==='book'){meta.genre=enums(p.genre,genres,'genre');meta.tags=Array.isArray(p.tags)?[...new Set(p.tags.map(x=>text(x,40,1)))].slice(0,12):[];meta.spice=p.spice===null||p.spice===''?null:Number(p.spice);if(meta.spice!==null&&(!Number.isInteger(meta.spice)||meta.spice<1||meta.spice>5))throw Error('Spice must be 1–5 or unrated.');meta.series=text(p.series??'',100);}
 if(kind==='release'){meta.genre=enums(p.genre,genres,'genre');meta.precision=enums(p.precision,['day','month','unknown'],'date precision');meta.date=validateDate(p.releaseDate,meta.precision);meta.releaseStatus=enums(p.releaseStatus,statuses,'release status');meta.edition=text(p.edition??'',90);meta.series=text(p.series??'',100);if(meta.releaseStatus==='Unverified / speculation'&&meta.precision!=='unknown')throw Error('Unverified release dates belong on the undated watchlist.');}
 if(kind==='article'&&p.contributor){
  const handle=text(p.contributor,41);
  if(!/^[a-z0-9][a-z0-9-]{1,39}$/.test(handle))throw Error('Use a short lowercase contributor handle.');
  const portrait=text(p.portrait??'',160);
  if(portrait&&!/^\/assets\/[a-z0-9_-]+\.(?:webp|jpe?g|png)$/i.test(portrait))throw Error('Use a local portrait in /assets/.');
  Object.assign(meta,{contributor:handle,portrait,bio:text(p.bio??'',500),social:secureUrl(p.social,true),picks:text(p.picks??'',800)});
 }
 if(kind==='article'){meta.category=enums(p.category,categories,'article category');meta.releaseStatus=enums(p.releaseStatus,statuses,'article status');meta.relatedAuthor=text(p.relatedAuthor??'',120);const video=secureUrl(p.video??'',true);if(video){const u=new URL(video),id=u.hostname==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?u.searchParams.get('v')||u.pathname.match(/^\/shorts\/([\w-]{11})$/)?.[1]:null;if(!id||!/^[-\w]{11}$/.test(id))throw Error('Use a public YouTube watch, Shorts, or youtu.be link.');meta.videoId=id;}}
 let publishAt=now();if(p.publishAt){if(!Number.isFinite(Date.parse(p.publishAt)))throw Error('Invalid publishing date.');publishAt=new Date(p.publishAt).toISOString();}
 let image=null;
 if(p.image!==undefined&&p.image!==null){
  if(typeof p.image!=='string'||p.image.length>450000)throw Error('Image is too large. Use a JPEG, PNG, or WebP smaller than 330 KB.');
  const m=p.image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);if(!m)throw Error('Use a valid JPEG, PNG, or WebP image.');
  const bytes=atob(m[2]);if(bytes.length>330000)throw Error('Image is too large.');const a=i=>bytes.charCodeAt(i);
  if(!(m[1]==='image/jpeg'&&a(0)===255&&a(1)===216&&a(2)===255||m[1]==='image/png'&&a(0)===137&&bytes.slice(1,4)==='PNG'||m[1]==='image/webp'&&bytes.slice(0,4)==='RIFF'&&bytes.slice(8,12)==='WEBP'))throw Error('Invalid image format.');
  image={mime:m[1],data:m[2]};
 }
 if(status==='published'&&(image||p.keepImage)&&(!meta.imageAlt||!meta.imageCredit))throw Error('Published images require an alt description and credit/permission note.');
 return {kind,status,title,author,summary,body,meta,publishAt,image};
}
const summaryCols='id,kind,title,author,summary,meta,image_mime,publish_at,updated_at';
export function publicEntry(row,detail=false){
 let meta;try{meta=JSON.parse(row.meta);}catch{meta={};}
 return {id:row.id,kind:row.kind,title:row.title,author:row.author,summary:row.summary,...meta,image:row.image_mime?'/api/editor-image?id='+encodeURIComponent(row.id)+'&v='+encodeURIComponent(row.updated_at):null,publishAt:row.publish_at,...(detail?{body:row.body}:{}),managed:true};
}
export async function publishedKind(env,id,kind){if(!isEditorId(id)||!env.DB)return false;try{return !!await env.DB.prepare(`SELECT id FROM editorial_entries WHERE id=? AND kind=? AND ${visible}`).bind(id,kind,now()).first();}catch(e){if(missingTable(e))return false;throw e;}}
export async function publicList(env){try{const {results}=await env.DB.prepare(`SELECT ${summaryCols} FROM editorial_entries WHERE ${visible} ORDER BY publish_at DESC,id DESC LIMIT 500`).bind(now()).all();return results.map(r=>publicEntry(r));}catch(e){if(missingTable(e))return [];throw e;}}
export async function publicDetail(env,id){if(!isEditorId(id))return null;try{const r=await env.DB.prepare(`SELECT ${summaryCols},body FROM editorial_entries WHERE id=? AND ${visible}`).bind(id,now()).first();return r&&publicEntry(r,true);}catch(e){if(missingTable(e))return null;throw e;}}
export async function publicImage(env,id){if(!isEditorId(id))return null;try{return await env.DB.prepare(`SELECT image_mime,image_data FROM editorial_entries WHERE id=? AND ${visible} AND image_mime IS NOT NULL`).bind(id,now()).first();}catch(e){if(missingTable(e))return null;throw e;}}
