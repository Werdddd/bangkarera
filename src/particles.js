import * as THREE from 'three';
import {state} from './state.js';
import {scene,cam,uni} from './scene.js';
import {waveY} from './waves.js';
import {splash} from './sound.js';

/* ---------- foam, spray and confetti ---------- */
// Every bit is a small picture that the shader tears into strands: spray stretches the way it flies, foam lies flat on the water.
const NP=460,pv=[],A=new Float32Array(NP*4),B=new Float32Array(NP*4),C=new Float32Array(NP*4);let last=0;
for(let i=0;i<NP;i++)pv.push({life:0,max:1,x:0,y:-9,z:0,vx:0,vy:0,vz:0,s:1,flat:1,tint:0,seed:0});
const geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
const attr=[['a',A],['b',B],['c',C]].map(([k,v])=>{const t=new THREE.InstancedBufferAttribute(v,4);t.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,t);return t});
export const foam=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uN:uni.uN,uW:uni.uW},
  // a: place and life (1 new, 0 gone). b: speed and size. c: tint, seed, flat, how close the camera may see it
  vertexShader:`attribute vec4 a,b,c;varying vec2 u;varying vec3 k;varying float fade;void main(){u=position.xy;k=vec3(a.w,c.x,c.y);float s=b.w;vec4 m;
    if(c.x>2.5){float t=c.y*40.+(1.-a.w)*22.;vec3 q=vec3(u.x*.07*cos(t),u.y*.1,u.x*.07*sin(t));m=viewMatrix*vec4(a.xyz+q,1.);}
    else if(c.z>.5){float t=c.y*6.28;s*=1.+(1.-a.w)*1.8;m=viewMatrix*vec4(a.xyz+vec3(u.x*cos(t)-u.y*sin(t),0.,u.x*sin(t)+u.y*cos(t))*s*.75,1.);}
    else{m=viewMatrix*vec4(a.xyz,1.);vec2 v=(viewMatrix*vec4(b.xyz,0.)).xy;float l=length(v);vec2 d=l>.4?v/l:vec2(0.,1.),n=vec2(-d.y,d.x);
      s*=1.+(1.-a.w)*.9;m.xy+=d*u.y*s*(.75+min(l*.13,1.5))+n*u.x*s*.8;}
    fade=smoothstep(1.2,3.2,-m.z);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D uN;uniform vec4 uW;varying vec2 u;varying vec3 k;varying float fade;void main(){float life=k.x,t=k.y,r=length(u);vec3 col;float al;
    if(t>2.5){float i=t-2.5;col=i<1.?vec3(1.,.72,.06):i<2.?vec3(.85,.09,.07):i<3.?vec3(.05,.3,.75):vec3(.95,.9,.8);al=min(1.,life*5.);col*=mix(1.,.75,uW.y);}
    else{vec2 q=vec2(u.x*.16+k.z*7.,u.y*.055+k.z*3.+life*.05);                                             // long strands along the way it flies
      float n=texture2D(uN,q).r*.55+texture2D(uN,q*3.1).g*.45,dots=texture2D(uN,vec2(u.x,u.y*.6)*.55+k.z*5.).b;
      float body=smoothstep(.02,.34,(1.-r)*1.05+(n-.5)*2.1-(1.-life)*.85-.12),drop=smoothstep(.66,.74,dots+(1.-r)*.12)*step(r,1.)*min(1.,life*3.);
      al=max(body*(.35+.65*n),drop*.8)*smoothstep(1.,.75,r)*min(1.,life*4.)*.9;
      col=mix(mix(vec3(.5,.45,.35),vec3(.93,.92,.86),smoothstep(.35,.62,n+drop*.3)),vec3(1.,.74,.12),min(t,1.));col=mix(col,vec3(1.,.26,.03),max(t-1.,0.));
      if(t<.5)col*=mix(mix(1.,.82,uW.x),.42,uW.y)*(1.+uW.z);}
    al*=fade;if(al<.02)discard;gl_FragColor=vec4(col,al);
    #include <colorspace_fragment>
    }`}));
foam.frustumCulled=false;foam.layers.set(1);foam.renderOrder=3;scene.add(foam);
// tint: 0 foam, 1 gold, 2 fire, 3 to 6 confetti
export function puff(x,y,z,vx,vy,vz,s,max,flat,tint=0){if(state.stage&&tint<3)return;Object.assign(pv[last=(last+1)%NP],{x,y,z,vx,vy,vz,s,max,life:max,flat,tint,seed:Math.random()})}
export function burst(x,z,n,p=4){if(state.stage)return;splash(x,z,n);const d=Math.hypot(x-state.b.x,z-state.b.z);if(d<5&&n>4)state.wet=Math.min(1,(state.wet||0)+n*.035);   // drops on the camera
  for(let i=0;i<n;i++){const a=Math.random()*6.28,v=Math.random()*p;puff(x,state.level+.2,z,Math.cos(a)*v,2+Math.random()*p,Math.sin(a)*v,.4+Math.random()*.35,.75,0)}}
export function confetti(x,y,z,n,p=5){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=Math.random()*p;puff(x,y,z,Math.cos(a)*v,1+Math.random()*p,Math.sin(a)*v,1,2.5+Math.random()*2,0,3+i%4)}}
export function moveSpray(dt){for(const p of pv)if(p.life>0){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;if(p.flat)p.y=state.level+waveY(p.x,p.z,state.T)+.16;
  else if(p.tint>2){const k=Math.exp(-1.6*dt);p.vx*=k;p.vz*=k;p.vy=(p.vy+1.3)*k-1.3;p.y=Math.max(state.level+.1,p.y+p.vy*dt)}else{p.vy-=12*dt;p.y+=p.vy*dt}}}
export function drawSpray(){let n=0;for(const p of pv)if(p.life>0){const i=n++*4;A[i]=p.x;A[i+1]=p.y;A[i+2]=p.z;A[i+3]=p.life/p.max;B[i]=p.vx;B[i+1]=p.vy;B[i+2]=p.vz;B[i+3]=p.s;C[i]=p.tint;C[i+1]=p.seed;C[i+2]=p.flat}
  geo.instanceCount=n;foam.visible=n>0;for(const t of attr)t.needsUpdate=true}
