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
 function resetForm(form){form.reset();if(form.id==='signup-form')newsletterToggle();form.querySelectorAll('[data-show-password]').forEach(box=>{const field=$(box.dataset.showPassword);if(field)field.type='password';});}
 async function run(fn){
  if(busy)return;busy=true;render();document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=true);inform('Working…');
  try{await fn();}catch(e){inform(e.message||'Unable to complete this request.');}
  finally{busy=false;document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=false);render();}
 }
 $('signup-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,username=$('signup-username').value,password=$('signup-password').value;const wantsNewsletter=opt.checked,email=emailField.value;run(async()=>{const response=await account.action({action:'signup',username,password});resetForm(form);credentials(response);if(wantsNewsletter){try{await window.ATLPNewsletter.submit({action:'subscribe',email,consent:true,source:'account'});inform('Account created. Your newsletter request was saved; email confirmation will be required before delivery.');}catch{inform('Account created. Your newsletter request could not be saved. Open the Newsletter section to try again.');}}else inform('Account created. Welcome to your reading room!');});};
 $('login-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,username=$('login-username').value,password=$('login-key').value;run(async()=>{await account.action({action:'login',username,password});resetForm(form);inform('Signed in. Your saved reading data is ready.');});};
 $('recover-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,username=$('recover-username').value,key=$('recover-key').value,password=$('recover-password').value;run(async()=>{const response=await account.action({action:'recover',username,key,password});resetForm(form);credentials(response);inform('Password reset. Save your new recovery code. Other sessions have been revoked.');});};
 $('change-password-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,currentPassword=$('current-password').value,newPassword=$('new-password').value,owner=account.current?.id;if(!owner)return;run(async()=>{await account.action({action:'change-password',owner,currentPassword,newPassword});resetForm(form);$('change-details').open=false;inform('Password updated. Other sessions have been revoked.');});};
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