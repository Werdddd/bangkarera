// These build the world as they load. They share one seeded random sequence and the scene's draw order,
// so changing this order changes the town. Keep it.
import './scene.js';
import './waves.js';
import './town.js';
import './signs.js';
import './crowd.js';
import './boats.js';
import './floaters.js';
import './powerups.js';
import './particles.js';
import './ghost.js';
import './camera.js';
import './input.js';
import './picker.js';
import {turnView} from './garage.js';

import {$} from './dom.js';
import {renderer} from './renderer.js';
import {TUNE,FUN,RIVALS} from './config.js';
import {state,input} from './state.js';
import {fmt} from './utils.js';
import {MAP} from './map.js';
import {hug} from './track.js';
import {cam,uni} from './scene.js';
import {lilies} from './floaters.js';
import {slicks,throws,boxes} from './powerups.js';
import {foam} from './particles.js';
import {AC} from './sound.js';
import {showItem} from './messages.js';
import {place} from './standings.js';
import {reset,begin} from './race.js';
import {useItem} from './powers.js';
import {pilot} from './pilot.js';
import {callSurge} from './surge.js';
import {step} from './step.js';
import {draw} from './camera.js';
import {hud} from './hud.js';
import {RIDERS} from './riders.js';
import {HULLS} from './hulls.js';
import {setRide,todo} from './boats.js';
import {ghostTime,ghostAt,gap} from './ghost.js';

/* ---------- loop ---------- */
let pr=Math.min(devicePixelRatio||1,1.75);
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);cam.aspect=w/h;foam.material.uniforms.h.value=h*pr*.8;cam.updateProjectionMatrix()}
addEventListener('resize',size);reset();size();
const full=pr;let was=0,wait=0,capped=false,last=0,acc=0,slow=0,held=false;
function frame(t){requestAnimationFrame(frame);if(held)return;const raw=(t-last)/1000;last=t;const dt=Math.min(raw,.1);acc+=dt;
  while(acc>=1/60){step(1/60);acc-=1/60}
  turnView(dt);draw(dt);if(!$('hud').hidden)hud();
  if(raw<.2&&!capped){slow=slow*.98+raw*.02;                      // on slow phones drop resolution, then reflections
    if(was&&(wait-=raw)<0){if(slow>was*.93){pr=full;uni.uQ.value=1;capped=true;size()}was=0}   // no faster at all: the screen itself is limited (battery saver), so put it back
    if(!was&&!capped&&slow>.027){if(pr>.9){if(pr===full){was=slow;wait=3}pr=Math.max(.85,pr*.8);if(!was)slow=.016;size()}else if(uni.uQ.value){uni.uQ.value=0;slow=.016}}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)AC?.suspend();else if(AC&&state.mode!=='menu')AC.resume()});
if(ghostTime())$('lead').textContent+=` Your ghost is waiting: ${fmt(ghostTime())}.`;
$('start').disabled=false;$('start').textContent='Start race';
window.bangka={setRide,todo,HULLS,RIDERS,look(v){state.view=v},MAP,TUNE,FUN,RIVALS,get s(){return{b:state.b,level:state.level,time:state.time,laps:state.laps,mode:state.mode,surge:state.surge,ride:state.ride,drift:state.drift,place:place(),slack:hug(state.b.x,state.b.z).slack}},input,hold(v){held=v},step,draw,hud,begin,pilot,callSurge,ghostAt,gap,ghostTime,useItem,showItem,slicks,throws,lilies,boxes,put(x,z,a,l,p){state.b.x=x;state.b.z=z;state.b.a=a;state.level=l;state.b.lap=p;state.b.vx=state.b.vz=0;state.snap=true},info:renderer.info};
requestAnimationFrame(t=>{last=t;frame(t)});
