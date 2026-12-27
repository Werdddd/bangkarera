import {state} from './state.js';

/* ---------- sound ---------- */
export let AC=null,eng,engG,windG,windF,master;
export function audio(){if(AC){AC.resume();return}
  try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=state.muted?0:.5;master.connect(AC.destination);
    eng=AC.createOscillator();eng.type='sawtooth';const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=420;engG=AC.createGain();engG.gain.value=0;eng.connect(fl).connect(engG).connect(master);eng.start();
    const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;windF=AC.createBiquadFilter();windF.type='bandpass';windF.Q.value=.6;windF.frequency.value=600;windG=AC.createGain();windG.gain.value=0;ns.connect(windF).connect(windG).connect(master);ns.start()}catch(e){AC=null}}
export function tone(fr,to,d,type='triangle',v=.25){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start();o.stop(t+d)}

export function siren(){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';for(let i=0;i<3;i++){o.frequency.setValueAtTime(420,t+i*.9);o.frequency.linearRampToValueAtTime(840,t+i*.9+.5);o.frequency.linearRampToValueAtTime(420,t+i*.9+.89)}
  g.gain.setValueAtTime(.2,t);g.gain.setValueAtTime(.2,t+2.3);g.gain.linearRampToValueAtTime(0,t+2.7);o.connect(g).connect(master);o.start();o.stop(t+2.8)}
