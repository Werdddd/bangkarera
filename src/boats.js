import * as THREE from 'three';
import {RIVALS} from './config.js';
import {clamp} from './utils.js';
import {state} from './state.js';
import {scene} from './scene.js';
import {Mesher,plain} from './mesher.js';

/* ---------- the bangka ---------- */
export function bangka(hull='#d8392b',trim='#ffd23f',shirt='#3e7cb1'){
  const m=new Mesher(),S=[];                         // bow points to -z
  for(let i=0;i<=24;i++){const t=i/24,z=-3.1+t*6,w=.72*Math.pow(Math.sin(Math.PI*clamp(.03+t*.86,0,1)),.55)+.03,l=.62+.75*Math.pow(Math.abs(t-.55)*1.9,2.6);S.push([z,w,l])}
  for(let i=0;i<24;i++){const[a,w,l]=S[i],[b,v,k]=S[i+1];
    for(const s of[-1,1]){
      m.quad([0,-.35,a],[0,-.35,b],[s*v*.75,.1,b],[s*w*.75,.1,a],'#fff8ea').quad([s*w*.75,.1,a],[s*v*.75,.1,b],[s*v,k-.2,b],[s*w,l-.2,a],hull)
       .quad([s*w,l-.2,a],[s*v,k-.2,b],[s*v*1.05,k,b],[s*w*1.05,l,a],trim).quad([s*w*.92,l-.02,a],[s*v*.92,k-.02,b],[s*v*.6,.12,b],[s*w*.6,.12,a],'#7a4a2c')}
    m.quad([-w*.62,.14,a],[w*.62,.14,a],[v*.62,.14,b],[-v*.62,.14,b],'#a56a3f')}
  for(const z of[-1.3,1.2]){for(const s of[-1,1])m.tube([0,.8,z],[s*1.5,.74,z],.065,.055,'#b8924e').tube([s*1.5,.74,z],[s*2.12,.08,z],.055,.045,'#b8924e')}
  for(const s of[-1,1]){m.tube([s*2.12,.07,2.35],[s*2.12,.07,-2.4],.1,.1,'#c9a55c').tube([s*2.12,.07,-2.4],[s*2.1,.2,-3],.1,.03,hull)}
  for(const z of[-.6,.9])m.box(0,.48,z,1.2,.08,.4,'#3f9c98');
  m.box(0,.55,2.5,.6,.55,.65,'#2b3a3d').box(0,1.1,2.5,.4,.12,.45,trim).box(0,-.4,3,.12,1,.14,'#2b3a3d');
  // rider with a salakot
  const skin='#9c6843';
  for(const s of[-1,1])m.tube([s*.14,.66,1.1],[s*.2,.72,.62],.13,.1,'#2b3947').tube([s*.2,.72,.62],[s*.2,.26,.5],.095,.06,'#2b3947').ball(s*.2,.23,.42,.08,.05,.14,skin)
    .tube([s*.26,1.3,1.05],[s*.36,1.02,1.28],.09,.07,shirt).tube([s*.36,1.02,1.28],[s*.16,.98,1.75],.06,.045,skin);
  m.tube([0,1,2.3],[0,.98,1.72],.03,.03,'#1d2224').ball(0,1.06,1.06,.28,.42,.19,shirt,14).ball(0,.7,1.08,.24,.16,.2,'#2b3947',12).tube([0,1.42,1.05],[0,1.56,1.04],.075,.07,skin).ball(0,1.68,1.03,.135,.165,.15,skin,12);
  for(let i=0;i<22;i++){const a=i/22*6.2832,b=(i+1)/22*6.2832,P=(t,r,y)=>[Math.cos(t)*r,y,1.03+Math.sin(t)*r],c=i%2?'#b08a4c':'#bd975a';m.quad(P(a,.55,1.72),P(b,.55,1.72),P(b,.27,1.9),P(a,.27,1.9),c).tri(P(a,.27,1.9),P(b,.27,1.9),[0,2.06,1.03],c)}
  m.box(0,.9,-2.75,.03,.9,.03,'#7a4a2c').quad([0,1.8,-2.75],[0,1.45,-2.75],[0,1.5,-2.1],[0,1.72,-2.1],trim);
  return new THREE.Mesh(m.geo(true),plain)}
const newBoat=o=>{const m=bangka(o?.hull,o?.trim,o?.shirt);m.rotation.order='YXZ';m.receiveShadow=true;scene.add(m);return m};
export const boat=newBoat();
export function nameTag(name){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const paint=()=>{g.clearRect(0,0,256,64);g.font='34px Bungee,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=11;g.strokeStyle='#0d3338';g.strokeText(name,128,34);g.fillStyle='#fff';g.fillText(name,128,34);t.needsUpdate=true};
  paint();document.fonts?.load('34px Bungee').then(paint).catch(()=>{});
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));tag.scale.set(3.6,.9,1);tag.layers.set(1);return tag}
export const sizeTag=(tag,d)=>{tag.visible=d>7&&d<70&&state.mode!=='menu';tag.scale.set(2.2+d*.07,.55+d*.0175,1)};   // d: distance to the camera
for(const v of RIVALS){v.mesh=newBoat(v);v.tag=nameTag(v.name);scene.add(v.tag)}
