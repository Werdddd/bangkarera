import {$} from './dom.js';
import {RIVALS,TUNE,BRIDGE_CLOSES,ROOFS_OPEN} from './config.js';
import {fmt} from './utils.js';
import {state,input} from './state.js';
import {uni,scene} from './scene.js';
import {solids} from './town.js';
import {sgA,sgB} from './signs.js';
import {lilies,drums,fish} from './floaters.js';
import {boxes,slicks,throws} from './powerups.js';
import {tone,audio,cheer,fanfare} from './sound.js';
import {MAP,slot} from './map.js';
import {showItem,say} from './messages.js';
import {place,board,ORD} from './standings.js';
import {resetGhost,saveGhost,ghostTime} from './ghost.js';

/* ---------- race flow: reset, start, laps, finish ---------- */
// Best times from the old made-up track do not count on the real streets.
try{if(localStorage.getItem('bangka-track')!=='2'){localStorage.removeItem('bangka-best');localStorage.setItem('bangka-track','2')}}catch(e){}
const spawn=(x,z)=>({x,z,a:0,vx:0,vz:0,w:0,boost:.5,burst:0,roll:0,pitch:0,y:1,hit:0,on:false,stuck:0,still:0,ax:x,az:z,wake:0,lap:1,gate:0,route:0,prog:0,fin:0,waved:0,mass:1,nf:0,item:null,useT:0,spin:0,blind:0,sweep:0,safe:0});
export function reset(){state.b=spawn(2.8,MAP.start+15);[[-2.8,MAP.start+15],[2.8,MAP.start+6],[-2.8,MAP.start+6]].forEach((p,i)=>Object.assign(RIVALS[i],spawn(...p),{mass:[1,1.7,1][i]}));
  state.level=TUNE.level[0];state.time=0;state.laps=[];state.wrong=state.drift=state.skim=state.ride=0;state.surge=null;uni.uA.value=0;state.hitAt=-9;solids.forEach(q=>q.near=null);state.lastSplash=-9;resetGhost();boxes.forEach(q=>q.off=0);lilies.forEach(q=>q.off=0);while(slicks.length)scene.remove(slicks.pop().o);while(throws.length)scene.remove(throws.pop().o);showItem();
  drums.forEach(d=>{d.x=d.X;d.z=d.Z;d.vx=d.vz=0});fish.forEach(q=>q.off=0);boards()}
export function boards(){const A=state.level<=BRIDGE_CLOSES,B=state.level>=ROOFS_OPEN;
  if(A!==state.bA){state.bA=A;sgA.repaint('Shortcut',A?'#1f8a5b':'#d8392b','#fff',A?'Low bridge: open':'Low bridge: too low')}
  if(B!==state.bB){state.bB=B;sgB.repaint('Shortcut',B?'#1f8a5b':'#d8392b','#fff',B?'Rooftops: open':'Rooftops: blocked')}}
export function crossed(){state.laps.push(state.time-state.laps.reduce((a,c)=>a+c,0));state.b.lap++;
  if(state.b.lap>TUNE.laps){finish();return}
  tone(440,880,.5);cheer(.7);
  say('Tumataas ang tubig!',state.b.lap===2?'Rooftop shortcut opens this lap':'Bridge is blocked. Ride over the jeepneys!',3.4)}
function finish(){const pl=place();state.b.fin=state.time;state.mode='done';state.b.lap=3;
  board();
  fanfare(pl===1);cheer(pl===1?1.6:1);let best=null;try{best=+localStorage.getItem(slot('bangka-best'))||null}catch(e){}
  const rec=!best||state.time<best;if(rec)try{localStorage.setItem(slot('bangka-best'),state.time)}catch(e){}
  const first=!ghostTime(),fresh=saveGhost();
  $('total').textContent=pl===1?'Panalo!':ORD[pl-1]+' place';$('best').textContent=rec?'New best time: '+fmt(state.time):fmt(state.time)+'. Your best: '+fmt(best);
  if(fresh)$('best').textContent+=first?'. Race again to chase your ghost.':'. Your ghost is now this run.';
  $('laps').innerHTML=state.laps.map((l,i)=>`<div>Lap ${i+1}<b>${fmt(l)}</b></div>`).join('');
  $('ttl').style.visibility='hidden';$('res').hidden=false;$('lead').hidden=true;$('start').textContent='Race again';$('hud').hidden=true;$('menu').hidden=false}
export function begin(){audio();reset();state.mode='count';state.count=3.01;$('menu').hidden=true;$('hud').hidden=false;for(const k in input)input[k]=0;state.snap=true;say('3','',1);tone(330,330,.18);document.activeElement?.blur()}
