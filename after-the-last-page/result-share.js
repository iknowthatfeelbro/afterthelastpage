/* Public links contain only a quiz identifier and outcome, never quiz answers. */
const resultShare = (() => {
  const params = new URLSearchParams(location.search);
  function clear() {
    const url = new URL(location.href);
    if (!url.searchParams.has('result')) return;
    url.searchParams.delete('result');
    history.replaceState(history.state, '', url);
  }
  async function copy(button, token, anchor = '') {
    const url = new URL(location.pathname, 'https://afterlastpage.com');
    url.searchParams.set('result', token);
    url.hash = anchor;
    const slot = button.closest('[data-sharing]').querySelector('[data-share-feedback]');
    if(navigator.share){try{await navigator.share({title:'My After the Last Page quiz result',url:url.href});window.atlpEvent?.('share',{content_type:'quiz_result'});slot.textContent='';return;}catch(e){if(e.name==='AbortError')return;}}
    try {
      await navigator.clipboard.writeText(url.href);
      window.atlpEvent?.('share',{content_type:'quiz_result',method:'copy'});slot.textContent = 'Result link copied.';
    } catch {
      slot.textContent = '';
      const label = document.createElement('label');
      label.textContent = 'Copy this result link: ';
      const field = document.createElement('input');
      field.type = 'url';
      field.readOnly = true;
      field.value = url.href;
      label.append(field);
      slot.append(label);
      field.focus();
      field.select();
    }
  }
  // Load only the original same-origin art; a missing image falls back to the brand ornament.
  async function loadPortrait(path) {
    if (typeof path !== 'string' || !/^\/assets\/quiz-characters\/[a-z-]+\.webp$/.test(path)) return null;
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = path;
    });
  }
  function buildCard({label, name, description}, portrait = null) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, '#230f20'); bg.addColorStop(.45, '#51213d'); bg.addColorStop(1, '#210f22');
    ctx.fillStyle = bg; ctx.fillRect(0,0,1080,1920);
    const glow = ctx.createRadialGradient(540,380,40,540,380,620);
    glow.addColorStop(0,'#a8466d77'); glow.addColorStop(1,'#a8466d00');
    ctx.fillStyle = glow; ctx.fillRect(0,0,1080,1920);

    ctx.strokeStyle = '#b96d8a'; ctx.lineWidth = 2;
    ctx.strokeRect(55,55,970,1810); ctx.strokeStyle='#70405d'; ctx.strokeRect(73,73,934,1774);
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const text = (copy,y,font,color='#fff0ed') => {
      ctx.font=font; ctx.fillStyle=color; ctx.fillText(copy,540,y);
    };
    const wrap = (copy,font,width) => {
      ctx.font=font;
      const lines=[]; let line='';
      for (const word of copy.trim().split(/\s+/)) {
        const next = line ? line+' '+word : word;
        if (line && ctx.measureText(next).width > width) { lines.push(line); line=word; }
        else line=next;
      }
      if (line) lines.push(line);
      return lines;
    };
    const centeredBlock = (copy,centerY,maxWidth,maxHeight,size,weight,family,color) => {
      let lines, font, step;
      do {
        font = weight+' '+size+'px '+family;
        lines=wrap(copy,font,maxWidth); step=size*1.21;
        if (lines.length*step <= maxHeight && lines.every(line=>ctx.measureText(line).width<=maxWidth)) break;
        size-=2;
      } while (size>20);
      lines.forEach((line,i)=>text(line,centerY+(i-(lines.length-1)/2)*step,font,color));
    };
    const star = (x,y,r) => {
      ctx.beginPath(); ctx.moveTo(x,y-r); ctx.quadraticCurveTo(x+3,y-3,x+r,y);
      ctx.quadraticCurveTo(x+3,y+3,x,y+r); ctx.quadraticCurveTo(x-3,y+3,x-r,y);
      ctx.quadraticCurveTo(x-3,y-3,x,y-r); ctx.fillStyle='#ffa5c0'; ctx.fill();
    };
    if (portrait) {
      // The website portrait and downloaded card use the same local source.
      const size=420,x=330,y=220;
      ctx.save();
      ctx.beginPath(); ctx.rect(x,y,size,size); ctx.clip();
      ctx.drawImage(portrait,x,y,size,size);
      ctx.restore();
      ctx.strokeStyle='#d49aac';ctx.lineWidth=3;ctx.strokeRect(x,y,size,size);
    } else {
      // Crescent, stars and circular ornament echo the site's homepage.
      ctx.beginPath(); ctx.arc(540,425,142,0,Math.PI*2); ctx.strokeStyle='#b86e8c'; ctx.stroke();
      ctx.beginPath(); ctx.arc(540,425,165,0,Math.PI*2); ctx.strokeStyle='#77455f'; ctx.stroke();
      ctx.beginPath(); ctx.arc(540,425,82,.30*Math.PI,1.64*Math.PI); ctx.quadraticCurveTo(505,440,540+82*Math.cos(.30*Math.PI),425+82*Math.sin(.30*Math.PI)); ctx.fillStyle='#ffd1db'; ctx.fill();
      [[344,390,15],[735,455,19],[670,290,11],[400,548,10],[739,345,7]].forEach(args=>star(...args));
    }
    text('After the Last Page.',180,'bold 48px Georgia, serif');
    centeredBlock(label.toUpperCase(),690,820,96,35,'bold','system-ui, sans-serif','#ffa5c0');
    centeredBlock(name,925,840,340,104,'bold','Georgia, serif','#fff0ed');
    ctx.strokeStyle='#c883a0'; ctx.beginPath(); ctx.moveTo(310,1144); ctx.lineTo(770,1144); ctx.stroke();
    centeredBlock(description,1365,790,330,46,'normal','Georgia, serif','#edc4cf');
    text('Find your result at',1650,'italic 39px Georgia, serif','#edc4cf');
    text('afterlastpage.com',1715,'bold 32px system-ui, sans-serif','#ffa5c0');
    return canvas;
  }
  async function download(button, data) {
    const slot = button.closest('[data-sharing]').querySelector('[data-share-feedback]');
    button.disabled = true;
    slot.textContent = 'Creating your story card…';
    try {
      const portrait = await loadPortrait(data.portrait);
      const canvas = buildCard(data, portrait);
      const blob = await new Promise((resolve,reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG unavailable')), 'image/png'));
      const filename='after-the-last-page-' + data.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '.png';
      if(button.dataset.nativeCard==='true' && typeof File!=='undefined' && navigator.canShare && navigator.share){
        const file=new File([blob],filename,{type:'image/png'});
        if(navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:data.label});window.atlpEvent?.('share',{content_type:'quiz_result'});slot.textContent='';return;}catch(e){if(e.name==='AbortError'){slot.textContent='Share cancelled.';return;}}}
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      window.atlpEvent?.('card_download');slot.textContent = 'Story card ready. Share the downloaded PNG on your favorite app.';
    } catch {
      slot.textContent = 'Could not create the image in this browser. You can still copy the result link.';
    } finally {
      button.disabled = false;
    }
  }
  return {
    token: params.get('result') || '', clear, copy, download,
    controls: '<div class="share-result" data-sharing><div class="share-buttons"><button class="pill primary" data-download data-native-card="true" type="button">Share or save story card</button><button class="pill secondary" data-share type="button">Share result link</button></div><p data-share-feedback role="status"></p></div>',
  };
})();
