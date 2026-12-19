import {json} from '../_shared/community-util.js';
import {publicImage} from '../_shared/catalog-store.js';
export async function onRequest({request,env}){
 if(request.method!=='GET'||!env.DB)return json({error:'Not found.'},404);
 try{const row=await publicImage(env,new URL(request.url).searchParams.get('id'));if(!row)return json({error:'Not found.'},404);const str=atob(row.image_data),bytes=Uint8Array.from(str,c=>c.charCodeAt(0));return new Response(bytes,{headers:{'Content-Type':row.image_mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});}catch{return json({error:'Image unavailable.'},503);}
}
