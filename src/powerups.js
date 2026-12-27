import * as THREE from 'three';
import {scene} from './scene.js';
import {Mesher,plain} from './mesher.js';
import {spot,LEN,FIN as START_S} from './track.js';
import {CUTS} from './map.js';

/* ---------- power-ups: boxes, tabo, slippery bangus, walis tingting ---------- */
export const boxes=[],slicks=[],throws=[];
{const m=new Mesher();m.box(0,-.75,0,1.5,1.5,1.5,'#c08a52').box(0,-.76,0,1.53,1.53,.3,'#fff8ea').box(0,-.77,.24,1.55,1.55,.16,'#d8392b').box(0,-.77,-.24,1.55,1.55,.16,'#2f6f8f');
 const g=m.geo();[...[.09,.27,.45,.64,.83].flatMap((k,i)=>(i%2?[-3,3]:[-3.4,0,3.4]).map(o=>spot(START_S+k*LEN,o))),...CUTS.map(c=>c.at((c.lo+c.hi)/2))].forEach(([x,z])=>{const o=new THREE.Mesh(g,plain);scene.add(o);boxes.push({o,x,z,off:0})})}
export const slickGeo=(()=>{const m=new Mesher();for(let i=0;i<14;i++){const a=i/14*6.283,b=(i+1)/14*6.283,q=1.35+.22*Math.sin(i*2.6),w=1.35+.22*Math.sin((i+1)%14*2.6);m.tri([0,0,0],[Math.cos(a)*q,0,Math.sin(a)*q],[Math.cos(b)*w,0,Math.sin(b)*w],i%2?'#d5e6e2':'#bcd6d4')}
  for(const[x,z,t]of[[-.35,-.2,.5],[.4,.3,-.7]]){m.at(x,.16,z,t);const c='#7fa3ad';m.quad([0,.18,-.9],[.34,0,-.1],[0,.05,.7],[-.34,0,-.1],c).tri([0,.05,.6],[.36,.1,1.1],[-.36,.1,1.1],'#5d828c').tri([0,.2,-.85],[.3,.05,-.2],[-.3,.05,-.2],'#f2f6f4')}return m.geo()})();
export const taboGeo=(()=>{const m=new Mesher();for(let i=0;i<8;i++){const a=i/8*6.283,b=(i+1)/8*6.283,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)];
  m.quad([A[0]*.42,-.4,A[1]*.42],[B[0]*.42,-.4,B[1]*.42],[B[0]*.55,.4,B[1]*.55],[A[0]*.55,.4,A[1]*.55],'#3e9bd0',i%2?1:.85).tri([0,.25,0],[A[0]*.5,.25,A[1]*.5],[B[0]*.5,.25,B[1]*.5],'#a9b27a')}m.box(0,.24,1,.2,.14,1.1,'#2f7fa8');return m.geo()})();
export const broomGeo=(()=>{const m=new Mesher();for(let i=-6;i<=6;i++){const x=i*.17;m.quad([x*.25-.03,0,0],[x*.25+.03,0,0],[x*1.5+.07,-.1,-2.3-(i%2?.2:0)],[x*1.5-.07,-.1,-2.3-(i%2?.2:0)],i%2?'#d9b26a':'#b98a45')}m.box(0,-.12,.15,.55,.24,.5,'#d8392b').box(0,-.09,.7,.3,.18,.8,'#c49a55');return m.geo()})();
export const ICON={
 tabo:'<path fill="#3e9bd0" stroke="#fff" stroke-width="2" d="M6 14h22l-3 20H9z"/><path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="M29 18h15"/><path fill="#cfe8f2" d="M12 3q4 5 0 8q-4-3 0-8zM22 1q4 6 0 10q-4-4 0-10z"/>',
 bangus:'<path fill="#cfe0e2" stroke="#fff" stroke-width="2" d="M4 21q14-15 29 0l11-9v18l-11-9q-15 15-29 0z"/><circle cx="12" cy="19" r="2.2" fill="#0d3338"/><path fill="none" stroke="#ffd23f" stroke-width="3" stroke-linecap="round" d="M8 38q6-4 12 0t12 0t10-1"/>',
 walis:'<path fill="none" stroke="#ffd98c" stroke-width="2.6" stroke-linecap="round" d="M24 20 8 39M24 20 14 40M24 20 21 41M24 20 28 41M24 20 35 40M24 20 41 38"/><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" d="M24 4v14"/>'};
export const LABEL={tabo:'Tabo',bangus:'Bangus',walis:'Walis'};
