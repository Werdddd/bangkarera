import {state} from './state.js';
import {clamp} from './utils.js';
import {SET} from './settings.js';

/* ---------- sound: everything is made in code, no audio files ---------- */
// effects -> bus, music -> band, then both -> limiter -> master (the sound button) -> speakers
export let AC=null,master,bus,band;
let eng,putt,engG,windG,windF,crowdG,pumpG,rainG,nb,cheers=0,boosting=false,lastSplash=0;
export function volumes(){if(!AC)return;master.gain.value=state.muted?0:.5;bus.gain.value=SET.effects;band.gain.value=SET.music}   // from the settings page
export function audio(){if(AC){if(AC.state!=='running')AC.resume();return}
  try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.connect(AC.destination);
    const lim=AC.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.15;bus=AC.createGain();band=AC.createGain();lim.connect(master);bus.connect(lim);band.connect(lim);volumes();
    const gain=(v,to)=>{const g=AC.createGain();g.gain.value=v;g.connect(to);return g},filter=(type,f,q,to)=>{const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
    nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;
    // motor: a buzz and some exhaust noise, both chopped by a slower wave so it goes putt-putt-putt
    engG=gain(0,bus);const chop=gain(.55,engG);eng=AC.createOscillator();eng.type='sawtooth';eng.connect(filter('lowpass',650,.7,chop));
    ns.connect(filter('bandpass',420,.8,gain(.5,chop)));putt=AC.createOscillator();putt.type='sawtooth';putt.connect(gain(-.45,chop.gain));eng.start();putt.start();
    windG=gain(0,bus);windF=filter('bandpass',600,.6,windG);ns.connect(windF);ns.start();
    crowdG=gain(0,bus);const cs=AC.createBufferSource();cs.buffer=voices();cs.loop=true;cs.connect(filter('bandpass',900,.5,crowdG));cs.start();
    pumpG=gain(0,bus);const pm=AC.createOscillator();pm.type='sawtooth';pm.frequency.value=47;pm.connect(filter('lowpass',240,.7,gain(.5,pumpG)));ns.connect(filter('lowpass',1100,.4,pumpG));pm.start();
    rainG=gain(0,bus);ns.connect(filter('highpass',2600,.3,rainG));ns.connect(filter('lowpass',420,.3,gain(.6,rainG)))}catch(e){AC=null}}
function voices(){                                               // a few seconds of people shouting: many wobbling voices, looped
  const R=16000,N=R*4,b=AC.createBuffer(1,N,R),d=b.getChannelData(0);
  for(let v=0;v<26;v++){let at=Math.random()*N|0,p=0;const base=170+Math.random()*260,len=(.35+Math.random()*.7)*R|0,times=2+(Math.random()*2|0);
    for(let k=0;k<times;k++){for(let i=0;i<len;i++){const t=i/len,f=base*(1+.35*Math.sin(t*Math.PI)+.02*Math.sin(i*.0025));p=(p+f/R)%1;d[(at+i)%N]+=(p*2-1)*Math.sin(t*Math.PI)*.09}at+=len+(Math.random()*.5*R|0)}}
  for(let i=0;i<N;i++)d[i]+=(Math.random()*2-1)*.05;return b}

export function tone(fr,to,d,type='triangle',v=.25,wait=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+wait;o.type=type;o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d)}
function hiss(fr,to,d,v,attack=.008){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=nb;b.type='bandpass';b.Q.value=.7;b.frequency.setValueAtTime(fr,t);b.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(bus);s.start(t,Math.random());s.stop(t+d)}
export function splash(x,z,n){                                   // called for every burst of spray, quieter when far away
  if(!AC||state.mode!=='race'||n<4||AC.currentTime-lastSplash<.07)return;
  const v=Math.min(1,n/14)*clamp(1-Math.hypot(x-state.b.x,z-state.b.z)/40,0,1)**2*.5;if(v<.02)return;
  lastSplash=AC.currentTime;hiss(1900,380,.25+n*.02,v)}
export function thunder(wait){if(!AC||state.paused)return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime+wait;s.buffer=nb;s.loop=true;s.playbackRate.value=.35;b.type='lowpass';b.frequency.setValueAtTime(700,t);b.frequency.exponentialRampToValueAtTime(70,t+2.6);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.7,t+.05);g.gain.exponentialRampToValueAtTime(.22,t+.5);g.gain.exponentialRampToValueAtTime(.4,t+.75);g.gain.exponentialRampToValueAtTime(.001,t+3);s.connect(b).connect(g).connect(bus);s.start(t);s.stop(t+3.1)}
export const cheer=(v=1)=>{cheers=Math.max(cheers,v)};           // the crowd gets loud, then settles
export const fanfare=win=>(win?[523,659,784,1047,784,1047]:[523,659,784]).forEach((f,i)=>tone(f,f,win&&i===5?.7:.28,'square',.13,i*.13));

export function siren(){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';for(let i=0;i<3;i++){o.frequency.setValueAtTime(420,t+i*.9);o.frequency.linearRampToValueAtTime(840,t+i*.9+.5);o.frequency.linearRampToValueAtTime(420,t+i*.9+.89)}
  g.gain.setValueAtTime(.2,t);g.gain.setValueAtTime(.2,t+2.3);g.gain.linearRampToValueAtTime(0,t+2.7);o.connect(g).connect(bus);o.start();o.stop(t+2.8)}

export function hum(dt,sp,rush,fans,pumps,rain){                      // once a frame. fans: how close the crowd is, pumps: how loud the station is, 0 to 1
  if(!AC)return;const t=AC.currentTime,on=!state.paused&&['race','count','intro'].includes(state.mode),b=state.b,f=52+Math.abs(b.nf||0)*2.6+(b.on?26:0);
  engG.gain.setTargetAtTime(on?.13:0,t,.1);eng.frequency.setTargetAtTime(f,t,.06);putt.frequency.setTargetAtTime(f/5,t,.06);
  rainG.gain.setTargetAtTime(on||state.mode==='done'?rain*.09:0,t,.4);pumpG.gain.setTargetAtTime(on||state.mode==='done'?pumps*.4:0,t,.15);
  windG.gain.setTargetAtTime(on?.02+rush*rush*.32:0,t,.12);windF.frequency.setTargetAtTime(450+sp*32,t,.12);
  cheers=Math.max(0,cheers-dt/2.5);crowdG.gain.setTargetAtTime(state.paused||state.mode==='menu'||state.mode==='garage'?0:(on?fans*.22:0)+cheers*.6,t,.15);
  if(b.on&&!boosting&&state.mode==='race')hiss(400,2600,.5,.3,.12);boosting=b.on}
