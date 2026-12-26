import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const site=new URL('../after-the-last-page/',import.meta.url);
test('dedicated book browser expands shelf and preserves filtering, recommendations and quiz',()=>{
 const make=()=>({value:'',innerHTML:'',textContent:'',hidden:false,options:[],add(o){this.options.push(o)},addEventListener(){},setAttribute(){},focus(){},scrollIntoView(){},querySelector(){return make()},querySelectorAll(){return []}});
 const nodes={};const doc={getElementById:id=>nodes[id]??=make(),querySelectorAll:()=>[],addEventListener(){}};
 const ctx=vm.createContext({document:doc,Option:function(text,value){this.text=text;this.value=value;},location:{hash:'',search:'?trope=Enemies%20to%20lovers'},URLSearchParams,resultShare:{token:'',clear(){},controls:''},console,Math});
 vm.runInContext(readFileSync(new URL('books-data.js',site),'utf8'),ctx);vm.runInContext(readFileSync(new URL('site.js',site),'utf8'),ctx);
 assert.equal(nodes.trope.value,'Enemies to lovers');
 assert.ok(vm.runInContext('matches.length',ctx)>0);
 vm.runInContext('resetFilters()',ctx);assert.equal(vm.runInContext('matches.length',ctx),vm.runInContext('books.length',ctx));assert.ok(vm.runInContext('books.length',ctx)>=39);
 assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,6);
 vm.runInContext('visibleLimit+=6;drawBooks()',ctx);assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,12);
 vm.runInContext('ensureVisible("peculiar-stars")',ctx);assert.match(nodes.books.innerHTML,/book-peculiar-stars/);
 nodes.search.value='fourth wing';vm.runInContext('renderBooks()',ctx);assert.equal(vm.runInContext('matches.length',ctx),1);
 nodes.search.value='';vm.runInContext('resetFilters()',ctx);assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,6);
 for(const priority of ['balanced','tropes','genre','spice']){doc.getElementById('hangover-priority').value=priority;for(const id of vm.runInContext('books.map(x=>x.id)',ctx)){nodes['finished-book'].value=id;vm.runInContext('showHangover(false)',ctx);assert.equal((nodes['hangover-cards'].innerHTML.match(/class="card hangover-card"/g)||[]).length,3);}}
 vm.runInContext(readFileSync(new URL('featured-quiz.js',site),'utf8'),ctx);vm.runInContext('startQuiz()',ctx);assert.match(nodes['quiz-box'].innerHTML,/QUESTION 1/);
});

test('home and catalog have distinct DOM, links and scripts',()=>{const home=readFileSync(new URL('index.html',site),'utf8'),catalog=readFileSync(new URL('books.html',site),'utf8');assert.equal((home.match(/class="radar-book"/g)||[]).length,10);assert.match(home,/id="quiz-box"/);assert.match(home,/featured-quiz.js/);assert.doesNotMatch(home,/id="shelf"|id="hangover"|src="(?:\/)?site.js/);assert.match(catalog,/id="shelf"/);assert.match(catalog,/id="hangover"/);assert.match(catalog,/site.js/);assert.doesNotMatch(catalog,/id="quiz-box"/);assert.match(home,/href="\/books.html\?trope=/);});
