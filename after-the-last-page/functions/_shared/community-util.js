const encoder=new TextEncoder();
export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const ready=env=>!!(env.DB&&typeof env.COMMUNITY_SALT==='string'&&env.COMMUNITY_SALT.length>=24&&typeof env.MODERATION_KEY==='string'&&env.MODERATION_KEY.length>=24);
export function sameOrigin(request){
 return request.headers.get('Origin')===new URL(request.url).origin;
}
export async function getBody(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('JSON required.');
 const length=Number(request.headers.get('Content-Length')||0);if(length>8192)throw Error('Submission is too long.');
 const raw=await request.text();if(raw.length>8192)throw Error('Submission is too long.');
 const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Invalid submission.');
 return parsed;
}
export async function fingerprint(env,request,purpose){
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const data=await crypto.subtle.sign('HMAC',key,encoder.encode(purpose+'|'+ip));
 return Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function allowWrite(env,request){
 const day=new Date().toISOString().slice(0,10),key=await fingerprint(env,request,'write:'+day);
 const row=await env.DB.prepare('INSERT INTO community_limits (key,day,used) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used<12 RETURNING used').bind(key,day).first();
 // Prune old date-scoped abuse-control records.
 const cutoff=new Date(Date.now()-7*86400000).toISOString().slice(0,10);
 await env.DB.prepare('DELETE FROM community_limits WHERE day<?').bind(cutoff).run();
 return !!row;
}
export async function adminOK(env,request){
 const auth=request.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer ')||auth.length>768)return false;
 const provided=auth.slice(7);
 const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
 const [a,b]=await Promise.all([digest(provided),digest(env.MODERATION_KEY)]);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
