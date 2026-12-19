import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {onRequest as feed,renderFeed} from '../after-the-last-page/functions/feed.xml.js';
const site=new URL('../after-the-last-page/',import.meta.url);
test('RSS combines static and only visible published editorial entries',async()=>{
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('../cloudflare/editorial-schema.sql',import.meta.url),'utf8'));
 const db={prepare(sql){const s=sqlite.prepare(sql);return {bind(...p){return {all:async()=>({results:s.all(...p)})};}};}};
 const insert=sqlite.prepare('INSERT INTO editorial_entries(id,kind,status,title,author,summary,body,meta,publish_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
 const row=(id,kind,status,date,title)=>insert.run(id,kind,status,title,'test','A summary & <tag>','PRIVATE body',JSON.stringify({category:'Book news',releaseStatus:'Editorial opinion'}),date,date,date);
 row('editor-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','article','published','2020-01-01T00:00:00Z','Published & <story>');
 row('editor-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','article','draft','2020-01-01T00:00:00Z','PRIVATE DRAFT');
 row('editor-cccccccc-cccc-cccc-cccc-cccccccccccc','article','published','2099-01-01T00:00:00Z','PRIVATE FUTURE');
 row('editor-dddddddd-dddd-dddd-dddd-dddddddddddd','article','archived','2020-01-01T00:00:00Z','PRIVATE ARCHIVE');
 row('editor-eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee','book','published','2020-01-01T00:00:00Z','NOT AN ARTICLE');
 const response=await feed({request:new Request('https://example.test/feed.xml'),env:{DB:db}}),body=await response.text();
 assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/application\/rss\+xml/);assert.match(body,/After the Last Page live feed/);assert.match(body,/Published &amp; &lt;story&gt;/);assert.match(body,/\/journal\/stormside/);assert.doesNotMatch(body,/PRIVATE|NOT AN ARTICLE/);
 const head=await feed({request:new Request('https://example.test/feed.xml',{method:'HEAD'}),env:{DB:db}});assert.equal(await head.text(),'');
 assert.match(renderFeed(),/\/journal\/stormside/);sqlite.close();
});
test('page sharing uses production URL, keeps book filters and strips tracking',()=>{
 const document={readyState:'loading',querySelector(s){if(s.includes('canonical'))return {href:'https://after-the-last-page.pages.dev/books'};if(s.includes('genres'))return {dataset:{genre:'Romantasy'}};return null;},getElementById(id){return {trope:{value:'Enemies to lovers'},heat:{value:'4'},search:{value:'dragon'},shelf:{}}[id]||null;},addEventListener(){}};
 const ctx=vm.createContext({document,location:{pathname:'/books',search:'?utm_source=tracker&token=private',hash:''},window:{},URL,URLSearchParams});
 vm.runInContext(readFileSync(new URL('share-page.js',site),'utf8'),ctx);
 const u=new URL(ctx.window.atlpSharePage.shareURL('#shelf'));assert.equal(u.origin,'https://after-the-last-page.pages.dev');assert.equal(u.pathname,'/books');assert.equal(u.searchParams.get('genre'),'Romantasy');assert.equal(u.searchParams.get('trope'),'Enemies to lovers');assert.equal(u.searchParams.get('heat'),'4');assert.equal(u.searchParams.get('q'),'dragon');assert.equal(u.hash,'#shelf');assert.ok(!u.searchParams.has('token')&&!u.searchParams.has('utm_source'));
});
