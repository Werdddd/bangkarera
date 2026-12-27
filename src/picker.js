import {$} from './dom.js';
import {MAPS,MAP,pickMap} from './map.js';

/* ---------- the map buttons in the menu, each with the outline of its track ---------- */
$('maps').innerHTML=MAPS.map(m=>{const x=m.corners.map(c=>c[0]),z=m.corners.map(c=>c[1]),a=Math.min(...x),b=Math.min(...z),w=Math.max(...x)-a,h=Math.max(...z)-b,k=Math.max(w,h)*.09;
  return`<button type="button" data-map="${m.id}" aria-pressed="${m===MAP}"><svg viewBox="${a-k} ${b-k} ${w+2*k} ${h+2*k}" aria-hidden="true"><polygon points="${m.corners.join(' ')}" fill="none" stroke="currentColor" stroke-width="${k}" stroke-linejoin="round"/></svg><b>${m.name}</b></button>`}).join('');
$('mapnote').textContent=MAP.name+': '+MAP.note.charAt(0).toLowerCase()+MAP.note.slice(1)+'.';
$('maps').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.map===MAP.id)return;$('start').disabled=true;$('start').textContent='Loading…';pickMap(b.dataset.map)};
