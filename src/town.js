import * as THREE from 'three';
import {TUNE,BRIDGE_CLOSES,ROOFS_OPEN,JEEP_CLEAR} from './config.js';
import {pick,rnd,rr,lerp} from './utils.js';
import {state} from './state.js';
import {PATHS,CORNERS,START,LEN,along,nearest} from './track.js';
import {MAP,CUTS,BRIDGE,ROOFS,BOX,houses,inside} from './map.js';
import {scene} from './scene.js';
import {LANDMARKS} from './landmarks.js';
import {Mesher,townMat} from './mesher.js';
import {house} from './house.js';

/* ---------- the town: houses, wires, laundry, and the solids that block boats ---------- */
export const town=new Mesher(),rects=[],fans=[],signSpots=[],poles=[];   // poles: where the street lamps shine
const WALL=['#7fa39b','#c79a8c','#cdb27a','#a3b8a2','#93aab6','#d3cabb','#a9a59b','#b0705a','#c79a6c','#b9c0b0','#d9d3c6','#8f9a94'];
const ROOF=['#8a5a48','#5b7284','#64786a','#a4a8aa','#8d4b41','#8c8680','#9b9d9c'];
const allPts=PATHS.flatMap(p=>p.pts.map(q=>[q[0],q[1],p.hw]));
function free(x0,z0,x1,z1){
  for(const[x,z,h]of allPts){const dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1);if(dx*dx+dz*dz<h*h)return false}
  return !rects.some(r=>x0<r[2]-.05&&x1>r[0]+.05&&z0<r[3]-.05&&z1>r[1]+.05)}
// build a house, and keep where people can stand on its roof and where a shop sign fits
function build(x,z,ry,w,d,floors,detail,front){const o=house(town.at(x,0,z,ry),w,d,floors,detail),c=Math.cos(ry),s=Math.sin(ry);if(!front)return;
  for(const[a,y,b,room]of o.stand)fans.push([x+a*c+b*s,y,z-a*s+b*c,ry,room]);for(const[a,b,k]of o.signs)signSpots.push([x+a*c+b*s,z-a*s+b*c,ry,k])}
// the real buildings, each turned to the nearest street
const own=MAP.pump?.clear;
for(const[x0,z0,x1,z1,floors]of houses){
  if(own&&x0<own[2]-.05&&x1>own[0]+.05&&z0<own[3]-.05&&z1>own[1]+.05)continue;             // the pumping station stands here
  const cx=(x0+x1)/2,cz=(z0+z1)/2,n=PATHS.map(p=>({...nearest(p,cx,cz),hw:p.hw})).sort((a,b)=>a.d-b.d)[0];
  const side=[[x0-n.x,-1,0],[n.x-x1,1,0],[z0-n.z,0,-1],[n.z-z1,0,1]].sort((a,b)=>b[0]-a[0])[0],[far,ux,uz]=side;
  const w=ux?z1-z0:x1-x0,d=ux?x1-x0:z1-z0,fx=ux?(ux<0?x0:x1):cx,fz=uz?(uz<0?z0:z1):cz,ry=Math.atan2(ux,uz),front=far<n.hw+.6;
  rects.push([x0,z0,x1,z1]);build(fx,fz,ry,w,d,floors,far<n.hw+14,front)}
// made-up houses where the map has a gap, so there is always something to see at the edge of the street
const mark=MAP.landmark;if(mark)rects.push(mark.clear);
if(MAP.pump)rects.push(MAP.pump.clear);
function row(x0,z0,x1,z1,hw,sides=[1,-1]){
  const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L;
  for(const s of sides){
    const nx=-uz*s,nz=ux*s,ry=Math.atan2(-nx,-nz);                 // outward from the street, and house +z looks back at it
    for(const lay of[0,1])for(let a=-14;a<L+14;){
      let w=lay?rr(8,12):rr(5,8.5),ok=false;
      for(;w>=1.2&&!ok;w-=.9)for(const d of lay?[9]:[7.5,4,2]){
        const off=hw+.25+(lay?rr(8.6,10):0),c=a+w/2,fx=x0+ux*c+nx*off,fz=z0+uz*c+nz*off,bx=fx+nx*d,bz=fz+nz*d,ex=Math.abs(ux)*w/2,ez=Math.abs(uz)*w/2;
        const r=[Math.min(fx,bx)-ex,Math.min(fz,bz)-ez,Math.max(fx,bx)+ex,Math.max(fz,bz)+ez];
        if(!free(...r))continue;
        ok=true;rects.push(r);
        if(w<2.6||d<4)town.at(fx,0,fz,ry).mat(4).box(0,0,-d/2,w,5.2,d,'#a19c91').mat(3);       // a plain wall in the small gaps
        else build(fx,fz,ry,w,d,0,!lay,!lay);
        a+=w+.05;break}
      if(!ok)a+=.6}
  }}
CORNERS.forEach((c,i)=>{const last=MAP.river&&i===CORNERS.length-1;row(...c,...CORNERS[(i+1)%CORNERS.length],TUNE.halfWidth,last?[1]:[1,-1])});
for(const c of CUTS)row(...c.at(c.lo+2),...c.at(c.hi-2),4.4);

// Kanduli Street runs beside a river: a flood wall, trees, and houses on the far bank
function tree(x,z,h){town.at(x,0,z,rr(0,6)).mat(3).tube([0,0,0],[.3,h*.6,.1],.22,.14,'#5a4a3a').mat(5);
  for(let k=0;k<420;k++){const a=rr(0,6.28),q=Math.acos(rr(-.6,1)),R=h*.36*(.55+.45*Math.cbrt(rnd())),X=.3+Math.cos(a)*Math.sin(q)*R*1.15,Y=h*.72+Math.cos(q)*R*.8,Z=Math.sin(a)*Math.sin(q)*R*1.15,s=rr(.26,.5),b=rr(0,6.28),t=rr(-.5,.5);
    town.quad([X-Math.cos(b)*s,Y-t*s,Z-Math.sin(b)*s],[X+Math.sin(b)*s*.5,Y+.2*s,Z-Math.cos(b)*s*.5],[X+Math.cos(b)*s,Y+t*s,Z+Math.sin(b)*s],[X-Math.sin(b)*s*.5,Y+.1*s,Z+Math.cos(b)*s*.5],pick(['#6f9148','#5d8040','#86a052','#557539']),.8+.6*Y/h)}town.mat(3)}
if(MAP.river){const z=55+TUNE.halfWidth+.45;town.at(0,0,0,0).mat(0).box(81,0,z,186,4.35,.5,'#a5a096').box(81,4.35,z,186,.16,.7,'#b5b0a5').mat(3);
 for(let x=-11;x<=173;x+=2.3)town.box(x,4.5,z,.07,.95,.07,'#6f7f86');for(const y of[4.95,5.4])town.tube([-12,y,z],[174,y,z],.035,.035,'#6f7f86',5);
 for(let x=-6;x<172;x+=rr(13,24))tree(x,z+rr(2,4),rr(7.5,10.5));
 for(const s of[-1,1])town.mat(0).box(s<0?-12:174,0,z+24,.6,4.4,48,'#a5a096').mat(3);
 for(let x=-55;x<220;){const w=rr(6,13);if(mark&&x+w>mark.clear[0]&&x<mark.clear[2]){x=mark.clear[2]+.3;continue}build(x+w/2,128,Math.PI,w,9,0,true);x+=w+rr(0,1.5)}}

// posts, wires, laundry and fiesta flags over the straights
const wires=[];
const sag=(a,b,s,n=8)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n;o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)-s*4*t*(1-t),lerp(a[2],b[2],t)])}return o};
const wire=p=>{for(let i=0;i<p.length-1;i++)wires.push(...p[i],...p[i+1])};
const CLOTH=['#dcd8cc','#b5483a','#456f94','#d1ab45','#c58a98','#6d9a86','#2f444a'];
let kind=0;const mouth=(x,z)=>CUTS.some(c=>c.off(x,z)<6&&c.along(x,z)>c.lo-3&&c.along(x,z)<c.hi+3);   // no poles in front of a shortcut
CORNERS.forEach((c,i)=>{
  const q=CORNERS[(i+1)%CORNERS.length],L=Math.hypot(q[0]-c[0],q[1]-c[1]),ux=(q[0]-c[0])/L,uz=(q[1]-c[1])/L,nx=-uz,nz=ux,H=TUNE.halfWidth-.25;
  const P=(a,o,y)=>[c[0]+ux*a+nx*o,y,c[1]+uz*a+nz*o];let prev=null;
  for(let a=14;a<L-12;a+=17){
    const b=P(a,H,0);if(mouth(b[0],b[2])){prev=null;continue}town.at(b[0],0,b[2],Math.atan2(ux,uz)).box(0,0,0,.3,12.4,.3,'#7b6a58').box(0,11.5,0,2,.14,.14,'#6a5a4a').box(.45,8.6,0,.55,.9,.55,'#8c9296');
    poles.push([b[0]-nx*.7,8.6,b[2]-nz*.7]);
    const tops=[-.8,0,.8,-.5,.4,.1,-.2].map((o,k)=>[b[0]+nx*o*.3,k<3?11.7+o*.2:10.1-k*.35,b[2]+nz*o*.3]);
    if(prev)tops.forEach((t,k)=>wire(sag(prev[k],t,k<3?.7+k*.3:rr(.7,1.5))));prev=tops;
    for(let k=0;k<7;k++){const e=P(a+rr(-9,9),(k%3?1:-1)*(H+.5),rr(5.6,8));wire(sag([b[0],rr(8.2,10),b[2]],e,rr(.15,.6),6))}           // lines to the houses
    for(let k=0;k<3;k++){const R=rr(.3,.5),y=rr(8,9.6),o=[];for(let i=0;i<=12;i++)o.push([b[0]+ux*Math.cos(i/12*6.283)*R-nx*.2,y+Math.sin(i/12*6.283)*R,b[2]+uz*Math.cos(i/12*6.283)*R-nz*.2]);wire(o)}}   // spare cable, coiled
  for(let a=16,k=0;a<L-14;a+=8.5,k++){const o=k%2?H+.05:-H-.05,b=P(a,o,0),cl=CLOTH[k%6+1],s=MAP.pump?.clear;if(mouth(b[0],b[2])||(s&&b[0]>s[0]-2&&b[0]<s[2]+2&&b[2]>s[1]-2&&b[2]<s[3]+2))continue;town.at(b[0],0,b[2],0).box(0,0,0,.16,6.6,.16,'#c9a45c');
    const v=[-ux*1.1,-uz*1.1];town.quad([0,6.5,0],[v[0],6.3,v[1]],[v[0],5.5,v[1]],[0,5.3,0],cl)}
  for(let a=22;a<L-14;a+=21){
    const y=10.6,A=P(a,-H,y),B=P(a+rr(-2,2),H,y),n=22,s=sag(A,B,.9,n);wire(s);town.at(0,0,0,0);
    if(kind++%2)for(let k=2;k<n-2;k+=rnd()<.5?2:3){const[p,r]=[s[k],s[k+1]],h=rr(.9,1.5),cl=pick(CLOTH);
      town.quad(p,r,[r[0],r[1]-h,r[2]],[p[0],p[1]-h,p[2]],cl);
      if(rnd()<.5)town.quad([lerp(p[0],r[0],-.5),p[1],lerp(p[2],r[2],-.5)],p,[p[0],p[1]-.45,p[2]],[lerp(p[0],r[0],-.6),p[1]-.45,lerp(p[2],r[2],-.6)],cl)}
    else for(let k=0;k<n;k++){const[p,r]=[s[k],s[k+1]];town.tri(p,r,[(p[0]+r[0])/2,p[1]-.75,(p[2]+r[2])/2],CLOTH[k%5+1])}
  }});
const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));
scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:'#2b2a2a'})));

// solids: boxes that block the boat only at some water levels
export const solids=[];
// low bridges, one at each end, so nobody can get trapped behind one. A boat already between them when the water rises may still leave
for(const s of[1,-1]){const u=s>0?BRIDGE.lo+1.4:BRIDGE.hi-1.4,[x,z]=BRIDGE.at(u);town.at(x,0,z,BRIDGE.flat?Math.PI/2:0);
 town.box(0,4.25,0,9.4,.7,2.6,'#d8392b').box(0,4.95,1.2,9.4,.7,.12,'#ffd23f').box(0,4.95,-1.2,9.4,.7,.12,'#ffd23f');
 for(const f of[-1,1])for(let i=-4;i<=4;i++)town.box(i*1.05,4.3,f*1.33,.5,.6,.08,i%2?'#fff8ea':'#0d3338');
 for(const k of[-1,1])town.mat(0).box(k*4.55,0,0,.5,4.3,2.4,'#a8a49a').mat(3);
 solids.push({x,z,w:BRIDGE.flat?1.45:4.6,d:BRIDGE.flat?4.6:1.45,on:o=>state.level>BRIDGE_CLOSES&&!inside(BRIDGE,o.x,o.z)})}
// low roofs, all the way through
{const L=ROOFS.hi-ROOFS.lo,n=Math.round(L/6),w=L/n;for(let i=0;i<n;i++){const[x,z]=ROOFS.at(ROOFS.lo+(i+.5)*w);town.at(x,0,z,ROOFS.flat?0:Math.PI/2).mat(0).box(0,0,0,w-.8,1.1,8.4,pick(WALL)).mat(3);const cl=pick(ROOF),h=w/2-.2;
  town.yero([0,1.72,-4.5],[0,1.72,4.5],[h,1.1,4.5],[h,1.1,-4.5],cl,12).yero([0,1.72,-4.5],[0,1.72,4.5],[-h,1.1,4.5],[-h,1.1,-4.5],cl,12)}
 const[x,z]=ROOFS.at((ROOFS.lo+ROOFS.hi)/2);solids.push({x,z,w:ROOFS.flat?L/2+.1:4.5,d:ROOFS.flat?4.5:L/2+.1,on:()=>state.level<ROOFS_OPEN})}
// stalled jeepneys: spread along the straights, clear of corners, shortcuts and the start
export const JEEPS=[];
for(let i=0;i<7;i++)for(let k=0;k<30;k++){const p=along((i+.5)*LEN/7+(k%2?-1:1)*k*2),o=(i%2?-1:1)*3.6,x=p.x-p.tz*o,z=p.z+p.tx*o,far=(q,d)=>Math.hypot(q[0]-x,q[1]-z)>d;
  if(Math.max(Math.abs(p.tx),Math.abs(p.tz))<.999||!CORNERS.every(q=>far(q,19))||!far([0,START+8],24)||!JEEPS.every(q=>far(q,30))||!CUTS.every(c=>c.edge.every(e=>far(c.at(e),17))&&!inside(c,x,z)))continue;
  JEEPS.push([x,z,Math.abs(p.tx)>.5?1:0,['#a8392d','#3b6f9c','#c9a13a','#4f8f7c','#b8743c'][i%5]]);break}
for(const[x,z,r,c]of JEEPS){
  town.at(x,0,z,r*Math.PI/2);
  town.mat(2).box(0,1.62,-1.72,1.9,.68,.05,'#2a363b').mat(3);for(const s of[-1,1])town.tube([s*1.17,.55,-3],[s*1.17,.55,2.9],.05,.05,'#d5d9da',6);town.box(0,.62,-3.17,1.1,.5,.06,'#d5d9da').box(0,.3,-3.25,2.2,.16,.14,'#d5d9da');
  town.box(0,.5,.6,2.3,1,4.6,'#c9ced0').box(0,.5,-2.4,1.9,.95,1.5,'#dfe3e4').box(0,1.5,.6,2.3,.12,4.6,c).box(0,2.35,.5,2.5,.22,5,c)
   .box(0,.75,.6,2.36,.4,4.5,c).box(0,2.57,.8,2.2,.1,3.6,'#fff8ea');
  for(let k=0;k<5;k++)for(const s of[-1,1])town.box(s*1.1,1.6,-1.6+k*1.05,.1,.8,.12,'#dfe3e4');
  for(const s of[-1,1])for(const k of[-2.2,2])town.box(s*1,0,k,.35,.9,.9,'#222');
  for(const s of[-1,1])town.box(s*.6,.95,-3.18,.35,.35,.1,'#fff3b0');
  solids.push({x,z,w:r?3.2:1.25,d:r?1.25:3.2,on:()=>state.level<JEEP_CLEAR})}
// start arch
{const m=town.at(0,0,START,0);for(const s of[-1,1])m.box(s*6.9,0,0,.5,12,.5,'#d8392b');m.box(0,12,0,14.6,.3,.7,'#ffd23f')}
if(mark)LANDMARKS[mark.kind](town.at(mark.at[0],0,mark.at[1],mark.turn*Math.PI/180).mat(3));
if(MAP.pump)LANDMARKS.pump(town.at(...[MAP.pump.at[0],0,MAP.pump.at[1]],MAP.pump.turn*Math.PI/180).mat(3));
if(mark?.yard){const[x0,z0,x1,z1]=mark.yard;                     // a flooded churchyard behind a low wall and railings
  for(const[ax,az,bx,bz]of[[x0,z0,x0,z1],[x0,z1,x1,z1]]){const l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l;town.at((ax+bx)/2,0,(az+bz)/2,0).mat(0).box(0,0,0,Math.abs(ux)*l+.4,3.7,Math.abs(uz)*l+.4,'#b5ad9c').mat(3);
    town.at(0,0,0,0);for(let k=0;k<=l;k+=.9)town.box(ax+ux*k,3.7,az+uz*k,.06,1.3,.06,'#3a4146');town.tube([ax,4.95,az],[bx,4.95,bz],.05,.05,'#3a4146',5)}
  tree(x0+4,z1-5,9);tree(x1-5,z1-7,10)}
const all=new THREE.Mesh(town.geo(),townMat);all.castShadow=all.receiveShadow=true;scene.add(all);
