import * as THREE from 'three';
import {lerp} from './utils.js';
import {uni} from './scene.js';
import {SURGE,WAVES,f} from './waves.js';

/* ---------- mesh builder: everything static goes into one draw call ---------- */
export class Mesher{
  constructor(){this.p=[];this.c=[];this.at(0,0,0,0)}
  at(x,y,z,r){this.o=[x,y,z,Math.cos(r),Math.sin(r)];return this}
  v(a){const[x,y,z,c,s]=this.o;this.p.push(x+a[0]*c+a[2]*s,y+a[1],z-a[0]*s+a[2]*c)}
  tri(a,b,c,col,k=1){const q=Mesher.col(col);for(const v of[a,b,c]){this.v(v);this.c.push(q.r*k,q.g*k,q.b*k)}return this}
  quad(a,b,c,d,col,k){return this.tri(a,b,c,col,k).tri(a,c,d,col,k)}
  box(x,y,z,w,h,d,col,k){const a=x-w/2,b=x+w/2,e=y,g=y+h,m=z-d/2,n=z+d/2;
    return this.quad([a,e,n],[b,e,n],[b,g,n],[a,g,n],col,k).quad([b,e,m],[a,e,m],[a,g,m],[b,g,m],col,k)
     .quad([b,e,n],[b,e,m],[b,g,m],[b,g,n],col,k).quad([a,e,m],[a,e,n],[a,g,n],[a,g,m],col,k)
     .quad([a,g,n],[b,g,n],[b,g,m],[a,g,m],col,k).quad([a,e,m],[b,e,m],[b,e,n],[a,e,n],col,k)}
  // corrugated sheet between two edges, drawn as alternating strips
  yero(a,b,c,d,col,n){for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,L=(p,q,t)=>p.map((v,j)=>lerp(v,q[j],t));
    this.quad(L(a,b,t),L(a,b,u),L(d,c,u),L(d,c,t),col,i%2?.8:1.05)}return this}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}
  static col(c){return Mesher.m[c]||(Mesher.m[c]=new THREE.Color(c))}
}
Mesher.m={};
export const plain=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
// town material adds a wet band and a foam line that follow the water level
export const townMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
townMat.onBeforeCompile=s=>{s.uniforms.uL=uni.uL;s.uniforms.uT=uni.uT;s.uniforms.uS=uni.uS;s.uniforms.uA=uni.uA;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uL,uT,uA;uniform vec4 uS;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    ${SURGE('vW.xz','sh')}float hh=vW.y-uL-sh${WAVES.map(([a,b,k,o,A])=>`-${f(A)}*sin((${f(a)}*vW.x+${f(b)}*vW.z)*${f(k)}+${f(o)}*uT)`).join('')};
    diffuseColor.rgb*=mix(vec3(.45,.46,.36),vec3(1.),smoothstep(.35,.75,hh+.12*sin(vW.x*2.+vW.z*2.3)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.83,.7),smoothstep(.16,.09,abs(hh-.03))*.75);`)};
