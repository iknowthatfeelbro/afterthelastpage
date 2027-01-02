import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {applyChanges} from '../after-the-last-page/functions/_shared/reader-state.js';
import {onRequest as moderate} from '../after-the-last-page/functions/api/moderate.js';
import {onRequest} from '../after-the-last-page/functions/api/account.js';
const origin='https://site.test';
const book=(id,title)=>({id:'book:'+id,type:'book',sourceId:id,title,author:'Test author',status:'Want to read'});
const room='atlp-room-v1';
function database(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
 const DB={prepare(sql){let params=[];const statement={bind(...p){params=p;return statement},first:async()=>sqlite.prepare(sql).get(...params),all:async()=>({results:sqlite.prepare(sql).all(...params)}),run:async()=>({meta:{changes:sqlite.prepare(sql).run(...params).changes}})};return statement;},async batch(statements){sqlite.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};return {sqlite,DB};
}
import {onRequest as community} from '../after-the-last-page/functions/api/community.js';
test('comments use the current session and guests require review',async()=>{
 const {DB,sqlite}=database(),env={DB,COMMUNITY_SALT:'a separate secret long enough for reader tests',MODERATION_KEY:'separate test moderation secret'};
 const send=async(body,cookie='')=>{
  const headers={Cookie:cookie,Origin:origin,'CF-Connecting-IP':'192.0.2.7','Content-Type':'application/json'};
  const r=await onRequest({request:new Request(origin+'/api/account',{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),env});
  return {status:r.status,body:await r.json(),cookie:r.headers.get('Set-Cookie')||''};
 };
 const credentials={username:'fiction_reader',password:'Test-fixture-long-example-37'};
 const created=await send({action:'signup',...credentials});
 assert.equal(created.status,201,created.body.error);
 sqlite.exec(readFileSync(new URL('../cloudflare/community-schema.sql',import.meta.url),'utf8'));
 const post=async(extra={},cookie=created.cookie)=>{
 const r=await community({env,request:new Request(origin+'/api/community',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.7'},body:JSON.stringify({action:'post',scope:'article:january-romantasy',body:'Which book would you choose?',nickname:'fake',spoiler:false,...extra})})});
 return {status:r.status,...await r.json()}};
 const member={readerId:created.body.account.id},one=await post(member);
 assert.equal(one.live,true,JSON.stringify(one));
 assert.equal(sqlite.prepare('SELECT nickname FROM community_posts WHERE id=?').get(one.id).nickname,'@fiction_reader');
 assert.equal((await post({...member,scope:'reply:'+one.id})).live,true);
 assert.equal((await post({...member,scope:'book:wing',rating:4})).live,false);
 assert.equal((await post({},'')).live,false);
 assert.equal((await post(member,'')).status,409);
 assert.equal((await post({nickname:'@fiction_reader'},'')).status,400);
});
