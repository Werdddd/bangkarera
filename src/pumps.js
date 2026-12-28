import * as THREE from 'three';
import {PUMP,TUNE,ROOFS_OPEN,JEEP_CLEAR} from './config.js';
import {clamp} from './utils.js';
import {state,rivals} from './state.js';
import {MAP,ROOFS,BRIDGE,inside} from './map.js';
import {PATHS,nearest,arc,along,FIN,LEN} from './track.js';
import {scene,uni} from './scene.js';
import {JEEPS} from './town.js';
import {puff,burst} from './particles.js';
import {tone} from './sound.js';
import {say,pop,gain} from './messages.js';
import {choose} from './pilot.js';
import {SET} from './settings.js';
import {duel} from './ghost.js';

/* ---------- the Bombastik pumping station: lowers the water for a while and sends a stream along the street ---------- */
// The building is LANDMARKS.pump. A map has one if maps.json gives it a `pump`: at is the middle of its front, turn as for landmarks,
// clear the ground it needs; before and reach replace the ones in PUMP. ahead: the bridge comes after the station in a lap, not before it.
// l is the distance past the outlet along the track, o the distance from the middle of the street towards the station.
export const STATION=MAP.pump?(()=>{
  const{at,turn,before=PUMP.before,reach=PUMP.reach}=MAP.pump,r=turn*Math.PI/180,world=(x,z)=>[at[0]+x*Math.cos(r)+z*Math.sin(r),at[1]-x*Math.sin(r)+z*Math.cos(r)],mouth=world(3.3,.2);
  const n=nearest(PATHS[0],...mouth),side=Math.sign((mouth[0]-n.x)*-n.tz+(mouth[1]-n.z)*n.tx),q=along(arc(n)-before),rel=s=>((s-FIN)%LEN+LEN)%LEN,[bx,bz]=BRIDGE.line;
  return{before,reach,ahead:rel(arc(n))<rel(arc(nearest(PATHS[0],bx,bz))),mouth,turn:r,side,n,lane:-side*PUMP.lane,ring:[q.x+q.tz*side*PUMP.lane,q.z-q.tx*side*PUMP.lane],a:Math.atan2(q.tx,q.tz),mid:[at[0],at[1]],
    place(x,z){const dx=x-n.x,dz=z-n.z;return{l:dx*n.tx+dz*n.tz,o:(-dx*n.tz+dz*n.tx)*side}}}})():null;

// Alone against the clock, or in a challenge, the pumps start by themselves when you get there. That keeps times fair
export const byItself=()=>SET.kind==='trial'||duel.on;
export const ready=()=>!!STATION&&state.mode==='race'&&state.b.lap>1&&state.b.lap<=TUNE.laps&&state.pumped<state.b.lap;
const high=()=>TUNE.level[Math.min(state.b.lap,3)-1];
export const target=()=>high()-(state.pump>0?PUMP.drop:0);
// what the water will be when a boat reaches the next shortcut
export const forecast=()=>state.pump>6?target():Math.max(state.level,high());
// Falling water waits while a boat is over the low roofs or a jeepney, so nobody ends up inside one
export function lowest(){let y=0;for(const o of[state.b,...rivals()]){
  if(inside(ROOFS,o.x,o.z))y=Math.max(y,ROOFS_OPEN+.02);
  for(const[x,z,r]of JEEPS)if(Math.abs(o.x-x)<(r?3.2:1.25)+1.4&&Math.abs(o.z-z)<(r?1.25:3.2)+1.4)y=Math.max(y,JEEP_CLEAR+.02)}
  return Math.min(y,state.level)}

function start(o){
  const more=state.pump>0;state.pump=PUMP.time;o.burst=1.2;if(o===state.b)gain(.5);state.pumped=state.b.lap;state.streamed=0;tone(55,150,1.4,'sawtooth',.16);tone(880,880,.12,'square',.1);tone(1175,1175,.3,'square',.1,.14);
  say(more?'Bombastik, tuloy!':'Bombastik, on!',more?(o===state.b||byItself()?'The':o.name+' kept the')+' pumps '+(o===state.b||byItself()?'keep running':'running')+(STATION.ahead?': low bridge stays open':': ride the stream!'):(o===state.b||byItself()?'Water':o.name+' started it. Water')+' going down: '+(state.b.lap===2?'rooftops will close':STATION.ahead?'low bridge will open':'watch out for jeepneys'),3);
  for(const v of rivals()){const p=STATION.place(v.x,v.z);if((v.gate===1||v.gate===2)&&p.l>-45&&p.l<20&&Math.abs(p.o)<8)choose(v)}}   // rivals close by think again about their route
export function movePumps(dt){                                    // before the boats move
  if(!STATION)return;if(state.b.lap<2)state.pumped=0;
  if(ready()){const[x,z]=STATION.ring;
    if(byItself()){const p=STATION.place(state.b.x,state.b.z);if(Math.abs(p.l+STATION.before)<3&&Math.abs(p.o)<TUNE.halfWidth)start(state.b)}
    else for(const o of[state.b,...rivals()])if((o===state.b||(o.eager&&o.lap>=state.b.lap))&&(o.x-x)**2+(o.z-z)**2<(PUMP.ring+(o===state.b?.6:0))**2){burst(x,z,16);start(o);break}}
  const was=state.pump;state.pump=Math.max(0,was-dt);if(was>0&&!state.pump&&state.mode==='race')pop('Tumataas ulit!');
  state.flow+=clamp((state.pump>0?1:0)-state.flow,-dt*.8,dt*1.2);if(state.flow<=0)return;
  const{n,side}=STATION,sx=-n.tz*side,sz=n.tx*side;                // s: towards the station
  for(const o of[state.b,...rivals()]){const{l,o:s}=STATION.place(o.x,o.z);if(s<-1||s>8)continue;
    if(Math.abs(l)<2.6&&s>.8){const k=PUMP.shove*state.flow*dt;o.vx-=sx*k;o.vz-=sz*k;if(Math.random()<.4)burst(o.x,o.z,4)}         // under the outlet: pushed off your line
    else if(l>0&&l<STATION.reach&&-Math.sin(o.a)*n.tx-Math.cos(o.a)*n.tz>.3){const k=PUMP.push*state.flow*clamp((STATION.reach-l)/8,0,1)*clamp((s+1)/2,0,1)*dt;o.vx+=n.tx*k;o.vz+=n.tz*k;   // the stream
      if(o===state.b&&state.mode==='race'){const t=state.streamed;state.streamed+=dt;if(t<.3&&state.streamed>=.3){pop('Sakay sa agos!');tone(330,990,.5)}}}}
  if(Math.hypot(state.b.x-n.x,state.b.z-n.z)<75){const R=Math.random,f=state.flow;
    for(let i=0;i<2;i++)if(R()<f){const o=2.6+R()*2.2,l=(R()-.5)*3;puff(n.x+n.tx*l+sx*o,state.level+.3,n.z+n.tz*l+sz*o,n.tx*3+(R()-.5)*5,2+R()*3.5,n.tz*3+(R()-.5)*5,.8+R()*.8,.7,0)}                  // splash
    if(R()<f*.8){const o=1+R()*4.5,l=R()*(STATION.reach-6);puff(n.x+n.tx*l+sx*o,0,n.z+n.tz*l+sz*o,n.tx*11,0,n.tz*11,.7+R()*.5,1,1)}}}                                             // foam running along the street

/* what you see: the falling water, the ring that starts the pumps and a lamp on the station */
let fall,ring,lamp;
if(STATION){
  const P=[],U=[],N=14,M=8;for(let s=0;s<3;s++){const T=(i,j)=>{const t=i/N*1.1,c=j/M*2-1,w=(.86-s*.1)*(1+t*.75);return[c*w,5.62-s*.16-4.9*t*t+(1-c*c)*.3*(1+t),.1+(3.6-s*.5)*t+(1-c*c)*(.35+t*.6)]};   // thrown out, then it falls
    for(let i=0;i<N;i++)for(let j=0;j<M;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){P.push(...T(i+a,j+b));U.push((j+b)/M,(i+a)/N,s)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('u',new THREE.Float32BufferAttribute(U,3));
  fall=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:{uN:uni.uN,uT:uni.uT,k:{value:0}},
    vertexShader:'attribute vec3 u;varying vec3 v;void main(){v=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform sampler2D uN;uniform float uT,k;void main(){
      float a=texture2D(uN,vec2(v.x*.42+v.z*.3,v.y*.38-uT*.62+v.z*.21)).r,b=texture2D(uN,vec2(v.x*1.7+v.z*.7,v.y*.9-uT*1.25)).g,e=min(v.x,1.-v.x)*2.;
      float f=a*.55+b*.5,d=e*2.2+f*1.5-.55-v.y*.5-(1.-k)*2.6;if(d<.12)discard;
      gl_FragColor=vec4(mix(vec3(.12,.095,.055),vec3(.56,.51,.4),smoothstep(.4,.78,f+v.y*.05))*(1.-.18*v.z),smoothstep(.12,.5,d)*.94);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));
  fall.position.set(STATION.mouth[0],0,STATION.mouth[1]);fall.rotation.y=STATION.turn;scene.add(fall);
  const green=new THREE.MeshBasicMaterial({color:'#3dff9a'});ring=new THREE.Group();ring.add(new THREE.Mesh(new THREE.TorusGeometry(PUMP.ring,.15,8,32),green));
  const c=document.createElement('canvas');c.width=256;c.height=96;const q=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const paint=()=>{q.fillStyle='#0b1638';q.beginPath();q.roundRect(4,4,248,88,26);q.fill();q.lineWidth=7;q.strokeStyle='#3dff9a';q.stroke();q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='50px Bungee,Impact,sans-serif';q.fillText('Pumps',128,52);t.needsUpdate=true};
  paint();document.fonts?.load('50px Bungee').then(paint).catch(()=>{});
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));tag.scale.set(2.9,1.09,1);tag.position.y=PUMP.ring+.9;ring.add(tag);ring.rotation.y=STATION.a;scene.add(ring);
  lamp=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),new THREE.MeshBasicMaterial());const r=STATION.turn;lamp.position.set(STATION.mid[0]-1.1*Math.cos(r)-.9*Math.sin(r),8.55,STATION.mid[1]+1.1*Math.sin(r)-.9*Math.cos(r));scene.add(lamp)}
export function drawPumps(){                                      // once a frame
  if(!STATION)return;fall.visible=state.flow>.02;fall.material.uniforms.k.value=state.flow;
  ring.visible=ready()&&!byItself();const[x,z]=STATION.ring;ring.position.set(x,state.level+1.25,z);ring.children[0].scale.setScalar(1+.05*Math.sin(state.T*6));
  lamp.material.color.set(state.pump>0?(state.T*3%1<.5?'#ffc928':'#7a4a10'):ready()?'#3dff9a':'#5a2020')}
// how loud the pumps are for you, 0 to 1
export const pumpNoise=()=>STATION?state.flow*clamp(1-Math.hypot(state.b.x-STATION.n.x,state.b.z-STATION.n.z)/60,0,1)**2:0;
