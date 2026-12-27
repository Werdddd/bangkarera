import {$} from './dom.js';
import {FUN} from './config.js';
import {state,input} from './state.js';
import {MAP} from './map.js';
import {SET,save} from './settings.js';
import {tone} from './sound.js';

/* ---------- the coach in Practice: one move at a time, and it waits until you have done it ---------- */
const touch=()=>document.body.classList.contains('touch');
let at=0,did={},rest=0,shown='';
const STEPS=[
  {t:()=>touch()?'Steer left, then right, with the arrow buttons':'Steer left, then right: arrow keys or A and D',ok:()=>{if(input.l&&!input.r)did.l=1;if(input.r&&!input.l)did.r=1;return did.l&&did.r}},
  {t:()=>touch()?'Hold Boost to go faster':'Hold Space to boost',ok:dt=>{if(input.boost&&state.b.boost>.01)did.b=(did.b||0)+dt;return did.b>.7}},
  {t:()=>'Drift: hold a hard turn, then let go for a burst of speed',ok:()=>{if(state.drift>FUN.driftMin)did.d=1;return did.d&&state.b.burst>0}},
  {t:()=>state.b.reel>0?'The box is choosing your power-up':state.b.item?(touch()?'Now tap the red power-up button':'Now press E to use it'):'Grab a balikbayan box for a power-up',ok:()=>{if(state.b.item)did.i=1;return did.i&&!state.b.item}},
  {t:()=>'The water rises every lap. On the small map, green shortcuts are open and red ones are blocked',ok:dt=>(did.w=(did.w||0)+dt)>7}];
export function startCoach(){at=0;did={};rest=0;shown='';$('coach').hidden=true}
export const skipCoach=()=>{at=STEPS.length+1;$('coach').hidden=true;save({taught:true})};
export function coach(dt){                                         // called every frame
  const live=SET.kind==='practice'&&state.mode==='race'&&!state.paused&&at<=STEPS.length;
  if(!live){if(!state.paused)$('coach').hidden=true;return}
  $('coach').hidden=state.msgT>0;
  const end=at===STEPS.length;let text=end?`Galing! You know the moves. Practice around ${MAP.name} as long as you like, or pause to leave.`:rest>0?'Ayos!':STEPS[at].t();
  if(rest>0){if((rest-=dt)<=0)at++}
  else if(end){did.e=(did.e||0)+dt;if(did.e>6)skipCoach();return paint(text,end)}
  else if(STEPS[at].ok(dt)){rest=1;tone(660,1320,.2,'triangle',.2)}
  paint(text,end)}
function paint(text,end){if(text+at===shown)return;shown=text+at;$('coachtext').textContent=text;$('coachskip').hidden=end;
  $('coachdots').innerHTML=STEPS.map((_,i)=>`<i class="${i<at||(i===at&&rest>0)?'on':''}"></i>`).join('')}
