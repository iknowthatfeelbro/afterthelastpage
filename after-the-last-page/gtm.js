// Google Tag Manager bootstrap, served locally so CSP can block inline scripts.
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
const containerScript = document.createElement('script');
containerScript.async = true;
containerScript.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MBRTBPCX';
document.head.append(containerScript);
window.atlpEvent=(name,params={})=>{
 function send(){window.dataLayer.push(arguments)}
 send('event',name,{...params,send_to:'G-SPHKY1T6KC'});
};
try{
 if(sessionStorage.getItem('reader-created')==='1'){
  window.atlpEvent('sign_up',{method:'reader_account'});
  sessionStorage.removeItem('reader-created');
 }
}catch{}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a)return;
 const u=new URL(a.href,location.href),product=/^\/product\/(\d+)\/?$/.exec(u.pathname);
 if(u.hostname==='after-the-last-page.printify.me'){
  if(product)window.atlpEvent('select_item',{items:[{item_id:product[1]}]});
  window.atlpEvent('printify_referral',{product_id:product?.[1]||'store'});
 }
 if(a.href.startsWith('mailto:')&&location.pathname.startsWith('/contributors'))window.atlpEvent('contributor_application_click');
},true);
window.saveReaderQuiz=(id,name)=>{
 window.atlpEvent('quiz_complete',{quiz_id:id});
 const save=()=>{
  try{window.ATLPStorage.setItem('atlp-quiz-'+id,name.slice(0,130));}
  catch{const note=document.createElement('p');note.className='notes';note.textContent='Result could not be saved. You can still download your card.';document.querySelector('[data-sharing]')?.append(note)}
 };
 if(window.ATLPAccount?.mode==='loading')document.addEventListener('atlp-account-change',save,{once:true});else save();
};
