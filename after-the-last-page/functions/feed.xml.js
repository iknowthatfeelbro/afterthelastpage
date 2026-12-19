import {publicList} from './_shared/catalog-store.js';
import {staticArticles} from './_shared/feed-data.js';
const BASE='https://after-the-last-page.pages.dev';
const esc=v=>String(v??'').replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function renderFeed(entries=[]){
 const list=[...staticArticles,...entries.filter(x=>x.kind==='article').map(x=>({title:x.title,summary:x.summary,category:x.category,status:x.releaseStatus,date:x.publishAt,path:'/read/'+encodeURIComponent(x.id)}))]
  .filter(a=>Number.isFinite(Date.parse(a.date))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,50);
 const items=list.map(a=>{const url=BASE+a.path,desc=[a.category,a.status].filter(Boolean).join(' · ');return '<item><title>'+esc(a.title)+'</title><link>'+esc(url)+'</link><guid isPermaLink="true">'+esc(url)+'</guid><description>'+esc((desc?desc+': ':'')+a.summary)+'</description><category>'+esc(a.category)+'</category><pubDate>'+new Date(a.date).toUTCString()+'</pubDate></item>';}).join('\n');
 return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>After the Last Page — Book news</title><link>'+BASE+'/editorial</link><description>Romance and romantasy news, release updates, editorial and sourced rumor coverage.</description><language>en-US</language><atom:link href="'+BASE+'/feed.xml" rel="self" type="application/rss+xml"/><generator>After the Last Page live feed</generator>\n'+items+'</channel></rss>\n';
}
export async function onRequest({request,env}){
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 try{const rows=env.DB?await publicList(env):[];return new Response(request.method==='HEAD'?null:renderFeed(rows),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'no-cache, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});}
 catch{return new Response('Feed temporarily unavailable',{status:503,headers:{'Retry-After':'300'}});}
}
