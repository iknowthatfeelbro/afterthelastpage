import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const site=new URL('../after-the-last-page/',import.meta.url);
test('homepage shows six books, expands shelf, preserves quiz and recommendation access',()=>{
 const make=()=>({value:'',innerHTML:'',textContent:'',hidden:false,options:[],add(o){this.options.push(o)},addEventListener(){},setAttribute(){},focus(){},scrollIntoView(){},querySelector(){return make()},querySelectorAll(){return []}});
 const nodes={};const doc={getElementById:id=>nodes[id]??=make(),querySelectorAll:()=>[],addEventListener(){}};
 const ctx=vm.createContext({document:doc,Option:function(text,value){this.text=text;this.value=value;},location:{hash:''},resultShare:{token:'',clear(){},controls:''},console,Math});
 vm.runInContext(readFileSync(new URL('books-data.js',site),'utf8'),ctx);vm.runInContext(readFileSync(new URL('site.js',site),'utf8'),ctx);
 assert.equal(vm.runInContext('matches.length',ctx),28);
 assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,6);
 vm.runInContext('visibleLimit+=6;drawBooks()',ctx);assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,12);
 vm.runInContext('ensureVisible("peculiar-stars")',ctx);assert.match(nodes.books.innerHTML,/book-peculiar-stars/);
 nodes.search.value='fourth wing';vm.runInContext('renderBooks()',ctx);assert.equal(vm.runInContext('matches.length',ctx),1);
 nodes.search.value='';vm.runInContext('resetFilters()',ctx);assert.equal((nodes.books.innerHTML.match(/<article class="card"/g)||[]).length,6);
 for(const priority of ['balanced','tropes','genre','spice']){doc.getElementById('hangover-priority').value=priority;for(const id of vm.runInContext('books.map(x=>x.id)',ctx)){nodes['finished-book'].value=id;vm.runInContext('showHangover(false)',ctx);assert.equal((nodes['hangover-cards'].innerHTML.match(/class="card hangover-card"/g)||[]).length,3);}}
 vm.runInContext('startQuiz()',ctx);assert.match(nodes['quiz-box'].innerHTML,/QUESTION 1/);
});
