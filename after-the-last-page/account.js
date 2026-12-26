/* Only this page ever displays generated credential material. No analytics script is loaded here. */
(()=>{
 const $=id=>document.getElementById(id),account=window.ATLPAccount,notice=$('account-message');
 if(!account)return;
 const inform=(value)=>{notice.textContent=value;};
 let busy=false,showingKeys=false;
 function render(){
  const signed=!!account.current;
  $('account-guest').hidden=signed||account.mode==='loading';
  $('account-signed').hidden=!signed;
  $('account-loading').hidden=account.mode!=='loading';
  $('account-name').textContent=account.current?.username||'';
  $('import-guest').disabled=!signed||!account.hasGuestData||busy;$('discard-unsynced').hidden=!account.pending||!account.problem;
  if(!signed&&!showingKeys)$('account-keys').hidden=true;
 }
 function credentials(response){
  showingKeys=true;$('account-keys').hidden=false;
  $('generated-access').value=response.accessKey;$('generated-recovery').value=response.recoveryKey;
  $('account-keys').scrollIntoView({block:'start'});$('generated-access').focus();
 }
 $('copy-access').onclick=async()=>{try{await navigator.clipboard.writeText($('generated-access').value);inform('Login key copied. Store it in your password manager.');}catch{ $('generated-access').select();inform('Select and copy the login key.');}};
 $('copy-recovery').onclick=async()=>{try{await navigator.clipboard.writeText($('generated-recovery').value);inform('Recovery key copied. Store it separately.');}catch{$('generated-recovery').select();inform('Select and copy the recovery key.');}};
 $('hide-keys').onclick=()=>{showingKeys=false;$('generated-access').value='';$('generated-recovery').value='';$('account-keys').hidden=true;inform('Keys hidden. They cannot be shown again.');};
 async function run(fn){
  if(busy)return;busy=true;render();document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=true);inform('Working…');
  try{await fn();}catch(e){inform(e.message||'Unable to complete this request.');}
  finally{busy=false;document.querySelectorAll('#account-guest button,#account-signed button').forEach(x=>x.disabled=false);render();}
 }
 $('signup-form').onsubmit=e=>{e.preventDefault();const username=$('signup-username').value;run(async()=>{const response=await account.action({action:'signup',username});e.target.reset();credentials(response);inform('Account created. Save both keys before leaving this page.');});};
 $('login-form').onsubmit=e=>{e.preventDefault();const username=$('login-username').value,key=$('login-key').value;run(async()=>{await account.action({action:'login',username,key});e.target.reset();inform('Signed in. Your saved reading data is ready.');});};
 $('recover-form').onsubmit=e=>{e.preventDefault();const username=$('recover-username').value,key=$('recover-key').value;run(async()=>{const response=await account.action({action:'recover',username,key});e.target.reset();credentials(response);inform('New keys created. Old keys and sessions have been revoked. Save both new keys.');});};
 $('account-logout').onclick=()=>run(async()=>{await account.action({action:'logout'});$('hide-keys').click();inform('Signed out. Account data is no longer in this tab.');});
 $('import-guest').onclick=()=>run(async()=>{if(await account.importGuest())inform('Device reading data imported. Existing account entries were kept.');else inform('Some data is waiting to sync. Retry before leaving.');});
 $('export-account').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'atlp-reader-backup',version:1,exportedAt:new Date().toISOString(),data:account.snapshot})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='after-the-last-page-reader-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 if($('restore-account-form'))$('restore-account-form').onsubmit=e=>{
  e.preventDefault();const file=$('restore-account-file').files[0],owner=account.current?.id;
  if(!file||!owner)return;
  if(file.size>750000){inform('That backup is too large. Use a reading data export from this site.');return;}
  run(async()=>{
   let backup;try{backup=JSON.parse(await file.text());}catch{throw Error('This file is not valid JSON. Choose an After the Last Page reading backup.');}
   if(account.current?.id!==owner)throw Error('Account changed; select your backup again.');
   await account.action({action:'restore',owner,backup});
   e.target.reset();inform('Backup merged. Existing books and preferences were preserved.');
  });
 };
 $('discard-unsynced').onclick=()=>{if(!confirm('Discard unsynced changes in this tab? Export your reading data first if you need a copy.'))return;try{account.discardPending();inform('Unsynced changes discarded.');}catch(e){inform(e.message);}};
 $('delete-account-form').onsubmit=e=>{e.preventDefault();const key=$('delete-key').value;if(!account.current)return;run(async()=>{await account.action({action:'delete',owner:account.current.id,key});e.target.reset();$('hide-keys').click();inform('Your account and private reading data were deleted. Previously approved public comments are not deleted.');});};
 document.addEventListener('atlp-account-change',render);render();
})();
