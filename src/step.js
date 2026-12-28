import {$} from './dom.js';
import {FUN,TUNE,POWER} from './config.js';
import {clamp} from './utils.js';
import {state,input,rivals} from './state.js';
import {hug} from './track.js';
import {uni} from './scene.js';
import {waveY} from './waves.js';
import {drums,fish} from './floaters.js';
import {burst,pv} from './particles.js';
import {tone} from './sound.js';
import {say,pop,gain} from './messages.js';
import {boards,countIn} from './race.js';
import {record,duel} from './ghost.js';
import {powers} from './powers.js';
import {INTRO} from './garage.js';
import {SET,PACE} from './settings.js';
import {pilot} from './pilot.js';
import {moveSurge} from './surge.js';
import {drive,bump} from './physics.js';
import {movePumps,target,lowest} from './pumps.js';

/* ---------- one tick of the simulation ---------- */
export function step(dt){
  state.T+=dt;uni.uT.value=state.T;
  if(state.mode==='intro'&&(state.intro+=dt)>=INTRO)countIn();
  if(state.mode==='count'){const c=Math.ceil(state.count);state.count-=dt;const n=Math.ceil(state.count);
    if(n!==c){if(n>0){say(String(n),'',1);tone(330,330,.18)}else{state.mode='race';say('Go!','',.8);tone(660,660,.4)}}}
  const racing=state.mode==='race',auto=state.mode==='menu'||state.mode==='done',hold=['count','garage','intro'].includes(state.mode);
  if(racing||state.mode==='done')state.time+=dt;
  moveSurge(dt);movePumps(dt);

  // you
  const both=input.l&&input.r,back=!auto&&(input.back||both),ap=auto&&pilot(state.b),steer=auto?ap.steer:both?0:input.l-input.r;
  const sp=Math.hypot(state.b.vx,state.b.vz);
  if(racing&&Math.abs(steer)>.9&&Math.abs(state.b.w)>1.2&&sp>12)state.drift+=dt;
  else{if(racing&&state.drift>FUN.driftMin&&!back){state.b.burst=FUN.driftBurst*(state.drift>1?1.4:1);pop(state.drift>1?'Super drift!':'Drift!');tone(300,900,.28,'sawtooth',.12)}state.drift=0}
  state.b.burst=Math.max(0,state.b.burst-dt);
  const useB=racing&&input.boost&&state.b.boost>.01&&!back&&state.b.spin<=0&&state.b.turbo<=0;if(useB)state.b.boost=Math.max(0,state.b.boost-TUNE.boostUse*dt);
  state.b.on=useB||((state.b.burst>0||state.b.turbo>0)&&!back);
  const n=drive(state.b,state.b.spin>0?0:steer,hold?0:state.b.spin>0?.25:auto?ap.go:back?-.7:(state.b.on?TUNE.boostThrust:1)*(state.b.dim>0?POWER.dimPower:1),dt);

  if(state.mode==='race'&&racing)record();

  // rivals: same engine, small help when behind and a little less when ahead
  const them=rivals(),P=PACE[auto?'normal':duel.on?duel.rivals:SET.rivals];
  for(const v of them){const a=pilot(v),gap=auto?0:clamp((state.b.prog-v.prog)/45,-1,1);
    if(v.blind>0){a.steer=clamp(a.steer+Math.sin(state.T*5+v.lane)*.55,-1,1);a.go*=.62}if(v.turbo>0)a.go*=1.45;if(v.dim>0)a.go*=POWER.dimPower;if(v.spin>0){a.steer=0;a.go=.25}
    drive(v,hold?0:a.steer*1.3,hold?0:a.go*P.speed*(v.pace+gap*v.help*(gap<0?.8*P.wait:P.chase)),dt)}
  for(let i=0;i<them.length;i++){bump(state.b,them[i]);for(let j=i+1;j<them.length;j++)bump(them[i],them[j])}

  powers(dt);
  for(const d of drums){d.x+=d.vx*dt;d.z+=d.vz*dt;d.vx*=1-1.4*dt;d.vz*=1-1.4*dt;
    if(d.vx*d.vx+d.vz*d.vz>.01){const g=hug(d.x,d.z);if(g.slack<.7){const e=g.d||1,nx=(d.x-g.x)/e,nz=(d.z-g.z)/e,v=d.vx*nx+d.vz*nz;d.x=g.x+nx*(g.hw-.7);d.z=g.z+nz*(g.hw-.7);if(v>0){d.vx-=nx*v*1.5;d.vz-=nz*v*1.5}}}}
  for(const q of fish){if(q.off>0)q.off-=dt;else if((q.x-state.b.x)**2+(q.z-state.b.z)**2<7){q.off=9;if(racing){gain(.34);tone(520,1040,.22);burst(q.x,q.z,8)}}}

  const want=Math.max(target(),lowest());state.level+=clamp(want-state.level,-TUNE.riseSpeed*4*dt,TUNE.riseSpeed*dt);uni.uL.value=state.level;boards();
  if(racing){state.wrong=(-Math.sin(state.b.a)*n.tx-Math.cos(state.b.a)*n.tz<-.5&&n.d<5&&sp>4)?state.wrong+dt:0;if(state.wrong>1.2)say('Wrong way','Turn the boat around',.4)}
  if(state.msgT>0&&(state.msgT-=dt)<=0)$('msg').style.opacity=0;
  state.shake=Math.max(0,state.shake-dt*2.2);
  for(const p of pv)if(p.life>0){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;if(p.flat)p.y=state.level+waveY(p.x,p.z,state.T)+.24;else{p.vy-=12*dt;p.y+=p.vy*dt}}
}
