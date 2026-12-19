import {dailyFor,easternDay,publicDay,dayIndex,dateFromIndex} from './daily-config.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,url)=>{const a=el('a',text);a.href=url;return a;};
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'});
const today=easternDay(),requested=new URLSearchParams(location.search).get('day'),day=publicDay(requested)?requested:today,config=dailyFor(day);
const date=$('daily-date');date.textContent=label(day);date.dateTime=day;
$('daily-question').textContent=config.question;
$('daily-poll').dataset.poll=config.poll;
$('daily-discussion').dataset.communityScope='daily:'+day;
$('weekly-pair').textContent=config.pair.join(' vs. ');
$('weekly-poll').dataset.poll=config.matchup;
$('weekly-date').textContent='Week of '+label(config.week);
const previous=dateFromIndex(dayIndex(day)-1);$('previous-day').href='/daily.html?day='+previous;$('previous-day').hidden=!publicDay(previous);
if(day!==today){$('next-day').href='/daily.html?day='+dateFromIndex(dayIndex(day)+1);$('next-day').hidden=false;$('today-link').hidden=false;}
const pool=window.directoryData?.books||[];
const pick=pool.length?pool[((dayIndex(day)%pool.length)+pool.length)%pool.length]:null;
if(pick){
 const root=$('daily-book'),cover=el('a',undefined,'daily-pick-cover cover-art');cover.href='/books/'+pick.id+'.html';cover.dataset.coverBook=pick.id;cover.dataset.coverTitle=pick.title;
 const fallback=el('span',undefined,'cover-placeholder');fallback.append(el('strong',pick.title),el('small',pick.author));cover.append(fallback);
 const info=el('div');const h=el('h3');h.append(link(pick.title,cover.href));info.append(h,el('p',pick.author,'author'),el('p',pick.hook),link('Book details →',cover.href));
 root.append(cover,info);window.ATLPBrand?.enhance(cover);
}
function renderNews(){
 const base=window.directoryData||{},root=$('daily-news'),releases=$('daily-releases');
 root.replaceChildren();releases.replaceChildren();
 const articles=[...(base.articles||[]).map(a=>({...a,href:'/journal/'+a.id+'.html'})),...(window.ATLP?.entries||[]).filter(x=>x.kind==='article').map(a=>({...a,date:a.publishAt?.slice(0,10),dek:a.summary,href:'/read/'+a.id}))].filter(a=>a.date&&a.date<=day).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
 for(const a of articles){const row=el('article',undefined,'daily-news-row');const h=el('h3');h.append(link(a.title,a.href));row.append(el('p',a.category,'notes'),h,el('p',a.dek));root.append(row);}
 if(!articles.length)root.append(el('p','Explore the newsroom for the latest coverage.'));
 const list=[...(base.releases||[]),...(window.ATLP?.entries||[]).filter(x=>x.kind==='release'&&x.date).map(x=>({...x,managed:true}))].filter(x=>x.date&&x.date>=day).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
 for(const r of list){const row=el('div',undefined,'brief-release'),time=el('time',r.precision==='month'?r.date.slice(0,7):label(r.date).replace(/^[^,]+, /,''));time.dateTime=r.date;row.append(time,link(r.title,r.managed?'/read/'+r.id:'/news.html#release-'+r.id));releases.append(row);}
 if(!list.length)releases.append(el('p','See Release Radar for upcoming listings.'));
}
renderNews();
document.addEventListener('atlp-catalog',renderNews);
if(window.ATLPCommunity)ATLPCommunity.init(document.querySelector('#daily-community'));
else document.addEventListener('DOMContentLoaded',()=>window.ATLPCommunity?.init(document.querySelector('#daily-community')),{once:true});
