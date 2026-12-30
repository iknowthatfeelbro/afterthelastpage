(()=>{
 'use strict';
 async function submit(body){
  const response=await fetch('/api/newsletter',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json().catch(()=>({}));if(!response.ok||!result.ok)throw new Error(result.error||'Unable to save your request. Please try again.');
  return result;
 }
 window.ATLPNewsletter={submit};
 if(location.hash==='#withdraw'){const details=document.getElementById('withdraw');if(details)details.open=true;}
 for(const form of document.querySelectorAll('[data-newsletter-form]')){
  form.addEventListener('submit',async e=>{
   e.preventDefault();const action=form.dataset.newsletterForm,email=form.querySelector('input[type=email]').value,output=form.querySelector('[role=status]'),button=form.querySelector('button[type=submit]'),consent=form.querySelector('[name=consent]')?.checked===true;
   button.disabled=true;output.textContent='Saving…';
   try{await submit({action,email,consent,source:'page',website:form.querySelector('[name=website]')?.value||''});form.reset();output.textContent=action==='subscribe'?'Thanks! If eligible, your request is saved. We will require email confirmation before sending newsletters.':'Your withdrawal request has been processed. If your address was on our list, it has been removed from pending delivery.';}
   catch(err){output.textContent=err.message;}finally{button.disabled=false;}
  });
 }
})();