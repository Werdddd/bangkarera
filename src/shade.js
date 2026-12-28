import * as THREE from 'three';
import {renderer} from './renderer.js';
import {uni,sun} from './scene.js';
import {state} from './state.js';
import {BOX} from './map.js';

/* ---------- soft shadows on the water ---------- */
// The town does not move, so its shadow on the water only changes with the water level. It is blurred once into a
// picture seen from above, and the water reads that picture. This is smoother and cheaper than blurring in every pixel.
const S=1024,x0=BOX[0]-60,z0=BOX[1]-60,w=BOX[2]-BOX[0]+120,h=BOX[3]-BOX[1]+120;
const rt=new THREE.WebGLRenderTarget(S,S,{depthBuffer:false});rt.texture.generateMipmaps=false;
uni.tM.value=rt.texture;uni.uM.value.set(x0,z0,1/w,1/h);
const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tS:uni.tS,mS:uni.mS,uM:uni.uM,L:{value:0},px:{value:1/4096}},
  vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`#include <packing>
    varying vec2 u;uniform sampler2D tS;uniform mat4 mS;uniform vec4 uM;uniform float L,px;
    void main(){vec4 q=mS*vec4(uM.x+u.x/uM.z,L,uM.y+u.y/uM.w,1.);vec3 k=q.xyz/q.w;float s=0.,n=0.;
      for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++){vec2 o=vec2(float(i),float(j));float g=exp(-dot(o,o)*.11);s+=g*step(k.z-.0012,unpackRGBAToDepth(texture2D(tS,k.xy+o*px)));n+=g;}
      gl_FragColor=vec4(vec3(s/n),1.);}`});
const view=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;view.add(quad);
let drawn=-9;
export function shade(){
  if(!uni.tS.value||Math.abs(state.level-drawn)<.04)return;drawn=state.level;
  mat.uniforms.L.value=drawn;mat.uniforms.px.value=.17/(2*sun.shadow.camera.right);                       // steps of 17 cm
  renderer.setRenderTarget(rt);renderer.render(view,eye);renderer.setRenderTarget(null)}
