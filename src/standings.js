import {$} from './dom.js';
import {fmt} from './utils.js';
import {state,rivals} from './state.js';

/* ---------- places and the results board ---------- */
export const ORD=['1st','2nd','3rd','4th'],place=()=>1+rivals().filter(v=>v.fin||v.prog>state.b.prog).length;
const nameOf=o=>o===state.b?'you':o.name;
let order=[];
export const finishers=()=>[state.b,...rivals()].sort((p,q)=>(p===state.b?state.b.fin:p.fin||1e6-p.prog)-(q===state.b?state.b.fin:q.fin||1e6-q.prog));
export function board(){
  order=[{name:'You',me:1,fin:state.b.fin,prog:1e9},...rivals()].sort((p,q)=>(p.fin||1e6-p.prog)-(q.fin||1e6-q.prog));
  $('board').innerHTML=order.map((o,i)=>`<li${o.me?' class="me"':''}><span>${ORD[i]} ${o.name}</span><span>${o.fin?fmt(o.fin):'still racing'}</span></li>`).join('');}
