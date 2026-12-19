const books = [
  { id:'wing', title:'Fourth Wing', author:'Rebecca Yarros', genre:'Romantasy', spice:3, art:'♜', color:'#764b33', tags:['Dragons','Rivals to lovers','Deadly academy'], hook:'Violet Sorrengail was supposed to be a scribe. Instead, she has to earn a place among dragon riders who can kill her before graduation.', notes:'Series opener: The Empyrean. Try it if you want a war college, dragon bonds, and high-stakes action alongside the romance. Expect fantasy violence and death.', url:'https://www.entangledpublishing.com/books/fourth-wing' },
  { id:'court', title:'A Court of Thorns and Roses', author:'Sarah J. Maas', genre:'Romantasy', spice:3, art:'❧', color:'#72433e', tags:['Fae courts','Beauty and the Beast','Slow burn'], hook:'After killing a wolf, human huntress Feyre Archeron is taken to the faerie realm of Prythian to pay for it.', notes:'First in the ACOTAR series. The first book leans into a fairy-tale setup and a slow reveal. Expect captivity and fantasy violence.', url:'https://www.bloomsbury.com/us/discover/sarah-j-maas/a-court-of-thorns-and-roses/' },
  { id:'serpent', title:'The Serpent & the Wings of Night', author:'Carissa Broadbent', genre:'Romantasy', spice:3, art:'☾', color:'#3e406e', tags:['Vampire trials','Uneasy alliance','Slow burn'], hook:'Oraya, the human daughter of a vampire king, enters a deadly tournament and makes a risky alliance to survive it.', notes:'First in The Crowns of Nyaxia. A good fit if you want a survival tournament with vampire politics. Expect blood and fantasy violence.', url:'https://us.macmillan.com/books/9781250343178/theserpentthewingsofnight/' },
  { id:'hypothesis', title:'The Love Hypothesis', author:'Ali Hazelwood', genre:'Contemporary', spice:3, art:'⚗', color:'#854064', tags:['Fake dating','STEM romance','Grumpy/sunshine'], hook:'PhD student Olive Smith needs to sell the idea that she’s dating someone. Unfortunately, the professor she ropes into it has a reputation for being terrifying.', notes:'A campus rom-com with a slow buildup. Expect workplace power dynamics and harassment themes.', url:'https://www.penguinrandomhouse.com/books/840944/the-love-hypothesis-by-ali-hazelwood/' },
  { id:'ice', title:'Icebreaker', author:'Hannah Grace', genre:'Sports romance', spice:4, art:'✧', color:'#3c5977', tags:['Hockey romance','Figure skating','Forced proximity'], hook:'Competitive figure skater Anastasia Allen and hockey captain Nate Hawkins have to share a rink. Neither planned for the other to become a distraction.', notes:'First in Maple Hills. Pick it for campus sports and shared-rink friction. Expect disordered eating themes.', url:'https://www.simonandschuster.com/books/Icebreaker/Hannah-Grace/The-Maple-Hills-Series/9781668026038' },
  { id:'lights', title:'Lights Out', author:'Navessa Allen', genre:'Dark romance', spice:5, art:'◈', color:'#604177', tags:['Masked lead','Dark comedy','Obsession'], hook:'Trauma nurse Aly spends her downtime watching masked thirst traps. An impulsive message puts one particular masked stranger on her doorstep.', notes:'First in Into Darkness. Adult dark romance with dark humor; check the book’s content warnings for stalking, violence, and other intense material.', url:'https://www.penguinrandomhouse.com/books/814720/lights-out-by-navessa-allen/' },
  { id:'daggermouth', title:'Daggermouth', author:'H. M. Wolfe', genre:'Dark romance', spice:4, art:'†', color:'#763b49', tags:['Enemies to lovers','Marriage of convenience','Forced proximity','Dystopian romance'], hook:'Shadera botches an assassination and ends up married to her target: the president’s son. In a city that watches everyone, neither can afford to trust the other.', notes:'The Heart Duology, book 1. Expect political repression, coercion and violence. The publisher’s blurb goes further into the plot.', url:'https://www.simonandschuster.com/books/Daggermouth/H-M-Wolfe/The-Heart-Duology/9798347122363' },
  { id:'quicksilver', title:'Quicksilver', author:'Callie Hart', genre:'Romantasy', spice:4, art:'✷', color:'#385067', tags:['Enemies to lovers','Fae courts','Uneasy alliance'], hook:'Thief Saeris Fane crosses into a frozen Fae realm and strikes a bargain with Kingfisher, a warrior who needs her power for a war she never meant to join.', notes:'Fae & Alchemy, book 1. Expect fantasy violence. Start here before Brimstone.', url:'https://www.hachettebookgroup.com/titles/callie-hart/quicksilver/9781538774212/' },
  { id:'heated', title:'Heated Rivalry', author:'Rachel Reid', genre:'Sports romance', spice:5, art:'✧', color:'#425e78', tags:['Rivals to lovers','Hockey romance','Forbidden romance','M/M romance'], hook:'Hockey stars Shane Hollander and Ilya Rozanov sell the world on their rivalry. Keeping their off-ice relationship a secret gets harder every season.', notes:'Game Changers, book 2. Shane and Ilya headline this one; their story continues in The Long Game. Expect closeting and homophobia themes.', url:'https://www.harlequin.com/products/heated-rivalry' },
  { id:'vow', title:'A Vow in Vengeance', author:'Jaclyn Rodriguez', genre:'Romantasy', spice:3, art:'✦', color:'#553e75', tags:['Magic academy','Forced proximity','Uneasy alliance','Slow burn'], hook:'Rune sets out to avenge her family and winds up at a tarot-based academy, where a winged prince shares the rare power she’s learning to wield.', notes:'Immortal Desires, book 1. Pick it for tarot magic and court politics. Expect family loss and fantasy violence.', url:'https://www.penguinrandomhouse.com/books/808031/a-vow-in-vengeance-by-jaclyn-rodriguez/' },
  { id:'shield', title:'Shield of Sparrows', author:'Devney Perry', genre:'Romantasy', spice:3, art:'♜', color:'#735638', tags:['Arranged marriage','Forced proximity','Slow burn','Monsters'], hook:'Princess Odessa is sent into a political marriage and across a monster-filled kingdom, with orders from home she’s no longer sure she should follow.', notes:'Shield of Sparrows, book 1. Pick it for a slow burn amid court secrets and monster attacks. Expect fantasy violence and political coercion.', url:'https://entangledpublishing.com/books/shield-of-sparrows' },
  { id:'throne', title:'Throne of Secrets', author:'Kerri Maniscalco', genre:'Romantasy', spice:3, art:'♛', color:'#834c36', tags:['Enemies to lovers','Rivals to lovers','Cinderella retelling','Forced proximity'], hook:'A prince needs to stop a deadly threat; a reporter wants to expose him. Gabriel and Adriana have to work together before another disaster gives her a headline.', notes:'Prince of Sin, book 2, an interconnected standalone. Expect fantasy violence and loss of autonomy.', url:'https://www.hachettebookgroup.com/titles/kerri-maniscalco/throne-of-secrets/9780316600408/' },
  { id:'zodiac', title:'Zodiac Academy: The Awakening', author:'Caroline Peckham & Susanne Valenti', genre:'Romantasy', spice:3, art:'☉', color:'#4d4b79', tags:['Magic academy','Fae courts','Bully romance'], hook:'Twins Tory and Darcy discover they’re heirs to a Fae throne. The students who expected to rule aren’t about to welcome them to school.', notes:'Zodiac Academy, book 1. This score is for the opener, not the whole series. Expect bullying and fantasy violence.', url:'https://www.simonandschuster.com/books/Zodiac-Academy-1-The-Awakening/Caroline-Peckham/Zodiac-Academy/9781916926257' },
  { id:'veins', title:'In the Veins of the Drowning', author:'Kalie Cassidy', genre:'Romantasy', spice:3, art:'☾', color:'#316069', tags:['Sirens','Gothic fantasy','Uneasy alliance','Slow burn'], hook:'Imogen has spent her life hiding that she’s a siren. When a neighboring king offers an escape, accepting it ties her future to someone she barely knows.', notes:'The Siren Mage, book 1. Expect family abuse and fantasy violence. Good for readers who want an eerie coastal setting.', url:'https://www.hachettebookgroup.com/titles/kalie-cassidy/in-the-veins-of-the-drowning/9780316587600/?lens=little-brown' },
  { id:'spanish', title:'The Spanish Love Deception', author:'Elena Armas', genre:'Contemporary', spice:3, art:'✿', color:'#93465b', tags:['Enemies to lovers','Fake dating','Workplace romance','Slow burn'], hook:'Catalina needs a plus-one who can pass as her boyfriend at a family wedding in Spain. Aaron, her least favorite coworker, is the one who volunteers.', notes:'Spanish Love Deception, book 1. Pick it for a long buildup, prickly office banter and the pressure of selling the lie to family.', url:'https://www.simonandschuster.co.uk/books/The-Spanish-Love-Deception/Elena-Armas/9781398515628' },
  { id:'hate', title:'Twisted Hate', author:'Ana Huang', genre:'Contemporary', spice:5, art:'♥', color:'#894459', tags:['Enemies to lovers','Friends with benefits','Best friend’s brother'], hook:'Medical resident Josh Chen and aspiring lawyer Jules Ambrose can barely stand each other. They make a no-strings arrangement anyway.', notes:'Twisted, book 3, an interconnected standalone. Expect blackmail and past abuse themes; check the author’s warnings if those are a concern.', url:'https://www.sourcebooks.com/9781728274881-twisted-hate-tp' },
  { id:'hating', title:'The Hating Game', author:'Sally Thorne', genre:'Contemporary', spice:3, art:'✎', color:'#8f495e', tags:['Enemies to lovers','Rivals to lovers','Workplace romance','Slow burn'], hook:'Lucy Hutton and Joshua Templeman have turned sharing an office into a daily grudge match. Then only one of them can win a promotion.', notes:'Standalone. The feud is professional, not deadly. Pick it for office banter and a slow build.', url:'https://www.harpercollins.com/products/the-hating-game-sally-thorne' },
  { id:'charlie', title:'The Charlie Method', author:'Elle Kennedy', genre:'Sports romance', spice:4, art:'✧', color:'#455980', tags:['Hockey romance','College romance','Poly romance'], hook:'STEM student Charlotte keeps her rule-following life separate from her dating-app alter ego, until two college hockey players make that harder to pull off.', notes:'Campus Diaries, book 3, an interconnected standalone. Expect discussion of grief, parental loss and abuse.', url:'https://www.sourcebooks.com/9781464219351-the-charlie-method-tp.html' },
  { id:'butcher', title:'Butcher & Blackbird', author:'Brynne Weaver', genre:'Dark romance', spice:4, art:'♠', color:'#633955', tags:['Rivals to lovers','Friends to lovers','Dark comedy'], hook:'Two killers who target other killers turn a chance meeting into an annual competition. It gets harder to pretend the game is the only reason to meet.', notes:'Ruinous Love, book 1. The author calls it friends to lovers; the rivalry is part of the game. Check the warnings for graphic violence, gore and accidental cannibalism.', url:'https://www.penguinrandomhouse.com/books/814708/butcher-and-blackbird-by-brynne-weaver/' },
  { id:'caught', title:'Caught Up', author:'Navessa Allen', genre:'Dark romance', spice:5, art:'◈', color:'#65384f', tags:['Second chance','Forbidden romance','Dark comedy'], hook:'Junior and Lauren reconnect years after their teenage relationship ended. Going back to each other means reckoning with the family ties that got in their way the first time.', notes:'Into Darkness, book 2, an interconnected standalone. Expect organized crime and violence; consult the book’s content warnings.', url:'https://www.penguinrandomhouse.com/books/863274/caught-up-collectors-edition-by-navessa-allen/' }
];
const $ = (id) => document.getElementById(id);
const tropeSelect = $('trope');
const tropeOptions = [...new Set(books.flatMap(b => b.tags))].sort((a,b) => a.localeCompare(b));
tropeOptions.forEach(t => tropeSelect.add(new Option(t, t)));
let genre = 'All';
let matches = [], lastSpin;
function renderBooks() {
  const query = $('search').value.toLowerCase().trim().replace(/[’‘]/g,"'");
  const spice = $('heat').value;
  const trope = tropeSelect.value;
  matches = books.filter(b => (genre === 'All' || genre === b.genre) && (!spice || Number(spice) === b.spice) && (!trope || b.tags.includes(trope)) && [b.title,b.author,b.genre,...b.tags].join(' ').toLowerCase().replace(/[’‘]/g,"'").includes(query));
  lastSpin = undefined;
  $('spin').disabled = !matches.length;
  $('roulette-pick').textContent = matches.length ? '' : 'No matching books. Try a different filter.';
  $('roulette-book').hidden = true;
  document.querySelectorAll('[data-trope]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.trope === trope)));
  $('count').textContent = matches.length === 1 ? '1 READ' : `${matches.length} READS`;
  $('books').innerHTML = matches.map(b => `
    <article class="card" id="book-${b.id}">
      <div class="cover" style="--cover:${b.color}"><span>${b.genre.toUpperCase()}</span><b aria-hidden="true">${b.art}</b></div>
      <div class="card-body"><h3>${b.title}</h3><p class="author">${b.author}</p><p class="spice">Spice: ${b.spice} / 5</p><p>${b.hook}</p>
      <ul class="tags" aria-label="Tropes">${b.tags.map(t => `<li>${t}</li>`).join('')}</ul>
      <details><summary>Before you read</summary><p class="notes">${b.notes}</p><a href="${b.url}">Publisher info ↗</a></details><button class="pill secondary similar-button" type="button" data-similar="${b.id}">Find similar reads ↗</button></div>
    </article>`).join('') || '<p>No matches. Try clearing a filter.</p>';
}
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
  const card = $(`book-${lastSpin.id}`);
  card.tabIndex = -1;
  card.focus({preventScroll:true});
});
renderBooks();

// Book Hangover: transparent matches based on the existing editorial shelf.
// It runs locally; no account, external requests, or user data collection.
const finishedBook = $('finished-book');
[...books].sort((a,b) => a.title.localeCompare(b.title)).forEach(b =>
  finishedBook.add(new Option(`${b.title} — ${b.author}`, b.id)));
function scoreRead(source, candidate, priority) {
  const common = source.tags.filter(t => candidate.tags.includes(t));
  const sameGenre = source.genre === candidate.genre;
  const spiceDiff = Math.abs(source.spice - candidate.spice);
  const weights = {balanced:[6,5,2], tropes:[12,3,1], genre:[4,25,1], spice:[4,4,22]}[priority];
  const score = common.length * weights[0] + Number(sameGenre) * weights[1] + (2 - spiceDiff) * weights[2];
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
  $('hangover-status').textContent = 'Three picks from our shelf, ranked by your preference.';
  $('hangover-cards').innerHTML = ranked.map(({book:b,common,sameGenre,spiceDiff}) => {
    const reasons = [...(common.length ? [`Shared tropes: ${common.join(', ')}`] : []), ...(sameGenre ? [`Same genre: ${b.genre}`] : []), ...(spiceDiff === 0 ? ['Same spice rating'] : spiceDiff === 1 ? ['Spice rating is one level apart'] : [])];
    return `<article class="card hangover-card"><div class="cover" style="--cover:${b.color}"><span>${b.genre.toUpperCase()}</span><b aria-hidden="true">${b.art}</b></div><div class="card-body"><h3>${b.title}</h3><p class="author">${b.author}</p><p class="spice">Spice: ${b.spice} / 5</p><p>${b.hook}</p><ul class="match-reasons" aria-label="Why this pick">${(reasons.length ? reasons : ['A different direction from our shelf']).map(r=>`<li>${r}</li>`).join('')}</ul><a class="pill secondary" href="#book-${b.id}" data-hangover-read="${b.id}">See book details ↓</a></div></article>`;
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
  const card = $(`book-${link.dataset.hangoverRead}`);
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
  quiz.innerHTML = `<p class="kicker">BOOKTOK TWIN RESULT</p><h3 tabindex="-1" id="quiz-heading">${p.name}</h3><p>${p.bio}</p><p>Meet her in <i>${book.title}</i>.</p><div class="result-actions"><a class="pill primary" data-book="${book.id}" href="#book-${book.id}">See her book</a><button class="pill secondary" id="retry" type="button">Take the quiz</button></div>${resultShare.controls}`;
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
    const card=$(`book-${b.dataset.book}`); card.querySelector('details').open=true;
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
