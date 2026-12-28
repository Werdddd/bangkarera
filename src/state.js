import {RIVALS} from './config.js';

/* ---------- shared state: everything that changes during a race and is used by more than one module ---------- */
// Modules cannot reassign each other's variables, so these live on one object.
export const state={
  b:undefined,level:undefined,time:undefined,laps:undefined, // your boat, water level, race clock, lap times: set by reset()
  mode:'menu',                                               // menu, garage (choosing a rider or boat), intro, count, race, done
  solo:false,paused:false,won:false,boxes:true,intro:0,                           // solo: no rivals on the water
  count:0,shake:0,wrong:0,T:0,surge:null,                    // T: seconds since load, drives the waves
  drift:0,skim:0,ride:0,rode:false,hitAt:-9,lastSplash:-9,blast:null,
  pump:0,pumped:0,flow:0,streamed:0,                         // pumping station: seconds left, last lap it was used, how hard the water runs, time you rode its stream
  bA:undefined,bB:undefined,                                 // is the bridge / rooftop shortcut open
  msgT:0,snap:true,muted:false,view:null,snapSky:true,stage:null,wet:0,pace:1};                             // snap: jump the camera instead of easing. view: close-up camera, see camera.js. stage: the podium is on. pace: speed of time
export const input={l:0,r:0,boost:0,back:0,up:0};
const NOBODY=[];export const rivals=()=>state.solo?NOBODY:RIVALS;   // the rivals who are really racing
