import {FUN} from './config.js';
import {clamp} from './utils.js';
import {state} from './state.js';
import {arc,nearest,PATHS,along} from './track.js';
import {uni} from './scene.js';
import {puff} from './particles.js';
import {siren} from './sound.js';
import {say} from './messages.js';

/* ---------- surge wave: runs along the track from behind you ---------- */
export function callSurge(){siren();say('May alon!','Surge wave coming from behind. Ride it!',2.6);state.rode=false;state.ride=0;state.surge={wait:1.4,s:0,run:0,amp:0}}
export function moveSurge(dt){if(!state.surge)return;
  if(state.surge.wait>0){state.surge.wait-=dt;if(state.surge.wait<=0)state.surge.s=arc(nearest(PATHS[0],state.b.x,state.b.z))-34;return}
  state.surge.s+=FUN.surgeSpeed*dt;state.surge.run+=FUN.surgeSpeed*dt;
  state.surge.amp=FUN.surgeHeight*clamp(state.surge.run/12,0,1)*clamp((330-state.surge.run)/40,0,1);
  if(state.surge.run>330){state.surge=null;uni.uA.value=0;return}
  const p=along(state.surge.s),q=along(state.surge.s+5),l=Math.hypot(q.x-p.x,q.z-p.z)||1;uni.uA.value=state.surge.amp;uni.uS.value.set(p.x,p.z,(q.x-p.x)/l,(q.z-p.z)/l);
  const S=uni.uS.value;for(let i=0;i<2;i++){const c=(Math.random()-.5)*12;puff(p.x+S.w*c+S.z*1.5,state.level+state.surge.amp,p.z-S.z*c+S.w*1.5,S.z*24,1.5+Math.random()*2.5,S.w*24,.5,.6,0)}}
