import * as THREE from 'three';
import {TUNE} from './config.js';
import {state} from './state.js';
import {clamp} from './utils.js';
import {CUTS} from './map.js';
import {CORNERS,LEN,FIN,along} from './track.js';
import {scene} from './scene.js';
import {JEEPS,solids} from './town.js';
import {waveY} from './waves.js';
import {Mesher,plain} from './mesher.js';
import {boxes} from './powerups.js';
import {STATION} from './station.js';
import {burst} from './particles.js';
import {say} from './messages.js';

/* ---------- things the flood carries around: two refrigerators, a jeepney from lap 2, and a barge that crosses the street on lap 3 ---------- */
// Where they are depends only on the race clock, so they are in the same place for everyone in a Time Trial or a challenge.
// half: half the length along the street and across it. room: how much of the street stays free at their widest swing
const KINDS=[
  {kind:'barge',lap:3,half:[1.55,2.7],swing:4,time:.5,drift:0,call:'A barge is crossing the street'},
  {kind:'jeepney',lap:2,half:[3.2,1.25],swing:2.6,time:.42,drift:5,call:'A jeepney is adrift'},
  {kind:'ref',lap:1,half:[.62,.95],swing:3.3,time:.6,drift:3,call:'Floating refrigerator'},
  {kind:'ref',lap:1,half:[.62,.95],swing:3.3,time:.52,drift:3,call:'Floating refrigerator'}];
const R=TUNE.boatRadius;
const models={
  ref(m){const w='#dfe6e2',e='#b9c4c0';m.box(0,-.5,0,1.7,1.05,1.05,w).box(-.02,.55,0,1.62,.1,.98,e).box(-.52,.65,0,.56,.09,.96,w).box(.31,.65,0,1.02,.09,.96,w)      // lying on its back, doors up
      .box(-.33,.76,.36,.07,.06,.2,'#7d8a8c').box(-.12,.76,.32,.07,.06,.3,'#7d8a8c').box(.4,.74,-.12,.2,.03,.16,'#d8392b').box(.62,.74,.16,.16,.03,.2,'#ffc928').box(.2,.74,-.3,.18,.03,.12,'#2f6f8f').box(.62,.74,-.26,.14,.03,.14,'#3f9c5a')
      .box(.87,-.2,0,.05,.5,.8,'#3a4146')},
  jeepney(m){const c='#c23b2e',s='#d5d9da';m.box(0,.1,.6,2.3,1.4,4.6,'#c9ced0').box(0,.35,-2.4,1.9,1,1.5,'#dfe3e4').box(0,.62,.6,2.36,.42,4.5,c).box(0,1.02,.6,2.38,.09,4.5,'#ffc928').box(0,2.25,.5,2.5,.22,5,c).box(0,2.47,.8,2.2,.1,3.6,'#fff8ea')
      .box(0,1.55,-1.72,1.9,.66,.05,'#2a363b').box(0,.55,-3.17,1.1,.5,.06,s).box(0,.2,-3.25,2.2,.16,.14,s).box(0,2.55,-1.9,1.7,.42,.1,'#ffc928').box(0,2.6,-1.96,1.5,.3,.04,'#0d3338');
    for(let k=0;k<5;k++)for(const s of[-1,1])m.box(s*1.1,1.5,-1.6+k*1.05,.1,.8,.12,'#dfe3e4');for(const s of[-1,1]){m.box(s*.6,.88,-3.18,.35,.35,.1,'#fff3b0');m.tube([s*1.17,.5,-3],[s*1.17,.5,2.9],.05,.05,s?'#d5d9da':'#d5d9da',6);for(const k of[-.6,.7,2])m.box(s*1.19,.68,k,.03,.22,.7,'#2f7fa8')}
    m.box(0,1.02,2.93,1.5,1.2,.05,'#20282c').box(0,.42,2.94,2.3,.34,.06,c).box(0,.5,2.98,.8,.2,.04,'#fff8ea').box(0,.18,3.1,2.2,.14,.3,s).box(0,2.22,3.02,2.3,.28,.05,'#ffc928');for(const s of[-1,1])m.box(s*.95,.85,2.95,.16,.2,.05,'#d8392b').box(s*.92,1.5,2.92,.3,.75,.06,'#dfe3e4');
    m.box(.5,2.57,1.6,.9,.45,.8,'#8a6a44').box(-.45,2.57,.4,.8,.3,1,'#3f7f6a')},
  barge(m){const h='#5c4a40',r='#7d4a33';m.box(0,-.6,0,5.2,1.3,3,h).box(0,.35,0,5.34,.16,3.14,r).box(0,.7,0,5.3,.1,3.1,'#6b6d6c');
    for(const s of[-1,1]){for(let i=-2;i<=2;i++){const n=10,x=i*1.12;for(let k=0;k<n;k++){const a=k/n*6.283,b=(k+1)/n*6.283;m.tube([x+Math.cos(a)*.27,.22+Math.sin(a)*.27,s*1.62],[x+Math.cos(b)*.27,.22+Math.sin(b)*.27,s*1.62],.1,.1,'#1d1f20',5)}}
      for(let i=0;i<7;i++)m.box(-2.5+i*.83,.8,s*1.45,.06,.62,.06,'#d9b13a');m.tube([-2.5,1.4,s*1.45],[2.48,1.4,s*1.45],.035,.035,'#d9b13a',5)
      for(let i=0;i<9;i++)m.box(s*2.62,.42,-1.4+i*.35,.05,.3,.18,i%2?'#ffc928':'#151a1c')}
    m.box(-1.35,.8,-.1,1.7,1.2,1.7,'#2f6f8f').box(-1.35,2,-.1,1.74,.08,1.74,'#20506a');for(let i=0;i<5;i++)for(const s of[-1,1])m.box(-2.02+i*.34,.85,-.1+s*.87,.09,1.1,.05,'#255b77');
    for(let i=0;i<3;i++)for(let k=0;k<2;k++)m.box(.35+i*.62,.8,-.5+k*.66,.56,.5,.58,i+k&1?'#b0824a':'#9a7040');m.box(.66,1.3,-.2,.56,.5,.58,'#b0824a');
    m.tube([2.2,.8,.9],[2.2,3.1,.9],.05,.04,'#8f979a',6)}};
const hits=(s,o)=>{const p=along(s);return{x:p.x-p.tz*o,z:p.z+p.tx*o,tx:p.tx,tz:p.tz}},gap=(a,b)=>{const d=Math.abs(a-b)%LEN;return Math.min(d,LEN-d)};
// the best free piece of straight street for each one: far from corners, shortcuts, the start, the pumps, power-ups and each other
const spots=[];for(let s=0;s<LEN;s+=2){const p=along(s),far=(q,d)=>Math.hypot(q[0]-p.x,q[1]-p.z)>d;
  if(Math.max(Math.abs(p.tx),Math.abs(p.tz))<.999||!CORNERS.every(q=>far(q,23))||gap(s,FIN)<34||!JEEPS.every(q=>far(q,14))||!CUTS.every(c=>c.edge.every(e=>far(c.at(e),16)))||!boxes.every(q=>far([q.x,q.z],9)))continue;
  if(STATION&&far([STATION.n.x,STATION.n.z],0)&&!far([STATION.n.x,STATION.n.z],STATION.reach+6))continue;
  spots.push(s)}
export const hazards=[];
for(const k of KINDS){let best=null,d=-1;for(const s of spots){const m=Math.min(gap(s,FIN)*.6,...hazards.map(h=>gap(s,h.s)));if(m>d){d=m;best=s}}
  if(best===null||d<24)continue;                                   // a map without room simply has fewer
  const p=along(best),flat=Math.abs(p.tx)>.5,m=new Mesher();models[k.kind](m);const o=new THREE.Mesh(m.geo(),plain);o.rotation.order='YXZ';scene.add(o);
  const h={...k,s:best,o,flat,up:0,off:0,x:p.x,z:p.z,tx:p.tx,tz:p.tz,seen:0,phase:hazards.length*1.9};
  h.solid={x:p.x,z:p.z,w:flat?k.half[0]:k.half[1],d:flat?k.half[1]:k.half[0],on:()=>h.up>.55,near:null};solids.push(h.solid);
  if(k.kind==='barge'){h.lamp=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial({color:'#ffb02e',fog:false}));h.lamp.position.set(2.2,3.2,.9);const g=document.createElement('canvas').getContext('2d');g.canvas.width=g.canvas.height=64;const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#ffb848');r.addColorStop(.12,'#6a3a10');r.addColorStop(.45,'#1a0e04');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(g.canvas),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.scale.setScalar(5);h.lamp.add(glow);o.add(h.lamp)}
  hazards.push(h)}
const clock=()=>state.mode==='menu'?state.T:state.time;
const swing=(h,t)=>h.swing*Math.sin(t*h.time+h.phase);
export function clearHazards(){for(const h of hazards){h.up=h.lap===1?1:0;h.seen=0}moveHazards(0)}
export function moveHazards(dt){
  for(const h of hazards){const t=clock(),on=state.b.lap>=h.lap&&!state.stage;h.up=clamp(h.up+(on?dt*.7:-dt*2),0,1);h.off=swing(h,t);
    const q=hits(h.s+h.drift*Math.sin(t*.23+h.phase),h.off);h.x=h.solid.x=q.x;h.z=h.solid.z=q.z;
    if(state.mode==='race'&&!h.seen&&state.msgT<=0&&!(state.b.reel>0)&&h.up>.5&&Math.hypot(h.x-state.b.x,h.z-state.b.z)<42&&(h.x-state.b.x)*-Math.sin(state.b.a)+(h.z-state.b.z)*-Math.cos(state.b.a)>20){h.seen=1;say('Ingat!',h.call,1.3)}}}
// Between a hazard and the wall: slide along the street and out, so nobody is ever pinned
export function squeeze(o,dt){for(const h of hazards){if(h.up<.55||Math.abs(h.x-o.x)>6||Math.abs(h.z-o.z)>6)continue;
  const dx=o.x-h.x,dz=o.z-h.z,l=dx*h.tx+dz*h.tz,c=-dx*h.tz+dz*h.tx,side=Math.sign(c)||1;
  if(Math.abs(l)<h.half[0]+R&&Math.abs(c)<h.half[1]+R+.25&&TUNE.halfWidth-side*h.off-h.half[1]<R*2+.3){const go=Math.abs(l)>.5?Math.sign(l):Math.sign(-Math.sin(o.a)*h.tx-Math.cos(o.a)*h.tz)||1;o.x+=h.tx*go*7*dt;o.z+=h.tz*go*7*dt}}}
// for the rivals: how far from the middle to steer, or null if nothing is in the way
export function around(o){let best=null,near=34;const fx=-Math.sin(o.a),fz=-Math.cos(o.a),sp=Math.max(8,Math.hypot(o.vx,o.vz));
  for(const h of hazards){if(h.up<.1)continue;const l=(h.x-o.x)*h.tx+(h.z-o.z)*h.tz,c=(h.x-o.x)*-h.tz+(h.z-o.z)*h.tx;if(l<-h.half[0]-1||l>near||Math.abs(c)>13||fx*h.tx+fz*h.tz<.2)continue;
    const off=swing(h,clock()+Math.max(0,l)/sp),a=(-TUNE.halfWidth+off-h.half[1])/2,b=(TUNE.halfWidth+off+h.half[1])/2,W=TUNE.halfWidth;
    const mine=-c+h.off;let left=off-h.half[1]+W>W-off-h.half[1];if(Math.abs(off)<.8&&l<14)left=mine<off;near=l;best=left?a:b}
  return best}
export function drawHazards(){for(const h of hazards){const T=state.T,y=waveY(h.x,h.z,T),big=h.kind!=='ref';h.o.visible=h.up>.01&&state.mode!=='garage'&&!state.stage;if(!h.o.visible)continue;
  h.o.position.set(h.x,state.level+y*(big?.6:1)-(1-h.up)*4.2-(h.kind==='jeepney'?.75:0),h.z);const a=Math.atan2(-h.tx,-h.tz),w=Math.sin(T*.9+h.phase);
  if(h.kind==='ref')h.o.rotation.set(Math.sin(T*1.7+h.phase)*.09,a+w*.3+.2,.1+Math.sin(T*1.3)*.1);else if(h.kind==='jeepney')h.o.rotation.set(-.07+Math.sin(T*1.1)*.035,a+w*.07,Math.sin(T*.8)*.05);else h.o.rotation.set(Math.sin(T*.8)*.02,a,Math.sin(T*.7)*.025);
  if(h.lamp)h.lamp.visible=T%1.1<.65;
  if(h.up<1&&h.up>.25&&Math.random()<.3)burst(h.x+(Math.random()-.5)*3,h.z+(Math.random()-.5)*3,3)}}
