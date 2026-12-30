import {createHash, scryptSync, timingSafeEqual} from 'node:crypto';
const expected='fc47d09c54aa3bc30fc7ac5dac478e26e2dc16b65ae958944ae4ca7916d40e21';
export async function onRequestGet({request}) {
 const supplied=new URL(request.url).searchParams.get('probe')||'';
 const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 if(supplied.length!==48||createHash('sha256').update(supplied).digest('hex')!==expected||Date.now()>Date.parse('2026-12-31T06:00:00Z'))return response({error:'Not found'},404);
 const salt=crypto.getRandomValues(new Uint8Array(16));
 try{const start=Date.now();const h=scryptSync('synthetic test only, not a reader password',salt,32,{N:32768,r:8,p:3,maxmem:67108864});return response({ok:h.length===32,algorithm:'scrypt',N:32768,r:8,p:3,elapsedMs:Date.now()-start});}
 catch(e){return response({ok:false,kind:e.name,message:String(e.message).slice(0,150)},503);}
}