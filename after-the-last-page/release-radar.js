const usDate = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
function updateCountdowns(){
 const parts=Object.fromEntries(usDate.formatToParts(new Date()).map(({type,value})=>[type,value]));
 const today=Date.UTC(+parts.year,+parts.month-1,+parts.day);
 const monthToday=parts.year+'-'+parts.month;
 for(const card of document.querySelectorAll('[data-release]')){
  const badge=card.querySelector('.countdown');
  if(card.dataset.precision==='month')badge.textContent=card.dataset.month<monthToday?'Listed release month has passed':card.dataset.month===monthToday?'Listed for this month':'Exact day not listed';
  else{const days=(Date.parse(card.dataset.date)-today)/86400000;badge.textContent=days<0?'Listed release date has passed':days===0?'Scheduled for today':days===1?'1 day to release':days+' days to release';}
  card.dataset.past=String(card.dataset.precision==='month'?card.dataset.month<monthToday:Date.parse(card.dataset.date)<today);badge.hidden=false;
 }
}
function filterReleases(){
 const genre=document.getElementById('release-genre').value, month=document.getElementById('release-month').value;
 let count=0;
 for(const card of document.querySelectorAll('[data-release]')){
  card.hidden=!!((genre&&card.dataset.genre!==genre)||(month==='upcoming'?card.dataset.past==='true':month&&card.dataset.month!==month));
  if(!card.hidden)count++;
 }
 for(const section of document.querySelectorAll('[data-release-group]'))section.hidden=![...section.querySelectorAll('[data-release]')].some(c=>!c.hidden);
 document.getElementById('release-count').textContent=count+' listed releases';
}
document.getElementById('release-genre').addEventListener('change',filterReleases);
document.getElementById('release-month').addEventListener('change',filterReleases);
updateCountdowns();filterReleases();function linkedRelease(){
 const card=document.getElementById(location.hash.slice(1))?.closest('[data-release]');
 if(card&&card.hidden){document.getElementById('release-month').value='';document.getElementById('release-genre').value='';filterReleases();card.scrollIntoView()}
}
linkedRelease();window.addEventListener('hashchange',linkedRelease);
setInterval(()=>{updateCountdowns();filterReleases()},60000);
