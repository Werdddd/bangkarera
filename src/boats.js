import * as THREE from 'three';
import {RIVALS} from './config.js';
import {clamp,lerp} from './utils.js';
import {state} from './state.js';
import {scene} from './scene.js';
import {finish,paintNames} from './finish.js';
import {HULLS,hull} from './hulls.js';
import {RIDERS,rider,SOLE} from './riders.js';

/* ---------- a boat with its rider: one mesh ---------- */
export const PICK={hull:HULLS[0].id,rider:RIDERS[0].id};             // your choice, saved in this browser
try{const p=JSON.parse(localStorage.getItem('bangka-ride'));if(HULLS.some(h=>h.id===p?.hull))PICK.hull=p.hull;const old={jun:'bobet',rey:'kerwin'};if(old[p?.rider])p.rider=old[p.rider];if(RIDERS.some(r=>r.id===p?.rider))PICK.rider=p.rider}catch(e){}
function join({g},r){                                                // hull triangles, then the rider's
  const n=g.attributes.position.count,out=new THREE.BufferGeometry(),set=(k,a,b,s)=>{const v=new Float32Array(a.length+b.length);v.set(a);v.set(b,a.length);out.setAttribute(k,new THREE.BufferAttribute(v,s))};
  for(const[k,j]of[['position','pos'],['normal','nor'],['color','color']])set(k,g.attributes[k].array,r[j],3);
  set('aM',g.attributes.aM.array,r.mat,1);set('aW',new Float32Array(n),r.lean,1);
  const I=new Uint32Array(n+r.index.length);for(let i=0;i<n;i++)I[i]=i;for(let i=0;i<r.index.length;i++)I[n+i]=r.index[i]+n;out.setIndex(new THREE.BufferAttribute(I,1));return out}
function dress(mesh,{hull:id,rider:who,colors,shirt,title},q){       // give a boat its hull, rider, colours and lettering
  const h=hull(id,colors),r=RIDERS.find(v=>v.id===who),mat=mesh.material;mesh.geometry.dispose();mesh.geometry=join(h,rider(who,q,shirt));
  mat.own.uD.value.set(...h.h.sign);const paint=()=>{paintNames(mat.g,h.h.sign[2]&&(title||h.h.title),'#fff8ea',r.print);mat.names.needsUpdate=true};mat.paint=paint;paint()}
export const rideShape=p=>join(hull(p.hull),rider(p.rider,rough));      // only the shape, for a friend's ghost
const small=matchMedia('(pointer:coarse)').matches,fine=small?1.6:1.25,rough=small?2.4:2;   // detail of the riders: yours and the rivals'
const newBoat=()=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),finish());m.rotation.order='YXZ';m.receiveShadow=true;scene.add(m);return m};
export const boat=newBoat(),todo=new Set();let busy=false;
export function setRide(p){                                          // rebuild your boat, and any rival who had the rider you picked
  Object.assign(PICK,p);try{localStorage.setItem('bangka-ride',JSON.stringify(PICK))}catch(e){}
  dress(boat,PICK,fine);
  const used=[PICK.rider];for(const v of RIVALS){const who=[v.rider,'nestor','ising','nena'].find(r=>!used.includes(r));used.push(who);if(v.who!==who){v.who=who;todo.add(v)}}
  if(todo.size&&!busy){busy=true;setTimeout(next,250)}else if(!busy)dispatchEvent(new Event('dressed'))}
// somebody standing with both arms up, for the podium: who is null for you, or a rival
export function dancer(who){const id=who?who.who:PICK.rider,m=new THREE.Mesh(join({g:NOTHING},rider(id,rough,who?.shirt,true)),finish()),r=RIDERS.find(v=>v.id===id);
  paintNames(m.material.g,'','#fff',r.print);m.material.names.needsUpdate=true;m.position.set(0,-SOLE,-1.06);const g=new THREE.Group();g.add(m);g.body=m;return g}
const NOTHING=new THREE.BufferGeometry();for(const[k,n]of[['position',3],['normal',3],['color',3],['aM',1]])NOTHING.setAttribute(k,new THREE.BufferAttribute(new Float32Array(0),n));
// Rivals are built one at a time, so the menu and your own choice do not wait for them.
function next(){const[v]=todo;todo.delete(v);dress(v.mesh,{hull:v.boat,rider:v.who,colors:v,shirt:v.shirt,title:v.name},rough);busy=todo.size>0;if(busy)setTimeout(next,100);else dispatchEvent(new Event('dressed'))}
export const lean=(m,o,dt)=>{const u=m.material.own.uLean.value,k=Math.min(1,6*dt);u.x=lerp(u.x,clamp(o.w*.16,-.3,.3),k);u.y=lerp(u.y,o.on?-.2:clamp((o.nf||0)*-.003,-.08,.05),k)};   // riders lean into turns
export function nameTag(name){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const paint=()=>{g.clearRect(0,0,256,64);g.font='34px Bungee,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=11;g.strokeStyle='#0d3338';g.strokeText(name,128,34,236);g.fillStyle='#fff';g.fillText(name,128,34,236);t.needsUpdate=true};
  paint();document.fonts?.load('34px Bungee').then(paint).catch(()=>{});
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));tag.scale.set(3.6,.9,1);tag.layers.set(1);return tag}
export const sizeTag=(tag,d)=>{tag.visible=d>7&&d<70&&state.mode!=='menu'&&state.mode!=='garage';tag.scale.set(2.2+d*.07,.55+d*.0175,1)};   // d: distance to the camera
for(const v of RIVALS){v.mesh=newBoat();v.tag=nameTag(v.name);scene.add(v.tag)}
setRide({});document.fonts?.load('76px Bungee').then(()=>{for(const m of[boat,...RIVALS.map(v=>v.mesh)])m.material.paint?.()}).catch(()=>{});
