import * as THREE from 'three';
import {lerp} from './utils.js';
import {uni,SUN,SKY} from './scene.js';
import {SURGE,WAVES,f} from './waves.js';

/* ---------- mesh builder: everything static goes into one draw call ---------- */
export class Mesher{
  constructor(){this.p=[];this.c=[];this.k=[];this.m=3;this.at(0,0,0,0)}
  at(x,y,z,r){this.o=[x,y,z,Math.cos(r),Math.sin(r)];return this}
  mat(m){this.m=m;return this}                                   // surface: 0 wall, 1 roof sheet, 2 glass (2.1 to 2.4: a window that lights up at dusk), 3 plain, 4 bare hollow blocks, 5 leaves, 6 boards, 7 new smooth wall
  v(a){this.k.push(this.m);const[x,y,z,c,s]=this.o;this.p.push(x+a[0]*c+a[2]*s,y+a[1],z-a[0]*s+a[2]*c)}
  tri(a,b,c,col,k=1){const q=Mesher.col(col);for(const v of[a,b,c]){this.v(v);this.c.push(q.r*k,q.g*k,q.b*k)}return this}
  quad(a,b,c,d,col,k){return this.tri(a,b,c,col,k).tri(a,c,d,col,k)}
  box(x,y,z,w,h,d,col,k){const a=x-w/2,b=x+w/2,e=y,g=y+h,m=z-d/2,n=z+d/2;
    return this.quad([a,e,n],[b,e,n],[b,g,n],[a,g,n],col,k).quad([b,e,m],[a,e,m],[a,g,m],[b,g,m],col,k)
     .quad([b,e,n],[b,e,m],[b,g,m],[b,g,n],col,k).quad([a,e,m],[a,e,n],[a,g,n],[a,g,m],col,k)
     .quad([a,g,n],[b,g,n],[b,g,m],[a,g,m],col,k).quad([a,e,m],[b,e,m],[b,e,n],[a,e,n],col,k)}
  // corrugated sheet between two edges, drawn as alternating strips
  yero(a,b,c,d,col,n){const was=this.m;this.m=1;for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,L=(p,q,t)=>p.map((v,j)=>lerp(v,q[j],t));
    this.quad(L(a,b,t),L(a,b,u),L(d,c,u),L(d,c,t),col,i%2?.8:1.05)}this.m=was;return this}
  // rounded parts, for people and boats
  ball(x,y,z,a,b,c,col,n=10){const P=(i,j)=>{const t=i/n*6.2832,q=j/6*Math.PI;return[x+Math.cos(t)*Math.sin(q)*a,y+Math.cos(q)*b,z+Math.sin(t)*Math.sin(q)*c]};
    for(let i=0;i<n;i++)for(let j=0;j<6;j++)this.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),col);return this}
  tube(a,b,r,q,col,n=8){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),u=d.map(v=>v/l),e=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],X=(p,o)=>[p[1]*o[2]-p[2]*o[1],p[2]*o[0]-p[0]*o[2],p[0]*o[1]-p[1]*o[0]];
    let s=X(u,e);const m=Math.hypot(...s);s=s.map(v=>v/m);const t=X(u,s),P=(c,k,i)=>{const w=i/n*6.2832;return c.map((v,j)=>v+(s[j]*Math.cos(w)+t[j]*Math.sin(w))*k)};
    for(let i=0;i<n;i++)this.quad(P(a,r,i),P(a,r,i+1),P(b,q,i+1),P(b,q,i),col);return this}
  geo(soft){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(this.k,1));g.computeVertexNormals();
    if(soft){const n=g.attributes.normal.array,p=this.p,by={},o=n.slice();for(let i=0;i<p.length;i+=3)(by[[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*500))]??=[]).push(i);   // round off gentle edges, keep sharp ones
      for(const l of Object.values(by))for(const i of l){let x=0,y=0,z=0;for(const j of l)if(o[i]*o[j]+o[i+1]*o[j+1]+o[i+2]*o[j+2]>.45){x+=o[j];y+=o[j+1];z+=o[j+2]}const d=Math.hypot(x,y,z)||1;n[i]=x/d;n[i+1]=y/d;n[i+2]=z/d}}
    return g}
  static col(c){return Mesher.m[c]||(Mesher.m[c]=new THREE.Color(c))}
}
Mesher.m={};
export const plain=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
// Town material: weathering for each surface, and a wet band and foam line that follow the water level.
export const townMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
townMat.onBeforeCompile=s=>{for(const k of['uL','uT','uS','uA','uN','uF','uW'])s.uniforms[k]=uni[k];s.uniforms.uSun={value:SUN};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aM;varying float vM;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vM=aM;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;varying float vM;uniform float uL,uT,uA,uF;uniform vec4 uS;uniform vec3 uSun;uniform sampler2D uN;float lamp=0.;${SKY}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(uF>.5&&vW.y<uL-.05)discard;
    {vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))),an=abs(gn);vec2 p=an.y>.7?vW.xz:an.x>an.z?vW.zy:vW.xy;
    vec4 n1=texture2D(uN,p*.045),n2=texture2D(uN,p*.31),n3=texture2D(uN,p*1.7);vec3 c=diffuseColor.rgb;
    if(vM<.5||(vM>3.5&&vM<4.5)){                                                    // painted wall or bare hollow blocks
      if(vM>3.5){vec2 b=p*vec2(2.5,5.);b.x+=.5*mod(floor(b.y),2.);vec2 e=abs(fract(b)-.5);float id=fract(sin(dot(floor(b),vec2(12.9,78.2)))*43758.5);
        c*=.8+.28*id;c=mix(c*.6,c,smoothstep(.0,.05,min(.5-e.x,(.5-e.y)*.6)));}
      else c=mix(c,vec3(.33,.32,.29)*(.8+.4*n3.g),smoothstep(.6,.68,n2.r*.6+n1.b*.45)*.8);     // paint that came off
      float st=texture2D(uN,vec2(p.x*.33,p.y*.022)).g;c*=.74+.34*n1.r+.2*n3.g;c=mix(c,c*vec3(.45,.43,.38),smoothstep(.48,.78,st)*.75);}
    else if(vM<1.5){float ru=smoothstep(.5,.78,n1.r*.55+n2.g*.3+n3.r*.2);c*=.8+.35*n2.r;c=mix(c,vec3(.2,.085,.04)*(.7+.7*n3.g),ru*.85);
      vec2 sl=vec2(-gn.z,gn.x);float wv=dot(vW.xz,sl/max(length(sl),.01))*38.;c*=1.+.3*sin(wv)*(1.-smoothstep(.6,2.2,fwidth(wv)))*step(.03,length(sl));}   // rust
    else if(vM<2.5){vec3 V=normalize(vW-cameraPosition);if(dot(V,gn)>0.)gn=-gn;c=mix(c*.5,skyAt(reflect(V,gn),uSun)*.55,.18+.7*pow(1.-abs(dot(V,gn)),3.));
      if(vM>2.05)lamp=smoothstep(0.,.2,uW.y-.15-(vM-2.1)*2.)*(.55+.6*n1.g);}                               // somebody is home: lights go on one by one at dusk
    else if(vM<3.5)c*=.82+.3*n2.r;
    else if(vM>6.5){c*=.9+.12*n1.r+.06*n3.g;float st=texture2D(uN,vec2(p.x*.33,p.y*.022)).g;c=mix(c,c*vec3(.72,.7,.66),smoothstep(.55,.85,st)*.5);}   // a newer wall, only a little dirty
    else if(vM>5.5){float b=p.y*5.5,id=fract(sin(floor(b)*78.2+floor(p.x*.4+floor(b)*.37)*12.9)*43758.5),e=abs(fract(b)-.5);                     // boards, each a little different
      c*=.68+.5*id;c*=.72+.5*texture2D(uN,vec2(p.x*.25,p.y*3.)).r;c=mix(c,vec3(.3,.29,.27)*(.7+.6*n3.g),smoothstep(.45,.75,n2.g)*.45);c*=1.-.6*smoothstep(.42,.49,e);}
    if(an.y<.7)c*=mix(.58,1.,smoothstep(0.,4.5,vW.y-uL));                              // less light low between the houses
    c=mix(c,c*vec3(.5,.55,.36),smoothstep(4.6,3.2,vW.y+n2.r*1.2)*(vM<.5||(vM>3.5&&vM<6.5)?.7:.35));   // stain from the highest flood
    diffuseColor.rgb=c;}
    ${SURGE('vW.xz','sh')}float hh=vW.y-uL-sh${WAVES.map(([a,b,k,o,A])=>`-${f(A)}*sin((${f(a)}*vW.x+${f(b)}*vW.z)*${f(k)}+${f(o)}*uT)`).join('')};
    diffuseColor.rgb*=mix(vec3(.36,.36,.3),vec3(1.),smoothstep(.2,.7,hh+.25*texture2D(uN,vW.xz*.2+vW.y*.1).g));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.57,.46),smoothstep(.1,.03,abs(hh-.02))*.55);diffuseColor.rgb*=1.-.22*uW.w;`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lamp*vec3(1.25,.68,.26);')};
