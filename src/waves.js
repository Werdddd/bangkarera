import * as THREE from 'three';
import {uni,FOG,SUN,scene} from './scene.js';

/* ---------- waves: one formula, used by the water shader and the boats ---------- */
export const WAVES=[[.8,.6,.35,1.3,.15],[-.5,.866,.6,1.9,.09],[.2,-.98,1.1,2.6,.045]];
export const surgeY=(x,z)=>{const A=uni.uA.value;if(!A)return 0;const S=uni.uS.value,dx=x-S.x,dz=z-S.y,l=dx*S.z+dz*S.w,c=dx*S.w-dz*S.z,k=l>0?3.2:5.5;return A*Math.exp(-l*l/k/k-c*c/81)};
export const SURGE=(p,h)=>`vec2 sd=${p}-uS.xy;float sl=dot(sd,uS.zw),sc=sd.x*uS.w-sd.y*uS.z,sk=sl>0.?3.2:5.5,${h}=uA*exp(-sl*sl/sk/sk-sc*sc/81.);`;
export const waveY=(x,z,t)=>{let y=surgeY(x,z);for(const[a,b,k,w,A]of WAVES)y+=A*Math.sin((a*x+b*z)*k+w*t);return y};
export const f=n=>n.toFixed(4);
const waterMat=new THREE.ShaderMaterial({transparent:true,uniforms:{...uni,fogC:{value:FOG},s:{value:SUN},
  deep:{value:new THREE.Color('#4c5a34')},shal:{value:new THREE.Color('#7f8650')},skyA:{value:new THREE.Color('#f6c79e')},skyB:{value:new THREE.Color('#79aeb4')}},
  vertexShader:`uniform float uT,uA;uniform vec4 uS;varying vec3 w;varying vec2 g;varying float vS;void main(){w=(modelMatrix*vec4(position,1.)).xyz;g=vec2(0.);float p;
   ${WAVES.map(([a,b,k,o,A])=>`p=(${f(a)}*w.x+${f(b)}*w.z)*${f(k)}+${f(o)}*uT;w.y+=${f(A)}*sin(p);g+=vec2(${f(a)},${f(b)})*${f(k*A)}*cos(p);`).join('')}
   ${SURGE('w.xz','sh')}w.y+=sh;g+=uS.zw*(-2.*sl/sk/sk*sh);vS=sh*smoothstep(-2.5,1.5,sl);
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying float vS;uniform float uT;uniform vec3 fogC,s,deep,shal,skyA,skyB;varying vec3 w;varying vec2 g;
   void main(){vec2 p=w.xz;float D=distance(cameraPosition,w),fd=1./(1.+D*.035);
   vec2 q=p+.5*vec2(sin(p.y*.9+uT),cos(p.x*.8-uT*.8));
   vec2 r=vec2(cos(q.x*2.1+q.y*1.3+uT*1.7)+.7*cos(q.x*4.3-q.y*2.2-uT*2.3),cos(q.y*2.4-q.x*.9-uT*1.4)+.7*cos(q.y*4.7+q.x*1.9+uT*2.1));
   vec3 n=normalize(vec3(-g.x-r.x*.085*fd,1.,-g.y-r.y*.085*fd)),v=normalize(cameraPosition-w);
   float F=.05+.8*pow(1.-max(dot(n,v),0.),3.2);vec3 R=reflect(-v,n);
   vec3 k=mix(deep,shal,smoothstep(-.6,1.6,r.x+r.y));
   k=mix(k,mix(skyA,skyB,smoothstep(.05,.6,R.y)),F);
   float sp=max(dot(R,s),0.);k+=vec3(1.,.78,.5)*(pow(sp,140.)*1.3+pow(sp,12.)*.16);
   k+=vec3(.16,.15,.1)*smoothstep(1.75,2.3,r.x+r.y*.6)*fd;
   k=mix(k,vec3(.93,.9,.78),clamp(smoothstep(.35,1.3,vS+(r.x+r.y)*.14),0.,.85));
   k=mix(k,fogC,smoothstep(45.,190.,D));gl_FragColor=vec4(k,mix(.86,1.,F));
   #include <colorspace_fragment>
   }`});
export const water=new THREE.Mesh(new THREE.PlaneGeometry(440,440,180,180).rotateX(-Math.PI/2),waterMat);
water.frustumCulled=false;scene.add(water);
