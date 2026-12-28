import {$} from './dom.js';
import {POWER,FUN} from './config.js';
import {clamp,fmt} from './utils.js';
import {state,rivals} from './state.js';
import {track,PATHS} from './track.js';
import {BOX,MIDX,MIDZ,CUTS} from './map.js';
import {boxes} from './powerups.js';
import {ORD,place} from './standings.js';
import {SET} from './settings.js';
import {reel} from './reel.js';
import {gap,ghostAt,duel} from './ghost.js';
import {hazards} from './hazards.js';
import {STATION} from './station.js';
import {ready} from './pumps.js';

/* ---------- HUD ---------- */
const mg=$('map').getContext('2d'),SC=Math.min(192/(BOX[2]-BOX[0]),198/(BOX[3]-BOX[1])),mx=x=>108+(x-MIDX)*SC,mz=z=>112+(z-MIDZ)*SC,marks=[...document.querySelectorAll('#tide span')];
export function hud(){
  reel();
  $('hud').classList.toggle('quiet',state.mode==='intro'||state.mode==='done');
  $('splash').style.opacity=clamp(state.b.blind*1.4,0,.86);$('splash').style.transform=`translateY(${(POWER.blind-state.b.blind)*3}%)`;
  $('place').textContent=state.solo?'':ORD[place()-1];const hot=state.drift>FUN.driftMin||state.b.burst>0;$('boostbar').classList.toggle('hot',hot);$('B').classList.toggle('hot',hot);$('B').classList.toggle('empty',state.b.boost<.02);
  $('lap').textContent=SET.kind==='practice'?state.b.lap:Math.min(state.b.lap,3)+'/3';$('time').textContent=fmt(state.time);
  const d=state.mode==='race'?gap():null,k=$('gap');k.textContent=d===null?'Time':(duel.on?duel.name:'Ghost')+' '+(d<0?'−':'+')+Math.abs(d).toFixed(1);k.className=d===null?'':d<0?'ahead':'behind';
  $('fill').style.height=clamp(24+(state.level-1)*25,0,100)+'%';marks.forEach((m,i)=>m.classList.toggle('on',i===(state.level<1.8?0:state.level<3?1:2)));
  $('pumps').hidden=!(state.pump>0);if(state.pump>0)$('pumps').textContent='Pumps '+Math.ceil(state.pump);
  $('boostbar').firstElementChild.style.width=state.b.boost*100+'%';$('B').style.setProperty('--k',state.b.boost.toFixed(3));
  const g=mg;g.clearRect(0,0,216,224);g.lineCap=g.lineJoin='round';
  const P=(p,w,c,cl)=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](mx(q[0]),mz(q[1])));cl&&g.closePath();g.lineWidth=w;g.strokeStyle=c;g.stroke()};
  P(track,17,'#0b1638',1);P(track,10,'#fff8ea',1);
  CUTS.forEach((c,i)=>P(PATHS[i+1].pts.slice(4,-4),7,(c.kind==='bridge'?state.bA:state.bB)?'#35c486':'#d8392b'));
  g.fillStyle='#c0762f';for(const q of boxes)if(q.off<=0&&state.boxes)g.fillRect(mx(q.x)-2.5,mz(q.z)-2.5,5,5);
  if(STATION){const x=mx(STATION.mid[0]),z=mz(STATION.mid[1]),on=state.pump>0||(ready()&&state.T%1<.6);g.fillStyle=on?'#3dff9a':'#1d7a56';g.fillRect(x-8,z-8,16,16);g.lineWidth=3;g.strokeStyle='#fff';g.strokeRect(x-8,z-8,16,16)}
  for(const q of hazards)if(q.up>.3){g.beginPath();g.arc(mx(q.x),mz(q.z),q.kind==='ref'?4:6,0,7);g.fillStyle='#ff8a1f';g.fill();g.lineWidth=2;g.strokeStyle='#0b1638';g.stroke()}
  const h=ghostAt();if(h){g.beginPath();g.arc(mx(h.x),mz(h.z),6,0,7);g.fillStyle='#bdf1f4b0';g.fill();g.lineWidth=2.5;g.strokeStyle='#0b1638';g.stroke()}
  for(const v of rivals()){g.beginPath();g.arc(mx(v.x),mz(v.z),6.5,0,7);g.fillStyle=v.hull;g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
  g.beginPath();g.arc(mx(state.b.x),mz(state.b.z),10,0,7);g.fillStyle='#d8392b';g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke()}
