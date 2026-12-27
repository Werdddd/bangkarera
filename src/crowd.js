import * as THREE from 'three';
import {rr} from './utils.js';
import {scene} from './scene.js';
import {Mesher,plain} from './mesher.js';
import {fans} from './town.js';

/* ---------- people cheering from the roofs ---------- */
function person(shirt){const m=new Mesher();
  m.box(0,0,0,.42,.7,.3,'#2f4858').box(0,.7,0,.56,.75,.34,shirt).box(0,1.5,0,.36,.38,.36,'#a8714a').box(0,1.8,-.02,.4,.16,.4,'#221a18');
  for(const s of[-1,1])m.quad([s*.28,1.4,0],[s*.44,1.3,0],[s*.72,2.05,0],[s*.58,2.1,0],'#a8714a');return m.geo()}
const pg=['#ffd23f','#e0523f','#f4f1e6','#6bb39b'].map(person);
export const crowd=[];
fans.slice(0,22).forEach(([x,y,z,r],i)=>{for(let k=0;k<(i%2)+1;k++){const p=new THREE.Mesh(pg[(i+k)%4],plain);p.position.set(x+Math.cos(r)*(k*1.1-.4),y,z-Math.sin(r)*(k*1.1-.4));p.rotation.y=r;p.userData={y,f:rr(5,8),o:rr(0,6)};crowd.push(p);scene.add(p)}});
