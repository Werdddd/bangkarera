import * as THREE from 'three';
import {rr,rnd} from './utils.js';
import {scene} from './scene.js';
import {spot,LEN} from './track.js';
import {JEEPS} from './town.js';
import {Mesher,plain} from './mesher.js';

/* ---------- floating things ---------- */
export const drums=[],lilies=[],fish=[];
// spread n things along the track, side to side, away from the jeepneys
const spread=(n,from,side)=>Array.from({length:n},(_,i)=>spot(from+i*LEN/n,(i%2?1:-1)*side*(i%3?1:.55))).filter(([x,z])=>JEEPS.every(j=>Math.hypot(j[0]-x,j[1]-z)>6));
{const m=new Mesher(),n=9;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,A=[Math.cos(a)*.6,Math.sin(a)*.6],B=[Math.cos(b)*.6,Math.sin(b)*.6];
  for(const[y,h,c]of[[-.6,.5,'#2f6f8f'],[-.1,.12,'#fff8ea'],[.02,.5,'#2f6f8f']])m.quad([A[0],y,A[1]],[B[0],y,B[1]],[B[0],y+h,B[1]],[A[0],y+h,A[1]],c);
  m.tri([A[0],.52,A[1]],[B[0],.52,B[1]],[0,.52,0],'#4f8fb0')}
 const g=m.geo();
 spread(17,58,4).forEach(([x,z])=>{const o=new THREE.Mesh(g,plain);scene.add(o);drums.push({o,x,z,X:x,Z:z,vx:0,vz:0})})}
for(const[x,z]of spread(10,85,4.4)){const m=new Mesher();for(let i=0;i<13;i++){const a=rr(0,6.28),d=Math.sqrt(rnd())*1.9,x=Math.cos(a)*d,z=Math.sin(a)*d,s=rr(.35,.65),h=rr(.1,.45);
   for(let k=0;k<5;k++){const p=k/5*6.283,q=(k+1)/5*6.283;m.tri([x,h*.4,z],[x+Math.cos(p)*s,h,z+Math.sin(p)*s],[x+Math.cos(q)*s,h,z+Math.sin(q)*s],i%3?'#5c9a3f':'#7db84f',k%2?1:.85)}
   if(i%5==0)m.box(x,h,z,.22,.4,.22,'#b48ad0')}
 const o=new THREE.Mesh(m.geo(),plain);scene.add(o);lilies.push({o,x,z})}
{const m=new Mesher(),B=[[-1,.02,.02],[-.65,.2,.3],[-.1,.28,.42],[.45,.16,.26],[.8,.05,.08]];
 for(let i=0;i<4;i++){const[a,w,h]=B[i],[b,v,k]=B[i+1];for(const s of[-1,1])m.quad([0,h,a],[0,k,b],[s*v,0,b],[s*w,0,a],'#7fa3ad').quad([s*w,0,a],[s*v,0,b],[0,-k,b],[0,-h,a],'#f2f6f4')}
 m.tri([0,0,.75],[0,.5,1.3],[0,-.5,1.3],'#6d929c').tri([0,.38,-.2],[0,.75,.2],[0,.3,.35],'#6d929c');for(const s of[-1,1])m.box(s*.17,.08,-.68,.06,.12,.12,'#111');
 const g=m.geo().scale(1.3,1.3,1.3),ring=new THREE.TorusGeometry(1.35,.1,6,20),rm=new THREE.MeshBasicMaterial({color:'#ffd23f'});
 spread(15,68,2.4).forEach(([x,z])=>{const o=new THREE.Group();o.add(new THREE.Mesh(g,plain),new THREE.Mesh(ring,rm));scene.add(o);fish.push({o,x,z,off:0})})}
