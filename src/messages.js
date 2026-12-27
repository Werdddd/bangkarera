import {$} from './dom.js';
import {state} from './state.js';
import {ICON,LABEL} from './powerups.js';
import {tone} from './sound.js';

/* ---------- callouts, boost gains and the power-up button ---------- */
export function say(h,p='',s=1.6){$('msg').firstElementChild.textContent=h;$('msg').lastElementChild.textContent=p;$('msg').style.opacity=1;state.msgT=s}

export function pop(t){const e=$('pop');e.textContent=t;e.classList.remove('show');void e.offsetWidth;e.classList.add('show')}
export const gain=(v,t)=>{state.b.boost=Math.min(1,state.b.boost+v);if(t){pop(t);tone(700,1150,.14,'triangle',.18)}};
export function showItem(){const e=$('item'),k=state.b?.item;e.classList.toggle('full',!!k);e.classList.toggle('spin',state.b?.reel>0);e.innerHTML=k?`<svg viewBox="0 0 48 44">${ICON[k]}</svg>${LABEL[k]}`:state.b?.reel>0?'Stop':'Power-up'}
