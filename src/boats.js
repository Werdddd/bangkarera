import * as THREE from 'three';
import {RIVALS} from './config.js';
import {clamp} from './utils.js';
import {state} from './state.js';
import {scene} from './scene.js';
import {Mesher,plain} from './mesher.js';

/* ---------- the bangka ---------- */
export function bangka(hull='#d8392b',trim='#ffd23f',shirt='#3e7cb1'){
  const m=new Mesher(),S=[];                         // bow points to -z
  for(let i=0;i<=10;i++){const t=i/10,z=-3.1+t*6,w=.72*Math.pow(Math.sin(Math.PI*clamp(.03+t*.86,0,1)),.55)+.03,l=.62+.75*Math.pow(Math.abs(t-.55)*1.9,2.6);S.push([z,w,l])}
  for(let i=0;i<10;i++){const[a,w,l]=S[i],[b,v,k]=S[i+1];
    for(const s of[-1,1]){
      m.quad([0,-.35,a],[0,-.35,b],[s*v*.75,.1,b],[s*w*.75,.1,a],'#fff8ea').quad([s*w*.75,.1,a],[s*v*.75,.1,b],[s*v,k-.2,b],[s*w,l-.2,a],hull)
       .quad([s*w,l-.2,a],[s*v,k-.2,b],[s*v*1.05,k,b],[s*w*1.05,l,a],trim).quad([s*w*.92,l-.02,a],[s*v*.92,k-.02,b],[s*v*.6,.12,b],[s*w*.6,.12,a],'#7a4a2c')}
    m.quad([-w*.62,.14,a],[w*.62,.14,a],[v*.62,.14,b],[-v*.62,.14,b],'#a56a3f')}
  for(const z of[-1.3,1.2]){m.box(0,.68,z,4.3,.09,.12,'#d9b26a');for(const s of[-1,1])m.box(s*2.1,.05,z,.1,.68,.1,'#d9b26a')}
  for(const s of[-1,1]){m.box(s*2.12,-.02,-.05,.2,.18,4.8,'#e8c47c').box(s*2.12,.02,-2.6,.13,.13,.5,hull)}
  for(const z of[-.6,.9])m.box(0,.48,z,1.2,.08,.4,'#3f9c98');
  m.box(0,.55,2.5,.6,.55,.65,'#2b3a3d').box(0,1.1,2.5,.4,.12,.45,trim).box(0,-.4,3,.12,1,.14,'#2b3a3d');
  // rider with a salakot
  m.box(0,.55,1.05,.62,.34,.55,'#2f4858').box(0,.85,1.05,.62,.72,.4,shirt).box(0,1.58,1.03,.36,.36,.36,'#a8714a');
  for(const s of[-1,1])m.box(s*.4,.95,1.3,.16,.55,.35,'#a8714a');
  for(let i=0;i<8;i++){const a=i/8*6.283,b=(i+1)/8*6.283;m.tri([Math.cos(a)*.62,1.82,1.03+Math.sin(a)*.62],[Math.cos(b)*.62,1.82,1.03+Math.sin(b)*.62],[0,2.25,1.03],'#e2b75f',i%2?1:.88)}
  m.box(0,.9,-2.75,.03,.9,.03,'#7a4a2c').quad([0,1.8,-2.75],[0,1.45,-2.75],[0,1.5,-2.1],[0,1.72,-2.1],trim);
  return new THREE.Mesh(m.geo(),plain)}
const newBoat=o=>{const m=bangka(o?.hull,o?.trim,o?.shirt);m.rotation.order='YXZ';scene.add(m);return m};
export const boat=newBoat();
export function nameTag(name){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const paint=()=>{g.clearRect(0,0,256,64);g.font='34px Bungee,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=11;g.strokeStyle='#0d3338';g.strokeText(name,128,34);g.fillStyle='#fff';g.fillText(name,128,34);t.needsUpdate=true};
  paint();document.fonts?.load('34px Bungee').then(paint).catch(()=>{});
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));tag.scale.set(3.6,.9,1);return tag}
export const sizeTag=(tag,d)=>{tag.visible=d>7&&d<70&&state.mode!=='menu';tag.scale.set(2.2+d*.07,.55+d*.0175,1)};   // d: distance to the camera
for(const v of RIVALS){v.mesh=newBoat(v);v.tag=nameTag(v.name);scene.add(v.tag)}
