import * as THREE from 'three';
import {POWER} from './config.js';
import {clamp,lerp} from './utils.js';
import {state,rivals} from './state.js';
import {hug} from './track.js';
import {scene} from './scene.js';
import {plain} from './mesher.js';
import {lilies,drums} from './floaters.js';
import {taboGeo,tsinelasGeo,throws,slickGeo,slicks,boxes} from './powerups.js';
import {burst,puff} from './particles.js';
import {tone} from './sound.js';
import {pop,showItem,gain} from './messages.js';
import {place} from './standings.js';

/* ---------- using power-ups and what they do ---------- */
// Chances for each power-up: when leading, in the middle, and last. Leaders get defence, chasers get attack.
const ODDS={tabo:[1,3,2],bangus:[4,2,1],walis:[3,2,1],tsinelas:[0,3,4],sili:[1,3,4],payong:[4,2,1],videoke:[2,3,2],brownout:[0,1,3]};
const ALONE=['bangus','walis','sili','payong','videoke'];           // these also work with nobody else around
function deal(o){
  const all=[state.b,...rivals()],ahead=all.filter(q=>q!==o&&q.prog>o.prog).length,at=ahead===0?0:ahead===all.length-1?2:1;
  const list=(state.solo?ALONE:Object.keys(ODDS)).filter(k=>k!==o.last).map(k=>[k,state.solo?1:ODDS[k][at]]);   // never the same twice in a row
  let x=Math.random()*list.reduce((s,v)=>s+v[1],0);for(const[k,w]of list)if((x-=w)<0)return k;return'sili'}
// Rivals may not hit you again right away
const rested=()=>state.T-state.lastSplash>=POWER.restBetweenHits;
function blocked(o,from){                                           // the umbrella takes the hit
  if(o.shield<=0)return false;o.shield=0;o.safe=1;burst(o.x,o.z,12);
  if(state.mode==='race'&&(o===state.b||from===state.b)){pop(o===state.b?'Nasalag ng payong!':'Nasalag ni '+o.name+'!');tone(900,1500,.18,'triangle',.22)}return true}
function spin(o){o.spin=POWER.spin;o.safe=4.5;o.vx*=.6;o.vz*=.6;burst(o.x,o.z,14);if(o===state.b){state.shake=.7;state.drift=0;state.hitAt=state.T;tone(700,160,.5,'sawtooth',.14)}}
function aim(o){let best=null,d0=1e9;for(const q of[state.b,...rivals()]){if(q===o||q.fin)continue;const d=q.prog-o.prog,far=Math.hypot(q.x-o.x,q.z-o.z);
    const k=d>0&&far<POWER.aimAhead?far:d<=0&&far<POWER.aimBehind?far+200:1e9;if(k<d0){d0=k;best=q}}return best}
export function useItem(o){
  if(o.reel>0){if(o===state.b)o.reel=Math.min(o.reel,.25);return false}   // press while it spins to stop it sooner
  const k=o.item;if(!k||state.mode!=='race'||o.spin>0)return false;
  const fx=-Math.sin(o.a),fz=-Math.cos(o.a),me=o===state.b;
  if(k==='tabo'||k==='tsinelas'){const q=aim(o);if(!q){if(me)pop('Walang tatamaan!');return false}
    if(q===state.b&&!me){if(!rested())return false;state.lastSplash=state.T;if(k==='tsinelas'){pop('May tsinelas!');tone(1200,500,.5,'square',.1)}}
    const m=new THREE.Mesh(k==='tabo'?taboGeo:tsinelasGeo,plain);scene.add(m);throws.push({o:m,k,from:o,to:q,x:o.x,z:o.z,t:0,d:clamp(Math.hypot(q.x-o.x,q.z-o.z)/(k==='tabo'?48:40),.35,1.3)});tone(300,700,.2,'triangle',me?.25:.1)}
  if(k==='bangus'){(me?[[4,0],[6.6,1.5],[6.6,-1.5]]:[[4,-1.3],[5.5,1.3]]).forEach(([l,c])=>{let x=o.x-fx*l-fz*c,z=o.z-fz*l+fx*c;const h=hug(x,z);if(h.slack<.8){const e=h.d||1;x=h.x+(x-h.x)/e*(h.hw-.8);z=h.z+(z-h.z)/e*(h.hw-.8)}
      const m=new THREE.Mesh(slickGeo,plain);scene.add(m);slicks.push({o:m,x,z,owner:o,life:POWER.slickLife,age:0,r:Math.random()*6})});burst(o.x-fx*4,o.z-fz*4,8);if(me)tone(520,180,.25,'triangle',.25)}
  if(k==='walis'){o.sweep=POWER.sweep;o.blind=0;if(me){pop('Walis!');tone(240,760,.3,'triangle',.25)}}
  if(k==='sili'){o.turbo=POWER.turbo;if(me){pop('Ang anghang!');tone(220,1400,.6,'sawtooth',.16)}}
  if(k==='payong'){o.shield=POWER.shield;if(me){pop('Payong!');tone(420,840,.2,'triangle',.25)}}
  if(k==='videoke'){
    if(!me&&!state.solo&&Math.hypot(state.b.x-o.x,state.b.z-o.z)<POWER.loud){if(!rested())return false;state.lastSplash=state.T}
    o.loud=1.3;state.blast={x:o.x,z:o.z,t:0,from:o,hit:new Set([o])};if(me)pop('Birit!');if(me||Math.hypot(state.b.x-o.x,state.b.z-o.z)<40)[523,659,784,1047].forEach((f,i)=>{tone(f,f*1.02,.3,'sawtooth',.09,i*.09);tone(f*1.5,f*1.5,.3,'square',.04,i*.09)})}
  if(k==='brownout'){
    if(!me){if(!rested())return false;state.lastSplash=state.T}
    for(const q of[state.b,...rivals()])if(q!==o&&!q.fin&&!blocked(q,o))q.dim=POWER.dim;pop(me?'Brownout!':'Brownout ni '+o.name+'!');tone(420,40,1.1,'sawtooth',.16)}
  o.last=k;o.item=null;if(me)showItem();return true}
export function powers(dt){
  const all=[state.b,...rivals()],racing=state.mode==='race';
  for(const q of boxes){if(q.off>0){q.off-=dt;continue}if(!racing||!state.boxes)continue;
    for(const o of all)if(!o.item&&o.reel<=0&&!o.fin&&(q.x-o.x)**2+(q.z-o.z)**2<6.5){q.off=POWER.boxBack;o.next=deal(o);o.reel=POWER.reel;o.useT=1.2+Math.random()*2.5;burst(q.x,q.z,10);if(o===state.b){showItem();tone(600,1200,.2)}break}}
  for(const q of lilies)if(q.off>0)q.off-=dt;
  for(const o of all){
    o.blind=Math.max(0,o.blind-dt);o.safe=Math.max(0,o.safe-dt);o.spin=Math.max(0,o.spin-dt);o.turbo=Math.max(0,o.turbo-dt);o.dim=Math.max(0,o.dim-dt);o.shield=Math.max(0,o.shield-dt);o.loud=Math.max(0,o.loud-dt);
    if(o.reel>0&&(o.reel-=dt)<=0){o.reel=0;o.item=o.next;o.next=null;if(o===state.b)showItem()}
    if(o.turbo>0&&Math.random()<.8){const s=Math.random()<.5?-1:1,fx=-Math.sin(o.a),fz=-Math.cos(o.a);puff(o.x-fx*2.6-fz*s*.5,o.y+.5,o.z-fz*2.6+fx*s*.5,o.vx*.4-fx*5,1.5+Math.random()*2,o.vz*.4-fz*5,.35,.8,0,2)}
    if(o.sweep>0){o.sweep-=dt;const x=o.x-Math.sin(o.a)*3,z=o.z-Math.cos(o.a)*3;
      if(Math.random()<.5)puff(x,state.level+.3,z,(Math.random()-.5)*9,2+Math.random()*2,(Math.random()-.5)*9,.35,.5,0);
      for(const d of drums){const dx=d.x-x,dz=d.z-z,l=Math.hypot(dx,dz);if(l<4&&l>.01){d.vx+=dx/l*60*dt+o.vx*2*dt;d.vz+=dz/l*60*dt+o.vz*2*dt}}
      for(const q of lilies)if(!(q.off>0)&&(q.x-x)**2+(q.z-z)**2<16){q.off=12;burst(q.x,q.z,10);if(o===state.b){pop('Linis!');tone(500,800,.12)}}
      for(const q of slicks)if((q.x-x)**2+(q.z-z)**2<16)q.life=0}
    if(o!==state.b&&o.item&&racing&&!o.fin){o.useT-=dt;if(o.useT<=0){const near=all.some(q=>q!==o&&q.prog<o.prog&&o.prog-q.prog<28);
      const close=all.some(q=>q!==o&&Math.hypot(q.x-o.x,q.z-o.z)<POWER.loud*.8),wait=(o.item==='bangus'&&!near)||(o.item==='videoke'&&!close);
      if(!wait||o.useT<-5)if(!useItem(o))o.useT=1}}}
  loud(dt);
  for(let i=slicks.length;i--;){const q=slicks[i];q.life-=dt;q.age+=dt;
    if(q.life>0)for(const o of all)if((o!==q.owner||q.age>1.5)&&o.safe<=0&&o.sweep<=0&&(q.x-o.x)**2+(q.z-o.z)**2<4.6){
      q.life=0;if(blocked(o,q.owner))break;spin(o);
      if(racing){if(o===state.b)pop('Nadulas!');else if(q.owner===state.b){pop('Nadulas si '+o.name+'!');gain(.12);tone(500,1000,.2)}}break}
    if(q.life<=0){scene.remove(q.o);slicks.splice(i,1)}}
  for(let i=throws.length;i--;){const q=throws[i];q.t+=dt/q.d;const k=Math.min(1,q.t);q.x=lerp(q.from.x,q.to.x,k);q.z=lerp(q.from.z,q.to.z,k);q.y=state.level+1.6+Math.sin(k*Math.PI)*(q.k==='tabo'?3.2:.7);
    puff(q.x,q.y,q.z,(Math.random()-.5)*2,0,(Math.random()-.5)*2,.4,.45,0);
    if(k>=1){scene.remove(q.o);throws.splice(i,1);const o=q.to;
      if(q.k==='tsinelas'){if(o.sweep>0){if(racing&&(o===state.b||q.from===state.b))pop(o===state.b?'Nasalag!':'Nasalag ni '+o.name+'!')}else if(o.safe<=0&&!blocked(o,q.from)){spin(o);if(racing){if(o===state.b)pop('Tinsinelas ka ni '+q.from.name+'!');else if(q.from===state.b){pop('Sapul si '+o.name+'!');gain(.12);tone(500,1000,.2)}}}continue}
      for(let j=0;j<22;j++){const a=Math.random()*6.28,v=Math.random()*5;puff(o.x,state.level+1.6,o.z,o.vx+Math.cos(a)*v,1+Math.random()*5,o.vz+Math.sin(a)*v,.55,.7,0)}
      if(o.sweep>0){if(racing&&(o===state.b||q.from===state.b))pop(o===state.b?'Nasalag!':'Nasalag ni '+o.name+'!');continue}
      if(blocked(o,q.from))continue;
      o.blind=POWER.blind;if(racing){if(o===state.b){pop('Basa ka ni '+q.from.name+'!');tone(260,90,.35,'sawtooth',.14)}else if(q.from===state.b){pop('Basa si '+o.name+'!');gain(.12);tone(500,1000,.2)}}}}
}

/* the videoke's ring of sound travels with the singer's boat, grows and shoves every boat it reaches */
function loud(dt){const w=state.blast;if(!w)return;w.t+=dt;w.x=w.from.x;w.z=w.from.z;const r=w.t*30;
  for(const o of[state.b,...rivals()]){if(w.hit.has(o)||o.fin)continue;const dx=o.x-w.x,dz=o.z-w.z,l=Math.hypot(dx,dz)||1;if(l>r||l>POWER.loud)continue;
    w.hit.add(o);if(blocked(o,w.from))continue;o.vx=o.vx*.55+dx/l*POWER.shove;o.vz=o.vz*.55+dz/l*POWER.shove;burst(o.x,o.z,10);
    if(state.mode==='race'){if(o===state.b){pop('Ang ingay ni '+w.from.name+'!');state.shake=.8;state.drift=0;state.hitAt=state.T}else if(w.from===state.b){pop('Natulak si '+o.name+'!');gain(.08)}}}
  for(const d of drums){const dx=d.x-w.x,dz=d.z-w.z,l=Math.hypot(dx,dz)||1;if(l<r&&l>r-3&&l<POWER.loud){d.vx+=dx/l*3;d.vz+=dz/l*3}}
  for(const q of slicks)if(q.owner!==w.from&&Math.hypot(q.x-w.x,q.z-w.z)<Math.min(r,POWER.loud))q.life=0;
  if(r>POWER.loud+4)state.blast=null}
