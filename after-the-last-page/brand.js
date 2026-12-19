/* Local preferences and the small-screen navigation. */
(()=>{
 const root=document.documentElement;let saved;try{saved=localStorage.getItem('atlp-theme');}catch{}
 if(saved==='dark'||saved==='light')root.dataset.theme=saved;else root.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 function update(){const b=document.getElementById('theme-toggle');if(b){b.textContent=root.dataset.theme==='dark'?'☀ Light':'☾ Dark';b.setAttribute('aria-label','Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode');}document.querySelector('meta[name="theme-color"]')?.setAttribute('content',root.dataset.theme==='dark'?'#211b20':'#f7f2eb');}
 document.addEventListener('DOMContentLoaded',()=>{
  update();document.getElementById('theme-toggle')?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('atlp-theme',root.dataset.theme);}catch{}update();});
  const menu=document.getElementById('nav-toggle'),nav=document.getElementById('site-nav');if(menu&&nav){menu.hidden=false;nav.classList.add('collapsible');menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);};}
 });
})();
