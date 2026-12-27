/* ---------- helpers ---------- */
let seed=7;export const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
export const pick=a=>a[Math.floor(rnd()*a.length)],rr=(a,b)=>a+(b-a)*rnd();
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const fmt=s=>Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0');
