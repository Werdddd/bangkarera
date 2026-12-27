import {Mesher} from './mesher.js';
import {M} from './finish.js';
import {WHEEL,SEAT,SIZE,world} from './riders.js';
import {clamp,lerp} from './utils.js';

/* ---------- the boats you can choose. They only look different: every boat drives the same ---------- */
// The bow points to -z, the water is near y = -.1, the deck near y = .15, and every rider sits at SEAT in riders.js.
export const HULLS=[
  {id:'klasiko',name:'Klasiko',note:'Painted wooden bangka with bamboo outriggers',hull:'#c8321f',trim:'#f4c22b',title:'Reyna ng Navotas',sign:[-1.15,.33,.95,.12],make:klasiko},
  {id:'karera',name:'Pangkarera',note:'Long, slim racing bangka with a sharp bow',hull:'#14559c',trim:'#f3efe2',title:'Kidlat',sign:[-1.1,.27,.7,.13],make:karera},
  {id:'pangisda',name:'Pangisda',note:'Fishing boat with nets, buoys and night lamps',hull:'#1d7a5a',trim:'#f0ead6',title:'Biyaya ng Dagat',sign:[-1.1,.36,.95,.13],make:pangisda},
  {id:'rescue',name:'Rescue',note:'Inflatable rescue boat with an outboard motor',hull:'#e4571b',trim:'#2a2e33',title:'RESCUE',sign:[.24,.15,.52,.12],make:rescue},
  {id:'drum',name:'Balsang Drum',note:'Flood raft: blue drums under a bamboo deck',hull:'#1f62b0',trim:'#c9a55c',title:'',sign:[0,0,0,0],make:drum},
  {id:'styro',name:'Balsang Styro',note:'Styrofoam blocks, plywood and a lot of rope',hull:'#ece9df',trim:'#2f7fb5',title:'',sign:[0,0,0,0],make:styro}];

/* ---------- pieces ---------- */
const TAU=Math.PI*2;
function block(m,x,y,z,w,h,d,col,b=.02){                             // a box with worn edges, y is the bottom
  const X=w/2,Z=d/2,B=Math.min(b,X*.9,Z*.9,h*.45),ring=(i,t)=>{const a=X-(t?B:0),c=Z-(t?B:0),k=t?0:B;return[[-a+k,-c],[a-k,-c],[a,-c+k],[a,c-k],[a-k,c],[-a+k,c],[-a,c-k],[-a,-c+k]].map(p=>[x+p[0],y+i,z+p[1]])};
  const R=[ring(0,1),ring(B,0),ring(h-B,0),ring(h,1)];
  for(let k=0;k<3;k++)for(let i=0;i<8;i++)m.quad(R[k][i],R[k][(i+1)%8],R[k+1][(i+1)%8],R[k+1][i],col);
  for(const r of[R[0],R[3]])for(let i=1;i<7;i++)m.tri(r[0],r[i],r[i+1],col);return m}
function pipe(m,pts,r,col,n=8){for(let i=0;i<pts.length-1;i++)m.tube(pts[i],pts[i+1],r,r,col,n);return m}
const curve=(a,b,c,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return a.map((v,j)=>(1-t)*(1-t)*v+2*t*(1-t)*b[j]+t*t*c[j])});
function disc(m,p,axis,r,col,n=20){const P=i=>{const a=i/n*TAU,u=Math.cos(a)*r,v=Math.sin(a)*r;return axis==='z'?[p[0]+u,p[1]+v,p[2]]:axis==='x'?[p[0],p[1]+u,p[2]+v]:[p[0]+u,p[1],p[2]+v]};for(let i=0;i<n;i++)m.tri(p,P(i),P(i+1),col);return m}
const can=(m,a,b,r,col,axis,n=20)=>disc(disc(m.tube(a,b,r,r,col,n),a,axis,r,col,n),b,axis,r,col,n);
function bamboo(m,pts,r,r2=r,col='#b8924e'){m.mat(M.wood);let l=0;const L=pts.slice(1).reduce((s,p,i)=>s+Math.hypot(...p.map((v,j)=>v-pts[i][j])),0);
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=Math.hypot(...b.map((v,j)=>v-a[j])),ra=lerp(r,r2,l/L),rb=lerp(r,r2,(l+d)/L);m.tube(a,b,ra,rb,col,10);
    for(let k=Math.ceil(l/.34)*.34;k<l+d;k+=.34){const t=(k-l)/d,p=a.map((v,j)=>lerp(v,b[j],t)),u=b.map((v,j)=>(v-a[j])/d),q=lerp(ra,rb,t);m.tube(p.map((v,j)=>v-u[j]*.012),p.map((v,j)=>v+u[j]*.012),q*1.13,q*1.13,'#8a6a34',10)}l+=d}return m}
function lash(m,p,axis,r,col='#2b6fb0',n=5){m.mat(M.cloth);const u=axis==='z'?[0,0,1]:axis==='x'?[1,0,0]:[0,1,0];for(let i=0;i<n;i++){const k=(i-(n-1)/2)*.019,a=p.map((v,j)=>v+u[j]*(k-.0085)),b=p.map((v,j)=>v+u[j]*(k+.0085));m.tube(a,b,r,r*1.02,col,10)}return m}
function rope(m,pts,r,col){m.mat(M.cloth);for(let i=0;i<pts.length-1;i++)m.tube(pts[i],pts[i+1],r*(i%2?1.12:.92),r*(i%2?.92:1.12),col,6);return m}
function coil(m,x,y,z,R,col){for(let t=0;t<4;t++)rope(m,Array.from({length:25},(_,i)=>{const a=i/24*TAU,k=R-t*.012;return[x+Math.cos(a)*k,y+t*.024,z+Math.sin(a)*k]}),.014,col)}

// Wooden hull lofted along its length. w: half width, top: rail height, keel: bottom, all for t from 0 (bow) to 1 (stern).
function wood(m,{z0,z1,w,top,keel,bands,inner,rail,floor=.14,name=true,full=2.1}){
  const N=52,U=[0,.12,.26,.4],s=t=>[lerp(z0,z1,t),w(t),top(t),keel(t)];for(const b of bands)for(let k=1;k<=3;k++)U.push(lerp(b[0],b[1],k/3));U.splice(3,1);
  const us=[...new Set([0,.1,.2,...U,...bands.flatMap(b=>[b[0],b[1]]),1].map(v=>+v.toFixed(3)))].sort((a,b)=>a-b);
  const P=([z,x,l,k],u,side,i=0)=>[side*Math.max(.012,(x-i)*(1-Math.pow(1-u,full))),lerp(k,l,Math.pow(u,1.45))+(i?i*.9*(1-u):0),z];
  for(let i=0;i<N;i++){const a=s(i/N),b=s((i+1)/N);
    for(const d of[-1,1]){
      for(let j=0;j<us.length-1;j++){const u=us[j],v=us[j+1],q=bands.find(b=>u>=b[0]-1e-3&&v<=b[1]+1e-3);m.mat(name&&q[3]?M.named:M.paint).quad(P(a,u,d),P(b,u,d),P(b,v,d),P(a,v,d),q[2])}
      m.mat(M.wood);for(const[u,v]of[[.12,.3],[.3,.5],[.5,.75],[.75,.985]])m.quad(P(a,u,d,.035),P(b,u,d,.035),P(b,v,d,.035),P(a,v,d,.035),inner,u<.4?.55:.8);
      // rail: a rounded strip along the top edge
      const R=(q,k)=>{const c=P(q,1,d),e=k/8*TAU;return[c[0]-d*.012+Math.cos(e)*.034,c[1]+Math.sin(e)*.026,c[2]]};m.mat(M.paint);for(let k=0;k<8;k++)m.quad(R(a,k),R(b,k),R(b,k+1),R(a,k+1),rail)}}
  for(const t of[0,1]){const q=s(t);for(let j=0;j<us.length-1;j++)m.mat(M.paint).quad(P(q,us[j],-1),P(q,us[j],1),P(q,us[j+1],1),P(q,us[j+1],-1),t?bands.find(b=>us[j]>=b[0]-1e-3&&us[j+1]<=b[1]+1e-3)[2]:rail)}   // closed ends
  const at=t=>s(t),wide=(t,y)=>{const q=at(t),u=Math.pow(clamp((y-q[3])/(q[2]-q[3]),0,1),1/1.45);return Math.max(0,(q[1]-.04)*(1-Math.pow(1-u,full)))},T=z=>(z-z0)/(z1-z0);
  // ribs and floor boards
  for(let z=z0+.75;z<z1-.25;z+=.46){const t=T(z);for(const d of[-1,1]){const p=[.3,.45,.6,.75,.88,.97].map(u=>P(at(t),u,d,.05));pipe(m.mat(M.wood),p,.021,'#7c5230',6)}}
  for(let i=-2;i<=2;i++){const x=i*.15;let a=null,b=null;for(let t=.05;t<.97;t+=.01)if(wide(t,floor)>Math.abs(x)+.07){a??=t;b=t}if(a!=null)block(m.mat(M.wood),x,floor-.02,lerp(z0,z1,(a+b)/2),.137,.028,(z1-z0)*(b-a),i%2?'#8f6038':'#a06d42',.006)}
  return{wide,T,at}}
const bench=(m,h,z,y,col,d=.3)=>block(m.mat(M.paint),0,y-.045,z,2*h.wide(h.T(z),y)+.03,.045,d,col,.01);
function katig(m,{zs,y,out,r,float,len,col,tie}){                   // outriggers: arms that arch down to a bamboo float
  for(const z of zs)for(const s of[-1,1]){bamboo(m,curve([-s*.25,y+.02,z],[s*out*.62,y+.17,z],[s*out,.06,z],10),r,r*.72);lash(m,[s*out,.02,z],'z',float*1.35,tie);lash(m,[s*.55,y+.065,z],'x',r*1.3,tie,4)}
  for(const s of[-1,1]){bamboo(m,[...Array.from({length:7},(_,i)=>[s*out,-.03,2.45-i*(len-.75)/6]),...curve([s*out,-.03,2.45-len+.75],[s*out,-.03,2.45-len+.2],[s*out*.985,.17,2.45-len-.12],6).slice(1)],float,float*.55,'#c4a25c');
    disc(m,[s*out,-.03,2.45],'z',float,'#8a7442',12);m.mat(M.paint).tube([s*out*.985,.15,2.45-len-.1],[s*out*.98,.24,2.45-len-.3],float*.62,.012,col,10)}}
function engine(m,col,x=0,y=.62){                                   // small petrol engine with a long shaft
  const z=2.2;block(m.mat(M.wood),x,y-.13,z,.5,.07,.62,'#6f4a2b',.012);block(m.mat(M.metal),x,y-.06,z,.3,.07,.42,'#3b4044',.012);
  can(m.mat(M.metal),[x-.15,y+.13,z-.02],[x+.12,y+.13,z-.02],.125,'#8b9092','x');for(let i=0;i<7;i++)block(m,x-.02,y+.24+i*.027,z-.02,.23,.012,.25,'#a7abab',.003);block(m,x-.02,y+.22,z-.02,.16,.2,.17,'#6d7274',.01);
  can(m.mat(M.paint),[x+.12,y+.14,z-.02],[x+.2,y+.14,z-.02],.17,col,'x',26);can(m.mat(M.metal),[x+.2,y+.14,z-.02],[x+.225,y+.14,z-.02],.1,'#1f2427','x');for(let i=0;i<10;i++){const a=i/10*TAU;m.mat(M.rubber).tube([x+.202,y+.14+Math.cos(a)*.115,z-.02+Math.sin(a)*.115],[x+.202,y+.14+Math.cos(a)*.155,z-.02+Math.sin(a)*.155],.007,.007,'#15181a',5)}
  block(m.mat(M.paint),x-.03,y+.44,z-.02,.34,.15,.25,col,.045);can(m.mat(M.metal),[x-.03,y+.58,z-.02],[x-.03,y+.62,z-.02],.035,'#24282a','y',14);
  can(m.mat(M.metal),[x-.2,y+.3,z+.02],[x-.2,y+.3,z+.24],.062,'#6b5a4c','z',14);pipe(m,[[x-.1,y+.3,z-.02],[x-.2,y+.3,z+.02]],.024,'#5a4a3e');pipe(m,[[x-.2,y+.3,z+.24],[x-.22,y+.34,z+.34]],.018,'#4a3c32');
  block(m.mat(M.plastic),x+.05,y+.24,z+.17,.15,.16,.09,'#1e2326',.02);
  // shaft and propeller
  pipe(m.mat(M.metal),[[x,y+.13,z+.15],[x,y+.17,z+.86],[x,-.32,z+1.75]],.024,'#8d9295');block(m,x,y+.12,z+.8,.07,.09,.13,'#5a6064',.02);pipe(m,[[x,y+.06,z+.9],[x,-.16,z+1.5]],.013,'#4d5356');
  for(let i=0;i<3;i++){const a=i/3*TAU;block(m.mat(M.metal).at(x,-.32,z+1.75,0),Math.cos(a)*.08,Math.sin(a)*.08-.03,0,.1,.06,.02,'#b09a5a',.008);m.at(0,0,0,0)}
  helm(m)}
function helm(m,col='#6f4a2b'){                                     // the steering wheel on its post, right where riders hold it
  const {c,r,up,out}=WHEEL,P=(a,k,f=0)=>world(c.map((v,i)=>v+(i?0:Math.cos(a)*r*k)+up[i]*Math.sin(a)*r*k+out[i]*f)),N=28;
  m.mat(M.rubber);for(let i=0;i<N;i++)m.tube(P(i/N*TAU,1),P((i+1)/N*TAU,1),.0155,.0155,'#1b1d20',8);
  m.mat(M.metal);for(const a of[.33,Math.PI-.33,-Math.PI/2])m.tube(P(a,.97),P(a,.1,.012),.0085,.011,'#a9aeb0',7);can(m,P(0,0,-.006),P(0,0,.03),.03,'#c9a24a','z',14);
  const z=SEAT[2]+(c[2]-.2)*SIZE,hub=P(0,0,.03);pipe(m.mat(M.metal),[P(0,0,.02),[0,hub[1]-.05,z+.03],[0,.17,z]],.024,'#7d8488',12);block(m.mat(M.wood),0,.15,z,.24,.05,.2,col,.012)}
const jug=(m,x,y,z,col)=>{block(m.mat(M.plastic),x,y,z,.19,.26,.13,col,.035);can(m,[x+.04,y+.26,z],[x+.04,y+.3,z],.024,'#c23a2a','y',10);pipe(m,[[x-.07,y+.25,z],[x-.05,y+.29,z],[x+.01,y+.28,z]],.011,col,6)};
const tire=(m,x,y,z,s)=>{m.mat(M.rubber);for(let i=0;i<18;i++)for(let k=0;k<8;k++){const P=(i,k)=>{const a=i/18*TAU,b=k/8*TAU,r=.17+Math.cos(b)*.052;return[x+s*Math.sin(b)*.05,y+Math.cos(a)*r,z+Math.sin(a)*r]};m.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),'#1c1e20')}};
const crate=(m,x,y,z,w,h,d,col)=>{m.mat(M.plastic);for(const s of[-1,1]){block(m,x+s*(w/2-.012),y,z,.024,h,d,col,.006);block(m,x,y,z+s*(d/2-.012),w,h,.024,col,.006);for(const k of[.3,.62])block(m,x+s*(w/2+.001),y+h*k,z,.01,.03,d*.82,'#0f1a22',.002).mat(M.plastic),block(m,x,y+h*k,z+s*(d/2+.001),w*.82,.03,.01,'#0f1a22',.002)}block(m,x,y+h-.03,z,w+.03,.03,.02,col,.004);block(m,x,y+.01,z,w-.02,.02,d-.02,col,.004)};
const flag=(m,x,y,z,col,col2)=>{bamboo(m,[[x,y,z],[x,y+1.05,z+.05]],.016,.01);m.mat(M.cloth);const P=(i,k)=>{const t=i/8;return[x+Math.sin(t*6)*.045*t,y+.98-k*(.34-.1*t)-.06*t,z+.05+t*.62]};for(let i=0;i<8;i++)m.quad(P(i,0),P(i+1,0),P(i+1,.5),P(i,.5),col).quad(P(i,.5),P(i+1,.5),P(i+1,1),P(i,1),col2)};

/* ---------- the boats ---------- */
const shape=(wide,fine=.6)=>t=>wide*Math.pow(Math.sin(Math.PI*clamp(.02+t*.8,0,1)),fine)+.02;
function klasiko(m,c){
  const h=wood(m,{z0:-3.35,z1:2.95,w:shape(.66),top:t=>.56+.66*Math.pow(Math.max(0,.5-t)*2,2.6)+.12*Math.pow(Math.max(0,t-.5)*2,2),keel:t=>-.36+.62*Math.pow(Math.max(0,.3-t)/.3,2)+.1*Math.max(0,t-.8)/.2,
    bands:[[0,.46,'#f1ead8'],[.46,.54,c.trim],[.54,.9,c.hull,1],[.9,1,'#f1ead8']],inner:'#8a5a34',rail:c.trim});
  for(const z of[-1.75,-.45])bench(m,h,z,.44,'#2f8f8a');bench(m,h,1.06,.56,'#2f8f8a',.42);block(m.mat(M.wood),0,.14,1.06,.5,.37,.06,'#7c5230',.01);
  katig(m,{zs:[-1.3,1.55],y:.6,out:2.08,r:.05,float:.085,len:5.3,col:c.hull});engine(m,c.hull,0,.66);
  flag(m,0,.95,-2.95,c.trim,c.hull);coil(m,0,.17,-1.15,.17,'#d9c48e');jug(m,-.25,.16,.25,'#e9e4d2');
  m.mat(M.paint).ball(0,1.17,-3.33,.055,.07,.055,c.trim,12)}
function karera(m,c){
  const h=wood(m,{z0:-3.9,z1:2.95,w:shape(.53,.75),top:t=>.44+.62*Math.pow(Math.max(0,.42-t)/.42,2.2)+.1*Math.max(0,t-.6),keel:t=>-.34+.95*Math.pow(Math.max(0,.24-t)/.24,1.7)+.08*Math.max(0,t-.8)/.2,
    bands:[[0,.4,'#c3271e'],[.4,.47,c.trim],[.47,.88,c.hull,1],[.88,1,c.trim]],inner:'#a87444',rail:c.trim,full:2.5});
  // covered foredeck with stripes
  const n=22;for(let i=0;i<n;i++){const a=i/n*.4,b=(i+1)/n*.4,A=h.at(a),B=h.at(b);for(const[x,y,col]of[[-1,-.4,c.hull],[-.4,-.14,c.trim],[-.14,.14,'#c3271e'],[.14,.4,c.trim],[.4,1,c.hull]]){const P=(q,k)=>[q[1]*k,q[2]+.05*(1-k*k),q[0]];m.mat(M.paint).quad(P(A,x),P(A,y),P(B,y),P(B,x),col)}}
  bench(m,h,1.06,.54,c.trim,.42);block(m.mat(M.wood),0,.14,1.06,.44,.36,.06,'#7c5230',.01);bench(m,h,.05,.36,c.trim,.2);
  katig(m,{zs:[-.95,1.65],y:.5,out:1.85,r:.036,float:.06,len:5,col:'#c3271e',tie:'#d8d2c2'});engine(m,'#c3271e',0,.62);
  for(const s of[-1,1])m.mat(M.metal).tube([s*.2,.75,-2.35],[s*.2,.79,-2.52],.012,.012,'#90969a',8)}
function pangisda(m,c){
  const h=wood(m,{z0:-3.3,z1:3,w:shape(.76,.52),top:t=>.6+.66*Math.pow(Math.max(0,.5-t)*2,2.4)+.1*Math.pow(Math.max(0,t-.5)*2,2),keel:t=>-.38+.6*Math.pow(Math.max(0,.28-t)/.28,2)+.1*Math.max(0,t-.8)/.2,
    bands:[[0,.44,'#7d2b22'],[.44,.52,c.trim],[.52,.86,c.hull,1],[.86,.93,c.trim],[.93,1,c.hull]],inner:'#7f5836',rail:'#d8a437'});
  bench(m,h,1.06,.56,'#c9b98e',.42);block(m.mat(M.wood),0,.14,1.06,.5,.37,.06,'#7c5230',.01);bench(m,h,-1.95,.46,'#c9b98e');
  katig(m,{zs:[-1.35,1.6],y:.64,out:2.1,r:.054,float:.09,len:5.2,col:c.hull,tie:'#d6cfba'});engine(m,'#d8a437',0,.68);
  // net heap with floats
  let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;m.mat(M.cloth).ball(0,.2,-1.05,.46,.3,.5,'#2d6b62',16).ball(.16,.32,-.8,.28,.2,.27,'#347a70',14).ball(-.2,.3,-1.25,.25,.2,.26,'#27594f',14);
  for(let i=0;i<34;i++){const a=r()*TAU,k=.15+r()*.3,p=[Math.cos(a)*k,.2+.3*Math.sqrt(1-k*k*2.6),-1.05+Math.sin(a)*k*1.08],b=a+.5+r()*.8,q=[Math.cos(b)*k,.215+.3*Math.sqrt(1-k*k*2.6),-1.05+Math.sin(b)*k*1.08];rope(m,curve(p,[(p[0]+q[0])*.6,p[1]+.07,(p[2]+q[2]+1.05*2)*.6-1.05],q,5),.007,i%3?'#4d9a8c':'#bfe0d0');if(i%3===0)m.mat(M.foam).ball(...p,.042,.03,.03,i%2?'#e8842c':'#efe9d8',8).mat(M.cloth)}
  crate(m,.02,.15,-.12,.62,.27,.38,'#1f58a8');m.mat(M.foam);block(m,0,.2,-.12,.54,.16,.3,'#e9f1f2',.03);   // fish tub with ice
  for(let i=0;i<5;i++)m.mat(M.metal).ball(-.2+i*.1,.375+(i%2)*.012,-.12+(i%2?.04:-.03),.034,.024,.13,'#a9b6bd',9);
  // lamp rail for night fishing
  for(const x of[-.5,.5])bamboo(m,[[x,.6,-1.55],[x*.96,1.62,-1.55]],.022,.018);bamboo(m,[[-.62,1.6,-1.55],[.62,1.6,-1.55]],.02);for(const x of[-.36,0,.36]){m.mat(M.rubber).tube([x,1.58,-1.55],[x,1.5,-1.55],.02,.024,'#22262a',8).mat(M.eye).ball(x,1.455,-1.55,.038,.05,.038,'#fff0c4',12)}
  for(const[x,z,k]of[[-.72,.35,'#e8842c'],[.74,-.2,'#efe9d8']]){m.mat(M.foam).ball(x*1.06,.52,z,.1,.13,.1,k,14);rope(m,[[x*.98,.7,z],[x*1.05,.64,z]],.012,'#d6cfba')}}
function rescue(m,c){
  // two air tubes that meet at a raised bow
  const R=.235,line=s=>[...Array.from({length:12},(_,i)=>[s*.66,.12,2.55-i*.33]),...curve([s*.66,.12,-1.08],[s*.66,.14,-2.35],[0,.42,-2.95],14).slice(1)];
  for(const s of[-1,1]){const p=line(s),N=20,f=p.map((v,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)||1;return[-z/l,x/l]});   // sideways direction at each point
    const P=(i,k)=>{const a=k/N*TAU,r=R*(i===0?.72:1);return[p[i][0]+f[i][0]*Math.cos(a)*r,p[i][1]+Math.sin(a)*r,p[i][2]+f[i][1]*Math.cos(a)*r]};
    for(let i=0;i<p.length-1;i++)for(let k=0;k<N;k++){const y=Math.sin((k+.5)/N*TAU);m.mat(y<-.55?M.rubber:M.tube).quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),y<-.55?c.trim:c.hull)}
    m.mat(M.rubber).ball(s*.66,.12,2.55,R*.72,R*.72,.3,c.trim,18);
    for(let i=1;i<p.length-4;i+=4)for(let k=0;k<N;k++){const q=(i,k)=>{const v=P(i,k),o=p[i];return v.map((t,j)=>o[j]+(t-o[j])*1.02)},A=q(i,k),B=q(i,k+1);m.quad(A,B,[B[0],B[1],B[2]-.07],[A[0],A[1],A[2]-.07],c.trim)}
    // grab rope
    const g=[];for(let i=0;i<3;i++){const z=2.1-i*.4;g.push([s*(.66+R*.98),.24,z],[s*(.66+R*1.06),.13,z-.2])}rope(m,g,.013,'#f1ede0');for(let i=0;i<3;i++)m.mat(M.rubber),block(m,s*(.66+R*.95),.205,2.1-i*.4,.03,.07,.09,c.trim,.008)}
  m.mat(M.rubber);block(m,0,.04,.35,1.0,.1,4.3,'#3a4046',.02);for(let i=0;i<9;i++)block(m,0,.135,2.1-i*.48,.86,.014,.4,'#4a5157',.004);m.tri([-.5,.12,-1.75],[.5,.12,-1.75],[0,.36,-2.75],'#3a4046');
  block(m.mat(M.paint),0,-.08,2.5,1.0,.62,.07,'#c9cdca',.015);block(m.mat(M.plastic),0,.14,1.06,.62,.42,.42,'#2f353a',.04);block(m.mat(M.rubber),0,.5,1.06,.64,.06,.44,'#15181a',.025);block(m.mat(M.plastic),0,.32,-.45,.9,.05,.26,'#2f353a',.02);
  // outboard
  const z=2.78;block(m.mat(M.plastic),0,.7,z,.36,.36,.5,'#23282c',.1);block(m,0,.86,z,.366,.05,.506,'#d8d5ca',.02);block(m,0,.52,z,.3,.2,.4,'#1b1f22',.05);block(m.mat(M.metal),0,-.42,z+.04,.13,.96,.2,'#2b3034',.03);block(m,0,-.12,z+.08,.3,.02,.38,'#2b3034',.006);can(m,[0,-.4,z-.1],[0,-.4,z+.26],.065,'#2b3034','z',12);block(m,0,.42,z-.2,.24,.24,.14,'#4a5054',.02);helm(m,'#2f353a');
  coil(m,.18,.16,-1.3,.17,'#f1ede0');block(m.mat(M.paint),-.22,.15,-1.25,.26,.17,.34,'#c3271e',.03);block(m,-.22,.322,-1.25,.05,.004,.16,'#f4f1e8',.001);block(m,-.22,.322,-1.25,.16,.004,.05,'#f4f1e8',.001);
  // life ring
  for(let i=0;i<28;i++)for(let k=0;k<10;k++){const P=(i,k)=>{const a=i/28*TAU,b=k/10*TAU,r=.24+Math.cos(b)*.06;return[Math.cos(a)*r,.2+Math.sin(b)*.05,.28+Math.sin(a)*r]};m.mat(M.plastic).quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),i%7<2?'#f3f0e6':'#e4571b')}}
function seat(m,col){block(m.mat(M.plastic),0,.15,1.06,.44,.035,.44,col,.01);crate(m,0,.15,1.06,.44,.38,.44,col);block(m.mat(M.wood),0,.52,1.06,.5,.04,.48,'#a77747',.01)}
function drum(m,c){
  for(const x of[-.78,-.26,.26,.78]){const p=x*1;for(let i=0;i<5;i++){const z=2.05-i*1.02,l=.47,R=.25,y=-.13,ring=[[-l,.8],[-l+.025,.98],[-.2,1],[-.185,1.05],[-.165,1.05],[-.15,1],[.15,1],[.165,1.05],[.185,1.05],[.2,1],[l-.025,.98],[l,.8]],P=(k,a)=>{const e=a/20*TAU,r=R*ring[k][1];return[p+Math.cos(e)*r,y+Math.sin(e)*r,z+ring[k][0]]};
    const col=(i*3+Math.round(x*4))%7===0?'#d9d6cc':c.hull;m.mat(M.plastic);for(let k=0;k<11;k++)for(let a=0;a<20;a++)m.quad(P(k,a),P(k,a+1),P(k+1,a+1),P(k+1,a),col);for(const e of[-1,1])disc(m,[p,y,z+e*(l-.02)],'z',R*.8,col);can(m,[p+.1,y+.08,z-l],[p+.1,y+.08,z-l-.02],.035,'#17191b','z',10)}}
  for(const z of[-2.2,-1.15,-.1,.95,2.1])bamboo(m,[[-1.13,.13,z],[1.13,.13,z]],.045);
  for(let i=0;i<19;i++){const x=-.99+i*.11,o=(i*7%5)*.05;bamboo(m,[[x,.18,2.4+o],[x,.185,-2.55-o]],.05,.045,i%3?'#c0a05c':'#a98a48')}
  for(const z of[-2.2,-1.15,-.1,.95,2.1])for(const x of[-.99,-.55,0,.55,.99])lash(m,[x,.19,z],'z',.062,'#e07a2a',4);
  for(const s of[-1,1]){for(const z of[-2.1,-.4,1.5])bamboo(m,[[s*1.0,.18,z],[s*1.0,.72,z]],.03);bamboo(m,[[s*1.0,.7,1.75],[s*1.0,.7,-2.35]],.03);for(const z of[-2.1,-.4,1.5])lash(m,[s*1.0,.69,z],'z',.045,'#e07a2a',4)}
  seat(m,'#c23a2a');block(m.mat(M.wood),0,.2,2.2,.6,.36,.5,'#7c5230',.015);engine(m,c.trim==='#c9a55c'?'#c8321f':c.trim,0,.68);tire(m,1.12,.12,.6,1);tire(m,-1.12,.12,-1.2,-1);jug(m,-.55,.23,.3,'#e9e4d2');crate(m,.42,.22,-.6,.52,.28,.38,'#2f8f5b');
  block(m.mat(M.plastic),.42,.4,-.6,.3,.22,.24,'#e6c23a',.04);coil(m,-.45,.24,-1.45,.18,'#e07a2a');flag(m,-.9,.7,-2.1,'#f4c22b','#c8321f')}
function styro(m,c){
  for(let i=0;i<5;i++)for(const x of[-.64,0,.64]){const z=1.98-i*.98,k=((i*5+x*7)%3)*.012;block(m.mat(M.foam),x+k,-.34,z,.625,.27+k,.955,i%2?'#f0ede4':c.hull,.03);block(m,x-k,-.06,z+k,.62,.2,.95,i%2?c.hull:'#f0ede4',.03)}
  for(const s of[-.45,.45])bamboo(m,[[s,.15,2.45],[s,.15,-2.5]],.035);
  for(let i=0;i<4;i++)block(m.mat(M.wood),(i%2?.02:-.02),.165,1.75-i*1.12,1.62,.022,1.1,['#b98d58','#a87c4a','#c29a66','#b08450'][i],.005);
  for(let i=0;i<6;i++){const z=2.2-i*.87;m.mat(M.cloth);rope(m,[[-.99,-.3,z],[-.985,.1,z],[-.95,.165,z],[-.8,.2,z],[0,.203,z],[.8,.2,z],[.95,.165,z],[.985,.1,z],[.99,-.3,z]],.017,c.trim);rope(m,[[-.98,.05,z],[-.985,-.08,z-.43],[-.98,.05,z-.87]],.011,c.trim);rope(m,[[.98,.05,z],[.985,-.08,z-.43],[.98,.05,z-.87]],.011,c.trim)}
  seat(m,'#2f8f5b');block(m.mat(M.wood),0,.185,2.2,.6,.37,.5,'#7c5230',.015);engine(m,'#e0912b',0,.68);
  block(m.mat(M.foam),-.4,.19,-.3,.5,.3,.36,'#f4f2ea',.025);block(m,-.4,.485,-.3,.53,.06,.39,'#f4f2ea',.02);m.mat(M.plastic);block(m,-.4,.3,-.118,.42,.05,.008,'#2f7fb5',.002);
  tire(m,1.04,.02,-.3,1);tire(m,-1.04,.02,1.1,-1);jug(m,.5,.19,.25,'#d7dfe2');bamboo(m,[[.72,.21,2.1],[.66,.24,-2.1]],.024);
  m.mat(M.plastic);for(const[x,z,k]of[[.42,-1.35,'#3d6db5'],[.1,-1.6,'#c9d3d6']])block(m,x,.19,z,.4,.24,.32,k,.09);coil(m,-.4,.2,-1.55,.17,'#d9c48e');flag(m,-.82,.18,-2.2,c.trim,'#f1ead8')}

/* ---------- build one boat as plain arrays ---------- */
export function hull(id,colors){const h=HULLS.find(v=>v.id===id)||HULLS[0],m=new Mesher();h.make(m,{hull:colors?.hull||h.hull,trim:colors?.trim||h.trim});
  // it is darker low down inside the boat and right under the rider
  for(let i=0;i<m.p.length;i+=3){const[x,y,z]=[m.p[i],m.p[i+1],m.p[i+2]],k=(1-.45*Math.exp(-((x/.38)**2+((z-1)/.5)**2)*1.2)*(y>.1&&y<.62?1:0))*(y<.1&&Math.abs(x)<.4?.8:1);for(let j=0;j<3;j++)m.c[i+j]*=k}
  return{h,g:m.geo(true)}}
