/* Allowlist and normalize reader data; never accept HTML, arbitrary URLs or account credentials. */
const room='atlp-room-v1',follows='atlp-follows',match='atlp-match-v1',challenge='atlp-challenge-v1';
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const slug=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(v);
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export const listKeys=[room,follows,match,challenge];
const allowed=key=>listKeys.includes(key)||/^atlp-(?:character|year-goal-20[0-9]{2}|quiz-(?:[a-z0-9-]{1,64}))$/.test(key)||key==='atlp-reader-nickname'||/^atlp-month-goal:(?:20\d{2})-(?:0[1-9]|1[0-2])$/.test(key);
const idOf=(key,item)=>key===challenge?String(item):item.id;
function item(key,x){
 if(key===challenge){if(Number.isInteger(x)&&x>=0&&x<9)return x;throw Error('Invalid challenge.');}
 if(!plain(x))throw Error('Invalid reading data.');
 if(key===room){
  const type=x.type,ref=x.sourceId;
  if(!['book','release','custom'].includes(type)||!['Want to read','Reading','Read','Did not finish'].includes(x.status)||!text(x.title,200))throw Error('Invalid book.');
  if(type==='custom'? !/^custom:[0-9a-f-]{36}$/.test(x.id):(!slug(ref)||x.id!==type+':'+ref))throw Error('Invalid book ID.');
  return {id:x.id,type,sourceId:type==='custom'?null:ref,title:text(x.title,200),author:text(x.author,120),status:x.status,date:iso(x.date)?x.date:null,precision:['day','month'].includes(x.precision)?x.precision:null,loved:!!x.loved,finishedAt:x.status==='Read'&&iso(x.finishedAt)?x.finishedAt:null};
 }
 if(key===follows){
  if(!['author','series'].includes(x.type)||typeof x.id!=='string'||!x.id.startsWith(x.type+':')||!slug(x.id.split(':')[1])||!text(x.name,120))throw Error('Invalid follow.');
  const id=x.id.split(':')[1];
  // Reconstruct safe local destinations instead of storing untrusted hrefs.
  return {id:x.id,type:x.type,name:text(x.name,120),href:x.type==='series'?'/series.html#'+id:(typeof x.href==='string'&&x.href==='/authors/'+id+'.html'?x.href:'/author.html?name='+encodeURIComponent(text(x.name,120)))};
 }
 if(key===match){
  if(!slug(x.id)||!['save','pass'].includes(x.choice))throw Error('Invalid match.');
  return {id:x.id,choice:x.choice};
 }
 throw Error('Invalid list.');
}
export function applyChanges(state,changes,mergeOnly=false){
 if(!plain(state)||!Array.isArray(changes)||changes.length<1||changes.length>25)throw Error('Invalid changes.');
 const data={...state};
 for(const op of changes){
  if(!plain(op)||typeof op.key!=='string'||!allowed(op.key))throw Error('Unsupported reading data.');
  const key=op.key;
  if(listKeys.includes(key)){
   if(!Array.isArray(op.put)||!Array.isArray(op.remove)||op.put.length>250||op.remove.length>250)throw Error('Invalid list changes.');
   const map=new Map((Array.isArray(data[key])?data[key]:[]).map(x=>[idOf(key,x),x]));
   if(!mergeOnly)for(const id of op.remove){if(typeof id!=='string'||id.length>112)throw Error('Invalid entry ID.');map.delete(id);}
   for(const value of op.put){const safe=item(key,value),id=idOf(key,safe);if(!mergeOnly||!map.has(id))map.set(id,safe);}
   const cap=key===challenge?9:key===match?250:500;
   if(map.size>cap)throw Error('Your saved list is full.');
   data[key]=[...map.values()];
  }else if(!mergeOnly||!(key in data)){
   const v=op.value;
   if(v===null){if(!mergeOnly)delete data[key];continue;}
   if(key.startsWith('atlp-quiz-')||key==='atlp-character'){
    if(typeof v!=='string'||v.length>130||/[<>]/.test(v))throw Error('Invalid profile entry.');
    data[key]=text(v,130);
   }else if(key.startsWith('atlp-year-goal-')){
    if(typeof v!=='string'||!/^[1-9]\d{0,2}$/.test(v))throw Error('Invalid yearly goal.');
    data[key]=v;
   }else if(key==='atlp-reader-nickname')data[key]=text(v,40);
   else if(typeof v==='string'&&/^(?:[1-9]|[1-9]\d|100)$/.test(v))data[key]=v;
   else throw Error('Invalid monthly goal.');
  }
 }
 if(JSON.stringify(data).length>220000)throw Error('Your reading data has reached the storage limit.');
 return data;
}


// Backups contain reading preferences alone, never credentials or identity claims.
export function restoreReaderBackup(state,backup){
 let incoming=backup;
 if(Array.isArray(backup))incoming={[room]:backup}; // older bookshelf-only download
 else if(plain(backup)&&Object.hasOwn(backup,'format')){
  if(backup.format!=='atlp-reader-backup'||backup.version!==1)throw Error('Unsupported backup format.');
  incoming=backup.data;
 }
 if(!plain(incoming))throw Error('Invalid reader backup.');
 const entries=Object.entries(incoming);
 if(entries.length>300)throw Error('Too many backup sections.');
 let safe={};
 for(const [key,value] of entries){
  if(!allowed(key))throw Error('Unsupported backup section.');
  if(listKeys.includes(key)){
   const cap=key===challenge?9:key===match?250:500;
   if(!Array.isArray(value)||value.length>cap)throw Error('Invalid backup list or too many entries.');
   for(let i=0;i<value.length;i+=100)safe=applyChanges(safe,[{key,put:value.slice(i,i+100),remove:[]}]);
  }else{
   if(typeof value!=='string')throw Error('Invalid backup preference.');
   safe=applyChanges(safe,[{key,value}]);
  }
 }
 // Validate the ENTIRE backup first. The returned snapshot is applied by one
 // optimistic compare-and-swap; duplicates in the live account always win.
 let next=state;
 for(const [key,value] of Object.entries(safe)){
  if(listKeys.includes(key)){
   for(let i=0;i<value.length;i+=100)next=applyChanges(next,[{key,put:value.slice(i,i+100),remove:[]}],true);
  }else next=applyChanges(next,[{key,value}],true);
 }
 return next;
}
