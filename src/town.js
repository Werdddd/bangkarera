import * as THREE from 'three';
import {TUNE,BRIDGE_CLOSES,ROOFS_OPEN,JEEP_CLEAR} from './config.js';
import {pick,rnd,rr,lerp} from './utils.js';
import {state} from './state.js';
import {PATHS,CORNERS} from './track.js';
import {scene} from './scene.js';
import {Mesher,townMat} from './mesher.js';

/* ---------- the town: houses, wires, laundry, and the solids that block boats ---------- */
export const town=new Mesher(),rects=[],fans=[],signSpots=[];
const WALL=['#3f9c98','#e58f8a','#f0c35c','#9fcfae','#7fb3d1','#e9e0cf','#a8a49a','#d9694a','#f2a65a','#c9d8c0'];
const ROOF=['#a2533b','#3f6b8f','#4d7d62','#b7bcc0','#b13f35','#8c8378'];
const allPts=PATHS.flatMap(p=>p.pts.map(q=>[q[0],q[1],p.hw]));
function free(x0,z0,x1,z1){
  for(const[x,z,h]of allPts){const dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1);if(dx*dx+dz*dz<h*h)return false}
  return !rects.some(r=>x0<r[2]-.05&&x1>r[0]+.05&&z0<r[3]-.05&&z1>r[1]+.05)}
// local frame: front of house on z=0 facing +z, depth towards -z
function house(m,w,d,h,front){
  const col=pick(WALL),alt=pick(WALL),roof=pick(ROOF),fl=3.1;
  m.box(0,0,-d/2,w,Math.min(fl,h),d,rnd()<.5?'#a8a49a':col).box(0,fl,-d/2,w,h-fl,d,col);
  m.box(0,fl-.12,-d/2,w+.24,.24,d+.24,'#cfc6b4');
  if(front){
    const n=Math.max(1,Math.floor(w/2.6));
    for(let y=0;y*fl<h-2.2;y++)for(let i=0;i<n;i++){
      const x=(i+.5)*w/n-w/2,b=y*fl;
      if(!y&&i===0){m.box(x,0,.04,1.2,2.3,.1,pick(ROOF));continue}
      m.box(x,b+1,.03,1.5,1.35,.1,'#f5eedd').box(x,b+1.1,.07,1.26,1.15,.08,rnd()<.4?'#ffdf8a':'#35555c');
      for(let g=-1;g<2;g++)m.box(x+g*.34,b+1.1,.13,.05,1.15,.04,'#f5eedd');
      if(rnd()<.35){const y1=b+2.75;m.yero([x-1,y1,.05],[x+1,y1,.05],[x+1,y1-.45,.85],[x-1,y1-.45,.85],pick(ROOF),6)}
      if(y&&rnd()<.25){m.box(x,b+.62,.3,1.4,.3,.5,'#8d5a3b');for(let k=-2;k<3;k++)m.box(x+k*.25,b+.9,.3,.2,rr(.2,.5),.25,'#4f8a45')}
    }
    if(rnd()<.35)m.box(w/2-.6,rr(4,h-1.4),.3,.9,.6,.6,'#e6e6e0');
  }
  const o=.45,t=rnd();
  if(t<.45){const r=h+rr(1.1,1.9),n=Math.round(w*1.6);
    m.yero([-w/2-o,r,-d/2],[w/2+o,r,-d/2],[w/2+o,h-.15,o],[-w/2-o,h-.15,o],roof,n);
    m.yero([-w/2-o,r,-d/2],[w/2+o,r,-d/2],[w/2+o,h-.15,-d-o],[-w/2-o,h-.15,-d-o],roof,n);
    for(const s of[-1,1])m.tri([s*w/2,h,0],[s*w/2,h,-d],[s*w/2,r,-d/2],alt)}
  else if(t<.72){const n=Math.round(w*1.6);
    m.yero([-w/2-o,h+1.3,-d-o],[w/2+o,h+1.3,-d-o],[w/2+o,h+.1,o],[-w/2-o,h+.1,o],roof,n);
    for(const s of[-1,1])m.tri([s*w/2,h,0],[s*w/2,h,-d],[s*w/2,h+1.25,-d],col);
    for(let i=0;i<3;i++)if(rnd()<.6)m.box(rr(-w/3,w/3),h+.6,rr(-d*.8,-d*.3),.7,.3,.7,'#2b2b2b')}
  else{m.box(0,h,-d/2,w+.3,.2,d+.3,'#cfc6b4').box(0,h+.2,-.05,w,.55,.12,alt);
    if(rnd()<.6)m.box(w/4,h+.2,-d*.6,1.5,1.9,1.5,'#4f86a8').box(w/4,h+2.1,-d*.6,1.2,.25,1.2,'#3b6c8a');
    for(const s of[-1,1])m.box(s*(w/2-.2),h+.2,-d+.3,.07,1.2,.07,'#7a4a35');
    return true}
}
function row(x0,z0,x1,z1,hw){
  const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L;
  for(const s of[1,-1]){
    const nx=-uz*s,nz=ux*s;                       // outward from street
    const ry=Math.atan2(-nx,-nz);                 // house +z looks back at the street
    for(const lay of[0,1])for(let a=-20;a<L+20;){
      let w=lay?rr(8,12):rr(5,8.5),ok=false;
      for(;w>=2.6&&!ok;w-=1.3){
        const d=lay?9:7.5,off=hw+.25+(lay?rr(8.6,10):0),c=a+w/2;
        const fx=x0+ux*c+nx*off,fz=z0+uz*c+nz*off,bx=fx+nx*d,bz=fz+nz*d,ex=Math.abs(ux)*w/2,ez=Math.abs(uz)*w/2;
        const r=[Math.min(fx,bx)-ex,Math.min(fz,bz)-ez,Math.max(fx,bx)+ex,Math.max(fz,bz)+ez];
        if(!free(...r))continue;
        ok=true;rects.push(r);
        const h=lay?rr(8.5,14):pick([6.3,6.6,8.6,9.4]);
        const flat=house(town.at(fx,0,fz,ry),w,d,h,!lay);
        if(!lay&&flat)fans.push([fx+nx*.9,h+.2,fz+nz*.9,ry]);
        if(!lay&&w>4.5)signSpots.push([fx-nx*.64,fz-nz*.64,ry,w]);
        a+=w+.12;break}
      if(!ok)a+=1.2}
  }}
CORNERS.forEach((c,i)=>{const q=CORNERS[(i+1)%CORNERS.length];row(...c,...q,TUNE.halfWidth)});
row(125,-9,125,9,4.4);row(50,-90,70,-90,4.4);

// posts, wires, laundry and fiesta flags over the straights
const wires=[];
const sag=(a,b,s,n=8)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n;o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)-s*4*t*(1-t),lerp(a[2],b[2],t)])}return o};
const wire=p=>{for(let i=0;i<p.length-1;i++)wires.push(...p[i],...p[i+1])};
const CLOTH=['#f4f1e6','#e0523f','#3e7cb1','#ffd23f','#f29ab2','#6bb39b','#28454d'];
let kind=0;
CORNERS.forEach((c,i)=>{
  const q=CORNERS[(i+1)%CORNERS.length],L=Math.hypot(q[0]-c[0],q[1]-c[1]),ux=(q[0]-c[0])/L,uz=(q[1]-c[1])/L,nx=-uz,nz=ux,H=TUNE.halfWidth-.25;
  const P=(a,o,y)=>[c[0]+ux*a+nx*o,y,c[1]+uz*a+nz*o];let prev=null;
  for(let a=14;a<L-12;a+=17){
    const b=P(a,H,0);town.at(b[0],0,b[2],Math.atan2(ux,uz)).box(0,0,0,.3,12.4,.3,'#7b6a58').box(0,11.5,0,2,.14,.14,'#6a5a4a').box(.45,8.6,0,.55,.9,.55,'#8c9296');
    const tops=[-.8,0,.8].map(o=>[b[0]+nx*o*.3,11.7+o*.2,b[2]+nz*o*.3]);
    if(prev)tops.forEach((t,k)=>wire(sag(prev[k],t,.7+k*.3)));prev=tops}
  for(let a=16,k=0;a<L-14;a+=8.5,k++){const o=k%2?H+.05:-H-.05,b=P(a,o,0),cl=CLOTH[k%6+1];town.at(b[0],0,b[2],0).box(0,0,0,.16,6.6,.16,'#c9a45c');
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
// low bridge
{const x=125,z=-11.8;town.at(x,0,z,0);
 town.box(0,4.25,0,9.4,.7,2.6,'#d8392b').box(0,4.95,1.2,9.4,.7,.12,'#ffd23f').box(0,4.95,-1.2,9.4,.7,.12,'#ffd23f');
 for(let i=-4;i<=4;i++)town.box(i*1.05,4.3,-1.33,.5,.6,.08,i%2?'#fff8ea':'#0d3338');
 for(const s of[-1,1])town.box(s*4.55,0,0,.5,4.3,2.4,'#a8a49a');
 solids.push({x,z,w:4.6,d:1.45,on:()=>state.level>BRIDGE_CLOSES})}
// low roofs
{for(let i=0;i<4;i++){const x=50.1+i*6.4;town.at(x,0,-90,0).box(0,0,0,5.2,1.1,8.4,pick(WALL));const cl=['#3f6b8f','#a2533b','#4d7d62','#b13f35'][i];
  town.yero([0,1.72,-4.5],[0,1.72,4.5],[2.8,1.1,4.5],[2.8,1.1,-4.5],cl,12).yero([0,1.72,-4.5],[0,1.72,4.5],[-2.8,1.1,4.5],[-2.8,1.1,-4.5],cl,12)}
 solids.push({x:60,z:-90,w:13.2,d:4.5,on:()=>state.level<ROOFS_OPEN})}
// stalled jeepneys
export const JEEPS=[[3.6,0,0,'#d8392b'],[-3.7,-52,0,'#3e7cb1'],[36.6,-70,0,'#ffd23f'],[108,-93.5,1,'#6bb39b'],[128.5,-58,0,'#f2a65a'],[60,51.4,1,'#d8392b'],[88.5,2,0,'#3e7cb1']];
for(const[x,z,r,c]of JEEPS){
  town.at(x,0,z,r*Math.PI/2);
  town.box(0,.5,.6,2.3,1,4.6,'#c9ced0').box(0,.5,-2.4,1.9,.95,1.5,'#dfe3e4').box(0,1.5,.6,2.3,.12,4.6,c).box(0,2.35,.5,2.5,.22,5,c)
   .box(0,.75,.6,2.36,.4,4.5,c).box(0,2.57,.8,2.2,.1,3.6,'#fff8ea');
  for(let k=0;k<5;k++)for(const s of[-1,1])town.box(s*1.1,1.6,-1.6+k*1.05,.1,.8,.12,'#dfe3e4');
  for(const s of[-1,1])for(const k of[-2.2,2])town.box(s*1,0,k,.35,.9,.9,'#222');
  for(const s of[-1,1])town.box(s*.6,.95,-3.18,.35,.35,.1,'#fff3b0');
  solids.push({x,z,w:r?3.2:1.25,d:r?1.25:3.2,on:()=>state.level<JEEP_CLEAR})}
// start arch
{const m=town.at(0,0,20,0);for(const s of[-1,1])m.box(s*6.9,0,0,.5,12,.5,'#d8392b');m.box(0,12,0,14.6,.3,.7,'#ffd23f')}
scene.add(new THREE.Mesh(town.geo(),townMat));
