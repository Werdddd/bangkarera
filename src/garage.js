import {$} from './dom.js';
import {state} from './state.js';
import {HULLS} from './hulls.js';
import {RIDERS} from './riders.js';
import {RIVALS} from './config.js';
import {wrap} from './utils.js';
import {MAP} from './map.js';
import {PICK,setRide} from './boats.js';
import {reset} from './race.js';

/* ---------- choosing your boat and rider, with the camera turning around them ---------- */
const hullOf=()=>HULLS.find(h=>h.id===PICK.hull),riderOf=()=>RIDERS.find(r=>r.id===PICK.rider);
const WHOLE=[1.75,7.6,.45,-.1],FACE=[1.75,3,1.3,1];                  // height, distance, and the point to look at: height, distance behind the middle
let turn=.75,spin=.25,near=0,want=0,aim=null,drag=null;
const label=()=>{$('ridenow').textContent=hullOf().name+', '+riderOf().name};
function show(kind){
  for(const[box,list,id]of[['hulls',HULLS,PICK.hull],['riders',RIDERS,PICK.rider]]){
    if(!$(box).children.length)$(box).innerHTML=list.map(v=>`<button type="button" data-id="${v.id}">${v.name}</button>`).join('');
    for(const b of $(box).children)b.setAttribute('aria-pressed',b.dataset.id===id)}
  $('ridenote').textContent=(kind==='rider'?riderOf():hullOf()).note+'.'+(kind?'':' Every boat has the same speed, so pick the one you like.');label()}
const choose=(kind,box)=>e=>{const b=e.target.closest('button');if(!b)return;want=kind==='rider'?1:0;aim=want?.5:.95;if(b.dataset.id!==PICK[kind])setRide({[kind]:b.dataset.id});show(kind)};
$('hulls').onclick=choose('hull');$('riders').onclick=choose('rider');label();

function place(){state.b.x=0;state.b.z=MAP.start-14;state.b.a=0;state.snap=true;for(const v of RIVALS)v.mesh.visible=v.tag.visible=false}
$('ride').onclick=()=>{reset();state.mode='garage';place();near=want=0;aim=null;turn=.75;spin=.25;$('menu').hidden=true;$('garage').hidden=false;show();turnView(0)};
$('ridedone').onclick=()=>{state.view=null;reset();state.mode='menu';for(const v of RIVALS)v.mesh.visible=true;$('garage').hidden=true;$('menu').hidden=false;$('start').focus({preventScroll:true})};
addEventListener('keydown',e=>{if(state.mode==='garage'&&e.code==='Escape')$('ridedone').click()});
const c=$('c');
c.addEventListener('pointerdown',e=>{if(state.mode==='garage'){drag=e.clientX;c.setPointerCapture?.(e.pointerId)}});
c.addEventListener('pointermove',e=>{if(drag!=null&&state.mode==='garage'){spin=0;aim=null;turn-=(e.clientX-drag)*.009;drag=e.clientX}});
for(const t of['pointerup','pointercancel'])c.addEventListener(t,()=>drag=null);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export function turnView(dt){                                        // called every frame
  if(state.mode!=='garage')return;if(!calm)turn+=spin*dt;if(aim!=null){const d=wrap(aim-turn);turn+=d*(calm?1:1-Math.exp(-4*dt));if(Math.abs(d)<.05)aim=null}near+=(want-near)*(calm?1:1-Math.exp(-5*dt));
  const tall=innerWidth<innerHeight,v=WHOLE.map((a,i)=>a+(FACE[i]-a)*near),k=tall?1+1.15*(1-near)+.6*near:1;
  state.view=[turn,v[0]*(1+.25*(k-1)),v[1]*k,v[2],v[3]]}
