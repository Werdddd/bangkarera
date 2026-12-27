import {$} from './dom.js';
import {RIVALS} from './config.js';
import {fmt} from './utils.js';
import {state} from './state.js';

/* ---------- places and the results board ---------- */
export const ORD=['1st','2nd','3rd','4th'],place=()=>1+RIVALS.filter(v=>v.fin||v.prog>state.b.prog).length;
const nameOf=o=>o===state.b?'you':o.name;
let order=[];
export function board(){
  order=[{name:'You',me:1,fin:state.b.fin,prog:1e9},...RIVALS].sort((p,q)=>(p.fin||1e6-p.prog)-(q.fin||1e6-q.prog));
  $('board').innerHTML=order.map((o,i)=>`<li${o.me?' class="me"':''}><span>${ORD[i]} ${o.name}</span><span>${o.fin?fmt(o.fin):'still racing'}</span></li>`).join('');}
