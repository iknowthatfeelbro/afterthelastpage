import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../after-the-last-page/brand.js',import.meta.url),'utf8');
const site=readFileSync(new URL('../after-the-last-page/index.html',import.meta.url),'utf8');
const header=readFileSync(new URL('../after-the-last-page/_headers',import.meta.url),'utf8');
function simulate(){
 const requests=[],timers=new Map();let seq=0;
 const placeholder={hidden:false,setAttribute(_,v){this.hidden=v==='true';}};
 const classes=new Set(['radar-cover','cover-art']);
 const target={nodeType:1,isConnected:true,dataset:{coverBook:'wing',coverTitle:'Fourth Wing'},classList:{contains:x=>classes.has(x),add:x=>classes.add(x)},children:[],append(el){this.children.push(el);el.parent=this;},querySelector:s=>s==='.cover-placeholder'?placeholder:null,querySelectorAll:()=>[],matches:()=>true};
 const document={documentElement:{dataset:{}},body:{nodeType:1,matches:()=>false,querySelectorAll:()=>[target]},readyState:'complete',getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement(){
  const listeners={};return {naturalWidth:0,naturalHeight:0,addEventListener(type,fn){listeners[type]=fn;},fire(type){listeners[type]?.();},set src(value){this.url=value;requests.push(this);},remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}};
 }};
 const context={document,location:{pathname:'/',hash:''},window:{},localStorage:{getItem:()=>null},matchMedia:()=>({matches:false}),setTimeout(fn){const id=++seq;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);}};
 vm.runInNewContext(script,context);
 return {requests,timers,target,classes,placeholder};
}
test('homepage local cover loads and replaces the placeholder',()=>{
 const a=simulate();assert.match(a.requests[0].url,/wing\.webp/);
 assert.equal(a.placeholder.hidden,false);
 const img=a.requests[0];img.naturalWidth=180;img.naturalHeight=270;img.fire('load');
 assert.ok(a.classes.has('has-cover'));assert.equal(a.placeholder.hidden,true);assert.equal(a.timers.size,0);
});
test('an unavailable, undersized or stalled local cover falls back to publisher then Open Library',()=>{
 for(const mode of ['error','invalid','timeout']){
  const a=simulate();const first=a.requests[0];
  if(mode==='timeout')[...a.timers.values()][0]();else first.fire(mode==='error'?'error':'load');
  assert.equal(a.requests.length,2);assert.match(a.requests[1].url,/raincoastgroup/);a.requests[1].fire('error');assert.match(a.requests[2].url,/covers\.openlibrary\.org/);
  first.naturalWidth=180;first.naturalHeight=270;first.fire('load');assert.equal(a.classes.has('has-cover'),false,'stale first attempt must not win');
  const fallback=a.requests[2];fallback.naturalWidth=180;fallback.naturalHeight=270;fallback.fire('load');
  assert.ok(a.classes.has('has-cover'));assert.equal(a.timers.size,0);
 }
});
test('all sources unavailable keeps the book title card visible',()=>{
 const a=simulate();a.requests[0].fire('error');a.requests[1].fire('error');a.requests[2].fire('error');
 assert.equal(a.target.children.length,0);assert.equal(a.classes.has('has-cover'),false);assert.equal(a.placeholder.hidden,false);
});
test('all homepage picks have independent publisher sources allowed by CSP',()=>{
 const ids=[...site.matchAll(/data-cover-book="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,10);
 for(const id of ids)assert.match(script,new RegExp(`['"]?${id}['"]?:\\{url:`));
 for(const domain of ['img.raincoastgroup.com','images.penguinrandomhouse.com','res.cloudinary.com','d28hgpri8am2if.cloudfront.net','harlequin.com','covers.openlibrary.org'])assert.ok(header.includes('https://'+domain));
 assert.match(site,/brand\.js\?v=jan27/);
});

