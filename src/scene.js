import * as THREE from 'three';
import {renderer} from './renderer.js';
import {BOX,MIDX,MIDZ} from './map.js';
import {noise} from './surface.js';

/* ---------- scene, light and sky ---------- */
export const scene=new THREE.Scene(),FOG=new THREE.Color('#cdbfae');
scene.fog=new THREE.Fog(FOG,40,230);
export const cam=new THREE.PerspectiveCamera(65,1,.2,600);cam.layers.enable(1);   // layer 1: things the water does not reflect
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
export const hemi=new THREE.HemisphereLight('#c9dcec','#7a6c55',1.75);scene.add(hemi);
export const SUN=new THREE.Vector3(-.5,.62,-.6).normalize();
const MID=new THREE.Vector3(MIDX,0,MIDZ),REACH=Math.max(BOX[2]-BOX[0],BOX[3]-BOX[1])/2+58;export const sun=new THREE.DirectionalLight('#ffdcb0',3.6);
sun.position.copy(SUN).multiplyScalar(220).add(MID);sun.target.position.copy(MID);scene.add(sun,sun.target);
// The town does not move, so its shadows are drawn once.
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-REACH,right:REACH,top:REACH*.9,bottom:-REACH*.9,near:20,far:430});sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?2048:4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
export const uni={uT:{value:0},uL:{value:1},uS:{value:new THREE.Vector4(0,0,1,0)},uA:{value:0},
  uN:{value:noise},uF:{value:0},uQ:{value:1},                     // noise, drawing the reflection now, reflections on
  tR:{value:null},mR:{value:new THREE.Matrix4()},                 // reflection picture and where it goes
  tS:{value:null},mS:{value:sun.shadow.matrix},                   // town shadow, for the water
  tM:{value:null},uM:{value:new THREE.Vector4()},                 // the soft shadow on the water, see shade.js
  uW:{value:new THREE.Vector4()},uFg:{value:new THREE.Vector2(40,230)},   // weather, see storm.js, and where the fog starts and ends
  uB:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,1))}};      // boats, for the dark patch under them
export const shadowReady=()=>{if(!uni.tS.value&&sun.shadow.map)uni.tS.value=sun.shadow.map.texture};

// Sky colour in a direction. The water uses it too when reflections are off.
export const SKY=`uniform vec4 uW;vec3 skyAt(vec3 n,vec3 s){float h=max(n.y,0.);
  vec3 k=mix(vec3(.62,.52,.42),vec3(.30,.42,.55),smoothstep(0.,.25,h));k=mix(k,vec3(.12,.24,.43),smoothstep(.2,.85,h));
  float m=max(dot(n,s),0.);k=mix(k,mix(vec3(.4,.41,.41),vec3(.25,.29,.33),smoothstep(0.,.7,h))*(1.-.42*uW.w),uW.x*.85);                 // clouds
  k=mix(k,mix(mix(vec3(.19,.15,.17),vec3(.62,.27,.13),pow(m,3.)),vec3(.045,.06,.115),smoothstep(0.,.42,h)),uW.y*.93);      // dusk, still orange where the sun went down
  k+=vec3(1.,.62,.3)*(.28*pow(m,6.)+.5*pow(m,60.))*(1.-uW.x*.75)*(1.-uW.y*.7);return k+vec3(.42,.46,.6)*uW.z*(.4+.6*h);}`;
export const sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{a:{value:FOG},s:{value:SUN},uN:uni.uN,uT:uni.uT,uW:uni.uW},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,s;uniform sampler2D uN;uniform float uT;${SKY}
   float cl(vec2 p){return texture2D(uN,p).r*.62+texture2D(uN,p*2.7+.3).g*.28+texture2D(uN,p*7.).b*.1;}
   void main(){vec3 n=normalize(d),k=skyAt(n,s);float h=max(n.y,0.);
   vec2 p=n.xz/(h+.22)*.13+uT*.0007;float c=cl(p),l=cl(p+s.xz*.035),v=smoothstep(.46-.34*uW.x,.72-.3*uW.x,c)*smoothstep(.02,.16,h);
   float m=max(dot(n,s),0.);vec3 lit=mix(vec3(.36,.36,.41),vec3(1.05,.9,.74),clamp(.55+(c-l)*4.+.35*pow(m,3.),0.,1.));   // bright towards the sun, grey underneath
   lit=mix(lit,lit*vec3(.3,.345,.385),uW.w*.9);lit=mix(lit,mix(vec3(.05,.055,.09),vec3(.42,.2,.15),pow(m,2.)*.8+.2*(1.-n.y))*(.65+.7*l),uW.y*.95);lit+=vec3(.5,.54,.7)*uW.z*(.3+l);
   k=mix(k,lit,v*.92);k+=vec3(6.,4.4,2.8)*smoothstep(.9992,.9997,m)*(1.-v)*(1.-uW.x*.8)*(1.-uW.y);
   k=mix(a,k,smoothstep(-.01,.13,n.y));gl_FragColor=vec4(k,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`}));
scene.add(sky);
