import {PUMP} from './config.js';
import {MAP,BRIDGE} from './map.js';
import {PATHS,nearest,arc,along,FIN,LEN} from './track.js';

/* ---------- where the pumping station stands. On its own, so that pumps.js, pilot.js and hazards.js can all use it while they load ---------- */
// The building is LANDMARKS.pump. A map has one if maps.json gives it a `pump`: at is the middle of its front, turn as for landmarks,
// clear the ground it needs; before and reach replace the ones in PUMP. ahead: the bridge comes after the station in a lap, not before it.
// l is the distance past the outlet along the track, o the distance from the middle of the street towards the station.
export const STATION=MAP.pump?(()=>{
  const{at,turn,before=PUMP.before,reach=PUMP.reach}=MAP.pump,r=turn*Math.PI/180,world=(x,z)=>[at[0]+x*Math.cos(r)+z*Math.sin(r),at[1]-x*Math.sin(r)+z*Math.cos(r)],mouth=world(3.3,.2);
  const n=nearest(PATHS[0],...mouth),side=Math.sign((mouth[0]-n.x)*-n.tz+(mouth[1]-n.z)*n.tx),q=along(arc(n)-before),rel=s=>((s-FIN)%LEN+LEN)%LEN,[bx,bz]=BRIDGE.line;
  return{before,reach,ahead:rel(arc(n))<rel(arc(nearest(PATHS[0],bx,bz))),mouth,turn:r,side,n,lane:-side*PUMP.lane,ring:[q.x+q.tz*side*PUMP.lane,q.z-q.tx*side*PUMP.lane],a:Math.atan2(q.tx,q.tz),mid:[at[0],at[1]],
    place(x,z){const dx=x-n.x,dz=z-n.z;return{l:dx*n.tx+dz*n.tz,o:(-dx*n.tz+dz*n.tx)*side}}}})():null;
