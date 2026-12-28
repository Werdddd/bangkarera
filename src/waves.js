import * as THREE from 'three';
import {uni,FOG,SUN,SKY,scene} from './scene.js';

/* ---------- waves: one formula, used by the water shader and the boats ---------- */
export const WAVES=[[.8,.6,.35,1.3,.15],[-.5,.866,.6,1.9,.09],[.2,-.98,1.1,2.6,.045]];
export const surgeY=(x,z)=>{const A=uni.uA.value;if(!A)return 0;const S=uni.uS.value,dx=x-S.x,dz=z-S.y,l=dx*S.z+dz*S.w,c=dx*S.w-dz*S.z,k=l>0?3.2:5.5;return A*Math.exp(-l*l/k/k-c*c/81)};
export const SURGE=(p,h)=>`vec2 sd=${p}-uS.xy;float sl=dot(sd,uS.zw),sc=sd.x*uS.w-sd.y*uS.z,sk=sl>0.?3.2:5.5,${h}=uA*exp(-sl*sl/sk/sk-sc*sc/81.);`;
export const waveY=(x,z,t)=>{let y=surgeY(x,z);for(const[a,b,k,w,A]of WAVES)y+=A*Math.sin((a*x+b*z)*k+w*t);return y};
export const f=n=>n.toFixed(4);
const waterMat=new THREE.ShaderMaterial({transparent:true,uniforms:{...uni,fogC:{value:FOG},s:{value:SUN}},
  vertexShader:`uniform float uT,uA;uniform vec4 uS;varying vec3 w;varying vec2 g;varying float vS;void main(){w=(modelMatrix*vec4(position,1.)).xyz;g=vec2(0.);float p;
   ${WAVES.map(([a,b,k,o,A])=>`p=(${f(a)}*w.x+${f(b)}*w.z)*${f(k)}+${f(o)}*uT;w.y+=${f(A)}*sin(p);g+=vec2(${f(a)},${f(b)})*${f(k*A)}*cos(p);`).join('')}
   ${SURGE('w.xz','sh')}w.y+=sh;g+=uS.zw*(-2.*sl/sk/sk*sh);vS=sh*smoothstep(-2.5,1.5,sl);
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying float vS;uniform float uT,uL,uQ;uniform vec3 fogC,s;uniform vec2 uFg;uniform vec4 uM;uniform sampler2D uN,tR,tM;uniform mat4 mR;uniform vec4 uB[4];varying vec3 w;varying vec2 g;${SKY}
   float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   // rings where raindrops land: one drop at a time in every cell
   vec2 ringAt(vec2 p,float n){p*=n;vec2 c=floor(p),f=fract(p)-.5;float a=hash(c),t=uT*(1.1+a*.7)+a*9.,l=fract(t);vec2 o=(vec2(hash(c+floor(t)*1.3),hash(c+floor(t)*2.7+5.))-.5)*.5,d=f-o;float r=length(d);
     return step(hash(c+floor(t)),uW.w*.8)*d/max(r,.01)*sin((r-l*.34)*46.)*smoothstep(.07,0.,abs(r-l*.34))*(1.-l);}
   void main(){vec2 p=w.xz;vec3 E=cameraPosition-w;float D=length(E),fd=1./(1.+D*.028);vec3 v=E/D;
   // small ripples from the noise picture, moving three ways
   vec2 r=(texture2D(uN,p*.05+vec2(.016,.011)*uT).rg-.5)*.45+(texture2D(uN,p*.13+vec2(-.028,.019)*uT).gb-.5)*.9+(texture2D(uN,p*.41+vec2(.03,-.052)*uT).rb-.5)*.55;
   if(uW.w>.02&&D<38.)r+=(ringAt(p,1.1)+ringAt(p+3.7,1.9)*.8)*1.5*uW.w*(1.-smoothstep(20.,38.,D));
   vec3 n=normalize(vec3(-g.x-r.x*.3*(fd+.12),1.,-g.y-r.y*.3*(fd+.12)));
   float sh=mix(texture2D(tM,(p-uM.xy)*uM.zw+r*.004).r,.62,uW.x*.75);sh=mix(sh,.32,uW.y);                 // clouds hide the sun, and its shadows with it
   float dark=1.;for(int i=0;i<4;i++){vec2 d=p-uB[i].xy;d=vec2(d.x*uB[i].w-d.y*uB[i].z,d.x*uB[i].z+d.y*uB[i].w)/vec2(1.5,3.7);dark*=1.-.55*exp(-dot(d,d)*1.6);}   // under the boats
   vec4 m=texture2D(uN,p*.021+uT*.0015);
   vec3 mud=mix(vec3(.082,.072,.042),vec3(.15,.125,.075),m.r)*(.5+.95*sh)*dark*(1.-.25*uW.w*(1.-uW.y));                 // brown flood water
   float F=.035+.9*pow(1.-max(dot(n,v),0.),4.2);
   vec3 R=reflect(-v,n);R.y=abs(R.y);vec3 re=skyAt(R,s);
   if(uQ>.5){vec4 q=mR*vec4(w.x,uL,w.z,1.);vec2 u=q.xy/q.w+(r*vec2(.05,.11)+g*vec2(.05,.12))*(.35+.65*smoothstep(2.,30.,D));re=texture2D(tR,clamp(u,.002,.998)).rgb;}
   vec3 c=mix(mud,re*mix(.75,1.,dark),clamp(F*1.25,0.,.95));
   float sp=max(dot(normalize(s+v),n),0.);c+=vec3(1.,.78,.5)*(pow(sp,420.)*5.+pow(sp,60.)*.12)*sh*(1.-uW.x*.8)*(1.-uW.y*.5);
   float sc=smoothstep(.62,.8,m.g*.65+texture2D(uN,p*.5+r*.02).r*.4)*fd;c=mix(c,vec3(.33,.29,.2)*(.45+.7*sh),sc*.4);    // scum and foam that drifts along
   float sf=clamp(smoothstep(.35,1.3,vS+(r.x+r.y)*.5),0.,.88);c=mix(c,vec3(.72,.68,.56)*(.5+.6*sh)*(.75+.5*texture2D(uN,p*.9).g),sf);   // surge foam
   c=mix(c,fogC,smoothstep(uFg.x,uFg.y,D));gl_FragColor=vec4(c,mix(.93,1.,F));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
export const water=new THREE.Mesh(new THREE.PlaneGeometry(620,620,220,220).rotateX(-Math.PI/2),waterMat);
water.frustumCulled=false;water.layers.set(1);scene.add(water);
