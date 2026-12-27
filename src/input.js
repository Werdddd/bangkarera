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
for(const[id,k]of[['L','l'],['R','r'],['B','boost']]){const el=$(id),set=v=>e=>{e.preventDefault();input[k]=v;el.classList.toggle('dn',!!v)};
  el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId)}catch(_){}set(1)(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,set(0))}
$('item').addEventListener('pointerdown',e=>{e.preventDefault();useItem(state.b)});
addEventListener('contextmenu',e=>e.preventDefault());
const touch=()=>{$('pad').hidden=false;$('boostbar').style.bottom='18px';document.body.classList.add('touch')};
if(matchMedia('(pointer:coarse)').matches)touch();else addEventListener('touchstart',touch,{once:true,passive:true});
