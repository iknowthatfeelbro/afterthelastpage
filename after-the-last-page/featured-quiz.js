/* Featured BookTok twin quiz, independent from the book browser. */
const quizById=id=>document.getElementById(id);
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
const quiz = quizById('quiz-box');
function startQuiz() { resultShare.clear(); step=0; scores={violet:0,feyre:0,oraya:0,olive:0}; lastPick={}; showQuestion(); }
function focusQuiz() { quizById('quiz-heading').focus({preventScroll:true}); }
function showQuestion() {
  const [question, answers] = questions[step];
  quiz.innerHTML = `<p class="kicker">QUESTION ${step+1} / ${questions.length}</p><h3 tabindex="-1" id="quiz-heading">${question}</h3><div class="choices">${answers.map(([label,key]) => `<button type="button" data-pick="${key}">${label}</button>`).join('')}</div>`;
  focusQuiz();
}
let twin;
function showResult(winner = Object.keys(scores).sort((a,b) => scores[b]-scores[a] || (lastPick[b] ?? -1)-(lastPick[a] ?? -1))[0]) {
  twin = winner;
  if(!arguments.length)window.saveReaderQuiz?.('twin','BookTok twin · '+people[winner].name);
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
  const key=b.dataset.pick;
  if (!key) return;
  scores[key]++; lastPick[key]=step; step++;
  if (step===questions.length) showResult(); else showQuestion();
});
const sharedTwin = /^twin-(violet|feyre|oraya|olive)$/.exec(resultShare.token);
if (sharedTwin) showResult(sharedTwin[1]);

