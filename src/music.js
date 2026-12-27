import {state} from './state.js';
import {AC,band} from './sound.js';

/* ---------- music: two short clips from a Navotas song, plus claps and a whistle made in code ---------- */
// The menus play the beat softly. Lap 1 plays the beat, lap 2 adds the claps, lap 3 brings in the chorus.
// The song is exactly 150 BPM, so one bar is 1.6 s and one step is 0.1 s.
const BAR=1.6,STEP=.1,RATE=32000,PAD=.25;
const CLIPS={beat:{url:new URL('./audio/beat.m4a',import.meta.url),len:BAR*6},chorus:{url:new URL('./audio/chorus.m4a',import.meta.url),len:BAR*15}};
// Each file has PAD seconds of the loop's end before it and of its start after it. That keeps the loop
// seamless even though browsers disagree on how much silence AAC adds at the front.
const LEAD=BAR-.4;                                               // the chorus clip starts one beat before a bar
const VOL=.42;
const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;

async function load({url}){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);return new Offline(2,1,44100).decodeAudioData(await r.arrayBuffer())}
async function claps(){                                          // eight bars: claps, a tiw-tiw whistle on A and E, a roll at the end
  const L=Math.round(BAR*8*RATE),C=new Offline(1,L,RATE),nb=C.createBuffer(1,RATE,RATE),nd=nb.getChannelData(0);for(let i=0;i<RATE;i++)nd[i]=Math.random()*2-1;
  const env=(t,d,v)=>{const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);g.gain.linearRampToValueAtTime(0,t+d+.004);g.connect(C.destination);return g};
  const clap=(s,cut,d,v)=>{const t=s*STEP,o=C.createBufferSource(),b=C.createBiquadFilter();o.buffer=nb;b.type='bandpass';b.frequency.value=cut;o.connect(b).connect(env(t,d,v));o.start(t,(s*.037)%.7);o.stop(t+d+.01)};
  const tiw=(s,f)=>{const t=s*STEP,o=C.createOscillator();o.frequency.setValueAtTime(f*2.2,t);o.frequency.exponentialRampToValueAtTime(f,t+.08);o.connect(env(t,.13,.2));o.start(t);o.stop(t+.14)};
  for(let b=0;b<8;b++){clap(b*16+4,1500,.16,.7);clap(b*16+12,1500,.16,.7);if(b%2)for(const[s,f]of[[2,880],[4,880],[7,1318.5],[10,659.3],[12,1318.5]])tiw(b*16+s,f)}
  for(let s=120;s<127;s++)clap(s,2200,.07,.15+(s-120)*.05);
  return C.startRendering()}
let bufs=null;                                                   // filled in when ready; without it the game just has no music
export const ready=Promise.all([load(CLIPS.beat),claps(),load(CLIPS.chorus)]).then(([beat,party,chorus])=>{bufs={beat,party,chorus}}).catch(e=>console.warn('No music:',e));

let playing=null,want='';
function loop(name,at,vol){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=bufs[name];s.loop=true;const c=CLIPS[name],from=c?PAD:0;s.loopStart=from;s.loopEnd=c?from+c.len:s.buffer.duration;
  g.gain.value=vol;s.connect(g).connect(playing.out);s.start(at,from);playing[name]=g.gain;playing.src.push(s)}
function stop(){if(!playing)return;const t=AC.currentTime;playing.out.gain.setTargetAtTime(0,t,.08);playing.src.forEach(s=>s.stop(t+.6));playing=null;want=''}
function start(){const out=AC.createGain();out.gain.value=VOL;out.connect(band);playing={out,src:[],t0:AC.currentTime+.03};loop('beat',playing.t0,1);loop('party',playing.t0,0)}
export function music(){                                         // once a frame: pick what should be heard, change only when it differs
  if(!AC||!bufs)return;
  if(state.mode==='count'||state.mode==='intro'){stop();return}   // quiet for the countdown, then in on "Go!"
  if(!playing)start();
  const done=state.mode==='done',menu=state.mode==='menu'||state.mode==='garage',won=done&&state.won,lap=Math.min(state.b.lap,3),part=menu?'menu':done?(won?'chorus':'end'):lap===3?'chorus':lap===2?'party':'beat';
  const duck=state.paused||menu||(!done&&!!state.surge&&state.surge.run<35),now=part+'|'+duck;
  if(now===want)return;want=now;let t=AC.currentTime;
  playing.out.gain.setTargetAtTime(duck?VOL*.45:VOL,t,.2);       // step back so the siren is heard
  if(part==='chorus'){if(!playing.chorus){                       // wait for the right beat, then swap the beat for the chorus
      const at=playing.t0+LEAD,n=Math.max(0,Math.ceil((t+.05-at)/BAR));t=at+n*BAR;loop('chorus',t,1);playing.beat.setTargetAtTime(0,t,.03);playing.party.setTargetAtTime(0,t,.03)}
    return}
  playing.chorus?.setTargetAtTime(0,t,.3);playing.beat.setTargetAtTime(part==='end'||part==='menu'?.6:1,t,.35);playing.party.setTargetAtTime(part==='party'?1:0,t,.2)}
