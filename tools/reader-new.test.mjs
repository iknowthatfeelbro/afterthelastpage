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
test('private reader preferences and per-quiz results survive sign in',async()=>{
 const {DB}=database(),env={DB,COMMUNITY_SALT:'a separate secret long enough for reader tests',MODERATION_KEY:'separate test moderation secret'};
 const send=async(body,cookie='')=>{
  const headers={Cookie:cookie,Origin:origin,'CF-Connecting-IP':'192.0.2.7','Content-Type':'application/json'};
  const r=await onRequest({request:new Request(origin+'/api/account',{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),env});
  return {status:r.status,body:await r.json(),cookie:r.headers.get('Set-Cookie')||''};
 };
 const credentials={username:'fiction_reader',password:'Test-fixture-long-example-37'};
 const created=await send({action:'signup',...credentials});
 assert.equal(created.status,201,created.body.error);
 const prefs={'atlp-year-goal-2027':'32','atlp-character':'Feyre','atlp-quiz-twin':'BookTok twin · Olive'};
 const s=await send({action:'sync',owner:created.body.account.id,changes:Object.entries(prefs).map(([key,value])=>({key,value}))},created.cookie);
 assert.equal(s.status,200,s.body.error);
 const login=await send({action:'login',...credentials});assert.deepEqual(login.body.data,prefs);
 assert.equal((await send()).body.account,null);
 assert.throws(()=>applyChanges({},[{key:'atlp-year-goal-2027',value:'0'}]));
 assert.throws(()=>applyChanges({},[{key:'atlp-quiz-test',value:'<img>'}]));
});
