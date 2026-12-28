import * as THREE from 'three';
import {renderer} from './renderer.js';
import {scene,cam,uni,shadowReady} from './scene.js';
import {state} from './state.js';
import {shade} from './shade.js';

/* ---------- reflections: the scene drawn again from below the water, small ---------- */
const rt=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType}),eye=new THREE.PerspectiveCamera(),to=new THREE.Vector3(),up=new THREE.Vector3();
uni.tR.value=rt.texture;
const HALF=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
export function mirror(){
  shadowReady();shade();if(!uni.uQ.value)return;
  const w=Math.min(640,Math.round(innerWidth*.6)),h=Math.round(w/cam.aspect);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  cam.updateMatrixWorld();const L=state.level,flip=v=>{v.y=2*L-v.y;return v};
  to.set(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position);up.set(0,1,0).applyQuaternion(cam.quaternion);up.y=-up.y;
  eye.position.copy(flip(cam.position.clone()));eye.up.copy(up);eye.lookAt(flip(to));eye.updateMatrixWorld();eye.projectionMatrix.copy(cam.projectionMatrix);eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  uni.mR.value.copy(HALF).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  uni.uF.value=1;renderer.setRenderTarget(rt);renderer.render(scene,eye);renderer.setRenderTarget(null);uni.uF.value=0;shadowReady()}
