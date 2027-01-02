const $=s=>document.querySelector(s),main=$('main');
for(let n=0;n<42;n++){let star=document.createElement('i');star.style.left=Math.random()*100+'%';star.style.animationDelay=-Math.random()*13+'s';main.prepend(star)}
const titles=['Very easy','Easy','Medium','Hard','Expert'],colors=['#ffdaac','#ffc2d4','#d3c8ff','#ffbc90','#ffd376'];
const promos=[
['Still looking for your next read?','Choose your favorite trope and spice level. Let Book Match pick a book.','match'],
['Who’s your BookTok twin?','Take the quiz and share your character card with your reading group.','quizzes'],
['Write for us.','Pitch a book review or a theory. Get a byline and your own creator profile.','contributors'],
['Make it a reading night.','Bookish candles, metal bookmarks and cozy hoodies for the one-more-chapter crowd.','shop']];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function schedule(){
 let t=0,events=[];
 const add=(duration,data)=>{events.push({...data,start:t,end:t+duration});t+=duration};
 bank.flatMap((a,i)=>i?shuffle(a):[a[0],...shuffle(a.slice(1))]).forEach(([q,right,...wrong],i)=>{
 let round=Math.floor(i/20),opts=shuffle([right,...wrong]),item={round,q,opts,right,i};
 add(25,item);add(10,{...item,reveal:true});
 if(i===49)add(60,{round,ad:['Halfway there.','Stretch, refill your drink and drop your score out of 50 in chat. Question 51 is up next.',''],pause:true});
 if(i%20===19&&i<99)add(10,{round,ad:promos[round]});
 });return events
}
let events=schedule(),last,cycle=0,track=-1,audio;
function play(){audio.play().catch(()=>{$('small').textContent='TAP TO ENABLE MUSIC'})}
document.addEventListener('click',()=>{if(audio.paused){$('small').textContent='✦ MIDNIGHT TRIVIA ✦';play()}});
function music(n){
 if(track===n)return;
 const old=audio;track=n;audio=new Audio('/trivia/'+n+'.mp3');audio.loop=true;audio.volume=.68;play();
 if(old){const timer=setInterval(()=>{old.volume=Math.max(0,old.volume-.045);if(!old.volume){old.pause();clearInterval(timer)}},65)}
}
function draw(e){
 music(e.pause?0:e.round);
 main.style.setProperty('--gold',colors[e.round]);main.classList.toggle('promo',!!e.ad);
 $('#level').textContent=e.ad?(e.pause?'INTERMISSION  •  50 / 100':'AFTER THE LAST PAGE'):titles[e.round].toUpperCase()+'   •   '+(e.i+1)+' / 100';
 const h=$('h1');h.textContent=e.ad?e.ad[0]:e.q;h.style.fontSize=e.ad?'':e.q.length>135?'4cqw':e.q.length>85?'4.8cqw':e.q.length>60?'5.5cqw':'';
 const box=$('section');box.replaceChildren();
 if(e.ad)box.textContent=e.ad[1];
 else e.opts.forEach((s,i)=>{let line=document.createElement('label'),letter=document.createElement('b');letter.textContent='ABC'[i];line.append(letter,s);if(s.length>28)line.style.fontSize='3.45cqw';if(e.reveal&&s===e.right)line.className='win';box.append(line)});
 $('span').textContent=e.ad?'Trivia resumes in':e.reveal?'Answer • '+'ABC'[e.opts.indexOf(e.right)]+(e.i===99?'  /  Share your score!':'  /  +1 point'):'Type A, B or C in chat';
 $('footer').textContent='afterlastpage.com'+(e.ad?.[2]?'/'+e.ad[2]:'');
}
const start=performance.now();
function tick(){
 const sec=(performance.now()-start)/1000,t=sec%3600;
 if(Math.floor(sec/3600)!==cycle){cycle=Math.floor(sec/3600);events=schedule()}
 const e=events.find(e=>e.end>t);
 if(last!==e){draw(e);last=e}
 $('time').textContent=Math.ceil(e.end-t)+'s';$('hr').style.transform='scaleX('+((e.end-t)/(e.end-e.start))+')';
}
tick();setInterval(tick,100);
