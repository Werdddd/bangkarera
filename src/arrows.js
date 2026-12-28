import * as THREE from 'three';
import {state} from './state.js';
import {TUNE} from './config.js';
import {CUTS} from './map.js';
import {CORNERS,PATHS,nearest} from './track.js';
import {scene,uni} from './scene.js';
import {Mesher} from './mesher.js';
import {WAVES,SURGE,f} from './waves.js';

/* ---------- arrows that show the way: boards on the far wall of every corner, and a bent arrow on the water before it ---------- */
// All follow the water level, so the arrows are never under water.
let boards=new Mesher();const P=[],NAVY='#0b1638',GOLD='#ffc928',WALL=TUNE.halfWidth-.75;   // clear of balconies and window grilles
// a board at x, z that faces somebody travelling along u. s: 1 points to their right, -1 to their left
function board(x,z,[ux,uz],s,w,n){boards.at(x,0,z,Math.atan2(-ux,-uz)).box(0,1.5,0,w,2.1,.1,GOLD).box(0,1.61,.03,w-.22,1.88,.1,NAVY);
  for(const k of[-1,1])boards.box(k*(w/2-.4),-3.5,-.08,.14,5,.1,'#8f979a');
  for(let i=0;i<n;i++){const c=(i-(n-1)/2)*(n>2?1.75:1.3),q=(a,b)=>[c+s*a*1.6,2.55+b*1.6,.1];for(const k of[-1,1])boards.quad(q(-.42,k*.46),q(-.02,k*.46),q(.42,0),q(.02,0),GOLD)}}
// an arrow lying on the water: straight along u, then bending towards v
function bent(x,z,[ux,uz],[vx,vz]){const at=(a,b)=>[x+ux*a+vx*b,z+uz*a+vz*b],W=.5,quad=(a,b,c,d)=>P.push(...a,...b,...c,...a,...c,...d),R=2.6;
  for(let i=0;i<5;i++)quad(at(-6+i*1.2,-W),at(-6+i*1.2,W),at(-4.8+i*1.2,W),at(-4.8+i*1.2,-W));
  for(let i=0;i<8;i++){const p=(k,r)=>{const t=k/8*Math.PI/2;return at(Math.sin(t)*r,R-Math.cos(t)*r)};quad(p(i,R+W),p(i,R-W),p(i+1,R-W),p(i+1,R+W))}
  P.push(...at(R-1.7,R),...at(R+1.7,R),...at(R,R+2.3))}
const right=([ux,uz],[vx,vz])=>Math.sign(vz*ux-vx*uz),N=CORNERS.length,dir=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
CORNERS.forEach((c,i)=>{const u=dir(CORNERS[(i+N-1)%N],c),v=dir(c,CORNERS[(i+1)%N]),s=right(u,v),put=(o,w,n)=>board(c[0]+u[0]*WALL+v[0]*o,c[1]+u[1]*WALL+v[1]*o,u,s,w,n);
  // where a shortcut goes straight on, leave its mouth open and put a board on each side
  const mouth=CUTS.some(k=>{const e=(k.edge[0]-k.along(...c))*(k.flat?u[0]:u[1]);return k.off(...c)<1&&Math.abs(k.flat?u[0]:u[1])>.5&&e>0&&e<20});
  if(mouth){put(5.85,2.9,2);put(-5.85,2.9,2)}else put(0,5.8,3);
  bent(c[0]-u[0]*17,c[1]-u[1]*17,u,v)});
const look=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),show=()=>{const o=new THREE.Mesh(boards.geo(),look);scene.add(o);return o},signs=show(),exits=[];
// where a shortcut comes out at the side of a street. Seen only from inside it: from the street it would point the wrong way
for(const c of CUTS){const[x0,z0,x,z]=c.line,u=dir([x0,z0],[x,z]),n=nearest(PATHS[0],x,z),v=[n.tx,n.tz];if(Math.abs(u[0]*v[0]+u[1]*v[1])<.5){boards=new Mesher();board(x+u[0]*WALL,z+u[1]*WALL,u,right(u,v),5.8,3);exits.push([show(),c])}}

const g=new THREE.BufferGeometry(),pos=[];for(let i=0;i<P.length;i+=2)pos.push(P[i],0,P[i+1]);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
const marks=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:uni.uT,uA:uni.uA,uS:uni.uS,uL:uni.uL},
  vertexShader:`uniform float uT,uA,uL;uniform vec4 uS;varying float d;void main(){vec3 w=position;w.y=uL+.1;
    ${WAVES.map(([a,b,k,o,A])=>`w.y+=${f(A)}*sin((${f(a)}*w.x+${f(b)}*w.z)*${f(k)}+${f(o)}*uT);`).join('')}
    ${SURGE('w.xz','sh')}w.y+=sh;d=distance(w,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying float d;void main(){gl_FragColor=vec4(1.,.62,.05,.8*smoothstep(3.,8.,d)*(1.-smoothstep(45.,80.,d)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`}));
marks.frustumCulled=false;marks.layers.set(1);marks.renderOrder=1;scene.add(marks);
export function drawArrows(){signs.position.y=state.level;signs.visible=marks.visible=state.mode!=='garage';
  for(const[o,c]of exits){const p=(c.along(state.b.x,state.b.z)-c.edge[0])*c.d;o.position.y=state.level;o.visible=signs.visible&&c.off(state.b.x,state.b.z)<5&&p>0&&p<Math.abs(c.line[c.flat?2:3]-c.edge[0])+7}}
