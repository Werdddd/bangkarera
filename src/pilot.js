import {JEEP_CLEAR,TUNE,ROOFS_OPEN,BRIDGE_CLOSES} from './config.js';
import {lerp,clamp,wrap} from './utils.js';
import {state} from './state.js';
import {ROUTES,nearest,PATHS} from './track.js';
import {JEEPS} from './town.js';
import {CUTS,inside} from './map.js';
import {around} from './hazards.js';
import {STATION} from './station.js';
import {ready,byItself,forecast} from './pumps.js';

/* ---------- rival steering and route choice ---------- */
const isOpen=(c,l)=>c.kind==='roofs'?l>=ROOFS_OPEN:l<=BRIDGE_CLOSES;
export function pilot(o){                                        // steers a rival, and your boat behind the menu
  // a gamble on a closed shortcut ends at its entrance: take the long way instead of trying again and again
  if(o.route){const c=CUTS[o.route-1],[x,z]=c.at(c.edge[0]);if(!isOpen(c,state.level)&&!inside(c,o.x,o.z)&&Math.hypot(o.x-x,o.z-z)<11)o.route=0}
  const P=ROUTES[o.route].pts,N=P.length,n=nearest(ROUTES[o.route],o.x,o.z),sp=Math.hypot(o.vx,o.vz);
  const ahead=d=>{let i=n.i,l=-Math.hypot(n.x-P[i][0],n.z-P[i][1]);for(;;){const a=P[i%N],c=P[(i+1)%N],e=Math.hypot(c[0]-a[0],c[1]-a[1])||.01;if(l+e>=d){const t=(d-l)/e;return{x:lerp(a[0],c[0],t),z:lerp(a[1],c[1],t),tx:(c[0]-a[0])/e,tz:(c[1]-a[1])/e}}l+=e;i++}};
  const q=ahead(5+sp*.2),far=ahead(7+sp*.55);let off=o.lane||0,go=1;
  if(n.tx*far.tx+n.tz*far.tz<.8){off*=.3;if(sp>17)go=.6}
  if(STATION&&o.eager&&o.lap>=state.b.lap&&ready()&&!byItself()){const p=STATION.place(o.x,o.z),e=STATION.place(...STATION.ring).l-p.l;if(e>-1&&e<32&&Math.abs(p.o)<8)off=STATION.lane}   // this one wants the pumps
  if(state.level<JEEP_CLEAR)for(const[x,z]of JEEPS){const e=-(x-o.x)*Math.sin(o.a)-(z-o.z)*Math.cos(o.a);
    if(e>-3&&e<24&&Math.hypot(x-o.x,z-o.z)<25){const m=nearest(PATHS[0],x,z),side=(x-m.x)*-m.tz+(z-m.z)*m.tx;off=side>0?-2.4:2.4}}
  if(!o.route||n.d<9){const s=around(o);if(s!==null)off=s}                    // a refrigerator, a jeepney or a barge is in the way
  let tx=q.x-q.tz*off-o.x,tz=q.z+q.tx*off-o.z;
  if(o.style==='ram'&&state.mode==='race'&&state.T%7<3.2){const dx=state.b.x-o.x,dz=state.b.z-o.z,d=Math.hypot(dx,dz);
    if(d<11&&d>1&&(dx*-Math.sin(o.a)+dz*-Math.cos(o.a))/d>-.2){tx=dx+state.b.vx*.2;tz=dz+state.b.vz*.2;go=1.18}}
  return{steer:clamp(wrap(Math.atan2(-tx,-tz)-o.a)*2.6,-1,1),go}}
export function choose(o){                                       // pick the long way or a shortcut
  o.route=0;if(o.gate===1)o.eager=o.style==='gamble'&&Math.random()<.35;   // on some laps Tsamba goes for the pumps
  const k=o.gate===1?1:o.gate===2?2:0;if(!k)return;
  const open=isOpen(CUTS[k-1],forecast());
  if(open?Math.random()<(o.cut||0)||state.b.prog-o.prog>18:o.style==='gamble'&&Math.random()<.25)o.route=k}
