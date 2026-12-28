import * as THREE from 'three';
import {RIVALS,TUNE} from './config.js';
import {state} from './state.js';
import {clamp,lerp} from './utils.js';
import {scene} from './scene.js';
import {START} from './track.js';
import {waveY} from './waves.js';
import {Mesher,plain} from './mesher.js';
import {pg} from './crowd.js';
import {videokeGeo} from './powerups.js';
import {confetti} from './particles.js';
import {dancer} from './boats.js';
import {finishers,ORD,place} from './standings.js';
import {say} from './messages.js';
import {cheer,tone} from './sound.js';
import {screen,show} from './screens.js';
import {$} from './dom.js';

/* ---------- the finish: slow motion at the line, neighbours cheering on walkways, and a podium dance with videoke ---------- */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SLOW=calm?.6:2,CLIP=calm?5:7.5,Z=START-8;                       // seconds of slow motion, seconds until the results, where the podium floats
let t=-1,popped=0;

/* bamboo walkways on both sides of the finish line, full of people on the last lap */
const walk=new THREE.Group(),FLOOR=TUNE.level[2]+1.25,fans=[];walk.visible=false;scene.add(walk);
{const m=new Mesher(),B='#c9a45c',D='#8f6f38';for(const s of[-1,1]){const x=s*6.95;m.box(x,FLOOR-.1,START-2,1.3,.09,25,B);for(let i=0;i<=8;i++){const z=START-14.2+i*3.05;if(Math.abs(z-START)<.7)continue;for(const k of[-.55,.55])m.tube([x+k,0,z],[x+k,FLOOR+(k*s<0?.95:0),z],.06,.05,D,6);m.tube([x-.62,FLOOR-.16,z],[x+.62,FLOOR-.16,z],.05,.05,D,6)}
   for(const h of[.5,.92])m.tube([x-s*.55,FLOOR+h,START-14.4],[x-s*.55,FLOOR+h,START+10.4],.045,.045,B,6);for(let i=0;i<50;i++)m.box(x,FLOOR-.01,START-14.4+i*.5,1.28,.02,.05,D)}
 walk.add(new THREE.Mesh(m.geo(),plain));
 for(let i=0;i<44;i++){const s=i%2?1:-1,z=START-13.8+(i>>1)*1.13+Math.random()*.5;if(Math.abs(z-START)<.6)continue;fans.push({x:s*(6.85+Math.random()*.35),z,s,r:s*Math.PI/2+(Math.random()-.5)*.9,f:6+Math.random()*4,o:Math.random()*6,k:i%4,h:.86+Math.random()*.16})}}
const people=pg.map((g,k)=>{const l=fans.filter(q=>q.k===k),m=new THREE.InstancedMesh(g,plain,l.length);m.frustumCulled=false;m.list=l;walk.add(m);return m}),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),SC=new THREE.Vector3();

/* the podium: a bamboo raft on drums, three steps, lights and a videoke machine */
const raft=new THREE.Group();raft.visible=false;raft.position.z=Z;scene.add(raft);
const STEP=[1.15,.8,.5],SX=[0,1.75,-1.75];                            // first in the middle, second on the left as you see it
{const m=new Mesher(),B='#c9a45c',D='#8f6f38';for(let i=0;i<19;i++)m.tube([-4.6,.2,-1.7+i*.24],[4.6,.2,-1.7+i*.24],.12,.12,i%3?B:'#b98f49',7);for(const x of[-4,-1.4,1.4,4])m.tube([x,.36,-1.9],[x,.36,2.8],.07,.07,D,6);
 for(const x of[-3.6,-1.2,1.2,3.6])for(const z of[-1.2,2])m.tube([x-.6,-.12,z],[x+.6,-.12,z],.36,.36,'#2f6f8f',12);
 STEP.forEach((h,i)=>m.box(SX[i],.32,.6,1.7,h,1.5,['#ffc928','#dfe3e4','#c98a4a'][i]).box(SX[i],.32+h,.6,1.74,.06,1.54,'#fff8ea'));
 for(const s of[-1,1])m.tube([s*4.4,.3,2.5],[s*4.4,5.4,2.5],.09,.07,D,7);m.tube([-.62,.35,-1.05],[-.62,1.55,-1.05],.03,.03,'#2b2f33',6).box(-.62,.32,-1.05,.42,.05,.42,'#2b2f33').ball(-.62,1.6,-1.08,.075,.09,.075,'#c9ced0',8);
 raft.add(new THREE.Mesh(m.geo(),plain));
 const box=new THREE.Mesh(videokeGeo,plain);box.position.set(3.45,.32,.4);box.scale.setScalar(1.25);box.rotation.y=.25;raft.add(box)}
const BULB=new THREE.SphereGeometry(.095,8,6),NB=15,bulbs=Array.from({length:NB},(_,i)=>{const u=i/(NB-1)*2-1,b=new THREE.Mesh(BULB,new THREE.MeshBasicMaterial({fog:false}));b.position.set(u*4.4,4.45+u*u*.95,2.5);raft.add(b);return b});

const pic=(w,h,W,H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tx,fog:false}));m.rotation.y=Math.PI;raft.add(m);
  return{m,x,put(bg,lines,edge){x.fillStyle=bg;x.fillRect(0,0,w,h);if(edge){x.strokeStyle=edge;x.lineWidth=8;x.strokeRect(6,6,w-12,h-12)}x.textAlign='center';x.textBaseline='middle';for(const[t,s,y,col,sub]of lines){x.fillStyle=col;x.font=sub?`700 ${s}px Rubik,sans-serif`:`${s}px Bungee,Impact,sans-serif`;x.fillText(t,w/2,y,w-24)}tx.needsUpdate=true}}};
const tv=pic(256,192,1.35,1);tv.m.position.set(3.393,2.5,.205);tv.m.rotation.y=Math.PI+.25;{const back=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.14,.5),new THREE.MeshLambertMaterial({color:'#22262b'}));back.position.set(3.46,2.5,.47);back.rotation.y=.25;raft.add(back)}
const nums=[0,1,2].map(i=>{const p=pic(128,64,.9,.45);p.m.position.set(SX[i],.32+STEP[i]*.52,-.16);return p});

/* the dancers are the riders themselves, standing up. They are built one by one while the menus are open */
const cast=new Map(),who=o=>o===state.b?null:o;let queue=[],timer=0;
const build=()=>{timer=0;const w=queue.shift();if(w!==undefined){make(w);if(queue.length)timer=setTimeout(build,120)}};
function make(w){const old=cast.get(w);if(old){raft.remove(old);old.body.geometry.dispose();old.body.material.names.dispose();old.body.material.dispose()}const d=dancer(w);d.visible=false;d.rotation.order='YXZ';raft.add(d);cast.set(w,d);return d}
addEventListener('dressed',()=>{queue=[null,...RIVALS];if(!timer)timer=setTimeout(build,500)});
const get=w=>{const i=queue.indexOf(w);if(i>=0)queue.splice(i,1);return i>=0||!cast.has(w)?make(w):cast.get(w)};

let line=[],score=0;
export function celebrate(){t=0;popped=0;line=finishers();score=[100,97,93,88][place()-1]||100;state.shake=0;
  say(state.won?'Panalo!':state.solo?'Tapos na!':ORD[place()-1]+' place!','',9)}
export function endParty(){t=-1;state.pace=1;state.stage=null;state.view=null;raft.visible=false;for(const d of cast.values())d.visible=false}
function podium(){                                                    // cut from the boats to the raft
  if(state.stage)return;state.pace=1;state.msgT=0;$('msg').style.opacity=0;state.view=null;raft.visible=true;nums.forEach((p,i)=>{p.put(['#ffc928','#dfe3e4','#c98a4a'][i],[[String(i+1),54,34,'#0b1638']])});
  line.forEach((o,i)=>{const d=get(who(o));d.visible=true;d.slot=i;d.position.set(i<3?SX[i]:-3.5,i<3?.38+STEP[i]:.33,i<3?.55:-.35);d.scale.setScalar(1.12)});
  state.stage=cam=>{const tall=cam.aspect<.8,k=calm?0:Math.sin(t*.45)*.22,d=tall?15:9.2,y=state.level;cam.fov=lerp(38,tall?58:46,1);cam.position.set(Math.sin(k)*d,y+2.7,Z-Math.cos(k)*d);cam.lookAt(0,y+(tall?2.9:2.15),Z+.5)};
  cheer(1.4)}
export function skipParty(){if(t<0||screen()!=='race')return;t=Math.max(t,SLOW);podium();show('results')}
export function party(dt){                                            // once a frame, in real seconds
  if(t<0||state.mode!=='done')return;t+=dt;
  if(t<SLOW){const u=t/SLOW,e=u*u*(3-2*u),tall=innerWidth<innerHeight;state.pace=calm?1:.24;if(!calm)state.view=[lerp(1.05,.5,e),lerp(1.5,1.9,e),tall?11.5:8.5,1.1,0,tall?.62:.42];
    if(popped<3&&t>popped*.35){popped++;for(const s of[-1,1])confetti(s*5.6,state.level+3.4,START-1.5,34,7);tone(700+popped*160,1300,.12,'triangle',.1)}return}
  podium();
  if(popped<40&&t>SLOW+(popped-3)*.55){popped++;const s=popped%2?1:-1;confetti(s*3.8,state.level+4.6,Z+1.5,calm?6:16,4)}
  if(screen()==='race'&&t>CLIP)skipParty()}
export function drawParty(){
  const last=state.mode==='done'||(state.mode==='race'&&state.b.lap>=TUNE.laps);walk.visible=last&&Math.hypot(state.b.x,state.b.z-START)<120||!!state.stage;
  if(walk.visible)for(const m of people){m.list.forEach((q,i)=>{const j=Math.abs(Math.sin(state.T*q.f+q.o));E.set(0,q.r+Math.sin(state.T*2+q.o)*.25,Math.sin(state.T*q.f*.5+q.o)*.06);m.setMatrixAt(i,M4.compose(V.set(q.x,FLOOR+(calm?0:j*.24),q.z),Q.setFromEuler(E),SC.setScalar(q.h)))});m.instanceMatrix.needsUpdate=true}
  if(!raft.visible)return;
  const T=state.T,y=state.level+waveY(0,Z,T)*.4+.1;raft.position.y=y;raft.rotation.set(Math.sin(T*.9)*.012,0,Math.sin(T*.7)*.014);
  bulbs.forEach((b,i)=>b.material.color.set(['#ffc928','#ff5a45','#6fd6ff','#8dff9a'][(i+Math.floor(T*3))%4]));
  const beat=T/.4*Math.PI,s=clamp((t-SLOW-.4)/2.2,0,1);tv.put('#142a6b',[['SCORE',30,40,'#ffc928'],[String(Math.round(score*(1-(1-s)**3))),84,104,'#fff'],[s<1?'...':score>99?'Ang galing!':score>92?'Magaling!':'Isa pa!',24,164,'#8dff9a']],'#ffc928');
  for(const d of cast.values())if(d.visible){const i=d.slot,o=i*1.3,u=d.body.material.own.uLean.value,k=calm?.25:1;                  // hop on the beat, sway and twist; first place dances hardest
    const y0=i<3?.38+STEP[i]:.33;d.position.y=y0+Math.abs(Math.sin(beat+o))*(i?.09:.17)*k;d.rotation.set(0,Math.sin(beat*.5+o)*.34*k+(i===3?-.35:i===1?-.12:i===2?.12:0),Math.sin(beat*.5+o+.6)*.05*k);u.set(Math.sin(beat*.5+o)*.2*k,Math.sin(beat+o)*.05*k)}}
