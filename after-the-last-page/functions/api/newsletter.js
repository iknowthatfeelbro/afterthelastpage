import {json,sameOrigin,getBody} from '../_shared/community-util.js';
import {newsletterReady,ensureNewsletterSchema,normalizeEmail,newsletterLimit,saveInterest,withdrawInterest} from '../_shared/newsletter.js';
export async function onRequest({request,env}){
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(!sameOrigin(request))return json({error:'Same origin required.'},403);
 if(!newsletterReady(env))return json({error:'Newsletter requests are temporarily unavailable.'},503);
 let body;try{body=await getBody(request);}catch{return json({error:'Invalid request.'},400);}
 const action=body.action,email=normalizeEmail(body.email);
 if(!['subscribe','withdraw'].includes(action)||!email)return json({error:'Enter a valid email address.'},400);
 if(action==='subscribe'&&(body.consent!==true||!['page','account'].includes(body.source)))return json({error:'Please explicitly opt in to newsletter emails.'},400);
 if(body.website)return json({ok:true}); // Bot honeypot, no write.
 try{
  await ensureNewsletterSchema(env.DB);
  if(!await newsletterLimit(env,request,action))return json({error:'Too many requests. Please try again tomorrow.'},429);
  if(action==='subscribe')await saveInterest(env,email,body.source);else await withdrawInterest(env,email);
  return json({ok:true});
 }catch{console.error('Newsletter request failed');return json({error:'Unable to save your request. Please try again later.'},503);}
}