import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const site=new URL('../after-the-last-page/',import.meta.url),script=readFileSync(new URL('blind-date.js',site),'utf8'),catalog=JSON.parse(readFileSync(new URL('../content/books.json',import.meta.url),'utf8'));
function setup(search=''){
 const nodes={},saved=new Set(),listeners={};
 const node=(tag='div')=>({tag,children:[],dataset:{},textContent:'',value:'',append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs;this.textContent=''},setAttribute(k,v){this[k]=v},focus(){this.focused=true}});
 const doc={getElementById(id){return nodes[id]??=node()},createElement:node,addEventListener(k,v){listeners[k]=v}};
 doc.getElementById('blind-genre').value='all';
 const context={document:doc,books:catalog,readingRoom:{hasBook:id=>saved.has(id),addBook:b=>saved.add(b.id)},window:{ATLPBrand:{enhance(){}}},location:{search,origin:'https://after-the-last-page.pages.dev'},URL,URLSearchParams,navigator:{},Date};vm.runInNewContext(script,context);
 return {nodes,saved,listeners};
}
test('mystery hides identity, reveals real catalog entry, and saves it',()=>{
 const {nodes,saved}=setup('?pick=one-dark-window');
 assert.equal(nodes['blind-card'].children[0].className,'blind-packet');
 assert.equal(nodes['blind-save'].hidden,true);
 assert.equal(nodes['blind-card'].children[1].children[1].textContent,'Your clues');
 nodes['blind-reveal'].onclick();
 assert.equal(nodes['blind-card'].children[1].children[1].textContent,'One Dark Window');
 assert.equal(nodes['blind-details'].href,'/books/one-dark-window.html');
 nodes['blind-save'].onclick();assert.ok(saved.has('one-dark-window'));assert.equal(nodes['blind-save'].disabled,true);
 nodes['blind-next'].onclick();assert.equal(nodes['blind-save'].hidden,true);
});
test('surprise excludes dark titles and supports dark-only selection without spoilers',()=>{
 const {nodes}=setup('?pick=<script>');
 nodes['blind-reveal'].onclick();
 const first=nodes['blind-details'].href;
 assert.doesNotMatch(first,/lights|daggermouth|butcher|gothikana|alchemised|blood-hercules|the-coven|zodiac|vow/);
 nodes['blind-genre'].value='dark';nodes['blind-genre'].onchange();assert.equal(nodes['blind-save'].hidden,true);
 nodes['blind-reveal'].onclick();assert.match(nodes['blind-details'].href,/lights|daggermouth|butcher|gothikana|alchemised|blood-hercules|the-coven|zodiac|vow/);
});
test('new static release entries have anchors and cover identifiers',()=>{
 const releases=JSON.parse(readFileSync(new URL('../content/releases.json',import.meta.url),'utf8'));
 const html=readFileSync(new URL('news.html',site),'utf8'),brand=readFileSync(new URL('brand.js',site),'utf8');
 for(const r of releases){assert.ok(html.includes('id="release-'+r.id+'"'));if(r.isbn){assert.ok(html.includes('data-cover-book="release-'+r.id+'"'));assert.ok(brand.includes(r.isbn));}}
});
