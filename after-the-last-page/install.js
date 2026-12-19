(()=>{
 let promptEvent;
 const ready=()=>{const install=document.getElementById('install-app'),status=document.getElementById('install-status');
  if(!install)return;
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone){install.hidden=true;status.textContent='You are using the installed web app.';return;}
  install.hidden=!promptEvent;
  install.onclick=async()=>{if(!promptEvent)return;const event=promptEvent;promptEvent=null;install.hidden=true;try{event.prompt();const result=await event.userChoice;status.textContent=result.outcome==='accepted'?'Installation requested.':'Installation dismissed.';}catch{status.textContent='Use your browser menu to add the website to your home screen.';}};
 };
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;ready();});
 window.addEventListener('appinstalled',()=>{promptEvent=null;ready();});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
