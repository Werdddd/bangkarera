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
 walis:'<path fill="none" stroke="#ffd98c" stroke-width="2.6" stroke-linecap="round" d="M24 20 8 39M24 20 14 40M24 20 21 41M24 20 28 41M24 20 35 40M24 20 41 38"/><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" d="M24 4v14"/>',
 tsinelas:'<path fill="#2f9fd0" stroke="#fff" stroke-width="2" d="M13 33C3 28 6 15 15 14s11 2 19-5 14 5 7 13-13 7-17 10-7 3-11 1z"/><path fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="m21 14 14 0-4 13"/>',
 sili:'<path fill="#e0281c" stroke="#fff" stroke-width="2" d="M31 11c8 8 4 25-26 29 14-7 11-13 13-21 2-7 8-11 13-8z"/><path fill="none" stroke="#5fcf6a" stroke-width="5" stroke-linecap="round" d="M29 12q0-7 8-9"/><path fill="none" stroke="#ff9d8a" stroke-width="2.5" stroke-linecap="round" d="M28 18q0 8-7 13"/>',
 payong:'<path fill="#e0281c" stroke="#fff" stroke-width="2" d="M3 22C5 3 43 3 45 22q-5-5-10 0-5-5-11 0-6-5-11 0-5-5-10 0z"/><path fill="#ffd23f" d="M13 21q1-13 11-14 10 1 11 14-5-4-11 0-6-4-11 0z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M24 22v14q0 5-5 5t-5-4"/>',
 videoke:'<rect x="5" y="3" width="24" height="38" rx="3" fill="#7a3fb8" stroke="#fff" stroke-width="2"/><circle cx="17" cy="28" r="8" fill="#ffd23f"/><circle cx="17" cy="28" r="3" fill="#0b1638"/><circle cx="17" cy="12" r="4.500" fill="#ffd23f"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M34 15q5 7 0 14M40 9q9 13 0 26"/>',
 brownout:'<path fill="#3c4a63" stroke="#fff" stroke-width="2" d="M24 3c10 0 15 7 15 14 0 8-7 10-7 16H16c0-6-7-8-7-16C9 10 14 3 24 3z"/><path stroke="#fff" stroke-width="3" stroke-linecap="round" d="M18 37h12M20 41h8"/><path fill="#ffd23f" d="m27 7-11 13h7l-3 11 11-14h-7z"/>'};
export const LABEL={tabo:'Tabo',bangus:'Bangus',walis:'Walis',tsinelas:'Tsinelas',sili:'Sili',payong:'Payong',videoke:'Videoke',brownout:'Brownout'};
export const NOTE={tabo:'Splash the boat ahead so they cannot see',bangus:'Drop slippery fish behind you',walis:'Sweep debris away and block throws',tsinelas:'Throw a slipper that spins the boat ahead',
  sili:'Hot! A burst of free speed',payong:'An umbrella that blocks the next hit',videoke:'Sing so loud that nearby boats get shoved away',brownout:'Cut the power of every rival for a moment'};
export const KINDS=Object.keys(LABEL);

/* models */
export const tsinelasGeo=(()=>{const m=new Mesher(),O=[];for(let i=0;i<24;i++){const a=i/24*6.2832,s=Math.sin(a),c=Math.cos(a);O.push([s*(.3+.09*c*(c>0?1:.2)),c*.78])}
  for(const[y,z,col]of[[-.07,0,'#f4f1e6'],[0,.07,'#2f9fd0']])for(let i=0;i<24;i++){const p=O[i],q=O[(i+1)%24];m.quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],z,q[1]],[p[0],z,p[1]],col).tri([0,z,0],[p[0],z,p[1]],[q[0],z,q[1]],col).tri([0,y,0],[p[0],y,p[1]],[q[0],y,q[1]],col)}
  for(const s of[-1,1])m.tube([0,.08,.5],[s*.13,.24,.22],.035,.045,'#ffd23f').tube([s*.13,.24,.22],[s*.31,.06,-.14],.045,.035,'#ffd23f');return m.geo(true)})();
export const payongGeo=(()=>{const m=new Mesher(),R=1.02,P=(i,k)=>{const a=i/16*6.2832,t=k/4,e=k===4&&i%2?.05:0;return[Math.sin(a)*R*Math.sin(t*1.25)/.949,.52*Math.cos(t*1.25)+e,Math.cos(a)*R*Math.sin(t*1.25)/.949]};
  for(let i=0;i<16;i++)for(let k=0;k<4;k++)m.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),(i>>1)%2?'#ffd23f':'#d3241b');m.tube([0,.62,0],[0,-.95,0],.022,.022,'#e8e4da');return m.geo(true)})();
export const videokeGeo=(()=>{const m=new Mesher();m.box(0,0,0,.8,1.25,.6,'#5b2d91').box(0,1.25,0,.86,.07,.66,'#2b1748');for(const[y,r]of[[.42,.3],[.95,.17]])for(const s of[-1,1])for(let i=0;i<18;i++){const a=i/18*6.2832,b=(i+1)/18*6.2832,z=s*.31;m.tri([0,y,z-s*.0],[Math.cos(a)*r,y+Math.sin(a)*r,z+s*.02],[Math.cos(b)*r,y+Math.sin(b)*r,z+s*.02],i%2?'#ffd23f':'#e8b51c').tri([0,y,z+s*.03],[Math.cos(a)*r*.4,y+Math.sin(a)*r*.4,z+s*.03],[Math.cos(b)*r*.4,y+Math.sin(b)*r*.4,z+s*.03],'#1a1026')}return m.geo()})();
// a gold question mark over every box
{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const paint=()=>{g.clearRect(0,0,128,128);g.font='100px Bungee,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=18;g.strokeStyle='#0b1638';g.strokeText('?',64,70);g.fillStyle='#ffc928';g.fillText('?',64,70);t.needsUpdate=true};
 paint();document.fonts?.load('100px Bungee').then(paint).catch(()=>{});const mat=new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false});for(const q of boxes){const s=new THREE.Sprite(mat);s.scale.setScalar(1.25);s.position.y=1.75;q.o.add(s)}}
