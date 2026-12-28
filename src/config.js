/* ---------- tuning: change these to change how the game feels ---------- */
export const TUNE={thrust:20,drag:.8,grip:2.5,turn:1.95,turnSnap:6,boostThrust:1.6,boostUse:.32,laps:3,
  level:[1.0,2.2,3.4],riseSpeed:.28,halfWidth:7,boatRadius:1.25};
export const BRIDGE_CLOSES=2.7, ROOFS_OPEN=1.95, JEEP_CLEAR=2.85;

export const RIVALS=[ // pace: 1 = same engine as yours. help: how strongly each one keeps close to you. boat and rider: see hulls.js and riders.js
  {name:'Totoy',boat:'karera',rider:'bobet',hull:'#2f7fa8',trim:'#fff8ea',shirt:'#1c55c0',style:'clean',pace:1.04,help:.34,lane:-1.6,mass:1,cut:.35},
  {name:'Bangga',boat:'pangisda',rider:'kerwin',hull:'#2b3a3d',trim:'#e0523f',shirt:'#e0523f',style:'ram',pace:1.03,help:.36,lane:1.8,mass:1.7,cut:.35},
  {name:'Tsamba',boat:'klasiko',rider:'liza',hull:'#2f8f5b',trim:'#ffd23f',shirt:'#f29ab2',style:'gamble',pace:1.03,help:.32,lane:0,mass:1,cut:1}];
// the pumping station. drop: how far the water falls, in metres. time: seconds it runs, a little more than one lap, so it still helps when you come round again. before: the ring stands this far ahead of the outlet, lane: and this far to the other side
export const PUMP={drop:1.2,time:45,before:13,lane:3,ring:2.8,reach:24,push:15,shove:28};
export const FUN={driftMin:.5,driftBurst:.75,nearMiss:.2,skim:.09,surgeSpeed:31,surgePush:15,surgeHeight:1.7};

// seconds, metres and strength of the power-ups. reel: how long the box takes to choose. loud: reach of the videoke
export const POWER={blind:2.4,spin:.95,sweep:4.5,slickLife:16,boxBack:6,aimAhead:60,aimBehind:35,restBetweenHits:7,
  reel:1.9,turbo:2.3,shield:10,dim:2.4,dimPower:.5,loud:17,shove:13};
