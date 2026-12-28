import MAPS from './maps.json';
import {HOUSES,STREETS} from './houses.js';

/* ---------- which barangay to race in. The world is built once per page load, so changing it reloads the page ---------- */
const KEY='bangka-map';
export const LINK=/^#c=([a-z]+)\.(.*)$/.exec(location.hash);             // a challenge link: the map, then the race (see link.js)
let id=LINK?.[1]||new URLSearchParams(location.search).get('map');
if(!id)try{id=localStorage.getItem(KEY)}catch(e){}
export {MAPS};
export const MAP=MAPS.find(m=>m.id===id)||MAPS[0],houses=HOUSES[MAP.id],streets=STREETS[MAP.id];
export const slot=(k,map=MAP,kind='race')=>k+(map===MAPS[0]?'':'-'+map.id)+(kind==='trial'?'-trial':'');   // each map and mode keeps its own best time and ghost
export function pickMap(next){try{localStorage.setItem(KEY,next)}catch(e){}const u=new URL(location.href);u.hash='';if(u.searchParams.has('map')||!saved(next))u.searchParams.set('map',next);history.replaceState(null,'',u);location.reload()}
addEventListener('hashchange',()=>{if(location.hash.startsWith('#c='))location.reload()});   // a challenge pasted into an open game
const saved=v=>{try{return localStorage.getItem(KEY)===v}catch(e){return false}};
const xs=MAP.corners.map(c=>c[0]),zs=MAP.corners.map(c=>c[1]);
export const BOX=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],MIDX=(BOX[0]+BOX[2])/2,MIDZ=(BOX[1]+BOX[3])/2;
// a cut runs along x or z. e0 and e1 are where the street ends and the shortcut begins
export const cut=c=>{const[x0,z0,x1,z1]=c.line,flat=z0===z1,d=Math.sign(flat?x1-x0:z1-z0);return{...c,flat,d,at:(u,o=0)=>flat?[u,z0+o]:[x0+o,u],along:(x,z)=>flat?x:z,off:(x,z)=>Math.abs(flat?z-z0:x-x0),lo:Math.min(...c.edge),hi:Math.max(...c.edge)}};
export const CUTS=MAP.cuts.map(cut),BRIDGE=CUTS.find(c=>c.kind==='bridge'),ROOFS=CUTS.find(c=>c.kind==='roofs');
export const inside=(c,x,z)=>c.off(x,z)<6&&c.along(x,z)>c.lo&&c.along(x,z)<c.hi;
