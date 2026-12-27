import {$} from './dom.js';
import {POWER} from './config.js';
import {state} from './state.js';
import {ICON,LABEL,NOTE,KINDS} from './powerups.js';
import {tone} from './sound.js';

/* ---------- the reel at the top: spins through the power-ups, slows down and lands on yours ---------- */
const N=16,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,svg=k=>`<svg viewBox="0 0 48 44" aria-hidden="true">${ICON[k]}</svg>`;
let spinning=false,last=0,until=0;
export function stopReel(){spinning=false;until=0;$('reel').hidden=true}
export function reel(){                                           // called every frame during a race
  const b=state.b,box=$('reel');
  if(b.reel>0){
    if(!spinning){spinning=true;last=0;box.hidden=false;box.className='';$('reelname').textContent='';$('reelnote').textContent='';
      const o=Math.random()*KINDS.length|0,l=Array.from({length:N},(_,i)=>KINDS[(i*3+o)%KINDS.length]);if(l[N-2]===b.next)l[N-2]=KINDS[(KINDS.indexOf(b.next)+1)%KINDS.length];l[N-1]=b.next;$('strip').innerHTML=l.map(svg).join('')}
    const t=1-b.reel/POWER.reel,k=(1-(1-t)**2.6)*(N-1);            // fast at first, then slower and slower
    $('strip').style.transform=`translateY(${-(calm?N-1:k)/N*100}%)`;
    if((k+.5|0)!==last){last=k+.5|0;tone(500+last*28,420+last*28,.05,'square',.07)}
    return}
  if(spinning){spinning=false;                                     // landed
    if(!b.item){stopReel();return}
    until=state.T+2.6;$('strip').style.transform=`translateY(${-(N-1)/N*100}%)`;box.className='won';$('reelname').textContent=LABEL[b.item]+'!';$('reelnote').textContent=NOTE[b.item];
    [784,988,1318].forEach((f,i)=>tone(f,f,.16,'triangle',.2,i*.07))}
  if(until&&(state.T>until||!b.item))stopReel()}
