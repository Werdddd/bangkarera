import * as THREE from 'three';
import {state} from './state.js';
import {scene} from './scene.js';
import {splash} from './sound.js';

/* ---------- foam and spray ---------- */
export const NP=460,pp=new Float32Array(NP*3),pa=new Float32Array(NP*3),pv=[];let pi_=0;
for(let i=0;i<NP;i++)pv.push({life:0,max:1,x:0,y:-9,z:0,vx:0,vy:0,vz:0,s:1,flat:1});
export const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pp,3));pGeo.setAttribute('k',new THREE.BufferAttribute(pa,3));
export const foam=new THREE.Points(pGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800}},
  vertexShader:'attribute vec3 k;varying float a,c;uniform float h;void main(){a=k.y;c=k.z;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(k.x*h/-m.z,160.);gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float a,c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(mix(vec3(.86,.83,.74),vec3(1.,.78,.12),min(c,1.)),vec3(1.,.26,.03),max(c-1.,0.)*step(.12,d)),a*smoothstep(.5,.3,d));}'}));
foam.frustumCulled=false;foam.layers.set(1);scene.add(foam);
// tint: 0 foam, 1 gold, 2 fire
export function puff(x,y,z,vx,vy,vz,s,max,flat,tint=0){Object.assign(pv[pi_=(pi_+1)%NP],{x,y,z,vx,vy,vz,s,max,life:max,flat,tint})}
export function burst(x,z,n,p=4){splash(x,z,n);for(let i=0;i<n;i++){const a=Math.random()*6.28,v=Math.random()*p;puff(x,state.level+.2,z,Math.cos(a)*v,2+Math.random()*p,Math.sin(a)*v,.35+Math.random()*.3,.7,0)}}
