import * as THREE from 'three';
import {renderer} from './renderer.js';
import {POWER,RIVALS,BRIDGE_CLOSES} from './config.js';
import {rr,clamp,lerp,wrap} from './utils.js';
import {state} from './state.js';
import {hug} from './track.js';
import {scene,cam,sky,uni} from './scene.js';
import {waveY,surgeY,water} from './waves.js';
import {plain} from './mesher.js';
import {crowd} from './crowd.js';
import {boat,sizeTag,lean} from './boats.js';
import {drawGhost} from './ghost.js';
import {drums,lilies,fish} from './floaters.js';
import {broomGeo,payongGeo,videokeGeo,boxes,slicks,throws} from './powerups.js';
import {drawSpray} from './particles.js';
import {drawWake} from './wake.js';
import {BRIDGE,MIDX,MIDZ} from './map.js';
import {SET} from './settings.js';
import {hum} from './sound.js';
import {music} from './music.js';
import {mirror} from './mirror.js';
import {weather} from './storm.js';
import {drawPumps,pumpNoise} from './pumps.js';
import {drawParty} from './party.js';
import {drawHazards} from './hazards.js';
import {drawArrows} from './arrows.js';

/* ---------- camera and drawing ---------- */
let camA=0,pull=0;const brooms=[0,1,2,3].map(()=>{const m=new THREE.Mesh(broomGeo,plain);m.scale.setScalar(2);m.rotation.order='YXZ';m.visible=false;scene.add(m);return m});
// what a boat carries: the umbrella (see-through on yours, so you can see the road) and the videoke machine
const extras=[boat,...RIVALS.map(v=>v.mesh)].map((b,i)=>{const mat=i?plain:plain.clone();if(!i){mat.transparent=true;mat.opacity=.5}const payong=new THREE.Mesh(payongGeo,mat),videoke=new THREE.Mesh(videokeGeo,plain);payong.position.set(0,2.2,1.06);videoke.position.set(0,.45,-1.2);payong.visible=videoke.visible=false;b.add(payong,videoke);return{payong,videoke}});
const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.035,6,64).rotateX(Math.PI/2).scale(1,9,1),new THREE.MeshBasicMaterial({color:'#ffc928',transparent:true,depthWrite:false,fog:false}));ring.visible=false;ring.layers.set(1);scene.add(ring);
const NS=46,sl=new Float32Array(NS*6),sq=[];for(let i=0;i<NS;i++)sq.push({a:Math.random()*6.28,r:rr(1,1.8),z:-Math.random()*22});
const sGeo=new THREE.BufferGeometry();sGeo.setAttribute('position',new THREE.BufferAttribute(sl,3));
const streak=new THREE.LineSegments(sGeo,new THREE.LineBasicMaterial({color:'#fffdf2',transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));streak.frustumCulled=false;streak.renderOrder=9;streak.layers.set(1);cam.add(streak);scene.add(cam);
const cp=new THREE.Vector3(),look=new THREE.Vector3();
export function draw(dt){
  boat.position.set(state.b.x,state.b.y,state.b.z);boat.rotation.set(state.b.pitch,state.b.a,state.b.roll);
  const twirl=o=>o.spin>0?(1-o.spin/POWER.spin)*Math.PI*4:0;boat.rotation.y=state.b.a+twirl(state.b);lean(boat,state.b,dt);
  [state.b,...RIVALS].forEach((o,i)=>{const m=brooms[i];m.visible=o.sweep>0;if(m.visible){const k=Math.sin(state.T*13);m.position.set(o.x-Math.sin(o.a)*2,o.y+1.9,o.z-Math.cos(o.a)*2);m.rotation.set(-.3,o.a+k*1.15,0)}});
  for(const q of boxes){q.o.visible=q.off<=0&&state.boxes;q.o.position.set(q.x,state.level+.85+Math.sin(state.T*2+q.x)*.14,q.z);q.o.rotation.set(.12,state.T*.9+q.x,.1)}
  for(const q of slicks){q.o.position.set(q.x,state.level+waveY(q.x,q.z,state.T)+.2,q.z);q.o.rotation.y=q.r;const k=Math.min(1,q.age*4,q.life*2);q.o.scale.set(k,1,k)}
  for(const q of throws){q.o.position.set(q.x,q.y||state.level,q.z);q.k==='tabo'?q.o.rotation.set(state.T*11,state.T*3,0):q.o.rotation.set(.25,state.T*17,0)}
  for(const v of RIVALS){lean(v.mesh,v,dt);v.mesh.position.set(v.x,v.y,v.z);v.mesh.rotation.set(v.pitch,v.a+twirl(v),v.roll);v.tag.position.set(v.x,v.y+3.3,v.z);sizeTag(v.tag,Math.hypot(v.x-cam.position.x,v.z-cam.position.z))}
  [state.b,...RIVALS].forEach((o,i)=>{const e=extras[i],u=e.payong,s=o.shield,v=e.videoke;u.visible=s>0;if(s>0){const k=Math.min(1,(POWER.shield-s)*5);u.scale.setScalar(s<2&&Math.sin(state.T*18)>.4?.9:k);u.rotation.y=state.T*.8}
    v.visible=o.loud>0;if(o.loud>0)v.scale.setScalar(Math.min(1,o.loud*5,(1.3-o.loud)*8)*(1+.12*Math.sin(state.T*30)))});
  const w=state.blast;ring.visible=!!w;if(w){const r=Math.min(w.t*30,POWER.loud+2);ring.scale.set(r,1,r);ring.position.set(w.x,state.level+.7,w.z);ring.material.opacity=.75*clamp(1-w.t*30/(POWER.loud+4),0,1)}
  // a brownout darkens your whole view
  const dark=state.b.dim>0?.3:RIVALS.some(v=>v.dim>POWER.dim-.5)?.6:1;renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,1.05*dark*(state.b.dim>0&&Math.sin(state.T*37)>.93?1.7:1),Math.min(1,9*dt));
  const show=!!state.stage,away=state.solo||state.mode==='garage'||show;boat.visible=!show;for(const v of RIVALS){v.mesh.visible=!away;if(away)v.tag.visible=false}
  weather(dt);drawGhost();drawPumps();drawArrows();drawHazards();drawParty();
  for(const d of drums)d.o.visible=state.mode!=='garage',d.o.position.set(d.x,state.level+waveY(d.x,d.z,state.T)+.12,d.z),d.o.rotation.set(Math.sin(state.T*1.3+d.X)*.15,0,Math.cos(state.T*1.1+d.Z)*.15);
  for(const q of lilies)q.o.visible=!(q.off>0),q.o.position.set(q.x,state.level+waveY(q.x,q.z,state.T)-.02,q.z);
  for(const q of fish){q.o.visible=q.off<=0;q.o.position.set(q.x,state.level+1.15+Math.sin(state.T*2.5+q.x)*.2,q.z);q.o.rotation.y=state.T*1.6+q.z}
  let fans=0;for(const p of crowd){const far=Math.hypot(p.position.x-state.b.x,p.position.z-state.b.z),near=far<40;fans=Math.max(fans,1-far/40);p.position.y=p.userData.y+(near?Math.abs(Math.sin(state.T*p.userData.f+p.userData.o))*.22:0)}
  drawSpray();drawWake();
  const tall=cam.aspect<.8,sp=Math.hypot(state.b.vx,state.b.vz),rush=clamp((sp-17)/16,0,1);
  pull=lerp(pull,state.b.on?2.4:0,Math.min(1,5*dt));const dist=(tall?9:7.4)+pull,hi=(tall?4.1:3.2)+pull*.12;
  camA=state.snap?state.b.a:camA+wrap(state.b.a-camA)*(1-Math.exp(-5.5*dt));
  let cx=state.b.x+Math.sin(camA)*dist,cz=state.b.z+Math.cos(camA)*dist;const h=hug(cx,cz);
  if(h.slack<.9){const d=h.d||1;cx=h.x+(cx-h.x)/d*(h.hw-.9);cz=h.z+(cz-h.z)/d*(h.hw-.9)}
  const under=BRIDGE.off(state.b.x,state.b.z)<5&&BRIDGE.edge.some(e=>Math.abs(BRIDGE.along(state.b.x,state.b.z)-e)<12)&&state.level<BRIDGE_CLOSES;
  cp.set(cx,state.level+(under?1.75:hi)+surgeY(cx,cz)*.8,cz);cam.position.lerp(cp,state.snap?1:1-Math.exp(-9*dt));
  look.set(state.b.x-Math.sin(state.b.a)*5,state.level+(state.mode==='race'||state.mode==='count'?1.5:tall?.9:1.6),state.b.z-Math.cos(state.b.a)*5);cam.lookAt(look);
  if(state.view)closeUp(state.view);else if(cam.view?.enabled)cam.clearViewOffset();
  state.stage?.(cam);
  if(state.shake&&!calm&&SET.shake)cam.position.x+=(Math.random()-.5)*state.shake*.35,cam.position.y+=(Math.random()-.5)*state.shake*.35;
  const fv=(tall?74:62)+(calm?0:rush*8+(state.b.on?8:0));if(!state.view)cam.fov=lerp(cam.fov,fv,Math.min(1,4*dt));
  const so=calm||state.mode!=='race'?0:clamp((sp-23)/12,0,1)*.55;streak.visible=so>.02;streak.material.opacity=so;
  if(streak.visible){const kx=Math.max(.75,cam.aspect);for(let i=0;i<NS;i++){const q=sq[i];q.z+=sp*2*dt;if(q.z>-1){q.z=-16-Math.random()*8;q.a=Math.random()*6.28}
      const x=Math.cos(q.a)*q.r*2.6*kx,y=Math.sin(q.a)*q.r*2.6;sl.set([x,y,q.z,x,y,q.z-1.2-so*3],i*6)}sGeo.attributes.position.needsUpdate=true}
  cam.updateProjectionMatrix();state.snap=false;
  sky.position.copy(cam.position);water.position.set(MIDX,state.level,MIDZ);
  [state.b,...RIVALS].forEach((o,i)=>uni.uB.value[i].set(show||(away&&i)?1e5:o.x,o.z,Math.sin(o.a),Math.cos(o.a)));mirror();
  renderer.render(scene,cam);
  hum(dt,show?0:sp,rush,fans,pumpNoise(),uni.uW.value.w);music();
}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Turning around your boat. view: angle from the bow, height, distance, and the point to look at (height, distance behind the middle)
function closeUp([yaw,hi,d,y,z,wide=.3]){const a=state.b.a,x=state.b.x+Math.sin(a)*z,w=state.b.z+Math.cos(a)*z,t=a+yaw,room=Math.min(d,6/Math.max(.01,Math.abs(Math.sin(t))));   // stay inside the street, and zoom out instead
  cam.fov=2*Math.atan(wide*d/room)*57.3;d=room;cam.position.set(x-Math.sin(t)*d,state.level+hi,w-Math.cos(t)*d);cam.lookAt(x,state.level+y,w);
  const W=innerWidth,H=innerHeight;if(state.mode!=='garage')cam.view?.enabled&&cam.clearViewOffset();else W<900&&H>560?cam.setViewOffset(W,H,0,H*.24,W,H):cam.setViewOffset(W,H,W*.17,0,W,H)}
