/* ---------- settings and choices that are remembered in this browser ---------- */
const KEY='bangka-settings';
export const SET={music:1,effects:1,muted:false,rivals:'normal',quality:'auto',shake:true,flash:true,kind:'race',raced:false,taught:false};   // kind: the last mode played
try{const s=JSON.parse(localStorage.getItem(KEY));for(const k in SET)if(typeof s?.[k]===typeof SET[k])SET[k]=s[k]}catch(e){}
// How good the rivals are. speed: their engine. chase: help when they are behind you. wait: how much they slow down when ahead
export const PACE={easy:{speed:.94,chase:.4,wait:1.1},normal:{speed:1,chase:1,wait:1},hard:{speed:1.05,chase:1.1,wait:.4}};
if(!PACE[SET.rivals])SET.rivals='normal';
export function save(change){Object.assign(SET,change);try{localStorage.setItem(KEY,JSON.stringify(SET))}catch(e){}}

/* ---------- modes ---------- */
// solo: no rivals. laps: false means it never ends. boxes: power-ups on the water. ghost: your best run races along
export const MODES=[
  {id:'race',name:'Race',tag:'Karera',note:'Three laps against Totoy, Bangga and Tsamba, with power-ups.',solo:false,laps:true,boxes:true,ghost:true},
  {id:'trial',name:'Time Trial',tag:'Habulan',note:'Three laps alone against the clock and your ghost. Get on the leaderboard!',solo:true,laps:true,boxes:false,ghost:true},
  {id:'practice',name:'Practice',tag:'Ensayo',note:'No clock and no rivals. A coach shows you each move.',solo:true,laps:false,boxes:true,ghost:false}];
export const modeOf=id=>MODES.find(m=>m.id===id)||MODES[0];
SET.kind=modeOf(SET.kind).id;
