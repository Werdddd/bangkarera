import * as THREE from 'three';
import {TUNE} from './config.js';
import {clamp,lerp,wrap} from './utils.js';
import {state} from './state.js';
import {LEN} from './track.js';
import {slot,MAP} from './map.js';
import {SET,modeOf} from './settings.js';
import {scene,cam} from './scene.js';
import {waveY} from './waves.js';
import {boat,nameTag,sizeTag} from './boats.js';

/* ---------- ghost: your fastest recorded race, replayed as a see-through boat ---------- */
// Saved as {v,time,d}. d holds x, z, angle and distance covered (all times 100), ten times a second.
// Raise V when the track changes, so old ghosts do not drive through the new walls.
const V=2,HZ=10,W=4;
let ghost=null,rec=[],seek=0,key='';

function ready(g){                                               // check a saved ghost and prepare the distances for gap()
  if(g?.v!==V||!(g.time>0)||!Array.isArray(g.d)||g.d.length<W*2||g.d.length%W||!g.d.every(Number.isFinite))return null;
  const far=[];for(let i=0;i<g.d.length;i+=W)far.push(Math.max(far.at(-1)??-1e9,g.d[i+3]/100));   // never goes back
  return{...g,far,n:far.length}}
const sample=prog=>rec.push(...[state.b.x,state.b.z,state.b.a,prog].map(v=>Math.round(v*100)));
export const ghostTime=()=>ghost?.time;
export function resetGhost(){                                    // each mode has its own ghost, and Practice has none
  rec=[];seek=0;const k=modeOf(SET.kind).ghost?slot('bangka-ghost',MAP,SET.kind):'';
  key=k;ghost=null;if(k)try{ghost=ready(JSON.parse(localStorage.getItem(k)))}catch(e){}}
export function record(){if(state.time*HZ+1e-6>=rec.length/W)sample(state.b.prog)}
export function saveGhost(){                                     // at the finish: true if this run is the new ghost
  sample(TUNE.laps*LEN);
  if(ghost&&state.time>=ghost.time)return false;
  const g={v:V,time:state.time,d:rec};ghost=ready(g);
  try{localStorage.setItem(key,JSON.stringify(g))}catch(e){}     // storage full or blocked: it still works until reload
  return true}

const at=i=>Math.min(i/HZ,ghost.time);                           // the last sample is the finish, not a full step later
export function gap(){                                           // seconds behind the ghost, negative when ahead
  if(!ghost)return null;const{far,n}=ghost,p=state.b.prog;
  while(seek<n-1&&far[seek]<p)seek++;
  if(!seek)return 0;const a=far[seek-1],b=far[seek];
  return state.time-lerp(at(seek-1),at(seek),b>a?clamp((p-a)/(b-a),0,1):1)}

// The first mesh only fills the depth buffer, so the inside of the boat does not show through.
const skin=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,color:'#c9f4f6',emissive:'#4fc4cf',emissiveIntensity:.45,transparent:true});
const mesh=new THREE.Mesh(boat.geometry,skin),shell=new THREE.Mesh(boat.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,transparent:true})),tag=nameTag('Ghost');
mesh.rotation.order='YXZ';mesh.renderOrder=2;shell.renderOrder=1;tag.renderOrder=3;mesh.add(shell);mesh.visible=tag.visible=false;for(const o of[mesh,shell])o.layers.set(1);scene.add(mesh,tag);

export function ghostAt(){                                       // where the ghost is now, or null
  if(!ghost||state.mode!=='race'||state.time>=ghost.time)return null;
  const{d,n}=ghost,i=Math.min(Math.floor(state.time*HZ),n-2),t=clamp((state.time-at(i))/(at(i+1)-at(i)||1),0,1),k=i*W,q=k+W;
  return{x:lerp(d[k],d[q],t)/100,z:lerp(d[k+1],d[q+1],t)/100,a:d[k+2]/100+wrap((d[q+2]-d[k+2])/100)*t}}
export function drawGhost(){
  const g=ghostAt();mesh.visible=tag.visible=false;if(!g)return;
  // fades out when it overlaps your boat or blocks the camera
  const near=Math.hypot(g.x-state.b.x,g.z-state.b.z),eye=Math.hypot(g.x-cam.position.x,g.z-cam.position.z);
  const o=.6*clamp((near-1)/3,0,1)*clamp((eye-3)/4,0,1);if(o<.02)return;
  const fx=-Math.sin(g.a),fz=-Math.cos(g.a),e=(l,s)=>waveY(g.x+fx*l-fz*s,g.z+fz*l+fx*s,state.T),bow=e(2.4,0),st=e(-2.4,0),lf=e(0,-2),rt=e(0,2);
  const y=state.level+(bow+st+lf+rt)/4+.12;
  mesh.visible=true;mesh.geometry=shell.geometry=boat.geometry;skin.opacity=o;mesh.position.set(g.x,y,g.z);mesh.rotation.set(Math.atan2(bow-st,4.8)+.1,g.a,Math.atan2(rt-lf,4));
  tag.position.set(g.x,y+3.3,g.z);sizeTag(tag,eye);tag.material.opacity=o/.6*.8}
