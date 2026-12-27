import {$} from './dom.js';
import {state} from './state.js';
import {wrap} from './utils.js';
import {MAP} from './map.js';
import {reset} from './race.js';

/* ---------- the camera that turns around your boat while you choose a rider or a boat ---------- */
const WHOLE=[1.75,7.6,.45,-.1],FACE=[1.75,3,1.3,1];                  // height, distance, and the point to look at: height, distance behind the middle
let turn=.75,spin=.25,near=0,want=0,aim=null,drag=null;
export function garage(rider){                                      // rider: look at the rider, otherwise the whole boat
  if(state.mode!=='garage'){reset('garage');state.mode='garage';state.b.x=0;state.b.z=MAP.start-14;state.b.a=0;state.snap=true;near=rider?1:0}
  want=rider?1:0;spin=.25;aim=rider?.5:.95}
export function leaveGarage(){if(state.mode!=='garage')return;state.view=null;reset('menu');state.mode='menu';state.snap=true}
const c=$('c');
c.addEventListener('pointerdown',e=>{if(state.mode==='garage'){drag=e.clientX;c.setPointerCapture?.(e.pointerId)}});
c.addEventListener('pointermove',e=>{if(drag!=null&&state.mode==='garage'){spin=0;aim=null;turn-=(e.clientX-drag)*.009;drag=e.clientX}});
for(const t of['pointerup','pointercancel'])c.addEventListener(t,()=>drag=null);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
export const INTRO=calm?.8:2.8;                                     // seconds of the opening shot
export function turnView(dt){                                        // called every frame
  const tall=innerWidth<innerHeight;
  if(state.mode==='intro'){                                          // swing from the bow to the place where the race camera sits
    if(calm){state.view=null;return}
    const t=ease(Math.min(1,state.intro/INTRO)),B=tall?[4.1,14,1.5,-5,.75]:[3.2,12.4,1.5,-5,.6],A=[2.5,7.5,.7,0,tall?.72:.42];
    state.view=[mix(.55,Math.PI,t),...A.map((a,i)=>mix(a,B[i],t))];return}
  if(state.mode!=='garage')return;
  if(!calm)turn+=spin*dt;
  if(aim!=null){const d=wrap(aim-turn);turn+=d*(calm?1:1-Math.exp(-4*dt));if(Math.abs(d)<.05)aim=null}near+=(want-near)*(calm?1:1-Math.exp(-5*dt));
  const v=WHOLE.map((a,i)=>a+(FACE[i]-a)*near),k=tall?1+1.15*(1-near)+.6*near:1;
  state.view=[turn,v[0]*(1+.25*(k-1)),v[1]*k,v[2],v[3]]}
