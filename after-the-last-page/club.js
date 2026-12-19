/* The bracket is a local interactive game, not a fabricated public leaderboard. */
(()=>{
 const root=document.getElementById('bracket');if(!root)return;
 const entrants=['Xaden Riorson','Cardan Greenbriar','Rhysand','Ruhn Danaan','Ilya Rozanov','Shane Hollander','Aaron Blackford','Nate Hawkins'];
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 let round=entrants.slice(),winners=[],step=0,stage=1;
 function render(){
  root.replaceChildren();
  if(round.length===1){root.append(node('p','YOUR FICTIONAL CHAMPION','kicker'),node('h2',round[0]),node('p','The bracket has spoken. The group chat may disagree.'));const reset=node('button','Start another bracket','pill secondary');reset.type='button';reset.onclick=()=>{round=entrants.slice();winners=[];step=0;stage=1;render();};root.append(reset);return;}
  root.append(node('p',['','ROUND ONE','SEMIFINAL','FINAL'][stage]+' / MATCH '+(step+1)+' OF '+round.length/2,'kicker'));
  const choices=node('div',undefined,'bracket-choices');const pair=round.slice(step*2,step*2+2);
  for(const name of pair){const b=node('button',name,'pill secondary');b.type='button';b.onclick=()=>{winners.push(name);step++;if(step===round.length/2){round=winners;winners=[];step=0;stage++;}render();};choices.append(b);}
  root.append(choices);const reset=node('button','Restart bracket','hub-close');reset.type='button';reset.onclick=()=>{round=entrants.slice();winners=[];step=0;stage=1;render();};root.append(reset);
 }
 render();
})();
