import * as THREE from 'three';
import {RIVALS} from './config.js';
import {state} from './state.js';
import {clamp} from './utils.js';
import {scene,uni} from './scene.js';
import {WAVES,SURGE,f} from './waves.js';

/* ---------- the trail of foam behind every boat ---------- */
// A ribbon through the places the stern has been. It gets wider and thinner with age, and lies on the same waves as the boats.
const N=44,W=5,LIFE=2.7,EVERY=.062,boats=()=>[state.b,...RIVALS];
const trails=[0,1,2,3].map(()=>({pts:[],at:-9,far:0})),P=new Float32Array(4*N*W*3),K=new Float32Array(4*N*W*4),I=[];
for(let b=0;b<4;b++)for(let i=0;i<N-1;i++)for(let j=0;j<W-1;j++){const q=(b*N+i)*W+j;I.push(q,q+1,q+W,q+1,q+W+1,q+W)}
const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),ka=new THREE.BufferAttribute(K,4).setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('k',ka);g.setIndex(I);
const wake=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:uni.uT,uA:uni.uA,uS:uni.uS,uL:uni.uL,uN:uni.uN,uW:uni.uW,uFg:uni.uFg},
  // k: side (-1 to 1), age (0 to 1), strength, distance travelled
  vertexShader:`attribute vec4 k;uniform float uT,uA,uL;uniform vec4 uS;varying vec4 v;varying vec3 q;void main(){vec3 w=position;w.y=uL+.09;v=k;
    ${WAVES.map(([a,b,n,o,A])=>`w.y+=${f(A)}*sin((${f(a)}*w.x+${f(b)}*w.z)*${f(n)}+${f(o)}*uT);`).join('')}
    ${SURGE('w.xz','sh')}w.y+=sh;q=vec3(w.xz,distance(w,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D uN;uniform vec4 uW;uniform vec2 uFg;varying vec4 v;varying vec3 q;void main(){float a=v.y;
    float n=texture2D(uN,q.xy*.16).r*.4+texture2D(uN,q.xy*.55).g*.36+texture2D(uN,q.xy*1.7).b*.24,s=texture2D(uN,vec2(v.x*.5,v.w*.035)).r,x=abs(v.x+(n-.5)*.7*(1.-abs(v.x)));   // patches, lace, and streaks along the way
    float churn=exp(-x*x*(7.+8.*a))*(1.-a)*.95,edge=exp(-pow((x-.8+n*.12)/(.07+.05*a),2.))*(1.-a)*.95,film=(1.-x)*.35*(1.-a);
    float d=(churn+edge+film)*v.z+(n-.5)*3.2+(s-.5)*.9,al=smoothstep(.42,1.,d)*smoothstep(1.,.9,x)*smoothstep(1.,.75,a)*v.z;
    vec3 c=mix(vec3(.42,.37,.27),vec3(.86,.84,.75),smoothstep(.45,1.1,d))*mix(mix(1.,.8,uW.x),.36,uW.y)*(1.+uW.z);
    al*=.66*(1.-smoothstep(uFg.x*.8,uFg.y*.45,q.z));if(al<.01)discard;gl_FragColor=vec4(c,al);
    #include <colorspace_fragment>
    }`}));
wake.frustumCulled=false;wake.layers.set(1);wake.renderOrder=2;scene.add(wake);
export function drawWake(){
  const off=state.mode==='garage'||!!state.stage;wake.visible=!off;if(off){for(const t of trails)t.pts.length=0;return}
  boats().forEach((o,b)=>{const t=trails[b],T=state.T,fx=-Math.sin(o.a),fz=-Math.cos(o.a),x=o.x-fx*2.3,z=o.z-fz*2.3,sp=Math.hypot(o.vx,o.vz),n=t.pts;
    if(b&&state.solo)n.length=0;else{const h=n[0];
      if(h&&Math.hypot(h.x-x,h.z-z)>7)n.length=0;
      if(!n.length||T-n[0].t>=EVERY){const e=n[0];if(e)t.far+=Math.hypot(e.x-x,e.z-z);n.unshift({x,z,rx:-fz,rz:fx,t:T,k:clamp((sp-2.5)/11,0,1),far:t.far});while(n.length>N-1||(n.length&&T-n[n.length-1].t>LIFE))n.pop()}}
    // the first row is glued to the stern, the rest is history
    for(let i=0;i<N;i++){const p=i?n[Math.min(i-1,n.length-1)]:null,X=p?p.x:x,Z=p?p.z:z,rx=p?p.rx:-fz,rz=p?p.rz:fx,age=p?Math.min(1,(T-p.t)/LIFE):0,k=n.length?(p?p.k:n[0].k):0,w=.75+3*Math.pow(age,.75),far=p?p.far:t.far+(n[0]?Math.hypot(n[0].x-x,n[0].z-z):0);
      for(let j=0;j<W;j++){const u=j/(W-1)*2-1,q=(b*N+i)*W+j;P[q*3]=X+rx*u*w;P[q*3+1]=0;P[q*3+2]=Z+rz*u*w;K[q*4]=u;K[q*4+1]=age;K[q*4+2]=k;K[q*4+3]=far}}});
  pa.needsUpdate=ka.needsUpdate=true}
