const quizzes = [
 ['Fourth Wing','Violet or Xaden?','How would you survive dragon-rider school?','Violet Sorrengail','Xaden Riorson','You look for the detail everyone missed. When the obvious route closes, you find another.','You play your cards close and get your people out first.',['The bridge looks like a trap.','Study the terrain for a way around.','Turn the trap into a distraction.'],['A rival is hiding something.','Ask a precise question.','Give away just enough to see what they’ll trade.'],['What do you practice after lights out?','Remembering what everyone skipped.','Making a move undetected.'],['Your team is outmatched.','Find the weak spot in their strategy.','Get my people to safety.'],['What should your dragon respect?','My refusal to give up on a hard problem.','That I keep my promises.']],
 ['The Cruel Prince','Jude or Cardan?','Find your place in a court that never says what it means.','Jude Duarte','Cardan Greenbriar','You’d rather earn leverage than wait for an invitation. Underestimate you at your peril.','You read the room fast and let people mistake wit for carelessness.',['Nobody saved you a seat at the banquet.','Pull up a chair.','Ask loudly who planned the seating.'],['A courtier insults you in public.','Remember it for when it matters.','Make the room laugh at their expense.'],['Which gift do you accept?','A key to a forbidden room.','A beautifully worded favor with no deadline.'],['Dress for a negotiation.','Something I could run in.','Something they’ll talk about for a week.'],['What ruins your evening?','Someone taking away my choices.','Someone seeing through my act.']],
 ['Heated Rivalry','Shane or Ilya?','Take the rivalry from the rink to the group chat.','Shane Hollander','Ilya Rozanov','You like a plan, a clean win, and a little privacy. You care more than you let on.','You turn tension into a joke and then win the game anyway. Teasing is how you say you missed them.',['It’s the biggest game of the season.','Stick to my pregame routine.','Get in my rival’s head before warmups end.'],['The group chat is quiet.','Send next week’s schedule.','Start a friendly fight with one line.'],['A reporter asks about your rival.','Give a careful, technically true answer.','Smile like I know something they don’t.'],['How do you show you care?','Remember the little things and show up.','Tease them, then do something sweet.'],['Perfect day off?','A quiet place and no obligations.','Let my favorite person choose, then pretend to complain.']],
 ['Romantasy','What’s your romantasy role?','Every dangerous quest has room for one more troublemaker.','The oathbreaker','The court strategist','You’d break an unjust rule before abandoning a friend. Your quest starts where the map ends.','You keep a seat at the table until you can change the deal. Half the court owes you a favor.',['A stranger slips you a sealed invitation.','Follow them and ask who sent it.','Find out who else received one.'],['Pick a magical object.','A blade that cuts through wards.','A ring that reveals a broken promise.'],['A friend needs help after curfew.','Meet them at the gate right now.','Find a guard who owes me a favor.'],['Your party meets a dragon.','Offer it safe passage from the valley.','Find out what bargain it wants.'],['Pick an ending.','Ride off before anyone can pin a medal on me.','Get the new terms signed before witnesses.']],
 ['Romance tropes','Which trope is your weakness?','A fight in chapter one or a fake date that feels too real?','Enemies to lovers','Fake dating','You want bickering with teeth and a payoff that changes everything they thought they knew about each other.','You live for the first moment the performance stops feeling like one.',['Pick the opening scene.','Two rivals reach for the same promotion.','One panicked guest invents a plus-one.'],['Which line goes in your highlights?','“You’ve been keeping score, too?”','“Nobody’s watching us right now.”'],['Which scene do you reread?','A fight where both people are a little bit right.','The first unscripted handhold.'],['Who spots the chemistry first?','The rival who swore it couldn’t happen.','The friend who helped write the cover story.'],['Which grand gesture gets you?','Giving the other person public credit.','Showing up somewhere they never had to pretend.']],
 ['Next read','What should you read tonight?','A five-question truce with your overflowing TBR.','A dangerous romantasy','A contemporary slow burn','Start with the shelf’s Romantasy filter and find a world you’ll want to get lost in.','Keep the world familiar and let the chemistry do the work. Try the shelf’s Slow burn filter.',['What do you want to escape into?','A new world with its own rules.','A familiar place with unfamiliar feelings.'],['How much worldbuilding sounds good?','Hand me a map and a glossary.','Let me meet the characters on page one.'],['What stakes keep you up?','The fate of a kingdom.','A friendship neither person wants to risk.'],['Pick a setting.','A candlelit war room.','A rain-soaked city street.'],['How should chapter one end?','With a secret about the world.','With an almost-confession.']],
];

const grid = document.querySelector('#quiz-grid');
const play = document.querySelector('#play');
const classic = quizzes.map(([label, title, blurb, a, b, aCopy, bCopy, ...questions]) => ({
  label, title, blurb, outcomes: [[a, aCopy], [b, bCopy]], questions,
}));
const lineup = [
  {
    label: 'Book boyfriends', title: 'Which BookTok guy is for you?',
    blurb: 'An account of your taste in fictional men. May be used against you in the group chat.',
    outcomes: [
      ['Xaden Riorson', 'Fourth Wing. You want the guy who lets everyone else guess what he’s thinking, then tells you exactly what he wants. Preferably in a whisper.'],
      ['Ruhn Danaan', 'Crescent City. Eyeliner, late-night conversation, and a grin that makes you forget your complaint halfway through. You like the rebel who actually listens.'],
      ['Rhysand', 'A Court of Thorns and Roses. You want someone who flirts like he’s making a wager and looks delighted when you raise the stakes.'],
    ],
    questions: [
      ['Which midnight text gets an immediate reply?', 'Meet me on the roof. I’ll explain when you get here.', 'Still awake? I’m putting on that song you hate.', 'Tell me what you’d ask for if you knew I’d say yes.'],
      ['Pick a first date you’d lie about to your friends.', 'A rooftop nobody’s supposed to be on.', 'A basement show with a very good reason to stand close.', 'Dinner above the city, where you never get around to dessert.'],
      ['What gives him away?', 'He breaks his own rules for you.', 'He remembers the tiny thing you said at 2 a.m.', 'He stops teasing when he realizes you mean it.'],
      ['Which look makes you lose your place?', 'The one across the room that says he already has a plan.', 'The crooked grin right before he makes you laugh.', 'The slow smile when you dare him to try.'],
      ['Pick your favorite kind of trouble.', 'A secret that’s yours alone.', 'An inside joke that gets out of hand.', 'A bet you’re both hoping to lose.'],
    ],
  },
  {
    label: 'Fictional red flags', title: 'Which red flag are you bookmarking?',
    blurb: 'Red flags belong on the page. Yours already has a sticky tab.',
    outcomes: [
      ['The rival who keeps receipts', 'He remembers your exact words from chapter two. You remember exactly how close he was standing when you said them.'],
      ['The man with a locked drawer', 'You were perfectly normal about him until he trusted you with one secret and asked you to keep the key.'],
      ['The menace who’s soft for you', 'The room goes quiet when he walks in. You make a face at him from across the table and ruin his whole intimidating act.'],
    ],
    questions: [
      ['What line are you highlighting?', '“I could’ve let you win. Would you have liked that?”', '“Ask me again when we’re alone.”', '“I saved you the last one. Don’t make it a thing.”'],
      ['He saves you a seat. Where is it?', 'Across the table so you can argue properly.', 'In the back where nobody can hear you.', 'Next to him, with your usual drink already waiting.'],
      ['What does he accidentally admit?', 'He practiced that comeback all afternoon.', 'You’re the only person who knows the real story.', 'He turned down plans in case you called.'],
      ['Which scene needs a reread?', 'A fight that ends with both of you laughing.', 'An almost-confession in a dark hallway.', 'He fixes the thing you complained about once, three chapters ago.'],
      ['Pick the note he leaves you.', '“Rematch. Wear whatever makes you overconfident.”', '“Burn this one after you read it.”', '“Eat something. Yes, that was an order. Please.”'],
    ],
  },
  {
    label: 'One more chapter', title: 'Which almost-kiss ruins your sleep?',
    blurb: 'The kiss can wait. That’s the problem.',
    outcomes: [
      ['The one-bed standoff', 'Someone says they’ll take the floor. Nobody takes the floor. The next chapter opens with a very interesting excuse for where his hand ended up.'],
      ['The fake date that forgets the rules', 'The party’s over. The last guest is gone. He asks if you want him to let go, and suddenly you can’t think of a single reason to say yes.'],
      ['The rivals who run out of comebacks', 'He was halfway through a winning argument when you looked at his mouth. Neither of you can remember what you were fighting about.'],
    ],
    questions: [
      ['Where does the tension peak?', 'At a roadside inn with exactly one room left.', 'In the empty coatroom after a wedding.', 'In a conference room after everyone else goes home.'],
      ['What do you notice first?', 'He left you the side of the bed nearest the window.', 'His hand is still at your waist after the photos.', 'He rolls up his sleeves every time he’s losing an argument.'],
      ['Pick the line that makes you put the book down.', '“Are you cold, or just stubborn?”', '“We don’t have an audience anymore.”', '“Go on. Finish what you were saying.”'],
      ['Who closes the distance?', 'Neither of us. We both reach for the same blanket.', 'He asks, and I pull him in by the tie.', 'I do. I’ve been carrying this argument all night.'],
      ['What happens on the next page?', 'He whispers my name like he’s checking if I’m awake.', 'We agree to one more date, this time without a cover story.', 'I finally get the last word. He makes me repeat it closer.'],
    ],
  },
  ...classic,
  {
    label: 'A Court of Thorns and Roses', title: 'Which ACOTAR character are you?',
    blurb: "A night in Prythian, a difficult choice, and your place among the Archerons and their allies.",
    isbn: '9781635575569', tone: '#75433e',
    outcomes: [["Feyre Archeron","You notice what others overlook and quietly take responsibility for the people you love. Your independence is earned, not borrowed."],["Nesta Archeron","You have a sharp sense of self and refuse to be pushed into someone else’s idea of who you should be. Trust is earned, and your loyalty runs deeper than you let on."],["Elain Archeron","You appreciate small kindnesses and the calm in a noisy world. Your gentle approach is a choice, not a weakness."],["Rhysand","You’re a strategic thinker who uses humor to keep people guessing. You care fiercely about your inner circle and value the freedom to choose your own path."]],
    questions: [["You arrive in an unfamiliar court. What’s your instinct?","Observe the details and learn how to navigate it.","Make it clear that nobody gets to decide my future.","Find someone approachable and learn the customs.","Read the alliances and keep my own plans private."],["Your friend is having a terrible week. How do you help?","Show up and take something off their plate.","Tell them the truth, even if it’s uncomfortable.","Bring food, listen, and make the room feel safe.","Quietly arrange a solution before they have to ask."],["Choose the room you would claim in a grand estate.","An airy studio filled with paints and windows.","A private library where nobody interrupts me.","A sunny conservatory with a garden outside.","A balcony overlooking the city at night."],["When someone underestimates you, how do you respond?","Put my energy into proving it to myself.","Set a boundary they won’t forget.","Let them think what they want and stay true to myself.","Let them underestimate me until the moment it matters."],["What matters most when you make a difficult decision?","Protecting people without losing myself.","Knowing the choice is actually mine.","The quiet consequences for everyone involved.","The bigger picture and the freedom of my allies."],["Pick the compliment you’d most like to hear.","You see beauty where others don’t.","You never pretend to be someone else.","You make people feel at home.","You make impossible things feel possible."]],
  },
  {
    label: 'Throne of Glass', title: 'Which Throne of Glass character are you?',
    blurb: "Find your match among the original Throne of Glass cast. No later-series revelations.",
    isbn: '9781639730957', tone: '#3f423b',
    outcomes: [["Celaena Sardothien","Competitive, resourceful and unapologetically yourself. You want more than survival: you want a life that feels like yours."],["Dorian Havilliard","Curiosity and compassion sit at the heart of your choices. You question old rules rather than accepting them just because they’ve always existed."],["Chaol Westfall","Reliable and deliberate, you often show affection by doing the hard work nobody sees. You value promises and need time to build trust."],["Nehemia Ytger","You think beyond your immediate circumstances. Thoughtful, principled and observant, you carry conviction into rooms where it would be easier to stay silent."]],
    questions: [["A competition offers an unexpected opportunity. What’s your approach?","Train hard and make sure nobody doubts I belong.","Find out whether the competition is actually fair.","Study the rules and make a disciplined plan.","Think about what winning might change beyond myself."],["An unexpected afternoon opens up. How do you spend it?","Indulge in something beautiful after all my hard work.","Read a new book and talk with someone interesting.","Practice a skill I’ve been neglecting.","Seek out a conversation that challenges my perspective."],["A friend admits they made a mistake. What comes next?","Help them get unstuck, then give them a hard time about it.","Listen without judging and look for another way forward.","Ask what happened and help them make it right.","Ask why it happened and what needs to change."],["At a formal gathering, where are you most comfortable?","Making an entrance and then slipping away on my own terms.","In an unexpected conversation with someone fascinating.","Near the edge, keeping track of what’s happening.","Speaking with someone who understands the challenges outside the room."],["What gives you confidence?","Remembering all the things I’ve already overcome.","Knowing that I can learn something new.","Preparation and keeping my word.","Standing for something bigger than my own comfort."],["Choose one thing you refuse to give up.","My independence.","My curiosity.","My integrity.","My convictions."]],
  },
  {
    label: 'Quicksilver', title: 'Which Quicksilver character are you?',
    blurb: "A test of nerve, loyalty and banter in the world of Fae & Alchemy.",
    isbn: '9781538775790', tone: '#224958',
    outcomes: [["Saeris Fane","Inventive, independent and protective. When resources are scarce, you find a way to create something useful out of almost nothing."],["Kingfisher","You’re guarded, determined and willing to carry a lot for the people you trust. Your dry humor occasionally gives away the softer side you hide."],["Carrion Swift","Quick on your feet and quicker with a comeback. You know how to lighten a tense room and spot opportunities other people overlook."],["Renfis Orithian","You’re the steady friend who can cut through the chaos. Practical and supportive, you keep everyone focused on what they can actually do next."]],
    questions: [["A plan falls apart at the last minute. What do you do?","Improvise with whatever is available.","Take charge and shield my people from the fallout.","Crack a joke and find an unexpected way out.","Calm everyone down and divide the next tasks."],["Choose your ideal companion for an unfamiliar journey.","Someone independent who trusts me to hold my own.","Someone loyal who understands silence.","Someone who can make even a long walk entertaining.","Someone dependable who remembers the supplies."],["What is your usual role in the group chat?","Finding solutions no one else considered.","Reading more than I write, then showing up when needed.","Sending the message that makes everyone laugh.","Organizing the plans and making sure everyone is included."],["Someone offers a deal that sounds too good to be true. What matters first?","Whether I can make it work without losing my freedom.","What the hidden cost is for people I care about.","What they’re leaving out, and whether I can negotiate.","Whether the terms are clear and everyone understands them."],["What’s your favorite kind of victory?","Making something impossible work.","Getting my friends home safely.","Outsmarting someone who thought they had the upper hand.","Watching the whole team succeed."],["Choose your strongest instinct.","Make do and keep going.","Protect what matters.","Adapt and keep it light.","Stay steady and help others do the same."]],
  },
];
// Local original fan portraits also serve as a fallback if a remote cover fails.
const seriesArt = {
  'A Court of Thorns and Roses': {
    portraits: ['feyre','nesta','elain','rhysand'],
    covers: ['https://res.cloudinary.com/bloomsbury-atlas/image/upload/w_360,c_scale,dpr_1.5/jackets/9781635575569.jpg','https://covers.openlibrary.org/b/isbn/9781635575569-M.jpg?default=false']
  },
  'Throne of Glass': {
    portraits: ['celaena','dorian','chaol','nehemia'],
    covers: ['https://res.cloudinary.com/bloomsbury-atlas/image/upload/w_360,c_scale,dpr_1.5/jackets/9781639730957.jpg','https://covers.openlibrary.org/b/isbn/9781639730957-M.jpg?default=false']
  },
  'Quicksilver': {
    portraits: ['saeris','kingfisher','carrion','renfis'],
    covers: ['https://www.hachettebookgroup.com/wp-content/uploads/2026/03/9781538774212_f52dc1.jpg?w=426','https://covers.openlibrary.org/b/isbn/9781538774199-M.jpg?default=false','https://covers.openlibrary.org/b/isbn/9781538775790-M.jpg?default=false']
  }
};
const portraitPath = slug => '/assets/quiz-characters/' + slug + '.webp';
function portraitFor(i, outcome) {
  const slug = seriesArt[lineup[i]?.label]?.portraits[outcome];
  return slug ? portraitPath(slug) : null;
}
function art(i, outcome) {
  const book = seriesArt[lineup[i].label];
  if (book) {
    const portrait = portraitFor(i, outcome);
    if (portrait) return `<div class="quiz-art quiz-character-result"><img src="${portrait}" alt="Unofficial fan interpretation of ${lineup[i].outcomes[outcome][0]}" width="362" height="362"></div>`;
    return `<div class="quiz-art quiz-book-cover" style="--book-tone:${lineup[i].tone}" aria-hidden="true"><div class="quiz-cover-fallback">${book.portraits.map(slug => `<img src="${portraitPath(slug)}" loading="lazy" width="362" height="362" alt="">`).join('')}</div><img class="quiz-jacket" src="${book.covers[0]}" data-cover-quiz="${i}" data-cover-step="0" alt="" loading="lazy" width="180" height="270"></div>`;
  }
  return i < 3
    ? `<div class="quiz-art booktok-art booktok-art-${i}" aria-hidden="true"></div>`
    : `<div class="quiz-art art-${i - 3}" aria-hidden="true"></div>`;
}
// Bind before creating the cards so even a fast cache/network failure has a fallback.
grid.addEventListener('error', event => {
  const img = event.target;
  if (!img.matches?.('.quiz-jacket')) return;
  const sources = seriesArt[lineup[Number(img.dataset.coverQuiz)]?.label]?.covers || [];
  const next = Number(img.dataset.coverStep) + 1;
  if (sources[next]) { img.dataset.coverStep = String(next); img.src = sources[next]; }
  else { img.closest('.quiz-book-cover')?.classList.remove('has-jacket'); img.remove(); }
}, true);
grid.addEventListener('load', event => {
  const img = event.target;
  if (!img.matches?.('.quiz-jacket')) return;
  // Open Library occasionally returns a blank 1px cover instead of an error.
  if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
    const sources = seriesArt[lineup[Number(img.dataset.coverQuiz)]?.label]?.covers || [];
    const next = Number(img.dataset.coverStep) + 1;
    if (sources[next]) { img.dataset.coverStep = String(next); img.src = sources[next]; }
    else { img.closest('.quiz-book-cover')?.classList.remove('has-jacket'); img.remove(); }
  } else img.closest('.quiz-book-cover')?.classList.add('has-jacket');
}, true);
grid.innerHTML = [...lineup.keys()].sort((a,b) => Number(Boolean(lineup[b].isbn)) - Number(Boolean(lineup[a].isbn))).map(i => {const {label, title, blurb, questions} = lineup[i]; return `<article class="card hub-card">${art(i)}<div class="card-body"><p class="kicker">${label} / ${questions.length} questions</p><h3>${title}</h3><p>${blurb}</p><button type="button" class="pill secondary" data-quiz="${i}" aria-label="Play quiz: ${title}">Play quiz ↗</button></div></article>`;}).join('');
// Existing IDs and outcome indices are part of the public link format.
const quizIds = ['booktok-guy', 'red-flag', 'almost-kiss', 'fourth-wing', 'cruel-prince', 'heated-rivalry', 'romantasy-role', 'trope-weakness', 'next-read', 'acotar-character', 'throne-of-glass', 'quicksilver-character'];
let active, step, scores, answers, selectedOutcome;
function setQuizLink(i) {
  const url = new URL(location.href);
  if (i == null) { url.searchParams.delete('quiz'); if (url.hash === '#play') url.hash = ''; }
  else url.searchParams.set('quiz', quizIds[i]);
  history.replaceState(history.state, '', url);
}
function start(i) {
  resultShare.clear();
  setQuizLink(i);
  active = i; step = 0; scores = lineup[i].outcomes.map(() => 0); answers = [];
  play.hidden = false;
  render();
  play.scrollIntoView({block:'start'});
}
function showHubResult(winner, shared = false) {
  const {label, outcomes} = lineup[active];
  const [name, copy] = outcomes[winner];
  if(!shared)window.saveReaderQuiz?.(quizIds[active],label+' · '+name);
  selectedOutcome = winner;
  play.hidden = false;
  play.innerHTML = `<div class="hub-result">${art(active, winner)}<div><p class="kicker">${shared ? 'Shared result' : 'Your result'} / ${label}</p><h2 tabindex="-1">${name}</h2><p>${copy}</p><div class="actions"><button class="pill primary" data-retry type="button">${shared ? 'Take this quiz' : 'Retake quiz'}</button><a class="pill secondary" href="/books.html#shelf">Explore the spice shelf</a></div>${resultShare.controls}<button type="button" class="hub-close" data-close>Back to all quizzes</button></div></div>`;
  play.querySelector('h2').focus({preventScroll:true});
}
function render() {
  const {title, questions} = lineup[active];
  const close = '<button type="button" class="hub-close" data-close>Back to all quizzes</button>';
  if (step === questions.length) {
    // If there is no sole winner, use the last answer that backed a tied outcome.
    const high = Math.max(...scores);
    const winner = answers.slice().reverse().find(value => scores[value] === high);
    return showHubResult(winner);
  } else {
    const [prompt, ...options] = questions[step];
    const offset = (step + active) % options.length;
    const choices = options.map((_, index) => {
      const value = (index + offset) % options.length;
      return [options[value], value];
    });
    play.innerHTML = `<p class="kicker">${title} / ${step + 1} of ${questions.length}</p><h2 tabindex="-1">${prompt}</h2><div class="hub-answers">${choices.map(([answer, value]) => `<button class="pill secondary" data-answer="${value}" type="button">${answer}</button>`).join('')}</div>${close}`;
  }
  play.querySelector('h2').focus({preventScroll:true});
}
grid.addEventListener('click', event => {
  const button = event.target.closest('[data-quiz]');
  if (button) start(Number(button.dataset.quiz));
});
play.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-retry')) start(active);
  else if (button.hasAttribute('data-share')) resultShare.copy(button, `${quizIds[active]}.${selectedOutcome}`, 'play');
  else if (button.hasAttribute('data-download')) {
    const {label, outcomes} = lineup[active];
    const [name, description] = outcomes[selectedOutcome];
    return resultShare.download(button, {label, name, description, portrait: portraitFor(active, selectedOutcome)});
  }
  else if (button.hasAttribute('data-close')) {
    resultShare.clear();
    setQuizLink(null);
    play.hidden = true;
    grid.querySelector(`[data-quiz="${active}"]`).focus();
  } else if (button.hasAttribute('data-answer')) {
    const value = Number(button.dataset.answer);
    scores[value]++;
    answers.push(value);
    step++;
    render();
  }
});
const sharedResult = /^([a-z-]+)\.(\d)$/.exec(resultShare.token);
if (sharedResult) {
  const i = quizIds.indexOf(sharedResult[1]);
  const outcome = Number(sharedResult[2]);
  if (lineup[i]?.outcomes[outcome]) {
    active = i;
    showHubResult(outcome, true);
  }
}

// Open a specific quiz from a campaign or direct link; shared results take priority.
if (active == null) {
  const selected = quizIds.indexOf(new URLSearchParams(location.search).get('quiz'));
  if (selected >= 0) start(selected);
}
