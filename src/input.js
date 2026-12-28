import {$} from './dom.js';
import {input,state} from './state.js';
import {screen} from './screens.js';
import {begin} from './race.js';
import {useItem} from './powers.js';

/* ---------- input ---------- */
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'back',KeyS:'back',Space:'boost',ShiftLeft:'boost',ArrowUp:'up',KeyW:'up'};
addEventListener('keydown',e=>{const k=KEY[e.code];if(screen()!=='race')return;if(k){input[k]=1;e.preventDefault()}if((e.code==='KeyE'||e.code==='Enter')&&!e.repeat){useItem(state.b);e.preventDefault()}if(e.code==='KeyR')begin()});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)input[k]=0});
addEventListener('blur',()=>{for(const k in input)input[k]=0});
/* touch: the left thumb steers and may slide from one arrow to the other, the right thumb has the rest */
const hold=(el,down,up)=>{let id=null;const end=e=>{if(e.pointerId===id){id=null;up()}};
  el.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}down(e)});
  el.addEventListener('pointermove',e=>{if(e.pointerId===id)down(e)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,end)};
const steer=(l,r)=>{input.l=l;input.r=r;$('L').classList.toggle('dn',!!l);$('R').classList.toggle('dn',!!r)};
hold($('S'),e=>{const b=$('S').getBoundingClientRect(),left=e.clientX<b.left+b.width/2;steer(left?1:0,left?0:1)},()=>steer(0,0));
for(const[id,k]of[['B','boost'],['K','back']]){const el=$(id),set=v=>()=>{input[k]=v;el.classList.toggle('dn',!!v)};hold(el,set(1),set(0))}
$('item').addEventListener('pointerdown',e=>{e.preventDefault();useItem(state.b)});
addEventListener('contextmenu',e=>e.preventDefault());
const touch=()=>{$('pad').hidden=false;document.body.classList.add('touch')};
if(matchMedia('(pointer:coarse)').matches)touch();else addEventListener('touchstart',touch,{once:true,passive:true});
