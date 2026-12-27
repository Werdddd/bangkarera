import {TUNE,FUN} from './config.js';
import {clamp,wrap,lerp} from './utils.js';
import {state} from './state.js';
import {hug,nearest,PATHS,arc,FIN,LEN} from './track.js';
import {uni} from './scene.js';
import {waveY} from './waves.js';
import {solids} from './town.js';
import {lilies,drums} from './floaters.js';
import {burst,puff} from './particles.js';
import {tone} from './sound.js';
import {gain,pop} from './messages.js';
import {board} from './standings.js';
import {crossed} from './race.js';
import {choose} from './pilot.js';
import {callSurge} from './surge.js';
import {MAP} from './map.js';

/* ---------- boat physics, collisions and checkpoints ---------- */
const GATES=[...MAP.gates,[0,MAP.start]];        // checkpoints, the last is the finish line
export function drive(o,steer,go,dt){                            // same physics for every boat
  const me=o===state.b,fx=-Math.sin(o.a),fz=-Math.cos(o.a),fw=o.vx*fx+o.vz*fz;
  o.w+=(steer*TUNE.turn*clamp(Math.abs(fw)/9,.25,1)*(fw<-1?-1:1)-o.w)*Math.min(1,TUNE.turnSnap*dt);
  o.a=wrap(o.a+o.w*dt);
  let drag=TUNE.drag;for(const q of lilies)if(!(q.off>0)&&o.sweep<=0&&(q.x-o.x)**2+(q.z-o.z)**2<6){drag=2.2;if(Math.random()<.2)burst(o.x,o.z,1,2)}
  const sx=-fz,sz=fx,lat=o.vx*sx+o.vz*sz,nf=fw+(TUNE.thrust*go-fw*drag)*dt,nl=lat*Math.exp(-TUNE.grip*dt);
  o.vx=fx*nf+sx*nl;o.vz=fz*nf+sz*nl;
  if(state.surge&&state.surge.amp>.2){const S=uni.uS.value,dx=o.x-S.x,dz=o.z-S.y,l=dx*S.z+dz*S.w,c=dx*S.w-dz*S.z;
    if(Math.abs(c)<9&&fx*S.z+fz*S.w>.3){const g=Math.exp(-(((l-1.5)/4)**2)),k=FUN.surgePush*g*(me?1:.4)*dt;o.vx+=S.z*k;o.vz+=S.w*k;
      if(me&&g>.3&&state.mode==='race'){state.ride+=dt;gain(.09*dt);if(state.ride>.35&&!state.rode){state.rode=true;pop('Sakay sa alon!');tone(330,990,.5)}}}}
  o.x+=o.vx*dt;o.z+=o.vz*dt;

  // street walls
  const h=hug(o.x,o.z),R=TUNE.boatRadius,sp=Math.hypot(o.vx,o.vz);
  if(h.slack<R){const d=h.d||1,nx=(o.x-h.x)/d,nz=(o.z-h.z)/d;o.x=h.x+nx*(h.hw-R);o.z=h.z+nz*(h.hw-R);bounce(o,nx,nz)}
  else if(me&&state.mode==='race'&&h.slack<R+.95&&sp>15&&state.T-state.hitAt>.5){state.skim+=dt;gain(FUN.skim*dt);puff(o.x+(o.x-h.x)/(h.d||1)*2,state.level+.3,o.z+(o.z-h.z)/(h.d||1)*2,o.vx*.4,2.5,o.vz*.4,.3,.4,0,1);if(state.skim>.55){state.skim=-.8;gain(.06,'Dikit!')}}
  else if(me&&state.skim>0)state.skim=0;
  // jeepneys, bridge, low roofs
  for(const s of solids)if(s.on(o)){const cx=clamp(o.x,s.x-s.w,s.x+s.w),cz=clamp(o.z,s.z-s.d,s.z+s.d);let dx=cx-o.x,dz=cz-o.z,d=Math.hypot(dx,dz);
    if(me&&state.mode==='race'){if(d<R+1.7&&sp>14){if(s.near==null)s.near=state.T}else if(d>R+2.4&&s.near!=null){if(state.hitAt<s.near-.3&&state.T-s.near<2)gain(FUN.nearMiss,'Muntik na!');s.near=null}}
    if(d<R){if(d<1e-4){const ox=s.w+R-Math.abs(o.x-s.x),oz=s.d+R-Math.abs(o.z-s.z);if(ox<oz){dx=o.x>s.x?-1:1;dz=0;o.x-=dx*ox}else{dx=0;dz=o.z>s.z?-1:1;o.z-=dz*oz}}
      else{dx/=d;dz/=d;o.x-=dx*(R-d);o.z-=dz*(R-d)}
      bounce(o,dx,dz)}}
  for(const d of drums){const dx=d.x-o.x,dz=d.z-o.z,l=Math.hypot(dx,dz);
    if(l<R+.6&&l>0){const nx=dx/l,nz=dz/l,v=(o.vx-d.vx)*nx+(o.vz-d.vz)*nz;d.x=o.x+nx*(R+.6);d.z=o.z+nz*(R+.6);
      if(v>0){d.vx+=nx*v*1.3;d.vz+=nz*v*1.3;o.vx-=nx*v*.22;o.vz-=nz*v*.22;if(v>5){burst(d.x,d.z,6);if(me&&state.mode==='race')tone(150,60,.15,'square',.12)}}}}

  // going nowhere: swing the bow back along the street
  o.stuck=go>0&&Math.hypot(o.vx,o.vz)<(o.stuck>.45?5:3)?o.stuck+dt:0;
  // a wedged boat can bounce at some speed without getting anywhere, so also watch the distance it really covers
  if(go<=0||Math.hypot(o.x-o.ax,o.z-o.az)>3){o.ax=o.x;o.az=o.z;o.still=0}else o.still+=dt;
  const n=nearest(PATHS[0],o.x,o.z);
  if(o.stuck>.45||(o.still>1.2&&Math.hypot(o.vx,o.vz)<8)){o.route=0;const ix=n.x+n.tx*7-o.x,iz=n.z+n.tz*7-o.z;o.a=wrap(o.a+clamp(wrap(Math.atan2(-ix,-iz)-o.a),-3.2*dt,3.2*dt));o.w=0;o.vx+=(n.x-o.x)*9.6*dt;o.vz+=(n.z-o.z)*9.6*dt}

  // checkpoints and distance covered
  const g=GATES[o.gate];
  if(Math.hypot(o.x-g[0],o.z-g[1])<11){o.gate++;if(o.gate===4){o.gate=0;
      if(me){if(state.mode==='race')crossed();else if(state.mode==='menu')state.b.lap=state.b.lap%3+1}
      else{o.lap++;if(o.lap>TUNE.laps&&!o.fin&&state.mode!=='menu'){o.fin=state.time;if(state.mode==='done')board()}}}
    choose(o)}
  let rel=(arc(n)-FIN+LEN)%LEN;if(o.gate===0&&rel>LEN*.7)rel-=LEN;if(o.gate===3&&rel<LEN*.3)rel+=LEN;
  o.prog=(o.lap-1)*LEN+rel;
  if(me&&state.mode==='race'&&o.gate>1&&rel>LEN-215&&o.waved!==o.lap){o.waved=o.lap;callSurge()}

  // sit on the same waves you see
  const e=(l,s)=>waveY(o.x+fx*l+sx*s,o.z+fz*l+sz*s,state.T),bow=e(2.4,0),st=e(-2.4,0),lf=e(0,-2),rt=e(0,2);
  o.y=lerp(o.y,state.level+(bow+st+lf+rt)/4+.12,Math.min(1,12*dt));
  o.pitch=lerp(o.pitch,Math.atan2(bow-st,4.8)+clamp(nf/170,0,.2)+(o.on?.06:0),Math.min(1,7*dt));
  o.roll=lerp(o.roll,Math.atan2(rt-lf,4)+o.w*.11,Math.min(1,7*dt));
  o.hit=Math.max(0,o.hit-dt);o.nf=nf;

  // wake and spray, heavier the faster you go
  if(sp>3&&(me||Math.hypot(o.x-state.b.x,o.z-state.b.z)<45)){o.wake+=sp*dt;const gap=me?.75:1.5;while(o.wake>gap){o.wake-=gap;const hot=me&&state.drift>FUN.driftMin?1:0;
    for(const s of[-1,1]){puff(o.x-fx*2.6+sx*s*.5,0,o.z-fz*2.6+sz*s*.5,sx*s*1.6,0,sz*s*1.6,.75,me?1.3:.9,1);
      if(me&&(hot||Math.random()<(sp-15)/14))puff(o.x+fx*1.8+sx*s*2.1,state.level+.15,o.z+fz*1.8+sz*s*2.1,o.vx*.45+sx*s*(2+Math.random()*3),2+Math.random()*sp*.12,o.vz*.45+sz*s*(2+Math.random()*3),.34,.55,0,hot)}
    if(o.on||Math.abs(o.w)>1.2)puff(o.x-fx*3,state.level+.3,o.z-fz*3,-fx*4+(Math.random()-.5)*4,3+Math.random()*3,-fz*4+(Math.random()-.5)*4,.45,.7,0,hot)}}
  return n}

export function bump(p,q){                                       // boat against boat
  let dx=q.x-p.x,dz=q.z-p.z;const d=Math.hypot(dx,dz)||.01,D=2.9;if(d>D)return;dx/=d;dz/=d;const M=p.mass+q.mass,o=D-d;
  p.x-=dx*o*q.mass/M;p.z-=dz*o*q.mass/M;q.x+=dx*o*p.mass/M;q.z+=dz*o*p.mass/M;
  const v=(p.vx-q.vx)*dx+(p.vz-q.vz)*dz;if(v<=0)return;const j=1.5*v/M;
  p.vx-=dx*j*q.mass;p.vz-=dz*j*q.mass;q.vx+=dx*j*p.mass;q.vz+=dz*j*p.mass;
  if(p.sweep>0&&q.sweep<=0){q.vx+=dx*7;q.vz+=dz*7}if(q.sweep>0&&p.sweep<=0){p.vx-=dx*7;p.vz-=dz*7}
  if(v>3){burst((p.x+q.x)/2,(p.z+q.z)/2,Math.min(14,4+v|0));if(p===state.b&&state.mode==='race'){state.shake=Math.max(state.shake,Math.min(.8,v/14));tone(170,70,.16,'square',.16)}}}
function bounce(o,nx,nz){const v=o.vx*nx+o.vz*nz;if(v<=0)return;o.vx-=nx*v*1.3;o.vz-=nz*v*1.3;
  // nudge the bow along the wall so nobody gets stuck
  const fx=-Math.sin(o.a),fz=-Math.cos(o.a);let tx=-nz,tz=nx;if(fx*tx+fz*tz<0){tx=-tx;tz=-tz}
  if(o.stuck<.45)o.a=wrap(o.a+wrap(Math.atan2(-tx,-tz)-o.a)*clamp(.05+v*.012,0,.3));
  if(o===state.b&&v>1)state.hitAt=state.T;
  if(v>5&&o.hit<=0){o.hit=.25;burst(o.x+nx*1.2,o.z+nz*1.2,Math.min(16,v|0));if(o===state.b){state.drift=0;state.shake=Math.min(1,v/16);if(state.mode==='race')tone(110,45,.2,'square',.2)}}}
