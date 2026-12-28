import * as THREE from 'three';
import {state} from './state.js';
import {clamp,lerp} from './utils.js';
import {scene,cam,uni,hemi,sun,FOG} from './scene.js';
import {poles} from './town.js';
import {SET} from './settings.js';
import {thunder} from './sound.js';

/* ---------- the storm: cloudy on lap 1, heavy rain on lap 2, dusk, lightning and lit windows on lap 3 ---------- */
// Only what you see and hear. It never changes how boats move, so times stay fair.
// uW: x clouds, y dusk, z lightning flash, w rain. The sky, water, town and boats all read it.
const SKIES=[
  {cloud:.5,dusk:0,rain:0,hemi:1.8,sky:'#c9dcec',ground:'#7a6c55',sun:2.5,glow:'#ffdcb0',fog:'#c3bdb2',near:40,far:230},
  {cloud:1,dusk:.12,rain:.9,hemi:1.3,sky:'#b4c4d0',ground:'#6a655a',sun:.55,glow:'#dfe2e4',fog:'#6f7a7d',near:22,far:175},
  {cloud:.95,dusk:1,rain:1,hemi:.95,sky:'#8496c4',ground:'#5b4a44',sun:.4,glow:'#ff9a62',fog:'#4a4a5e',near:22,far:180}];
const color=(k,a,b,t,out)=>out.copy(tint[a][k]).lerp(tint[b][k],t),tint=SKIES.map(s=>({sky:new THREE.Color(s.sky),ground:new THREE.Color(s.ground),glow:new THREE.Color(s.glow),fog:new THREE.Color(s.fog)}));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,still=()=>calm||!SET.flash;
let now=0,wait=4,flash=0,again=0;

/* rain: thin streaks in a box that moves with the camera */
const N=matchMedia('(pointer:coarse)').matches?900:1500,rp=new Float32Array(N*12),re=new Float32Array(N*8),ri=[];
for(let i=0;i<N;i++){const p=[Math.random(),Math.random(),Math.random()];rp.set([...p,...p,...p,...p],i*12);re.set([0,-1,0,1,1,1,1,-1],i*8);ri.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)}
const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('e',new THREE.BufferAttribute(re,2));rg.setIndex(ri);
const rain=new THREE.Mesh(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:uni.uT,uW:uni.uW},
  vertexShader:`attribute vec2 e;uniform float uT;uniform vec4 uW;varying float a;varying float x;void main(){vec3 B=vec3(34.,20.,34.),V=vec3(3.5,-30.-6.*position.x,1.5);
    vec3 w=mod(position*B*7.+V*uT-cameraPosition,B)-B*.5+cameraPosition,s=normalize(cross(V,w-cameraPosition));float d=distance(w,cameraPosition);w+=normalize(V)*e.x*(1.+.8*position.z)+s*e.y*(.005+.0011*d);
    x=e.y;a=uW.w*step(position.y,uW.w)*(.12+.42*e.x)*smoothstep(1.5,5.,d)*(1.-smoothstep(11.,17.,d));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:'uniform vec4 uW;varying float a,x;void main(){gl_FragColor=vec4(mix(vec3(.8,.86,.9),vec3(.55,.62,.78),uW.y)*(1.+uW.z),a*(1.-abs(x)));}'}));
rain.frustumCulled=false;rain.layers.set(1);rain.renderOrder=6;scene.add(rain);

/* drops on the camera: each one shows the bright sky at its bottom edge, like a real drop does */
const drops=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{uT:uni.uT,uW:uni.uW,k:{value:0},r:{value:1}},
  vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform float uT,k,r;uniform vec4 uW;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec2 layer(vec2 p,float n,float slide){p*=n;p.y+=slide;vec2 c=floor(p),f=fract(p)-.5;float a=h(c),life=fract(uT*(.09+.12*a)+a*7.);vec2 o=(vec2(h(c+3.1),h(c+7.7))-.5)*.5;f-=o;f.y*=.82;
      float on=step(h(c+floor(uT*(.09+.12*a)+a*7.)*1.7),k*.42),R=(.07+.17*h(c+1.3))*on*smoothstep(0.,.05,life)*(1.-smoothstep(.55,1.,life)),d=length(f)/max(R,.001);
      if(d>1.)return vec2(0.);return vec2(smoothstep(1.,.72,d),-f.y/max(R,.001));}
    void main(){if(k<.01)discard;vec2 p=vec2(u.x*r,u.y);float edge=.35+.65*smoothstep(.25,1.,length(u));vec2 a=layer(p,3.2,uT*.05),b=layer(p+4.7,6.5,0.),d=a.x>b.x?a:b;if(d.x<.01)discard;
      vec3 c=mix(vec3(.1,.11,.12),vec3(.86,.9,.92),smoothstep(-.2,.95,d.y))*mix(1.,.55,uW.y)*(1.+uW.z);gl_FragColor=vec4(c,d.x*edge*(.16+.42*smoothstep(.1,1.,abs(d.y))));}`}));
drops.frustumCulled=false;drops.renderOrder=20;drops.layers.set(1);scene.add(drops);

/* lightning: a jagged line far away */
const LP=new Float32Array(46*3*3),lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(LP,3));
const bolt=new THREE.Mesh(lg,new THREE.MeshBasicMaterial({color:'#eef0ff',fog:false,side:THREE.DoubleSide,transparent:true}));bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);
function strike(){
  const a=state.b.a+(Math.random()-.5)*1.5,D=190,sx=Math.cos(a),sz=-Math.sin(a),X=state.b.x-Math.sin(a)*D,Z=state.b.z-Math.cos(a)*D;let n=0,x=0,y=125;LP.fill(0);
  const seg=(x0,y0,x1,y1,w)=>{if(n>43)return;for(const[p,q]of[[x0-w,y0],[x0+w,y0],[x1,y1]])LP.set([X+sx*p,q,Z+sz*p],n*3),n++;if(n<44)for(const[p,q]of[[x1-w*.9,y1],[x1+w*.9,y1],[x0,y0]])LP.set([X+sx*p,q,Z+sz*p],n*3),n++};
  for(let i=0;i<13;i++){const p=x+(Math.random()-.5)*15,q=y-9.5;seg(x,y,p,q,.75-i*.035);if(i===4||i===7)seg(p,q,p+(Math.random()<.5?-1:1)*13,q-13,.35);x=p;y=q}
  lg.attributes.position.needsUpdate=true;flash=1;again=Math.random()<.5?.16:0;thunder(.35+Math.random()*1.1)}

/* street lamps on the poles */
const lp=new THREE.BufferGeometry();lp.setAttribute('position',new THREE.Float32BufferAttribute(poles.flat(),3));
const lamps=new THREE.Points(lp,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uW:uni.uW,h:{value:800}},
  vertexShader:'uniform float h;varying float d;void main(){vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_PointSize=clamp(2.6*h/d,2.,220.);gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform vec4 uW;varying float d;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.66,.3)*(.32*pow(1.-r,2.2)+1.6*smoothstep(.13,.07,r))*uW.y*(1.-.6*smoothstep(60.,170.,d)),1.);}'}));
lamps.frustumCulled=false;scene.add(lamps);

export const stormAt=()=>now;
export function weather(dt){                                         // once a frame
  const race=state.mode==='race'||state.mode==='done',want=race||state.mode==='count'?Math.min(state.b.lap,3)-1:0;
  now=state.snapSky||!race?want:now+clamp(want-now,-dt*.5,dt*.14);state.snapSky=false;    // about seven seconds from one sky to the next
  const i=Math.min(1,Math.floor(now)),t=now-i,A=SKIES[i],B=SKIES[i+1],mix=k=>lerp(A[k],B[k],t),W=uni.uW.value;
  if(race&&!state.paused&&now>1.55&&(wait-=dt)<0){strike();wait=4.5+Math.random()*6}
  if(again>0&&(again-=dt)<=0)flash=Math.max(flash,.7);
  flash=Math.max(0,flash-dt*(flash>.6?5:2.2));const f=still()?0:flash*flash;bolt.visible=flash>.25;bolt.material.opacity=still()?flash*.5:Math.min(1,flash*1.5);
  const party=state.stage?1:state.mode==='done'?.55:0;W.set(mix('cloud'),mix('dusk'),f*.8,mix('rain')*(1-party*.85));
  hemi.intensity=mix('hemi')*(1+party*1.1)+f*1.5;color('sky',i,i+1,t,hemi.color);color('ground',i,i+1,t,hemi.groundColor);sun.intensity=mix('sun');color('glow',i,i+1,t,sun.color);
  color('fog',i,i+1,t,FOG);FOG.multiplyScalar(1+f*.5);scene.fog.color.copy(FOG);uni.uFg.value.set(scene.fog.near=mix('near'),scene.fog.far=mix('far'));
  rain.visible=W.w>.02;lamps.visible=W.y>.03;lamps.material.uniforms.h.value=innerHeight*Math.min(devicePixelRatio||1,1.75)*.8;
  const wet=state.wet=Math.max(0,state.wet-dt*.45),seen=!state.view&&!state.stage&&state.mode!=='menu',D=drops.material.uniforms;D.k.value=seen?Math.min(1,W.w*.5+wet):0;D.r.value=cam.aspect;drops.visible=D.k.value>.01}
