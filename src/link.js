/* ---------- challenge links: a whole race packed into a few hundred letters ---------- */
// The link holds everything, so no server is needed. It sits after the # in the address, which browsers never send anywhere.
// Format: rider, boat, mode, rivals, time and name, then x, z, angle and distance every STEP samples of the ghost.
// Each value is stored as the difference from a straight-line guess, in as few bits as possible (Rice coding).
const FORMAT=1,STEP=4,HZ=10,W=4,UNIT=[20,20,6,100],LONG=12,ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';   // UNIT: rounding, in hundredths
export const TRACK=2;                                             // raise it when a track changes: old ghosts, links and leaderboards no longer fit
export const MAXTIME=600,MAXNAME=10;
export const cleanName=s=>[...String(s).normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu,'').replace(/\s+/g,' ').trim()].slice(0,MAXNAME).join('').trim();

const sum=(bits,n,map)=>{let h=7;for(const c of map)h=(h*31+c.charCodeAt())%4093;for(let i=0;i<n;i++)h=(h*31+bits[i]+1)%4093;return h};
const zig=v=>v<0?-2*v-1:2*v,zag=u=>u&1?-(u+1)/2:u/2;
function rows(d){                                                   // every STEP-th sample and always the last one, as whole numbers
  const n=d.length/W,ids=[];for(let i=0;i<n-1;i+=STEP)ids.push(i);ids.push(n-1);let turn=0,was=d[2];
  const a=Array.from({length:n},(_,i)=>{const v=d[i*W+2];let k=v-was;k-=Math.round(k/628.3185)*628.3185;was=v;return turn=i?turn+k:v});   // angles without jumps at half a turn
  return ids.map(i=>[d[i*W],d[i*W+1],a[i],d[i*W+3]].map((v,c)=>Math.round(v/UNIT[c])))}

export function pack({time,d,kind,rivals,rider,hull,track,name,map}){
  const bits=[],put=(v,n)=>{for(let i=n;i--;)bits.push(Math.floor(v/2**i)&1)},R=rows(d),text=new TextEncoder().encode(cleanName(name||''));
  put(FORMAT,4);put(track,6);put(kind==='trial'?1:0,1);put(['easy','normal','hard'].indexOf(rivals),2);put(rider,5);put(hull,5);put(Math.round(time*1000),20);put(text.length,6);for(const b of text)put(b,8);
  put(R.length,11);
  for(let c=0;c<W;c++){put(R[0][c]+2**17,18);const e=R.slice(1).map((r,i)=>zig(r[c]-(i?2*R[i][c]-R[i-1][c]:R[0][c])));
    const cost=k=>e.reduce((s,u)=>s+((u>>k)<LONG?(u>>k)+1+k:LONG+20),0);let k=0;for(let j=1;j<8;j++)if(cost(j)<cost(k))k=j;put(k,3);
    for(const u of e){const q=u>>k;if(q<LONG){for(let i=0;i<q;i++)bits.push(1);bits.push(0);put(u&(1<<k)-1,k)}else{for(let i=0;i<LONG;i++)bits.push(1);put(u,20)}}}
  put(sum(bits,bits.length,map),12);while(bits.length%6)bits.push(0);
  let s='';for(let i=0;i<bits.length;i+=6)s+=ABC[bits.slice(i,i+6).reduce((a,b)=>a*2+b,0)];return s+'z'}   // chat apps may drop a - or _ at the end of a link, so it ends in a letter

export function unpack(s,map){                                      // throws when the link is damaged
  if(!/^[\w-]{20,6000}z$/.test(s))throw Error('not a challenge');
  const bits=[];for(const c of s.slice(0,-1)){const v=ABC.indexOf(c);for(let i=6;i--;)bits.push(v>>i&1)}
  let p=0;const get=n=>{if(p+n>bits.length)throw Error('cut off');let v=0;while(n--)v=v*2+bits[p++];return v};
  if(get(4)!==FORMAT)throw Error('other format');
  const track=get(6),kind=get(1)?'trial':'race',rivals=['easy','normal','hard'][get(2)],rider=get(5),hull=get(5),time=get(20)/1000,name=cleanName(new TextDecoder().decode(Uint8Array.from({length:get(6)},()=>get(8)))),n=get(11);
  if(!rivals||!(time>5&&time<=MAXTIME)||n<4||Math.abs((n-2)*STEP/HZ-time)>1)throw Error('odd numbers');
  const R=Array.from({length:n},()=>[]);
  for(let c=0;c<W;c++){R[0][c]=get(18)-2**17;const k=get(3);for(let i=1;i<n;i++){let q=0;while(q<LONG&&get(1))q++;R[i][c]=zag(q<LONG?q*2**k+get(k):get(20))+(i>1?2*R[i-1][c]-R[i-2][c]:R[0][c])}}
  const end=p;if(get(12)!==sum(bits,end,map))throw Error('changed');
  // back to ten samples a second, along a smooth curve
  const T=i=>i===n-1?time:i*STEP/HZ,d=[],slope=(i,c)=>{const a=Math.max(0,i-1),b=Math.min(n-1,i+1);return(R[b][c]-R[a][c])/(T(b)-T(a)||1)};let j=0;
  const at=t=>{while(j<n-2&&t>T(j+1))j++;const h=T(j+1)-T(j)||1,u=Math.min(1,(t-T(j))/h);for(let c=0;c<W;c++){const a=R[j][c],b=R[j+1][c];
    d.push(Math.round(UNIT[c]*(c===3?a+(b-a)*u:(2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*h*slope(j,c)+(3*u*u-2*u**3)*b+(u**3-u*u)*h*slope(j+1,c))))}};
  for(let i=0;i/HZ<time-1e-6;i++)at(i/HZ);at(time);
  return{track,kind,rivals,rider,hull,time,name,d}}
