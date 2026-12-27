import {state} from './state.js';
import {AC,bus} from './sound.js';

/* ---------- music: five loops made in code, more of them play as the water rises ---------- */
// Fiesta gongs over a budots beat, eight bars. Each loop is rendered once while the page loads,
// so a race only plays five buffers and phones do not have to build notes while racing.
const BPM=138,STEP=60/BPM/4,BARS=8,RATE=32000,LEN=Math.round(BARS*16*STEP*RATE);
const ROOT=[45,41,48,43,45,41,48,43],CHORD=[[69,72,76],[65,69,72],[67,72,76],[67,71,74]];   // Am F C G
const TUNE=[[0,76,3,74,6,72,8,69,11,72,14,74],[0,72,3,69,6,69,8,72,11,74,14,76],[0,79,3,76,6,74,8,72,11,74,14,76],[0,74,3,71,6,74,8,79,12,76,14,74],
  [0,76,3,81,6,79,8,76,11,74,14,72],[0,69,3,72,6,77,8,76,11,72,14,69],[0,67,3,72,6,76,8,79,11,76,14,72],[0,71,2,74,4,79,8,83,10,79,12,74,14,71]];   // step, note, step, note
const TIW=[[2,1],[4,1],[7,2],[10,0],[12,2]];                       // step, which chord note
const hz=n=>440*2**((n-69)/12);

const LOOPS=[
  p=>{for(let s=0;s<128;s++){                                    // beat
    if(s%4===0)p.osc(s,'sine',150,45,.28,.8);
    if(s%4===2)p.noise(s,'highpass',7000,.09,.22);p.noise(s,'highpass',9000,.03,s%2?.05:.09)}},
  p=>{for(let s=0;s<128;s++){const f=hz(ROOT[s>>4]);             // bass, bouncing between the kicks
    if(s%4===2)p.osc(s,'sawtooth',f,f,.2,.42,700);if(s%4===3)p.osc(s,'sawtooth',f*2,f*2,.1,.22,900)}},
  p=>TUNE.forEach((bar,b)=>{for(let i=0;i<bar.length;i+=2){const s=b*16+bar[i],f=hz(bar[i+1]);   // gongs, like a kulintang
    p.osc(s,'triangle',f,f,.45,.34);p.osc(s,'sine',f*2.76,f*2.76,.12,.1);p.osc(s,'sine',f/2,f/2,.3,.12)}}),
  p=>{for(let b=0;b<BARS;b++){for(const s of[4,12])p.noise(b*16+s,'bandpass',1500,.16,.8);       // claps and the tiw-tiw whistle
    for(const[s,c]of TIW){const f=hz(CHORD[b%4][c]+12);p.osc(b*16+s,'sine',f*2.2,f,.13,.24)}}
    for(let s=120;s<128;s++)p.noise(s,'bandpass',2200,.07,.2+(s-120)*.05)},
  p=>{for(let s=0;s<128;s++){const c=CHORD[(s>>4)%4],f=hz(c[s%3]+(s%6>2?12:0));p.osc(s,'square',f,f,.09,.13,2600)}}];   // fast notes for the last lap

async function render(play){
  const C=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,LEN+RATE,RATE),nb=C.createBuffer(1,RATE,RATE),nd=nb.getChannelData(0);for(let i=0;i<RATE;i++)nd[i]=Math.random()*2-1;
  const note=(src,s,d,v,type,cut)=>{const t=s*STEP,g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);g.gain.linearRampToValueAtTime(0,t+d+.005);
    let n=src;if(cut){const b=C.createBiquadFilter();b.type=type;b.frequency.value=cut;n=src.connect(b)}n.connect(g).connect(C.destination);return t};
  play({osc(s,type,f,to,d,v,cut){const o=C.createOscillator();o.type=type;const t=note(o,s,d,v,'lowpass',cut);o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+Math.min(d,.09));o.start(t);o.stop(t+d+.01)},
    noise(s,type,cut,d,v){const o=C.createBufferSource();o.buffer=nb;const t=note(o,s,d,v,type,cut);o.start(t,(s*.037)%.7);o.stop(t+d+.01)}});
  const all=(await C.startRendering()).getChannelData(0),out=all.slice(0,LEN);
  for(let i=LEN;i<all.length;i++)out[i-LEN]+=all[i];             // notes that ring past the end carry on at the start
  return out}
export let loops=null;                                           // filled in when ready; without it the game just has no music
export const ready=(async()=>{const a=[];for(const l of LOOPS)a.push(await render(l));loops=a})().catch(()=>{});

//           beat bass gongs party fast
const MIX={1:[1,  1,   .9,   0,    0],
           2:[1,  1,   .9,   1,    0],
           3:[1,  1,   .9,   1,    1],
        done:[0,  .6,  .9,   0,    0]};
let playing=null,want='';
function stop(){if(!playing)return;const t=AC.currentTime;playing.out.gain.setTargetAtTime(0,t,.08);playing.src.forEach(s=>s.stop(t+.6));playing=null;want=''}
function start(){const out=AC.createGain();out.gain.value=VOL;out.connect(bus);const t=AC.currentTime+.03;
  const g=[],src=loops.map(d=>{const b=AC.createBuffer(1,LEN,RATE);b.copyToChannel(d,0);const s=AC.createBufferSource(),v=AC.createGain();s.buffer=b;s.loop=true;v.gain.value=0;s.connect(v).connect(out);s.start(t);g.push(v.gain);return s});
  playing={out,src,g}}
const VOL=.42;
export function music(){                                         // once a frame: pick what should be heard, change only when it differs
  if(!AC||!loops)return;
  if(state.mode==='count'||state.mode==='menu'){stop();return}   // quiet for the countdown, then in on "Go!"
  const fresh=!playing;if(fresh)start();
  const k=state.mode==='done'?'done':Math.min(state.b.lap,3),duck=state.mode==='race'&&!!state.surge&&state.surge.run<35,now=k+'|'+duck;
  if(now===want)return;want=now;const t=AC.currentTime;
  playing.g.forEach((g,i)=>g.setTargetAtTime(MIX[k][i],t,fresh?.005:.35));
  playing.out.gain.setTargetAtTime(duck?VOL*.45:VOL,t,.2);       // step back so the siren is heard
  playing.src.forEach(s=>s.playbackRate.setTargetAtTime(k===3?2**(1/12):1,t,.4))}   // last lap: one key higher and faster
