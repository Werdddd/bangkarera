import * as THREE from 'three';
import {POWER} from './config.js';
import {clamp,lerp} from './utils.js';
import {state,rivals} from './state.js';
import {hug} from './track.js';
import {scene} from './scene.js';
import {plain} from './mesher.js';
import {lilies,drums} from './floaters.js';
import {taboGeo,throws,slickGeo,slicks,boxes,LABEL} from './powerups.js';
import {burst,puff} from './particles.js';
import {tone} from './sound.js';
import {pop,showItem,gain} from './messages.js';
import {place} from './standings.js';

/* ---------- using power-ups and what they do ---------- */
function deal(o){                                         // leaders get defence, chasers get attack
  const first=o===state.b?place()===1:o.prog>state.b.prog&&rivals().every(v=>v===o||v.prog<o.prog),x=Math.random();
  return first?(x<.5?'bangus':x<.85?'walis':'tabo'):(x<.5?'tabo':x<.75?'bangus':'walis')}
function aim(o){let best=null,d0=1e9;for(const q of[state.b,...rivals()]){if(q===o||q.fin)continue;const d=q.prog-o.prog,far=Math.hypot(q.x-o.x,q.z-o.z);
    const k=d>0&&far<POWER.aimAhead?far:d<=0&&far<POWER.aimBehind?far+200:1e9;if(k<d0){d0=k;best=q}}return best}
export function useItem(o){const k=o.item;if(!k||state.mode!=='race'||o.spin>0)return false;
  const fx=-Math.sin(o.a),fz=-Math.cos(o.a),me=o===state.b;
  if(k==='tabo'){const q=aim(o);if(!q){if(me)pop('Walang tatamaan!');return false}
    if(q===state.b&&!me){if(state.T-state.lastSplash<POWER.restBetweenHits)return false;state.lastSplash=state.T}
    const m=new THREE.Mesh(taboGeo,plain);scene.add(m);throws.push({o:m,from:o,to:q,x:o.x,z:o.z,t:0,d:clamp(Math.hypot(q.x-o.x,q.z-o.z)/48,.35,1)});tone(300,700,.2,'triangle',me?.25:.1)}
  if(k==='bangus'){(me?[[4,0],[6.6,1.5],[6.6,-1.5]]:[[4,-1.3],[5.5,1.3]]).forEach(([l,c])=>{let x=o.x-fx*l-fz*c,z=o.z-fz*l+fx*c;const h=hug(x,z);if(h.slack<.8){const e=h.d||1;x=h.x+(x-h.x)/e*(h.hw-.8);z=h.z+(z-h.z)/e*(h.hw-.8)}
      const m=new THREE.Mesh(slickGeo,plain);scene.add(m);slicks.push({o:m,x,z,owner:o,life:POWER.slickLife,age:0,r:Math.random()*6})});burst(o.x-fx*4,o.z-fz*4,8);if(me)tone(520,180,.25,'triangle',.25)}
  if(k==='walis'){o.sweep=POWER.sweep;o.blind=0;if(me){pop('Walis!');tone(240,760,.3,'triangle',.25)}}
  o.item=null;if(me)showItem();return true}
export function powers(dt){
  const all=[state.b,...rivals()],racing=state.mode==='race';
  for(const q of boxes){if(q.off>0){q.off-=dt;continue}if(!racing||!state.boxes)continue;
    for(const o of all)if(!o.item&&!o.fin&&(q.x-o.x)**2+(q.z-o.z)**2<6.5){q.off=POWER.boxBack;o.item=deal(o);o.useT=1.2+Math.random()*2.5;burst(q.x,q.z,8);if(o===state.b){showItem();pop(LABEL[o.item]+'!');tone(600,1200,.2)}break}}
  for(const q of lilies)if(q.off>0)q.off-=dt;
  for(const o of all){
    o.blind=Math.max(0,o.blind-dt);o.safe=Math.max(0,o.safe-dt);o.spin=Math.max(0,o.spin-dt);
    if(o.sweep>0){o.sweep-=dt;const x=o.x-Math.sin(o.a)*3,z=o.z-Math.cos(o.a)*3;
      if(Math.random()<.5)puff(x,state.level+.3,z,(Math.random()-.5)*9,2+Math.random()*2,(Math.random()-.5)*9,.35,.5,0);
      for(const d of drums){const dx=d.x-x,dz=d.z-z,l=Math.hypot(dx,dz);if(l<4&&l>.01){d.vx+=dx/l*60*dt+o.vx*2*dt;d.vz+=dz/l*60*dt+o.vz*2*dt}}
      for(const q of lilies)if(!(q.off>0)&&(q.x-x)**2+(q.z-z)**2<16){q.off=12;burst(q.x,q.z,10);if(o===state.b){pop('Linis!');tone(500,800,.12)}}
      for(const q of slicks)if((q.x-x)**2+(q.z-z)**2<16)q.life=0}
    if(o!==state.b&&o.item&&racing&&!o.fin){o.useT-=dt;if(o.useT<=0){const near=all.some(q=>q!==o&&q.prog<o.prog&&o.prog-q.prog<28);
      if(o.item!=='bangus'||near||o.useT<-5)if(!useItem(o))o.useT=1}}}
  for(let i=slicks.length;i--;){const q=slicks[i];q.life-=dt;q.age+=dt;
    if(q.life>0)for(const o of all)if((o!==q.owner||q.age>1.5)&&o.safe<=0&&o.sweep<=0&&(q.x-o.x)**2+(q.z-o.z)**2<4.6){
      q.life=0;o.spin=POWER.spin;o.safe=4.5;o.vx*=.6;o.vz*=.6;burst(o.x,o.z,14);
      if(racing){if(o===state.b){pop('Nadulas!');state.shake=.7;state.drift=0;state.hitAt=state.T;tone(700,160,.5,'sawtooth',.14)}else if(q.owner===state.b){pop('Nadulas si '+o.name+'!');gain(.12);tone(500,1000,.2)}}break}
    if(q.life<=0){scene.remove(q.o);slicks.splice(i,1)}}
  for(let i=throws.length;i--;){const q=throws[i];q.t+=dt/q.d;const k=Math.min(1,q.t);q.x=lerp(q.from.x,q.to.x,k);q.z=lerp(q.from.z,q.to.z,k);q.y=state.level+1.6+Math.sin(k*Math.PI)*3.2;
    puff(q.x,q.y,q.z,(Math.random()-.5)*2,0,(Math.random()-.5)*2,.4,.45,0);
    if(k>=1){scene.remove(q.o);throws.splice(i,1);const o=q.to;for(let j=0;j<22;j++){const a=Math.random()*6.28,v=Math.random()*5;puff(o.x,state.level+1.6,o.z,o.vx+Math.cos(a)*v,1+Math.random()*5,o.vz+Math.sin(a)*v,.55,.7,0)}
      if(o.sweep>0){if(racing&&(o===state.b||q.from===state.b))pop(o===state.b?'Nasalag!':'Nasalag ni '+o.name+'!');continue}
      o.blind=POWER.blind;if(racing){if(o===state.b){pop('Basa ka ni '+q.from.name+'!');tone(260,90,.35,'sawtooth',.14)}else if(q.from===state.b){pop('Basa si '+o.name+'!');gain(.12);tone(500,1000,.2)}}}}
}
