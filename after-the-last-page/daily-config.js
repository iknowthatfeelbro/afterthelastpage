// Shared, deterministic schedule: Eastern-day boundaries for readers and API.
export const DAY_MS=86400000;
export function easternDay(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
export function dayIndex(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return NaN;
 const n=Date.parse(day+'T00:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===day?n/DAY_MS:NaN;
}
export const dateFromIndex=n=>new Date(n*DAY_MS).toISOString().slice(0,10);
const mod=(a,b)=>((a%b)+b)%b;
const prompts=[
 ['Which trope gets you every time?',['Enemies to lovers','Fake dating','Forced proximity','Second chance']],
 ['What is your ideal reading night?',['One more chapter','A long audiobook','A quiet reread','A book club chat']],
 ['What makes a romantasy unforgettable?',['The magic','The romance','The friendships','The plot twists']],
 ['Which setting are you choosing?',['A dragon academy','A fae court','A haunted university','A hockey rink']],
 ['How do you choose your next book?',['The cover','The premise','A friend’s recommendation','A favorite author']],
 ['What do you want in a romance ending?',['Happily ever after','Bittersweet','An open ending','Surprise me']],
 ['A story has to have…',['Banter','Found family','Strong worldbuilding','Emotional depth']],
 ['Which book format wins?',['Hardcover','Paperback','Ebook','Audiobook']],
 ['What makes you abandon a book?',['Slow pacing','Unlikable characters','Predictable plot','Not the right mood']],
 ['Favorite kind of book news?',['Release dates','Cover reveals','Adaptation updates','Author interviews']],
 ['What do you read between heavy fantasy books?',['A rom-com','Cozy fantasy','A thriller','Another fantasy']],
 ['Your most tempting special edition feature?',['Sprayed edges','Illustrated endpapers','A signed copy','A pretty jacket']],
 ['Favorite character dynamic?',['Rivals','Friends','Bickering partners','Unexpected allies']],
 ['Do you finish a series before starting another?',['Always','Usually','Absolutely not','It depends']]
];
const matchups=[['Xaden Riorson','Rhysand'],['Aaron Blackford','Nate Hawkins'],['Cardan Greenbriar','Kingfisher'],['Ilya Rozanov','Shane Hollander'],['Xaden Riorson','Cardan Greenbriar'],['Rhysand','Kingfisher'],['Aaron Blackford','Shane Hollander'],['Nate Hawkins','Ilya Rozanov']];
export function dailyFor(day=easternDay()){
 const n=dayIndex(day);if(!Number.isFinite(n))return null;
 const epoch=dayIndex('2026-12-19'),index=n-epoch;
 const [question,choices]=prompts[mod(index,prompts.length)];
 const weekStart=n-mod(n+3,7); // Monday
 const week=dateFromIndex(weekStart);
 const pair=matchups[mod(Math.floor((weekStart-dayIndex('2026-12-14'))/7),matchups.length)];
 return {day,question,choices,week,pair,poll:'daily:'+day,matchup:'matchup:'+week};
}
export function publicDay(day,now=new Date()){
 const n=dayIndex(day),today=dayIndex(easternDay(now));return Number.isFinite(n)&&n<=today&&n>=today-90;
}
export function scheduledPoll(id,now=new Date()){
 if(typeof id!=='string')return null;
 const [kind,day,extra]=id.split(':');if(extra||!publicDay(day,now))return null;
 const entry=dailyFor(day);
 if(kind==='daily')return entry.choices;
 if(kind==='matchup'&&entry.week===day)return entry.pair;
 return null;
}

export function pollOpen(id,now=new Date()){
 if(typeof id!=='string')return false;
 const entry=dailyFor(easternDay(now));
 if(id.startsWith('daily:'))return id===entry.poll;
 if(id.startsWith('matchup:'))return id===entry.matchup;
 return true;
}
