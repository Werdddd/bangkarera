import {TUNE} from './config.js';
import {lerp,clamp} from './utils.js';

/* ---------- track: a real block in NBBS Kaunlaran, Navotas. tools/build_map.py has the same corners ---------- */
export const CORNERS=[[0,55],[0,-118],[63,-118],[63,-85],[95,-85],[95,-150],[163,-150],[163,-85],[197,-85],[197,-45],[163,-45],[163,55]];
export const track=[];
CORNERS.forEach((c,i)=>{
  const n=CORNERS.length,p=CORNERS[(i+n-1)%n],q=CORNERS[(i+1)%n],R=10;
  const u=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/d,(b[1]-a[1])/d,d]};
  const a=u(c,p),b=u(c,q),A=[c[0]+a[0]*R,c[1]+a[1]*R],B=[c[0]+b[0]*R,c[1]+b[1]*R];
  for(let k=0;k<=8;k++){const t=k/8,s=1-t;track.push([s*s*A[0]+2*s*t*c[0]+t*t*B[0],s*s*A[1]+2*s*t*c[1]+t*t*B[1]])}
  const L=b[2]-2*R,m=Math.floor(L/3);
  for(let k=1;k<m;k++)track.push([B[0]+b[0]*L*k/m,B[1]+b[1]*L*k/m]);
});
const line=(x0,z0,x1,z1)=>{const o=[],n=Math.ceil(Math.hypot(x1-x0,z1-z0)/3);for(let i=0;i<=n;i++)o.push([lerp(x0,x1,i/n),lerp(z0,z1,i/n)]);return o};
export const PATHS=[
  {pts:track,hw:TUNE.halfWidth,closed:true},
  {pts:line(163,-97,163,-33),hw:4.4},   // under the low bridge
  {pts:line(51,-118,95,-118),hw:4.4}];   // over the low roofs
export function nearest(path,x,z){
  let b={d:1e9};const P=path.pts,n=P.length,m=path.closed?n:n-1;
  for(let i=0;i<m;i++){const a=P[i],c=P[(i+1)%n],dx=c[0]-a[0],dz=c[1]-a[1],l=dx*dx+dz*dz||1;
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);
    if(d<b.d){const s=Math.sqrt(l);b={d,x:px,z:pz,i,tx:dx/s,tz:dz/s}}}
  return b}
export function hug(x,z){let best=null;for(const p of PATHS){const n=nearest(p,x,z);n.slack=p.hw-n.d;n.hw=p.hw;if(!best||n.slack>best.slack)best=n}return best}

const cum=[0];for(let i=0;i<track.length;i++){const a=track[i],c=track[(i+1)%track.length];cum.push(cum[i]+Math.hypot(c[0]-a[0],c[1]-a[1]))}
export const LEN=cum[track.length],arc=n=>cum[n.i]+Math.hypot(n.x-track[n.i][0],n.z-track[n.i][1]);
export const along=s=>{s=((s%LEN)+LEN)%LEN;let i=0;while(cum[i+1]<s)i++;const a=track[i],c=track[(i+1)%track.length],l=cum[i+1]-cum[i],t=(s-cum[i])/l;return{x:lerp(a[0],c[0],t),z:lerp(a[1],c[1],t),tx:(c[0]-a[0])/l,tz:(c[1]-a[1])/l}};
const cutRoute=(x0,z0,x1,z1)=>{const A=nearest(PATHS[0],x0,z0).i,B=nearest(PATHS[0],x1,z1).i;return{closed:true,pts:[...track.slice(0,A),...line(x0,z0,x1,z1),...track.slice(B+1)]}};
export const ROUTES=[PATHS[0],cutRoute(50,-118,95,-118),cutRoute(163,-98,163,-32)],FIN=arc(nearest(PATHS[0],0,20));
// a spot s along the track, o to the side of its middle
export const spot=(s,o)=>{const p=along(s);return[p.x-p.tz*o,p.z+p.tx*o]};
