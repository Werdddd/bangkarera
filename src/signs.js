import * as THREE from 'three';
import {rnd,rr} from './utils.js';
import {scene} from './scene.js';
import {signSpots} from './town.js';
import {WORDS} from './landmarks.js';
import {MAP,streets,BRIDGE,ROOFS} from './map.js';
import {CORNERS,START} from './track.js';

/* ---------- painted signs ---------- */
function sign(txt,bg,fg,w,h,sub){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');
  const paint=(txt,bg,fg,sub,plain)=>{g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);if(!plain){g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(12,12,c.width-24,c.height-24)}
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let s=c.height*(sub?.42:.55);
    do g.font=`${s}px Bungee,Impact,sans-serif`;while(g.measureText(txt).width>440&&(s-=4)>10);
    g.fillText(txt,256,c.height*(sub?.4:.53));if(sub){g.font=`700 ${c.height*.19}px Rubik,sans-serif`;g.fillText(sub,256,c.height*.76)}t.needsUpdate=true};
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));
  m.repaint=(...a)=>{m.last=a;paint(...a)};m.repaint(txt,bg,fg,sub);signs.push(m);scene.add(m);return m}
const signs=[];
const SHOPS=[['Sari-sari store','#d8392b','#fff8ea'],['Lugaw + tokwa','#ffd23f','#0d3338'],['Load dito','#2f6f8f','#fff8ea'],['Isda, sariwa!','#fff8ea','#d8392b'],['Vulcanizing','#0d3338','#ffd23f'],['Yelo for sale','#fff8ea','#2f6f8f'],['Barber shop','#3f9c98','#fff8ea'],['Halo-halo','#e58f8a','#0d3338']];
for(let i=0;i<14&&signSpots.length;i++){const[x,z,r,w]=signSpots.splice(Math.floor(rnd()*signSpots.length),1)[0],s=sign(...SHOPS[i%8],Math.min(4.2,w-.6),1);s.position.set(x,4.05+rr(0,.3),z);s.rotation.y=r}
const arch=sign('Bangkarera','#0d3338','#ffd23f',12.6,2.3);arch.position.set(0,10.8,START+.1);
const back=sign('Bangkarera','#0d3338','#ffd23f',12.6,2.3);back.position.set(0,10.8,START-.1);back.rotation.y=Math.PI;   // the same from behind, for the podium
export const sgA=sign('Shortcut','#1f8a5b','#fff',6,1.9,'Low bridge: open'),sgB=sign('Shortcut','#d8392b','#fff',6,1.9,'Rooftops: blocked');
for(const[g,c]of[[sgA,BRIDGE],[sgB,ROOFS]]){const[x,z]=c.at(c.edge[0]-c.d*.6);g.position.set(x,9.8,z);g.rotation.y=c.flat?-c.d*Math.PI/2:c.d>0?Math.PI:0}
// real street names, on the first pole after each corner
streets.forEach((n,i)=>{if(!n)return;const a=CORNERS[i],b=CORNERS[(i+1)%CORNERS.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l,s=sign(n,'#17563a','#f4f1e6',3.4,.72);s.position.set(a[0]+x*15.8+z*5.4,5.5,a[1]+z*15.8-x*5.4);s.rotation.y=Math.atan2(-x,-z)});
for(const{kind,at,turn}of[MAP.landmark,MAP.pump&&{...MAP.pump,kind:'pump'}].filter(Boolean)){const t=turn*Math.PI/180,c=Math.cos(t),n=Math.sin(t);
  for(const[txt,bg,ink,w,h,x,y,z,r,sub='']of WORDS[kind]){const s=sign(txt,bg,ink,w,h);s.repaint(txt,bg,ink,sub,true);s.position.set(at[0]+x*c+z*n,y,at[1]-x*n+z*c);s.rotation.y=t+r}}
document.fonts&&Promise.all([document.fonts.load('40px Bungee'),document.fonts.load('700 40px Rubik')]).then(()=>signs.forEach(s=>s.repaint(...s.last))).catch(()=>{});
