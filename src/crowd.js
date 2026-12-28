import * as THREE from 'three';
import {rr} from './utils.js';
import {scene} from './scene.js';
import {Mesher,plain} from './mesher.js';
import {fans} from './town.js';

/* ---------- people cheering from the roofs ---------- */
function person(shirt){const m=new Mesher();
  for(const s of[-1,1])m.tube([s*.13,.8,0],[s*.15,.04,0],.12,.075,'#2c3540').ball(s*.15,.05,-.06,.08,.05,.15,'#a8714a').tube([s*.24,1.34,0],[s*.5,1.5,-.05],.085,.065,shirt).tube([s*.5,1.5,-.05],[s*.56,2.0,-.06],.055,.045,'#a06a45').ball(s*.56,2.05,-.06,.06,.08,.05,'#a06a45');
  m.ball(0,1.1,0,.25,.4,.17,shirt,12).tube([0,1.42,0],[0,1.58,0],.07,.065,'#a06a45').ball(0,1.72,0,.13,.165,.15,'#a06a45',12).ball(0,1.78,.03,.145,.135,.155,'#17120f',12);return m.geo(true)}
export const pg=['#ffd23f','#e0523f','#f4f1e6','#6bb39b'].map(person);
export const crowd=[];
fans.filter((_,i)=>i%Math.max(1,Math.floor(fans.length/24))===0).slice(0,24).forEach(([x,y,z,r,room],i)=>{const two=i%2&&room>.5?1:0;   // room: how far they may stand to each side of the middle
  for(let k=0;k<=two;k++){const p=new THREE.Mesh(pg[(i+k)%4],plain);p.receiveShadow=true;const o=two?(k?1:-1)*Math.min(.6,room):rr(-1,1)*Math.min(1,room);p.position.set(x+Math.cos(r)*o,y,z-Math.sin(r)*o);p.rotation.y=r;p.userData={y,f:rr(5,8),o:rr(0,6)};crowd.push(p);scene.add(p)}});
