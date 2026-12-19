const $ = (id) => document.getElementById(id);
const escBook=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pageFor=b=>b.managed?'/read/'+encodeURIComponent(b.id):'/books/'+encodeURIComponent(b.id)+'.html';
const coverFor=b=>b.managed&&b.image?'<div class="shelf-cover-frame"><img class="shelf-image" src="'+escBook(b.image)+'" alt="'+escBook(b.imageAlt)+'" loading="lazy"></div>':`<div class="shelf-cover-frame cover-art" data-cover-book="${escBook(b.id)}" data-cover-title="${escBook(b.title)}" data-cover-genre="${escBook(b.genre)}"><span class="cover-placeholder"><span>${escBook(b.genre)}</span><strong>${escBook(b.title)}</strong><small>${escBook(b.author)}</small></span></div>`;
const tropeSelect = $('trope');
const tropeOptions = [...new Set(books.flatMap(b => b.tags))].sort((a,b) => a.localeCompare(b));
tropeOptions.forEach(t => tropeSelect.add(new Option(t, t)));
let genre = 'All';
let matches = [], lastSpin, visibleLimit=6;
function renderBooks() {
  const query = $('search').value.toLowerCase().trim().replace(/[’‘]/g,"'");
  const spice = $('heat').value;
  const trope = tropeSelect.value;
  matches = books.filter(b => (genre === 'All' || genre === b.genre) && (!spice || (spice === "unrated" ? b.spice === null : Number(spice) === b.spice)) && (!trope || b.tags.includes(trope)) && [b.title,b.author,b.genre,...b.tags].join(' ').toLowerCase().replace(/[’‘]/g,"'").includes(query));
  visibleLimit=6;
  lastSpin = undefined;
  $('spin').disabled = !matches.length;
  $('roulette-pick').textContent = matches.length ? '' : 'No matching books. Try a different filter.';
  $('roulette-book').hidden = true;
  document.querySelectorAll('[data-trope]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.trope === trope)));
  drawBooks();
}
function drawBooks(){
  $('count').textContent='Showing '+Math.min(visibleLimit,matches.length)+' of '+matches.length+' books';
  const more=$('show-more-books');if(more){more.hidden=visibleLimit>=matches.length;more.textContent='Show more books ('+Math.max(0,matches.length-visibleLimit)+' remaining)';}
  $('books').innerHTML = matches.slice(0,visibleLimit).map(b => `
    <article class="card" id="book-${b.id}">
      ${coverFor(b)}
      <div class="card-body"><h3><a href="${pageFor(b)}">${escBook(b.title)}</a></h3><p class="author">${escBook(b.author)}</p><p class="spice">Spice: ${b.spice === null ? "Not yet rated" : b.spice + " / 5"}</p><p>${escBook(b.hook)}</p>
      <ul class="tags" aria-label="Tropes">${b.tags.map(t => `<li>${escBook(t)}</li>`).join('')}</ul>
      <details><summary>Before you read</summary><p class="notes">${escBook(b.notes)}</p><a href="${escBook(b.url)}">Publisher info ↗</a></details><div class="book-card-actions"><a class="pill primary" href="${pageFor(b)}">Book page ↗</a><button class="pill secondary" data-save-book="${b.id}" type="button">Save +</button></div><p data-save-feedback role="status" class="save-feedback"></p><button class="pill secondary similar-button" type="button" data-similar="${b.id}">Find similar reads ↗</button></div>
    </article>`).join('') || '<p>No matches. Try clearing a filter.</p>';
  if (typeof readingRoom !== 'undefined') readingRoom.refreshButtons();
}
function ensureVisible(id){const index=matches.findIndex(b=>b.id===id);if(index>=visibleLimit){visibleLimit=index+1;drawBooks();}return $('book-'+id);}
$('show-more-books')?.addEventListener('click',()=>{const first=matches[visibleLimit]?.id;visibleLimit+=6;drawBooks();const card=first&&ensureVisible(first);if(card){card.tabIndex=-1;card.focus({preventScroll:true});}});
function setGenre(next) {
  genre = next;
  document.querySelectorAll('#genres button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.genre === genre)));
  renderBooks();
}
$('genres').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setGenre(b.dataset.genre); });
$('quick-tropes').addEventListener('click', e => {
  const b = e.target.closest('[data-trope]');
  if (!b) return;
  tropeSelect.value = tropeSelect.value === b.dataset.trope ? '' : b.dataset.trope;
  renderBooks();
});
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-home-trope]');if(!a)return;
 e.preventDefault();resetFilters();tropeSelect.value=a.dataset.homeTrope;renderBooks();
 const title=$('shelf-title');title.focus({preventScroll:true});$('shelf').scrollIntoView({block:'start'});
});
tropeSelect.addEventListener('change',renderBooks);
$('clear').addEventListener('click', resetFilters);
$('search').addEventListener('input',renderBooks);
$('heat').addEventListener('change',renderBooks);
function resetFilters() {
  $('search').value=''; $('heat').value=''; tropeSelect.value=''; setGenre('All');
}
$('spin').addEventListener('click', () => {
  if (!matches.length) return;
  const pool = matches.length > 1 ? matches.filter(b => b !== lastSpin) : matches;
  lastSpin = pool[Math.floor(Math.random() * pool.length)];
  $('roulette-pick').textContent = `${lastSpin.title} by ${lastSpin.author}`;
  $('roulette-book').href = `#book-${lastSpin.id}`;
  $('roulette-book').hidden = false;
});
$('roulette-book').addEventListener('click', () => {
  if (!lastSpin) return;
  const card = ensureVisible(lastSpin.id);if(!card)return;
  card.tabIndex = -1;
  card.focus({preventScroll:true});
});
renderBooks();
if(location.hash.startsWith('#book-'))ensureVisible(location.hash.slice(6));

// Book Hangover: transparent matches based on the existing editorial shelf.
// It runs locally; no account, external requests, or user data collection.
const finishedBook = $('finished-book');
[...books].sort((a,b) => a.title.localeCompare(b.title)).forEach(b =>
  finishedBook.add(new Option(`${b.title} — ${b.author}`, b.id)));
function scoreRead(source, candidate, priority) {
  const common = source.tags.filter(t => candidate.tags.includes(t));
  const sameGenre = source.genre === candidate.genre;
  const knownSpice = source.spice !== null && candidate.spice !== null;
  const spiceDiff = knownSpice ? Math.abs(source.spice - candidate.spice) : 99;
  const weights = {balanced:[6,5,2], tropes:[12,3,1], genre:[4,25,1], spice:[4,4,22]}[priority];
  const score = common.length * weights[0] + Number(sameGenre) * weights[1] + (knownSpice ? 4 - spiceDiff : 0) * weights[2];
  return {book:candidate, common, sameGenre, spiceDiff, score};
}
function showHangover(focusResult = true) {
  const source = books.find(b => b.id === finishedBook.value);
  if (!source) return;
  const priority = $('hangover-priority').value;
  const ranked = books.filter(b => b.id !== source.id)
    .map(b => scoreRead(source,b,priority))
    .sort((a,b) => b.score-a.score || b.common.length-a.common.length || a.spiceDiff-b.spiceDiff || a.book.title.localeCompare(b.book.title))
    .slice(0,3);
  $('hangover-heading').textContent = `After ${source.title}, try…`;
  $('hangover-status').textContent = source.spice===null?'Three picks from our shelf. This book has no editorial spice rating, so spice comparisons are unavailable.':'Three picks from our shelf, ranked by your preference.';
  $('hangover-cards').innerHTML = ranked.map(({book:b,common,sameGenre,spiceDiff}) => {
    const reasons = [...(common.length ? [`Shared tropes: ${common.join(', ')}`] : []), ...(sameGenre ? [`Same genre: ${b.genre}`] : []), ...(spiceDiff === 0 ? ['Same spice rating'] : spiceDiff === 1 ? ['Spice rating is one level apart'] : [])];
    return `<article class="card hangover-card">${coverFor(b)}<div class="card-body"><h3><a href="${pageFor(b)}">${escBook(b.title)}</a></h3><p class="author">${escBook(b.author)}</p><p class="spice">Spice: ${b.spice === null ? "Not yet rated" : b.spice + " / 5"}</p><p>${escBook(b.hook)}</p><ul class="match-reasons" aria-label="Why this pick">${(reasons.length ? reasons : ['A different direction from our shelf']).map(r=>`<li>${escBook(r)}</li>`).join('')}</ul><a class="pill secondary" href="#book-${b.id}" data-hangover-read="${b.id}">Show on shelf ↓</a><a href="${pageFor(b)}">Open book page ↗</a></div></article>`;
  }).join('');
  $('hangover-results').hidden = false;
  if (focusResult) $('hangover-heading').focus();
}
$('hangover-form').addEventListener('submit', e => { e.preventDefault(); showHangover(); });
$('books').addEventListener('click', e => {
  const button = e.target.closest('[data-similar]');
  if (!button) return;
  finishedBook.value = button.dataset.similar;
  showHangover(false);
  $('hangover-title').focus({preventScroll:true});
  $('hangover').scrollIntoView({block:'start'});
});
$('hangover-cards').addEventListener('click', e => {
  const link = e.target.closest('[data-hangover-read]');
  if (!link) return;
  e.preventDefault();
  resetFilters();
  const card = ensureVisible(link.dataset.hangoverRead);if(!card)return;
  card.querySelector('details').open = true;
  card.tabIndex = -1;
  card.focus({preventScroll:true});
  card.scrollIntoView({block:'start'});
});

const people = {
  violet: {name:'Violet Sorrengail', book:'wing', bio:'You notice things other people miss. When somebody mistakes that for weakness, that’s usually the moment you win.'},
  feyre: {name:'Feyre Archeron', book:'court', bio:'You stick up for your people, even when the smarter move would be to walk away. And you’re allowed to want something for yourself, too.'},
  oraya: {name:'Oraya', book:'serpent', bio:'You trust slowly and read a room fast. You’d rather pick one reliable ally than spend a minute charming the whole court.'},
  olive: {name:'Olive Smith', book:'hypothesis', bio:'Your plan has a backup plan, until feelings turn up as an uncontrolled variable. You’re usually funnier than you think.'}
};
const questions = [
  ['You’ve just walked into the wrong party. Now what?', [['Find the nearest exit and clock who’s blocking it.','oraya'],['Stick around. Someone looks more out of place than you do.','feyre'],['Act like you meant to be there and take inventory.','violet'],['Leave, then text the friend who gave you the wrong address.','olive']]],
  ['Pick a love interest’s best quality.', [['They take your work seriously.','olive'],['They’ll tell you the truth when it costs them.','oraya'],['They trust you to make your own choices.','violet'],['They make room for the life you want.','feyre']]],
  ['The group plan falls apart. What are you doing?', [['Getting everyone out first. You can argue later.','feyre'],['Working out which tiny detail changes everything.','violet'],['Finding the one person who can still help.','oraya'],['Opening the notes app. You have a contingency.','olive']]],
  ['What would you hate to lose?', [['The freedom to go where I want.','oraya'],['The people I promised to look after.','feyre'],['The thing I’ve spent years learning to do.','olive'],['The right to prove what I can do.','violet']]],
  ['Pick a quiet afternoon.', [['Sketchbook, no plans.','feyre'],['A library corner nobody else knows about.','violet'],['Coffee and a task I can actually finish.','olive'],['Somewhere high up with a view of every entrance.','oraya']]],
  ['Someone underestimates you. What do you do?', [['Let the data do the talking.','olive'],['Remember. It might be useful later.','oraya'],['Work around them instead of waiting for permission.','violet'],['Prove it to yourself. Their opinion can wait.','feyre']]]
];
let step, scores, lastPick;
const quiz = $('quiz-box');
function startQuiz() { resultShare.clear(); step=0; scores={violet:0,feyre:0,oraya:0,olive:0}; lastPick={}; showQuestion(); }
function focusQuiz() { $('quiz-heading').focus({preventScroll:true}); }
function showQuestion() {
  const [question, answers] = questions[step];
  quiz.innerHTML = `<p class="kicker">QUESTION ${step+1} / ${questions.length}</p><h3 tabindex="-1" id="quiz-heading">${question}</h3><div class="choices">${answers.map(([label,key]) => `<button type="button" data-pick="${key}">${label}</button>`).join('')}</div>`;
  focusQuiz();
}
let twin;
function showResult(winner = Object.keys(scores).sort((a,b) => scores[b]-scores[a] || (lastPick[b] ?? -1)-(lastPick[a] ?? -1))[0]) {
  twin = winner;
  const p = people[winner];
  const book = books.find(b => b.id === p.book);
  quiz.innerHTML = `<p class="kicker">BOOKTOK TWIN RESULT</p><h3 tabindex="-1" id="quiz-heading">${p.name}</h3><p>${p.bio}</p><p>Meet her in <i>${book.title}</i>.</p><div class="result-actions"><a class="pill primary" href="/books/${book.id}.html">See her book</a><button class="pill secondary" id="retry" type="button">Take the quiz</button></div>${resultShare.controls}`;
  focusQuiz();
}
quiz.addEventListener('click',e => {
  const b=e.target.closest('button, a');
  if (!b) return;
  if (b.id==='start' || b.id==='retry') return startQuiz();
  if (b.hasAttribute('data-share')) return resultShare.copy(b, `twin-${twin}`, 'quiz');
  if (b.hasAttribute('data-download')) {
    const p = people[twin], book = books.find(b => b.id === p.book);
    return resultShare.download(b, {label:'My BookTok twin', name:p.name, description:`${p.bio} Meet her in ${book.title}.`});
  }
  if (b.dataset.book) {
    resetFilters();
    const card=ensureVisible(b.dataset.book);if(!card)return;card.querySelector('details').open=true;
    card.tabIndex=-1; card.focus({preventScroll:true});
    return;
  }
  const key=b.dataset.pick;
  if (!key) return;
  scores[key]++; lastPick[key]=step; step++;
  if (step===questions.length) showResult(); else showQuestion();
});
const sharedTwin = /^twin-(violet|feyre|oraya|olive)$/.exec(resultShare.token);
if (sharedTwin) showResult(sharedTwin[1]);

document.addEventListener('atlp-catalog',()=>{const existing=new Set([...tropeSelect.options].map(o=>o.value));for(const t of [...new Set(books.flatMap(b=>b.tags))].sort())if(!existing.has(t))tropeSelect.add(new Option(t,t));const seen=new Set([...finishedBook.options].map(o=>o.value));for(const b of books)if(!seen.has(b.id))finishedBook.add(new Option(b.title+' — '+b.author,b.id));const genres=document.getElementById('genres');const set=new Set([...genres.querySelectorAll('button')].map(x=>x.dataset.genre));for(const g of new Set(books.map(b=>b.genre)))if(!set.has(g)){const btn=document.createElement('button');btn.type='button';btn.dataset.genre=g;btn.textContent=g;btn.setAttribute('aria-pressed','false');genres.append(btn);}const oldLimit=visibleLimit;renderBooks();visibleLimit=Math.max(oldLimit,visibleLimit);drawBooks();if(location.hash.startsWith('#book-'))ensureVisible(location.hash.slice(6));});
