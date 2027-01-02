import {postingReader} from './account.js';
import {scopeMode,pollChoices} from '../_shared/community-config.js';
import {pollOpen} from '../../daily-config.js';
import {publishedKind} from '../_shared/catalog-store.js';
const validPostId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
async function parentFor(env,scope){
 if(typeof scope!=='string'||!scope.startsWith('reply:')||!validPostId(scope.slice(6)))return null;
 const p=await env.DB.prepare("SELECT id,scope,spoiler FROM community_posts WHERE id=? AND status='approved' AND scope NOT LIKE 'reply:%'").bind(scope.slice(6)).first();
 return p&&await modeFor(env,p.scope)?p:null;
}
async function visiblePost(env,id){
 if(!validPostId(id))return null;
 const p=await env.DB.prepare("SELECT id,scope FROM community_posts WHERE id=? AND status='approved'").bind(id).first();
 if(!p)return null;
 return (p.scope.startsWith('reply:')?await parentFor(env,p.scope):await modeFor(env,p.scope))?p:null;
}
async function modeFor(env,scope){if(typeof scope==='string'&&scope.startsWith('reply:'))return await parentFor(env,scope)?'comment':null;const mode=scopeMode(scope);if(mode)return mode;if(typeof scope!=='string')return null;if(scope.startsWith('book:')&&await publishedKind(env,scope.slice(5),'book'))return 'review';if(scope.startsWith('article:')&&await publishedKind(env,scope.slice(8),'article'))return 'comment';return null;}
async function choicesFor(env,id){return pollChoices(id)||(typeof id==='string'&&id.startsWith('hype:')&&await publishedKind(env,id.slice(5),'book')?['Worth the hype','Not my favorite']:null);}
import {json,ready,sameOrigin,getBody,fingerprint,allowWrite} from '../_shared/community-util.js';
const rating=x=>Number.isInteger(x)&&x>=1&&x<=5;
function optionalRating(x){return x===null||x===undefined?null:rating(x)?x:undefined;}
const noLinks=x=>!/(https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,})/i.test(x);
function cleanText(value,max,min=0){
 if(typeof value!=='string')return null;
 const text=value.trim();
 return text.length>=min&&text.length<=max&&noLinks(text)?text:null;
}
export async function onRequest(ctx){
 const {request,env}=ctx;
 if(!ready(env))return json({enabled:false,error:'Community is not configured yet.'},503);
 try{
  if(request.method==='GET'){
   const url=new URL(request.url);
   if(url.searchParams.has('poll')){
    const poll=url.searchParams.get('poll'),choices=await choicesFor(env,poll);
    if(!choices)return json({error:'Unknown poll.'},404);
    const {results}=await env.DB.prepare('SELECT choice,COUNT(*) AS count FROM community_votes WHERE poll=? GROUP BY choice').bind(poll).all();
    const counts=Object.fromEntries(choices.map(c=>[c,0]));
    for(const row of results)if(Object.hasOwn(counts,row.choice))counts[row.choice]=Number(row.count);
    return json({enabled:true,choices,counts,canVote:pollOpen(poll),total:Object.values(counts).reduce((a,b)=>a+b,0)});
   }
   const scope=url.searchParams.get('scope'),mode=await modeFor(env,scope);
   if(!mode)return json({error:'Unknown discussion.'},404);
   const {results}=await env.DB.prepare("SELECT p.id,p.kind,p.nickname,p.body,p.spoiler,p.rating,p.spice,p.emotion,p.appeal,p.created_at,(SELECT COUNT(*) FROM community_votes v WHERE v.poll='helpful:'||p.id AND v.choice='Helpful') AS helpful,(SELECT COUNT(*) FROM community_posts r WHERE r.scope='reply:'||p.id AND r.status='approved') AS replies FROM community_posts p WHERE p.scope=? AND p.status='approved' ORDER BY p.created_at DESC LIMIT 50").bind(scope).all();
   const totals=await env.DB.prepare("SELECT COUNT(rating) AS count,AVG(rating) AS rating,AVG(spice) AS spice,AVG(emotion) AS emotion,AVG(appeal) AS appeal FROM community_posts WHERE scope=? AND status='approved' AND kind='review'").bind(scope).first();
   return json({enabled:true,posts:results,totals});
  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!sameOrigin(request))return json({error:'Submit from this website.'},403);
  let p;try{p=await getBody(request);}catch{return json({error:'Invalid or oversized submission.'},400);}
  if(p.website)return json({error:'Invalid submission.'},400);
  if(p.action==='vote'){
   const options=await choicesFor(env,p.poll);
   if(!options||!options.includes(p.choice))return json({error:'Choose an available poll option.'},400);
   if(!pollOpen(p.poll))return json({error:'Voting has closed for this poll.'},409);
   if(!await allowWrite(env,request))return json({error:'Too many attempts. Try again tomorrow.'},429);
   const voter=await fingerprint(env,request,'vote:'+p.poll);
   const result=await env.DB.prepare('INSERT OR IGNORE INTO community_votes(poll,voter,choice,created_at) VALUES(?,?,?,?)').bind(p.poll,voter,p.choice,new Date().toISOString()).run();
   if(!result.meta.changes)return json({error:'A vote from this network is already recorded.'},409);
   return json({success:true},201);
  }
  if(p.action==='helpful'){
   if(!await visiblePost(env,p.id))return json({error:'Post not available.'},404);
   if(!await allowWrite(env,request))return json({error:'Too many attempts. Try again tomorrow.'},429);
   const poll='helpful:'+p.id,voter=await fingerprint(env,request,'vote:'+poll);
   const result=await env.DB.prepare("INSERT OR IGNORE INTO community_votes(poll,voter,choice,created_at) VALUES(?,?,'Helpful',?)").bind(poll,voter,new Date().toISOString()).run();
   const row=await env.DB.prepare("SELECT COUNT(*) AS count FROM community_votes WHERE poll=? AND choice='Helpful'").bind(poll).first();
   return json({success:true,already:!result.meta.changes,count:Number(row?.count||0)});
  }
  if(p.action==='report'){
   if(!await visiblePost(env,p.id))return json({error:'Unknown post.'},404);
   if(!await allowWrite(env,request))return json({error:'Too many attempts. Try again tomorrow.'},429);
   const reporter=await fingerprint(env,request,'report:'+p.id);
   const result=await env.DB.prepare("INSERT OR IGNORE INTO community_reports(post_id,reporter,created_at) SELECT id,?,? FROM community_posts WHERE id=? AND status='approved'").bind(reporter,new Date().toISOString(),p.id).run();
   return json({success:!!result.meta.changes,message:'Report submitted or already recorded.'});
  }
  if(p.action!=='post')return json({error:'Unknown action.'},400);
  const mode=await modeFor(env,p.scope);
  if(!mode)return json({error:'Unknown discussion.'},400);
  const reader=mode==='confession'?null:await postingReader(env,request);
  if((reader?.id||null)!==(p.readerId??null))return json({error:'Your sign-in changed. Reload this page before posting.'},409);
  const nickname=reader?'@'+reader.username:cleanText(p.nickname??'',40),body=cleanText(p.body,1800,12);
  if(!reader&&nickname?.includes('@'))return json({error:'Sign in to use an @username.'},400);
  if(nickname===null||body===null)return json({error:'Use 12–1800 characters, a short nickname, and no links or contact information.'},400);
  if(typeof p.spoiler!=='boolean')return json({error:'Choose the spoiler setting.'},400);
  const overall=optionalRating(p.rating),spice=optionalRating(p.spice),emotion=optionalRating(p.emotion),appeal=optionalRating(p.appeal);
  if([overall,spice,emotion,appeal].some(x=>x===undefined))return json({error:'Ratings must be whole numbers from 1 to 5.'},400);
  if(mode!=='review'&&[overall,spice,emotion,appeal].some(x=>x!==null))return json({error:'Ratings are supported only on book pages.'},400);
  if(mode==='review'&&!overall&&[spice,emotion,appeal].some(x=>x!==null))return json({error:'Select an overall rating or leave all ratings blank for a discussion comment.'},400);
  const kind=mode==='review'?(overall?'review':'comment'):mode;
  const parent=typeof p.scope==='string'&&p.scope.startsWith('reply:')?await parentFor(env,p.scope):null;
  if(p.scope.startsWith('reply:')&&!parent)return json({error:'Original comment no longer available.'},400);
  if(!await allowWrite(env,request))return json({error:'Too many submissions. Try again tomorrow.'},429);
  const live=!!reader&&kind==='comment';
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO community_posts(id,scope,kind,nickname,body,spoiler,rating,spice,emotion,appeal,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)")
   .bind(id,p.scope,kind,nickname||'Anonymous reader',body,(p.spoiler||parent?.spoiler)?1:0,overall,spice,emotion,appeal,live?'approved':'pending',new Date().toISOString()).run();
  return json({success:true,live,id,message:live?'Published as '+nickname+'.':'Submitted for review. It is not public yet.'},201);
 }catch(error){console.error('Community request failed',error?.message);return json({enabled:false,error:'Community is temporarily unavailable.'},503);}
}
