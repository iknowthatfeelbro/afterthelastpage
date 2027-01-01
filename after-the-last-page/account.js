/* No analytics on credential pages; credentials are only sent to the same-origin account API. */
(()=>{
 const $=id=>document.getElementById(id),account=window.ATLPAccount,notice=$('account-message');
 if(!account)return;
 const inform=value=>{notice.textContent=value;};
 let busy=false,showingCode=false;
 function render(){
  const signed=!!account.current,hasPassword=!!account.current?.hasPassword;
  $('account-guest').hidden=signed||account.mode==='loading';
  $('account-signed').hidden=!signed;
  $('account-loading').hidden=account.mode!=='loading';
  $('account-name').textContent=account.current?.username||'';
  $('import-guest').disabled=!signed||!account.hasGuestData||busy;
  $('discard-unsynced').hidden=!account.pending||!account.problem;
  $('change-heading').textContent=hasPassword?'Change your password':'Upgrade from your login key';
  $('change-hint').textContent=hasPassword?'Changing your password signs out your other devices.':'Keep your existing reading room and choose a password instead of your old login key.';
  $('current-label').textContent=hasPassword?'Current password':'Original login key';
  if(signed&&!hasPassword)$('change-details').open=true;
  if(!signed&&!showingCode)$('account-keys').hidden=true;
 }
 function credentials(response){
  if(!response.recoveryKey)return;
  showingCode=true;$('account-keys').hidden=false;
  $('generated-recovery').value=response.recoveryKey;
  $('account-keys').scrollIntoView({block:'start'});
 }
 $('copy-recovery').onclick=async()=>{try{await navigator.clipboard.writeText($('generated-recovery').value);inform('Recovery code copied. Keep it somewhere private.');}catch{$('generated-recovery').select();inform('Select and copy the recovery code.');}};
 $('download-recovery').onclick=()=>{
  if(!showingCode||!$('generated-recovery').value)return;
  const blob=new Blob(['After the Last Page reader recovery code\nUsername: '+(account.current?.username||'')+'\nRecovery code: '+$('generated-recovery').value+'\nKeep private. This code can reset your password.\n'],{type:'text/plain'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='after-the-last-page-recovery.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);inform('Recovery code saved as a file. Keep it private.');
 };
 $('hide-keys').onclick=()=>{showingCode=false;$('generated-recovery').value='';$('account-keys').hidden=true;inform('Recovery code hidden. It cannot be shown again.');};
 document.querySelectorAll('[data-show-password]').forEach(box=>box.addEventListener('change',()=>{const field=$(box.dataset.showPassword);if(field)field.type=box.checked?'text':'password';}));
 const opt=$('signup-newsletter'),emailField=$('signup-newsletter-email'),emailWrap=$('signup-newsletter-field');function newsletterToggle(){const checked=opt.checked;emailWrap.hidden=!checked;emailField.disabled=!checked;emailField.required=checked;if(!checked)emailField.value='';}opt.addEventListener('change',newsletterToggle);newsletterToggle();

 // Keep validation with the field rather than relying on browser popups.
 const validationForms=['login-form','signup-form','recover-form','change-password-form'];
 const fieldsWithErrors=new Map(),formErrors=new Map();
 const lengthFields=new Set(['signup-password','recover-password','new-password']);
 function attachError(field){
  if(fieldsWithErrors.has(field))return fieldsWithErrors.get(field);
  if(!field.id)field.id=field.form.id+'-field-'+field.form.elements.length+'-'+fieldsWithErrors.size;
  const msg=document.createElement('p');msg.className='field-error';msg.id=field.id+'-error';msg.hidden=true;msg.setAttribute('aria-live','polite');
  (field.closest('label')||field).after(msg);
  const described=field.getAttribute('aria-describedby');field.setAttribute('aria-describedby',[described,msg.id].filter(Boolean).join(' '));
  fieldsWithErrors.set(field,msg);return msg;
 }
 function fieldError(field,message=''){
  const msg=attachError(field);msg.textContent=message;msg.hidden=!message;
  if(message)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');
 }
 function formError(form,message=''){
  let msg=formErrors.get(form);
  if(!msg){msg=document.createElement('p');msg.className='form-error';msg.setAttribute('aria-live','polite');msg.hidden=true;form.append(msg);formErrors.set(form,msg);}
  msg.textContent=message;msg.hidden=!message;
 }
 function fieldProblem(field){
  if(field.disabled||!field.willValidate)return '';
  const value=field.value||'',valid=field.validity;
  if(lengthFields.has(field.id)){
   const count=Array.from(value.normalize('NFC')).length;
   if(count<8)return 'Password must be at least 8 characters.';
   if(count>128)return 'Password must be 128 characters or fewer.';
  }
  if(valid.valueMissing)return field.type==='checkbox'?'Please agree to the terms and privacy policy.':field.type==='password'?'Please enter your password.':field.type==='email'?'Please enter your email address.':'Please fill in this field.';
  if(valid.patternMismatch||valid.tooShort){
   if(field.id.endsWith('username'))return 'Use 3–24 letters, numbers or underscores.';
   if(field.id==='recover-key')return 'Enter your 48-character recovery code.';
  }
  if(valid.typeMismatch&&field.type==='email')return 'Enter a valid email address.';
  return valid.valid?'':(field.validationMessage||'Please check this field.');
 }
 function validateForm(form){
  formError(form);let first=null;
  for(const field of form.querySelectorAll('input')){
   if(field.disabled||!field.willValidate)continue;
   const message=fieldProblem(field);fieldError(field,message);
   if(message&&!first)first=field;
  }
  if(first){first.focus();return false;}
  return true;
 }
 for(const id of validationForms){
  const form=$(id);form.noValidate=true;
  for(const field of form.querySelectorAll('input')){
   if(field.type==='checkbox'&&!field.required&&!field.id)continue;
   field.addEventListener('input',()=>{if(fieldsWithErrors.has(field)&&field.getAttribute('aria-invalid')==='true')fieldError(field,fieldProblem(field));formError(form);});
   field.addEventListener('change',()=>{if(fieldsWithErrors.has(field)&&field.getAttribute('aria-invalid')==='true')fieldError(field,fieldProblem(field));});
  }
 }
 function clearValidation(form){
  for(const field of form.querySelectorAll('input'))if(fieldsWithErrors.has(field))fieldError(field);
  formError(form);
 }
 function reportFormError(form,e){
  const message=e.message||'Unable to complete this request. Please try again.';
  if(form.id==='login-form'&&e.status===401){fieldError($('login-key'),'Incorrect username or password. Please try again.');$('login-key').focus();return;}
  if(form.id==='signup-form'&&e.status===409&&/username/i.test(message)){fieldError($('signup-username'),message);return;}
  if(/password|predictable/i.test(message)&&e.status===400){
   const field=form.id==='signup-form'?$('signup-password'):form.id==='recover-form'?$('recover-password'):form.id==='change-password-form'?$('new-password'):null;
   if(field){fieldError(field,message);return;}
  }
  if(form.id==='change-password-form'&&e.status===401){fieldError($('current-password'),message);return;}
  formError(form,message);
 }
 function resetForm(form){clearValidation(form);form.reset();if(form.id==='signup-form')newsletterToggle();form.querySelectorAll('[data-show-password]').forEach(box=>{const field=$(box.dataset.showPassword);if(field)field.type='password';});}
 async function run(fn,form=null){
  if(busy)return;busy=true;render();document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=true);inform('Working…');
  try{await fn();}catch(e){if(form){inform('');reportFormError(form,e);}else inform(e.message||'Unable to complete this request.');}
  finally{busy=false;document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=false);render();}
 }
 $('signup-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;if(!validateForm(form))return;const username=$('signup-username').value,password=$('signup-password').value;const wantsNewsletter=opt.checked,email=emailField.value;run(async()=>{const response=await account.action({action:'signup',username,password});try{sessionStorage.setItem('reader-created','1')}catch{}resetForm(form);credentials(response);if(wantsNewsletter){try{await window.ATLPNewsletter.submit({action:'subscribe',email,consent:true,source:'account'});inform('Account created. Your newsletter request was saved; email confirmation will be required before delivery.');}catch{inform('Account created. Your newsletter request could not be saved. Open the Newsletter section to try again.');}}else inform('Account created. Welcome to your reading room!');},form);};
 $('login-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;if(!validateForm(form))return;const username=$('login-username').value,password=$('login-key').value;run(async()=>{await account.action({action:'login',username,password});resetForm(form);inform('Signed in. Your saved reading data is ready.');},form);};
 $('recover-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;if(!validateForm(form))return;const username=$('recover-username').value,key=$('recover-key').value,password=$('recover-password').value;run(async()=>{const response=await account.action({action:'recover',username,key,password});resetForm(form);credentials(response);inform('Password reset. Save your new recovery code. Other sessions have been revoked.');},form);};
 $('change-password-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;if(!validateForm(form))return;const currentPassword=$('current-password').value,newPassword=$('new-password').value,owner=account.current?.id;if(!owner)return;run(async()=>{await account.action({action:'change-password',owner,currentPassword,newPassword});resetForm(form);$('change-details').open=false;inform('Password updated. Other sessions have been revoked.');},form);};
 $('account-logout').onclick=()=>run(async()=>{await account.action({action:'logout'});$('hide-keys').click();inform('Signed out. Account data is no longer in this tab.');});
 $('import-guest').onclick=()=>run(async()=>{if(await account.importGuest())inform('Device reading data imported. Existing account entries were kept.');else inform('Some data is waiting to sync. Retry before leaving.');});
 $('export-account').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'atlp-reader-backup',version:1,exportedAt:new Date().toISOString(),data:account.snapshot})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='after-the-last-page-reader-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 if($('restore-account-form'))$('restore-account-form').onsubmit=e=>{
  e.preventDefault();const form=e.currentTarget,file=$('restore-account-file').files[0],owner=account.current?.id;
  if(!file||!owner)return;if(file.size>750000){inform('That backup is too large.');return;}
  run(async()=>{let backup;try{backup=JSON.parse(await file.text());}catch{throw Error('Choose a valid After the Last Page reading data backup.');}
   if(account.current?.id!==owner)throw Error('Account changed; select your backup again.');
   await account.action({action:'restore',owner,backup});form.reset();inform('Backup merged. Existing books and preferences were preserved.');});
 };
 $('discard-unsynced').onclick=()=>{if(!confirm('Discard unsynced changes in this tab? Export your reading data first if you need a copy.'))return;try{account.discardPending();inform('Unsynced changes discarded.');}catch(e){inform(e.message);}};
 $('delete-account-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,currentPassword=$('delete-key').value,owner=account.current?.id;if(!owner)return;run(async()=>{await account.action({action:'delete',owner,currentPassword});form.reset();$('hide-keys').click();inform('Your account and private reading data were deleted. Previously approved public comments are not deleted.');});};
 document.addEventListener('atlp-account-change',render);render();
})();