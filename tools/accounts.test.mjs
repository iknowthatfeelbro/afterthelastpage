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
test('account creation, secure cookie, separate device sign-in, item sync, recovery and permanent deletion against D1 schema',async()=>{
 const {sqlite,DB}=database(),env={DB,COMMUNITY_SALT:'a separate secret long enough for reader tests',MODERATION_KEY:'separate test moderation secret'};
 const send=async(body,cookie='',from=origin,ip='192.0.2.7')=>{
  const headers={Cookie:cookie,Origin:from,'CF-Connecting-IP':ip};if(body)headers['Content-Type']='application/json';
  const r=await onRequest({request:new Request(origin+'/api/account',{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),env});return {status:r.status,body:await r.json(),cookie:r.headers.get('Set-Cookie')||'',cache:r.headers.get('Cache-Control')};
 };
 const guest=await send();assert.equal(guest.body.account,null);
 const cross=await send({action:'signup',username:'testuser'},'','https://evil.test');assert.equal(cross.status,403);
 const created=await send({action:'signup',username:'TESTUSER'});assert.equal(created.status,201);assert.match(created.cookie,/^__Host-atlp-reader=[a-f0-9]{48}; Path=\/; Secure; HttpOnly; SameSite=Lax/);assert.match(created.cache,/no-store/);
 const {accessKey,recoveryKey,account}=created.body,cookie=created.cookie.split(';')[0];assert.notEqual(accessKey,recoveryKey);assert.equal(accessKey.length,48);assert.equal(recoveryKey.length,48);assert.equal(account.username,'testuser');
 assert.equal((await send({action:'signup',username:'testuser'})).status,409);
 const saved=sqlite.prepare('SELECT * FROM reader_accounts').get();assert.notEqual(saved.login_hash,accessKey);assert.notEqual(saved.recovery_hash,recoveryKey);assert.equal(saved.login_hash.length,64);assert.equal(saved.recovery_hash.length,64);assert.notEqual(sqlite.prepare('SELECT token_hash FROM reader_sessions').get().token_hash,cookie.split('=')[1]);
 assert.equal((await send({action:'login',username:'testuser',key:'0'.repeat(48)})).status,401);
 const login=await send({action:'login',username:'testuser',key:accessKey});assert.equal(login.status,200);assert.equal(login.body.accessKey,undefined);const other=login.cookie.split(';')[0];
 const patch=(changes,c=cookie,mergeOnly=false)=>send({action:'sync',owner:account.id,changes,mergeOnly},c);
 assert.equal((await patch([{key:room,put:[book('wing','Fourth Wing')],remove:[] }])).status,200);
 const [a,b]=await Promise.all([patch([{key:room,put:[book('court','ACOTAR')],remove:[]}]),patch([{key:room,put:[book('ice','Icebreaker')],remove:[]}],other)]);assert.equal(a.status,200);assert.equal(b.status,200);
 let got=await send(undefined,other);assert.equal(got.body.data[room].length,3);assert.equal(got.body.accessKey,undefined);
 await patch([{key:room,put:[{...book('wing','Fourth Wing'),status:'Read',finishedAt:'2026-12-19',loved:true}],remove:[]}],other);
 await patch([{key:room,put:[book('wing','Different old title')],remove:[]}],cookie,true);
 await patch([{key:'atlp-challenge-v1',put:[2,5],remove:[]},{key:'atlp-follows',put:[{id:'author:rebecca-yarros',type:'author',name:'Rebecca Yarros',href:'javascript:evil'}],remove:[]},{key:'atlp-match-v1',put:[{id:'wing',choice:'save'}],remove:[]},{key:'atlp-month-goal:2026-12',value:'12'},{key:'atlp-reader-nickname',value:'Reader'}]);
 got=await send(undefined,other);assert.equal(got.body.data[room].find(x=>x.sourceId==='wing').status,'Read');assert.equal(got.body.data['atlp-month-goal:2026-12'],'12');assert.match(got.body.data['atlp-follows'][0].href,/^\/author.html\?name=/);
 assert.equal((await patch([{key:'__proto__',value:'bad'}])).status,400);
 assert.equal((await send({action:'sync',owner:'wrong',changes:[{key:'atlp-reader-nickname',value:'No'}]},cookie)).status,409);
 assert.equal((await patch([{key:room,put:[],remove:['book:ice']}],other)).status,200);
 const secondary=await send({action:'signup',username:'otheruser'},'',
 origin,'192.0.2.8');assert.equal(secondary.status,201);assert.deepEqual(secondary.body.data,{});
 const statsRequest=auth=>moderate({request:new Request(origin+'/api/moderate?view=accounts',{headers:auth?{Authorization:'Bearer '+env.MODERATION_KEY}:{}}),env});
 assert.equal((await statsRequest(false)).status,401);const summary=await (await statsRequest(true)).json();assert.equal(summary.stats.total,2);assert.equal(summary.stats.new24h,2);assert.equal(summary.stats.activeAccounts,2);assert.equal(summary.stats.withSavedData,1);assert.doesNotMatch(JSON.stringify(summary),/testuser|otheruser|login_hash|recovery_hash|Fourth Wing/);
 const otherOwner=secondary.cookie.split(';')[0];assert.equal((await send({action:'sync',owner:account.id,changes:[{key:'atlp-reader-nickname',value:'No'}]},otherOwner)).status,409);
 const reset=await send({action:'recover',username:'testuser',key:recoveryKey});assert.equal(reset.status,200);assert.notEqual(reset.body.accessKey,accessKey);assert.equal(reset.body.data[room].length,2);
 assert.equal((await send(undefined,cookie)).body.account,null);assert.equal((await send(undefined,other)).body.account,null);assert.equal((await send({action:'recover',username:'testuser',key:recoveryKey})).status,401);
 assert.equal((await send({action:'login',username:'testuser',key:accessKey})).status,401);
 const newCookie=reset.cookie.split(';')[0];assert.equal((await send({action:'delete',owner:account.id,key:accessKey},newCookie)).status,401);
 assert.equal((await send({action:'delete',owner:account.id,key:reset.body.accessKey},newCookie)).status,200);
 assert.equal((await send(undefined,newCookie)).body.account,null);assert.equal(sqlite.prepare('SELECT count(*) n FROM reader_sessions WHERE account_id=?').get(account.id).n,0);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM reader_accounts').get().n,1);assert.equal((await send(undefined,otherOwner)).body.account.username,'otheruser');
 assert.equal((await send({action:'logout'},otherOwner)).status,200);assert.equal((await send(undefined,otherOwner)).body.account,null);
 sqlite.close();
});
test('normalization rejects dangerous metadata and preserves different concurrent entries',()=>{
 let s=applyChanges({},[{key:room,put:[book('wing','Fourth Wing')],remove:[]}]);s=applyChanges(s,[{key:room,put:[book('court','ACOTAR')],remove:[]}]);assert.equal(s[room].length,2);
 assert.throws(()=>applyChanges(s,[{key:room,put:[{...book('x','X'),id:'book:../../admin'}],remove:[]}]));
 assert.throws(()=>applyChanges(s,[{key:'atlp-month-goal:2026-99',value:'5'}]));
 assert.throws(()=>applyChanges(s,[{key:'atlp-follows',put:[{id:'author:a',type:'other',name:'a'}],remove:[]}]));
});
test('generated account and public pages load adapter first and never include analytics on credentials page',()=>{
 const read=p=>readFileSync(new URL('../after-the-last-page/'+p,import.meta.url),'utf8');
 const acc=read('account.html');assert.match(acc,/id="signup-form"/);assert.match(acc,/id="recover-form"/);assert.match(acc,/noindex/);assert.doesNotMatch(acc,/gtm\.js|googletagmanager/);
 for(const page of ['index.html','room.html','match.html','books/wing.html','news.html','authors/sarah-j-maas.html','account.html']){
  const s=read(page);assert.equal((s.match(/account-store\.js/g)||[]).length,1,page);assert.ok(s.indexOf('account-store.js')<s.indexOf('brand.js'),page);
 }
 assert.match(read('room.html'),/id="room-account"/);assert.match(read('moderate.html'),/value="accounts"/);assert.match(read('moderate.html'),/id="mod-refresh"/);assert.match(read('sw.js'),/room\|account\|entry/);
});


test('managed authentication is feature gated; verified identities link without replacing existing shelves',async()=>{
 const {sqlite,DB}=database(),env={DB,COMMUNITY_SALT:'a separate secret long enough for reader tests',FIREBASE_API_KEY:'fake-local-test-not-a-real-key'};
 const users=new Map(),tokens=new Map(),calls=[];let failRemoval=false;
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{
  assert.match(url,/^https:\/\/identitytoolkit\.googleapis\.com\/v1\/accounts:/);
  const op=new URL(url).pathname.split(':')[1],body=JSON.parse(opts.body);calls.push(op);
  const payload=(data,status=200)=>new Response(JSON.stringify(data),{status});
  const invalid=message=>payload({error:{message}},400);
  const token=profile=>{const idToken='token-'+profile.localId;tokens.set(idToken,profile);return {idToken,localId:profile.localId};};
  let profile=tokens.get(body.idToken);
  if(op==='signUp'){
   if(users.has(body.email))return invalid('EMAIL_EXISTS');
   const p={email:body.email,password:body.password,localId:'provider-'+users.size+'-'+crypto.randomUUID(),emailVerified:false};users.set(body.email,p);return payload(token(p));
  }
  if(op==='signInWithPassword'){
   profile=users.get(body.email);return profile&&profile.password===body.password?payload(token(profile)):invalid('INVALID_LOGIN_CREDENTIALS');
  }
  if(op==='update'){profile.displayName=body.displayName;return payload(token(profile));}
  if(op==='lookup')return payload({users:profile?[{localId:profile.localId,emailVerified:profile.emailVerified,displayName:profile.displayName}]:[]});
  if(op==='sendOobCode')return body.requestType==='PASSWORD_RESET'&&!users.has(body.email)?invalid('EMAIL_NOT_FOUND'):payload({});
  if(op==='delete'){if(failRemoval)return payload({error:{message:'UNAVAILABLE'}},503);users.delete(profile.email);tokens.delete(body.idToken);return payload({});}
  throw Error('Unexpected test provider operation '+op);
 };
 const send=async(body,cookie='',from=origin)=>{
  const headers={Cookie:cookie,Origin:from,'CF-Connecting-IP':'192.0.2.7'};if(body)headers['Content-Type']='application/json';
  const r=await onRequest({request:new Request(origin+'/api/account',{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),env});
  return {status:r.status,body:await r.json(),cookie:(r.headers.get('Set-Cookie')||'').split(';')[0]};
 };
 const password='a long test password only',email='test@example.invalid',other='other@example.invalid';
 const credential={email,password};
 try{
  assert.equal((await send()).body.managedAuth,false);
  assert.equal((await send({action:'managed-signup',username:'test',accepted:true,...credential})).status,503);
  assert.equal(calls.length,0);
  const legacy=await send({action:'signup',username:'testreader'});
  const owner=legacy.body.account.id,legacyCookie=legacy.cookie;
  await send({action:'sync',owner,changes:[{key:room,put:[book('wing','Fourth Wing')],remove:[]}]},legacyCookie);
  // Enable service with existing schema and data in place.
  env.READER_MANAGED_AUTH='enabled';
  assert.equal((await send()).body.managedAuth,true);
  assert.equal((await send({action:'signup',username:'another'})).status,409);
  assert.equal((await send({action:'managed-signup',username:'testreader',accepted:true,...credential},legacyCookie,'https://evil.test')).status,403);
  assert.equal((await send({action:'managed-signup',username:'testreader',accepted:false,...credential},legacyCookie)).status,400);
  const sign=await send({action:'managed-signup',username:'testreader',accepted:true,...credential},legacyCookie);
  assert.equal(sign.status,200);assert.equal(sign.body.account.id,owner);assert.match(sign.body.message,/verify|verification/i);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM reader_accounts').get().n,1);
  assert.equal((await send({action:'managed-login',...credential})).status,403);
  users.get(email).emailVerified=true;
  assert.equal((await send({action:'managed-link',owner,key:'0'.repeat(48),...credential},legacyCookie)).status,401);
  const linked=await send({action:'managed-link',owner,key:legacy.body.accessKey,...credential},legacyCookie);
  assert.equal(linked.status,200);assert.equal(linked.body.account.id,owner);assert.equal(linked.body.account.managed,true);
  const login=await send({action:'managed-login',...credential});assert.equal(login.status,200);assert.equal(login.body.account.id,owner);assert.equal(login.body.data[room][0].title,'Fourth Wing');
  assert.equal((await send({action:'login',username:'testreader',key:legacy.body.accessKey})).status,200);
  assert.equal((await send({action:'managed-reset',email:other})).status,200);
  assert.equal((await send({action:'managed-reset',email})).body.message,'If this email has an account, a password reset link will be sent.');
  const secondCredential={email:other,password};
  await send({action:'managed-signup',username:'testreader',accepted:true,...secondCredential});
  users.get(other).emailVerified=true;
  const second=await send({action:'managed-login',...secondCredential});
  assert.equal(second.status,200);assert.notEqual(second.body.account.id,owner);assert.notEqual(second.body.account.username,'testreader');assert.equal(second.body.account.hasLegacyKey,false);
  assert.deepEqual(second.body.data,{});
  assert.equal((await send({action:'managed-delete',owner:second.body.account.id,confirmed:true,...credential},second.cookie)).status,401);
  assert.equal((await send({action:'delete',owner,key:legacy.body.accessKey},legacyCookie)).status,400);
  const dbRows=JSON.stringify(sqlite.prepare('SELECT * FROM reader_accounts').all())+JSON.stringify(sqlite.prepare('SELECT * FROM reader_identities').all());
  assert.doesNotMatch(dbRows,/test@example|other@example|long test password|token-provider-/);
  failRemoval=true;
  const removed=await send({action:'managed-delete',owner:second.body.account.id,confirmed:true,...secondCredential},second.cookie);
  assert.equal(removed.status,200);assert.match(removed.body.message,/incomplete/);
  assert.equal((await send(undefined,second.cookie)).body.account,null);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM reader_accounts').get().n,1);
  failRemoval=false;
  const retry=await send({action:'managed-login',...secondCredential});assert.equal(retry.status,200);assert.equal(retry.body.account,null);assert.equal(users.has(other),false);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM reader_identity_deletions').get().n,1);
  const oldData=await send(undefined,login.cookie);assert.equal(oldData.body.account.id,owner);assert.equal(oldData.body.data[room].length,1);
 }finally{globalThis.fetch=originalFetch;sqlite.close();}
});
