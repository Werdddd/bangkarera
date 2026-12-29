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
import {SET,modeOf} from './settings.js';
import {show} from './screens.js';
import {stopReel} from './reel.js';
import {startCoach} from './coach.js';
import {STATION} from './station.js';
import {byItself} from './pumps.js';
import {count} from './visits.js';
import {celebrate,endParty} from './party.js';
import {clearHazards} from './hazards.js';
import {resetGhost,saveGhost,ownTime,canShare,duel} from './ghost.js';

const INTRO=2.6;                                                  // seconds the name of the place stays up
/* ---------- race flow: reset, start, laps, finish ---------- */
// Best times from the old made-up track do not count on the real streets.
try{if(localStorage.getItem('bangka-track')!=='2'){localStorage.removeItem('bangka-best');localStorage.setItem('bangka-track','2')}}catch(e){}
const spawn=(x,z)=>({x,z,a:0,vx:0,vz:0,w:0,boost:.5,burst:0,roll:0,pitch:0,y:1,hit:0,on:false,stuck:0,still:0,ax:x,az:z,wake:0,lap:1,gate:0,route:0,prog:0,fin:0,waved:0,mass:1,nf:0,item:null,useT:0,spin:0,blind:0,sweep:0,safe:0,reel:0,next:null,last:null,turbo:0,shield:0,dim:0,loud:0,eager:false});
export function reset(why){endParty();                                        // why: 'menu' or 'garage' when it is not for a race
  const m=modeOf(SET.kind);state.solo=!why&&m.solo;state.boxes=!!why||m.boxes;state.paused=false;state.view=null;state.blast=null;stopReel();$('pop').classList.remove('show');startCoach();
  state.b=spawn(2.8,MAP.start+15);[[-2.8,MAP.start+15],[2.8,MAP.start+6],[-2.8,MAP.start+6]].forEach((p,i)=>Object.assign(RIVALS[i],spawn(...p),{mass:[1,1.7,1][i]}));
  state.level=TUNE.level[0];state.time=0;state.laps=[];state.wrong=state.drift=state.skim=state.ride=0;state.snapSky=true;state.surge=null;state.pump=state.pumped=state.flow=state.streamed=0;uni.uA.value=0;state.hitAt=-9;solids.forEach(q=>q.near=null);state.lastSplash=-9;resetGhost();boxes.forEach(q=>q.off=0);lilies.forEach(q=>q.off=0);while(slicks.length)scene.remove(slicks.pop().o);while(throws.length)scene.remove(throws.pop().o);showItem();
  drums.forEach(d=>{d.x=d.X;d.z=d.Z;d.vx=d.vz=0});fish.forEach(q=>q.off=0);boards();clearHazards()}
export function boards(){const A=state.level<=BRIDGE_CLOSES,B=state.level>=ROOFS_OPEN;
  if(A!==state.bA){state.bA=A;sgA.repaint('Shortcut',A?'#1f8a5b':'#d8392b','#fff',A?'Low bridge: open':'Low bridge: too low')}
  if(B!==state.bB){state.bB=B;sgB.repaint('Shortcut',B?'#1f8a5b':'#d8392b','#fff',B?'Rooftops: open':'Rooftops: blocked')}}
export function crossed(){
  if(SET.kind==='practice'&&state.b.lap>=TUNE.laps){               // Practice goes round again from low water
    state.b.lap=1;state.b.waved=0;state.laps=[];state.time=0;say('Isa pa!','The water is low again',2.6);return}
  state.laps.push(state.time-state.laps.reduce((a,c)=>a+c,0));state.b.lap++;
  if(state.b.lap>TUNE.laps){finish();return}
  tone(440,880,.5);cheer(.7);
  say('Tumataas ang tubig!',state.b.lap===2?'Rooftop shortcut opens this lap':STATION&&!STATION.ahead&&state.pump>0?'Pumps are on: rooftops and bridge are open':STATION?.ahead?state.pump>0?byItself()?'Pumps are on: rooftops are open':'Rooftops open. Take the ring to keep pumping':(byItself()?'Bridge is blocked until the pumps start':'Bridge blocked. Green ring starts the pumps!'):'Bridge is blocked. Ride over the jeepneys!',3.4)}
function finish(){const pl=place(),kind=SET.kind,key=slot('bangka-best',MAP,kind);state.b.fin=state.time;state.mode='done';state.b.lap=3;
  let best=null;try{best=+localStorage.getItem(key)||null}catch(e){}
  const rec=!best||state.time<best;if(rec)try{localStorage.setItem(key,state.time)}catch(e){}
  const first=!ownTime(),fresh=saveGhost(),by=duel.on?duel.time-state.time:0;state.won=duel.on?by>0:state.solo?rec:pl===1;
  board();$('board').hidden=state.solo;fanfare(state.won);cheer(state.won?1.6:1);
  $('total').textContent=state.solo?(rec?'Bagong record!':fmt(state.time)):pl===1?'Panalo!':ORD[pl-1]+' place';
  $('best').textContent=rec?'New best time: '+fmt(state.time):fmt(state.time)+'. Your best: '+fmt(best);
  if(fresh)$('best').textContent+=first?'. Race again to chase your ghost.':'. Your ghost is now this run.';
  if(duel.on){const s=Math.abs(by),t=s<.1?s.toFixed(2):s.toFixed(1);$('total').textContent=by>0?'Panalo!':by<0?'Kulang pa!':'Tabla!';
    $('best').textContent=(by>0?`You beat ${duel.name} by ${t} s.`:by<0?`${duel.name} is still ahead by ${t} s.`:`You and ${duel.name} have the same time.`)+(rec?' That is a new best time for you.':'')}
  $('trytrial').hidden=kind!=='race'||duel.on;$('post').hidden=kind!=='trial'||!canShare();$('dare').hidden=!canShare();$('dare').textContent=duel.on&&by>0?'Challenge them back':'Challenge a friend';
  $('laps').innerHTML=state.laps.map((l,i)=>`<div>Lap ${i+1}<b>${fmt(l)}</b></div>`).join('');
  count('finish',MAP.id,kind);celebrate()}
// intro: start with the opening shot. Restarting skips it
export function begin(intro){audio();reset();count('play',MAP.id,SET.kind);for(const k in input)input[k]=0;state.snap=true;show('race');
  if(intro===true){state.mode='intro';state.intro=0;say(MAP.name,(duel.on?'vs '+duel.name:modeOf(SET.kind).name)+(SET.kind==='practice'?'':' · 3 laps'),INTRO)}else countIn()}
export function skipIntro(){if(state.mode==='intro')state.intro=99}
export function countIn(){state.mode='count';state.count=3.01;state.view=null;state.snap=true;tone(330,330,.18);
  say('3',document.body.classList.contains('touch')?'Left thumb steers. Right thumb boosts':'Arrow keys steer. Space boosts',1)}
export function quit(){reset('menu');state.mode='menu';state.snap=true;show(duel.on?'duel':'title')}
