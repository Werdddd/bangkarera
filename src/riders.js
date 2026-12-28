import * as THREE from 'three';
import {Mesher} from './mesher.js';
import {cap,ell,box,cut,both,sculpt} from './sculpt.js';
import {clamp} from './utils.js';
import {M} from './finish.js';
import {hairdo} from './hair.js';

/* ---------- the people you can race as. Add one here and it shows up in the menu ---------- */
// skin, hair: colours. style: see HAIR in hair.js. top.arms: none, short or long. legs: shorts or long. belly, bust, wide: body shape. print: on the front and back.
// face, all around 0 or 1: wide (head), jaw (width of the lower face), long (length), eye (size), lid (0 open, 1 sleepy), tilt (outer corner up), brow (thickness), arch, nose (width), tip (how far it sticks out), smile, grin (shows teeth), mouth (width), cheek (roundness), lash.
export const RIDERS=[
  {id:'nestor',name:'Mang Nestor',note:'Fisherman. He reads the tide better than any app',skin:'#8a5c3e',hair:'#b9b5ac',style:'short',beard:'full',old:1,
    face:{wide:-.02,jaw:-.02,long:.1,eye:.98,lid:.55,tilt:-.25,brow:1.6,arch:.1,nose:1.2,tip:1.15,smile:.6,mouth:1,cheek:.8},hat:'salakot',top:{arms:'long',col:'#6f8fa6',check:1},legs:{kind:'shorts',col:'#4b4a40'},feet:'#30566e'},
  {id:'liza',name:'Ate Liza',note:'Nurse. Commutes by boat every high tide',skin:'#c4936c',hair:'#2a1a14',style:'tail',
    face:{wide:-.05,jaw:-.13,long:.03,eye:1.16,lid:.1,tilt:.5,brow:.8,arch:.6,nose:.85,tip:.85,smile:.85,mouth:.95,cheek:1,lash:1},hat:'cap',hatCol:'#f4efe2',bust:.55,wide:.92,lips:'#b4505a',top:{arms:'short',col:'#1f9a93'},legs:{kind:'long',col:'#2a3448'},feet:'#e8e4da',print:['LIZA','']},
  {id:'bobet',name:'Bobet',note:'Point guard. Quick hands on and off the court',skin:'#9c6d49',hair:'#1a1311',style:'crop',
    face:{wide:-.01,jaw:-.05,long:-.04,eye:1.14,lid:.12,tilt:.15,brow:1.35,arch:.35,nose:1.02,tip:.9,smile:1,grin:1,mouth:1.12,cheek:.9},hat:'none',wide:.95,top:{arms:'none',col:'#1c55c0',edge:'#f7f3e6'},legs:{kind:'shorts',col:'#1c55c0'},feet:'#20242a',print:['NAVOTAS','7']},
  {id:'nena',name:'Aling Nena',note:'Fish port vendor. Up at 2 a.m., never late',skin:'#ad7d57',hair:'#2b1b16',style:'bun',
    face:{wide:.07,jaw:.12,long:-.07,eye:1.04,lid:.25,tilt:.1,brow:.95,arch:.7,nose:1.15,tip:.9,smile:1,grin:.8,mouth:1.08,cheek:1.6,lash:.6},hat:'band',hatCol:'#d13f5f',hoops:true,bust:.9,belly:.035,wide:1.05,lips:'#b03f48',top:{arms:'short',col:'#6a4a8c',dots:1},apron:'#e9dfc6',legs:{kind:'long',col:'#3a3a48'},feet:'#d8b13a'},
  {id:'kerwin',name:'Kuya Kerwin',note:'Rescue volunteer. First boat out when it floods',skin:'#b07d56',hair:'#e8641a',brows:'#5a2c14',style:'quiff',beard:'chin',
    face:{wide:.01,jaw:-.01,long:.07,eye:1.02,lid:.3,tilt:.2,brow:1.5,arch:.05,nose:1.02,tip:1.05,smile:.9,grin:.7,mouth:1.08,cheek:.45},hat:'none',wide:1.06,vest:'#f0621c',top:{arms:'long',col:'#27384f'},legs:{kind:'long',col:'#23272e'},feet:'#16181b',print:['RESCUE','']},
  {id:'ising',name:'Lola Ising',note:'Has raced these streets since they were dry',skin:'#b98d69',hair:'#dcd9d3',style:'curls',old:1,
    face:{wide:.02,jaw:-.03,long:-.1,eye:.96,lid:.45,tilt:-.3,brow:.7,arch:.9,nose:1.08,tip:.95,smile:1,mouth:.95,cheek:1.4,lash:.3},glasses:true,hat:'none',bust:.6,belly:.02,wide:.92,lips:'#b4565a',coat:true,top:{arms:'long',col:'#f2c21f'},legs:{kind:'long',col:'#54606e'},feet:'#2f7f6a'}];

export const SEAT=[0,.56,1.06],SIZE=1.2;                            // where riders sit in every boat
export const WHEEL={c:[0,.34,-.405],r:.148,up:[0,.91,-.415],out:[0,-.415,-.91]};   // the steering wheel both hands hold: middle, radius, its upward and forward directions
export const world=p=>p.map((v,i)=>SEAT[i]+v*SIZE);
const C=h=>Mesher.col(h),shade=(h,k)=>{const c=C(h).clone();return c.multiplyScalar(k)},mixc=(a,b,t)=>C(a).clone().lerp(C(b),t);
const wob=(x,y,z)=>Math.sin(x*31+y*17+Math.sin(z*23)*1.7)*Math.sin(y*37-z*29+Math.sin(x*19)*2);
const on=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),step=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

// All sizes below are metres for a real person sitting on y = 0 and facing -z.
function parts(r,q,stand){                                                // q: 1 for close up, larger for rougher and faster
  const out=[],add=(cell,mat,col,shapes,more)=>out.push(sculpt({cell:cell*(cell<.005?Math.sqrt(q):q),mat,col:C(col),shapes,...more}));
  const W=r.wide||1,belly=r.belly||0,bust=r.bust||0,sho=.182*W,skin=r.skin,red=mixc(skin,'#a8503c',.18),dark=shade(skin,.72);
  // both hands hold the wheel; the elbow is found from the length of the arm and hangs out and down
  const {r:wr}=WHEEL,wc=stand?[.17,.84,-.12]:WHEEL.c,U=stand?[0,-.1,.995]:WHEEL.up,F=stand?[0,.995,.1]:WHEEL.out,O=[Math.cos(.33),U[1]*Math.sin(.33),U[2]*Math.sin(.33)],T=[-Math.sin(.33),U[1]*Math.cos(.33),U[2]*Math.cos(.33)];
  const hand=(o,f,t)=>wc.map((v,i)=>v+O[i]*(wr+o)+F[i]*f+T[i]*t);      // from the rim: outwards, forwards, up along the rim
  const SR=[sho,.515,.005],WR=hand(.036,-.074,-.012),ER=(()=>{const d=WR.map((v,i)=>v-SR[i]),l=Math.hypot(...d),n=d.map(v=>v/l),A=.245,B=.232,k=Math.min(l,(A*A-B*B+l*l)/(2*l)),e=Math.sqrt(Math.max(0,A*A-k*k)),q=[.55,-.83,.05],j=q[0]*n[0]+q[1]*n[1]+q[2]*n[2],u=q.map((v,i)=>v-n[i]*j),m=Math.hypot(...u);return SR.map((v,i)=>v+n[i]*k+u[i]/m*e)})();
  const KN=stand?[.105,-.345,-.03]:[.135,.13,-.385],AN=stand?[.118,-.742,.02]:[.135,-.262,-.47],go=(x,y,z)=>[x+AN[0]-.135,y+AN[1]+.262,z+AN[2]+.47],HIP=[.085,.075,.005];

  // head
  const f=r.face,o=r.old?1:0,E=f.eye,Y=f.nose,lip=r.lips?C(r.lips):mixc(skin,'#8c3b32',.45),h=(x,y,z)=>[x*1.09,.758+y,-.05+z],first=out.length;
  const eye=[.0312,.002,-.0755],R=.0128*E,top=.0072-.0042*f.lid,low=-.0074+.0012*f.smile;
  const mw=.0265*f.mouth,mouth=(t,d=0,z=0)=>h(mw*t,-.0635+d+f.smile*.0105*t*t,-.0915+.0105*t*t+z),gap=(f.grin||0)*.0125,G=t=>gap*(1-t*t*t);
  const chain=(n,p,a)=>Array.from({length:n},(_,i)=>cap(p(i/n),p((i+1)/n),a(i/n),a((i+1)/n),.004,lip));
  const fade=r.style==='crop'&&[C(r.hair).r,C(r.hair).g,C(r.hair).b],stub=r.beard||r.style==='crop'?.9:1;
  add(.0043,M.skin,skin,[
    ell(h(0,.02,.012),[.08,.086,.092]),ell(h(0,-.034,-.024),[.061,.071,.064],.045),cap(h(-.013,-.09,-.054),h(.013,-.09,-.054),.0195,.0195,.035),
    ...both(cap(h(.045,-.05,-.002),h(.023,-.085,-.043),.019,.017,.04),ell(h(.0385,-.0235+f.smile*.003,-.0655),[.0225,.0165+f.cheek*.004,.0165+f.cheek*.004],.03,red)),
    cap(h(-.03,.0275,-.081),h(.03,.0275,-.081),.0095,.0095,.022),
    ...both(cut(ell(h(eye[0],eye[1]+.001,-.099),[.0185*E,.0145*E,.017],.011)),
      ell(h(eye[0],eye[1]+(top+.0078)*E,-.0768),[.0172*E,.0078*E,.0143*E],.004,dark),ell(h(eye[0],eye[1]+(low-.0056)*E,-.0768),[.0158*E,.0056*E,.0128*E],.005)),
    cap(h(0,.014,-.0855),h(0,-.022,-.0965-.004*f.tip),.0078,.0105,.016),ell(h(0,-.0285,-.0985-.0055*f.tip),[.0132*Y,.0112,.011],.009,red),...both(ell(h(.0138*Y,-.0315,-.0935),[.0092,.0082,.0105],.007,red),cut(ell(h(.0064*Y,-.0395,-.0985),[.0038,.003,.005],.003))),
    ell(h(0,-.063,-.0775),[.021,.0125,.0105],.016),
    ...both(ell(h(.077,-.004,.01),[.0085,.027,.017],.007,red),cut(ell(h(.0862,-.002,.006),[.005,.0145,.0085],.004))),
    ...both(cut(cap(h(.0205*Y,-.034,-.0985),h(.0335*f.mouth,-.054,-.086),.0016+.001*o,.001,.012))),
    cap([0,.53,.012],h(0,-.06,.012),.056*W,.051*W,.03),...both(cap([.016,.585,-.04],h(.045,-.06,.012),.008,.011,.02))],
    {bend:o?(x,y,z)=>y>.8&&y<.835&&z<-.09?.0006*Math.sin(y*480):0:null,
     paint:(x,y,z,c)=>{const Y=y-.758,Z=z+.05;
       if(fade){const k=.86*step(-.04,.04,Y+Math.max(0,Z)*.25)*step(-.062,-.014,Z+(Y<.02?.012:0))*(Math.abs(x)>.0865&&Y<.026?0:1);if(k>0)return c.map((v,i)=>v+(fade[i]*1.5-v)*k)}
       return stub<1&&Y<-.035&&Z<-.02&&Y>-.115?c.map((v,i)=>v*(stub+[0,.02,.04][i])):null}});
  const up=t=>.0038+G(t)*.35,dn=t=>-.0046-G(t)*.65,seam=t=>mouth(t,0,-.0058);
  add(.0024,M.skin,skin,both(...chain(4,t=>mouth(t,up(t)*(1-.7*t*t)),t=>.0042-.0022*t),...chain(4,t=>mouth(t,dn(t)*(1-.8*t*t)),t=>.0056-.0034*t),...(gap?[]:chain(4,seam,()=>.0013).map(cut))));
  // eyes are real balls, so the iris stays sharp
  const m=new Mesher(),brown=r.brows||(o?r.hair:shade(r.hair,.9));
  for(const s of[-1,1]){const e=h(s*eye[0],eye[1],eye[2]),ring=[0,.2,.22,.5,.56,.95,1.5],tone=['#0a0706','#0a0706','#4a2a17','#2b170c','#efe8de','#e0d4c9'],P=(a,t,k=1)=>[e[0]+Math.sin(a)*Math.cos(t)*R*k,e[1]+Math.sin(a)*Math.sin(t)*R*k,e[2]-Math.cos(a)*R*k];m.mat(M.eye);
    for(let i=0;i<6;i++)for(let k=0;k<18;k++){const t=k/9*Math.PI,u=(k+1)/9*Math.PI;m.quad(P(ring[i],t),P(ring[i],u),P(ring[i+1],u),P(ring[i+1],t),tone[i])}
    m.ball(...P(.3,2.2,1.01),.0016*E,.0016*E,.0008,'#ffffff',6);          // the light in the eye
    // lashes follow the edge of the upper lid
    const L=t=>{const x=t*.0152*E,y=top*E*(1-t*t*.75)+f.tilt*.0022*t,q=Math.sqrt(Math.max(1e-6,(R*1.1)**2-x*x-y*y));return[e[0]+s*x,e[1]+y+.0004,e[2]-q]},k=.0009+.0009*(f.lash||0);
    m.mat(M.hair);for(let i=-3;i<3;i++)m.tube(L(i/3),L((i+1)/3),k*(1-Math.abs(i/3)*.35),k*(1-Math.abs((i+1)/3)*.35),'#17100d',5);
    if(f.lash)m.tube(L(1),[L(1)[0]+s*.0042,L(1)[1]+.0022+.002*f.tilt,L(1)[2]+.003],k*.8,.0004,'#17100d',5);
    const B=t=>h(s*(.0135+.0355*t),.0255+(.0065+.004*f.arch)*Math.sin(Math.min(1,t*1.15)*2.2)*(.8+.3*f.arch)-.006*t*t+f.tilt*.002*t,-.0945+.0165*t*t);
    for(let i=0;i<6;i++){const g=t=>.0031*f.brow*(t<.2?.7+t*1.5:1-.8*((t-.2)/.8)**1.6);m.tube(B(i/6),B((i+1)/6),g(i/6),g((i+1)/6),brown,7)}
    if(gap){m.mat(M.eye);for(let i=0;i<4;i++){const a=i/4*.86,b=(i+1)/4*.86,Q=(t,d,z)=>{const p=mouth(t,d,z);p[0]*=s;return p},hi=t=>up(t)*.9,lo=t=>dn(t)*.35-.0004;m.quad(Q(a,hi(a),-.002),Q(b,hi(b),-.002),Q(b,lo(b),-.0016),Q(a,lo(a),-.0016),'#f3eee4').quad(Q(a,lo(a),-.0012),Q(b,lo(b),-.0012),Q(b,dn(b),-.0012),Q(a,dn(a),-.0012),'#4a1c1a')}}
    if(r.hoops){m.mat(M.metal);const c=h(s*.084,-.047,.008),g=k=>[c[0]+s*.002*Math.sin(k),c[1]+Math.cos(k)*.0135,c[2]+Math.sin(k)*.0135];for(let k=0;k<14;k++)m.tube(g(k/7*Math.PI),g((k+1)/7*Math.PI),.0015,.0015,'#e3b04a',5)}}
  if(r.glasses){m.mat(M.metal);for(const s of[-1,1]){const g=k=>h(s*(.032+Math.cos(k)*.0235),.0005+Math.sin(k)*.021,-.1035+Math.abs(Math.cos(k))*.003);for(let k=0;k<20;k++)m.tube(g(k/10*Math.PI),g((k+1)/10*Math.PI),.0016,.0016,'#8a4a2a',5);m.tube(h(s*.0555,.004,-.1),h(s*.082,.006,.004),.0014,.0014,'#8a4a2a',5)}m.tube(h(-.0085,.004,-.1035),h(.0085,.004,-.1035),.0016,.0016,'#8a4a2a',5)}
  hairdo(r,{add,out,m,h,q,mouth});

  // hats
  if(r.hat==='cap'){add(.0062,M.cloth,r.hatCol,[ell(h(0,.035,.012),[.0905,.087,.108]),cut(box(h(0,-.066,.01),[.2,.1,.2],.002,.004)),cut(ell(h(0,.022,.12),[.03,.018,.04],.004)),ell(h(0,.123,.012),[.008,.005,.008],.002)]);
    // the visor: a curved sheet that grows out of the front
    const V=(a,t,d)=>{const z=a*1.02,l=.074*Math.sqrt(Math.max(0,1-a*a*.96));return h(Math.sin(z)*(.0885+.006*t),.041+d-.007*t*t-.016*a*a*(.35+.65*t),.012-Math.cos(z)*.104-l*t)};m.mat(M.cloth);
    for(let i=-8;i<8;i++)for(let k=0;k<4;k++){const a=i/8,b=(i+1)/8,t=k/4,u=(k+1)/4;m.quad(V(a,t,.003),V(b,t,.003),V(b,u,.003),V(a,u,.003),r.hatCol).quad(V(a,t,-.002),V(a,u,-.002),V(b,u,-.002),V(b,t,-.002),'#8f8c80');if(k===3)m.quad(V(a,1,.003),V(b,1,.003),V(b,1,-.002),V(a,1,-.002),r.hatCol)}}
  if(r.hat==='salakot'){m.mat(M.straw);const N=48,rows=[[0,.212],[.03,.203],[.08,.178],[.14,.142],[.195,.105],[.228,.086],[.234,.08]],P=(i,k,d=0)=>{const a=i/N*2*Math.PI;return h(Math.cos(a)*rows[k][0],rows[k][1]-.02+d,.008+Math.sin(a)*rows[k][0])};
    for(let i=0;i<N;i++)for(let k=0;k<6;k++)m.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),k===5?'#7d5a2c':(i+k)%2?'#c39c5c':'#b58d4e').quad(P(i,k,-.006),P(i+1,k,-.006),P(i+1,k+1,-.006),P(i,k+1,-.006),'#6e5230');
    for(let i=0;i<8;i++)for(let k=1;k<5;k++)m.tube(P(i*6,k,.002),P(i*6,k+1,.002),.0028,.0028,'#8a6431',5);for(const s of[-1,1])m.tube(h(s*.085,.09,0),h(s*.06,-.07,-.02),.002,.002,'#3a2c1e',5).tube(h(s*.06,-.07,-.02),h(0,-.117,-.055),.002,.002,'#3a2c1e',5)}
  // the shape of the face: every point of the head, hair and hat is moved the same way
  const warp=(P,i)=>{let x=P[i],y=P[i+1]-.758,z=P[i+2]+.05;const hold=1-step(.105,.16,-y),t=step(-.01,.08,-y)*hold;
    x*=1+f.wide*hold+f.jaw*t;y-=f.long*Math.min(.1,Math.max(0,-y-.0))*1;
    const k=1+.13*step(.52,.66,P[i+1]);P[i]=x*k;P[i+1]=P[i+1]<.6?P[i+1]:.758+y-.03+(y+.1)*(k-1);P[i+2]=z*k-.05};
  for(let j=first;j<out.length;j++)for(let i=0;i<out[j].pos.length;i+=3)warp(out[j].pos,i);
  const headMesh=m.geo(true),hp=headMesh.attributes.position.array;for(let i=0;i<hp.length;i+=3)warp(hp,i);

  // arms and hands
  const bare=r.top.arms==='none',long=r.top.arms==='long',nail=mixc(skin,'#e8b9a0',.45),arms=[];
  if(!long)arms.push(...(bare?[ell([sho,.51,.005],[.047,.05,.047],.03)]:[]),cap(on(SR,ER,.05),ER,.044*W,.036,.02),ell(on(SR,ER,.55),[.043*W,.062,.045],.03),cap(ER,WR,.035,.0235,.02),ell(on(ER,WR,.28),[.039,.036,.05],.03));
  else arms.push(cap(on(ER,WR,.75),WR,.027,.0235,.01));
  arms.push(cap(WR,hand(.031,-.03,-.002),.0225,.023,.02),cap(hand(.031,-.012,.022),hand(.031,-.012,-.026),.0165,.0155,.02),
    cap(hand(.022,-.04,.018),hand(.002,-.031,.038),.0125,.0108,.012),cap(hand(.002,-.031,.038),hand(-.013,-.019,.054),.0105,.0085,.004,nail));   // palm and thumb
  for(let i=0;i<4;i++){const t=.0285-i*.0192,R=[.0095,.0102,.0098,.0084][i];
    arms.push(cap(hand(.031,.004,t),hand(.021,.027,t),R*1.08,R,.005),cap(hand(.021,.027,t),hand(-.006,.0265,t),R,R*.95,.003),cap(hand(-.006,.0265,t),hand(-.0225,.008,t),R*.95,R*.82,.003,nail))}
  add(.0058,M.skin,skin,both(...arms));
  // clothes
  const folds=(x,y,z)=>{const e=Math.hypot(Math.abs(x)-ER[0],y-ER[1],z-ER[2]),k=.5+.9*Math.exp(-e*e*160)+.8*Math.exp(-((y-.17)**2)*190);return.0031*k*wob(x*1.1,y*1.5,z*1.1)+.0014*Math.sin(y*95+Math.sin(x*26+z*31)*2.4)*k};
  const body=(g=0)=>[ell([0,.11,.005],[.16*W+belly*.6+g,.115+g,.125+belly*.6+g]),ell([0,.26,-.012-belly*.5],[.14*W+belly*.7+g,.16,.106+belly+g],.09),ell([0,.43,-.002],[.158*W+g,.15,.1+g],.09),cap([-.135*W,.515,.005],[.135*W,.515,.005],.045+g,.045+g,.07),
    ...both(cap([.035,.572,.015],[.13*W,.533,.008],.034+g,.03+g,.05)),...(bust?both(ell([.068,.405,-.078],[.058,.056,.03+.03*bust+g],.05)):[])],neck=cut(cap([0,.598,-.022],[0,.76,-.08],.064,.075,.012));
  const sleeve=(a,b,w,t)=>t==='short'?[cap(a,on(a,b,.6),.053*W,.059,.035),cut(cap(on(a,b,.92),on(a,b,1.3),.07,.07,.006))]:[cap(a,b,.052*W,.047,.035),cap(b,on(b,w,.86),.047,.036,.02),cut(cap(on(b,w,1.08),on(b,w,1.5),.05,.05,.006))];
  const collar=cap([0,.598,-.022],[0,.76,-.08],.064,.075),{col,check,dots,edge}=r.top,k4=edge&&C(edge),rgb=c=>[c.r,c.g,c.b];
  add(edge?.0068:.0092,r.coat?M.plastic:r.print&&!r.vest?M.printed:check?M.check:dots?M.dots:M.cloth,col,[...body(r.coat?.014:0),...(bare?both(cut(ell([.2*W,.515,.005],[.052,.08,.07],.012))):[...both(...sleeve(SR,ER,WR,r.top.arms))]),
    ...(r.coat?[cap([-.075,.6,.03],[0,.592,.085],.026,.032,.02),cap([.075,.6,.03],[0,.592,.085],.026,.032,.02),...both(cap([.075,.6,.03],[.04,.555,-.075],.022,.012,.02))]:[]),neck],
    {bend:(x,y,z)=>folds(x,y,z)*(r.coat?1.5:1),paint:(x,y,z,c)=>{if(!k4)return null;const e=v=>clamp(.5-v/.004,0,1),k=Math.max(Math.min(e(.115-Math.abs(x)),e(y-.44),e(Math.abs(z)-.03)),e(collar.d(x,y,z)-.0165),e((Math.hypot((Math.abs(x)-.2*W)/.062,(y-.515)/.09,(z-.005)/.08)-1)*.07)),t=rgb(k4);return c.map((v,i)=>v+(t[i]-v)*k)}});
  if(r.apron)add(.0105,M.cloth,r.apron,[...body(.012),cut(box([0,.35,.235],[.5,.6,.2],.01,.004)),cut(box([0,.75,-.1],[.5,.22,.4],.01,.01)),...both(cut(box([.24,.5,0],[.11,.14,.4],.02,.02))),neck],{bend:folds});
  if(r.vest)add(.0105,M.vest,r.vest,[...body(.034),cut(box([0,-.08,0],[.5,.2,.5],.01,.012)),...both(cut(ell([.235*W,.47,.005],[.075,.12,.085],.02))),cut(cap([0,.56,-.03],[0,.78,-.08],.07,.09,.015)),cut(box([0,.4,-.2],[.004,.4,.09],.002,.008))],
    {bend:(x,y,z)=>.004*Math.min(1,Math.abs(Math.sin(y*24+.6))*4)-.004});
  // legs and feet
  const shorts=r.legs.kind==='shorts',A=[.085,.07,-.01],end=on(A,KN,.8);
  add(.0115,M.cloth,r.legs.col,[ell([0,.075,.005],[.157*W+belly*.5,.09,.125+belly*.5]),...both(...(shorts?[cap(A,end,.088*W,.08,.05),cut(cap(on(A,KN,1.08),on(A,KN,1.4),.1,.1,.006))]:[cap(A,KN,.084*W,.061,.05),cap(KN,on(KN,AN,.9),.06,.05,.03),cut(cap(on(KN,AN,1.1),on(KN,AN,1.4),.06,.06,.006))]))],
    {bend:(x,y,z)=>.0038*wob(x*1.1,y*1.3,z*1.4)*(.6+Math.exp(-((z+.36)**2)*130)),paint:shorts&&k4?(x,y,z)=>Math.abs(x)>.16&&Math.abs(y-.075)<.022?rgb(k4):null:null});
  const foot=[cap(on(KN,AN,.85),AN,.034,.031,.02),cap(AN,go(.135,-.297,-.455),.03,.027,.025),cap(go(.135,-.3,-.46),go(.138,-.306,-.59),.027,.021,.03),cap(go(.116,-.308,-.585),go(.158,-.31,-.575),.016,.014,.02)];
  for(let i=0;i<5;i++){const x=.111+i*.0125,l=[.655,.652,.644,.635,.624][i],R=[.0115,.0085,.0082,.0078,.0075][i];foot.push(cap(go(x,-.309,-.6),go(x+.001,-.315,-l),R,R*.9,.005),ell(go(x+.001,-.309,-l-.003),[R*.6,R*.45,R*.55],.002,nail))}
  if(shorts)foot.push(cap(on(A,KN,.7),KN,.066,.05,.03),cap(KN,on(KN,AN,.5),.049,.043,.03),cap(on(KN,AN,.5),AN,.043,.031,.03),stand?ell(on(KN,AN,.35).map((v,i)=>v+(i===2?.02:0)),[.045,.095,.05],.04):ell([.135,-.03,-.4],[.045,.095,.05],.04),stand?ell([KN[0],KN[1],KN[2]-.03],[.036,.038,.03],.02):ell([.135,.128,-.415],[.036,.038,.03],.02));
  add(.0068,M.skin,skin,both(...foot));
  add(.0068,M.rubber,r.feet,both(cap(go(.135,-.333,-.45),go(.139,-.333,-.62),.036,.044,.02),cut(box(go(.137,-.29,-.54),[.2,.03,.3],.002,.003)),cut(box(go(.137,-.373,-.54),[.2,.03,.3],.002,.003)),
    cap(go(.122,-.3,-.628),go(.138,-.281,-.585),.005,.005,.004),cap(go(.138,-.281,-.585),go(.171,-.313,-.52),.0055,.0055,.004),cap(go(.138,-.281,-.585),go(.103,-.313,-.52),.0055,.0055,.004)));
  return{out,g:headMesh}}

/* ---------- one rider as plain arrays, already seated in boat coordinates ---------- */
const kept={};
export const SOLE=.56-.853*1.2;                                     // how low the feet are when standing
export function rider(id,q=1,shirt,stand=false){
  const key=[id,q,shirt,stand].join();if(kept[key])return kept[key];
  let r=RIDERS.find(v=>v.id===id)||RIDERS[0];if(shirt)r=r.vest?r:{...r,top:{...r.top,col:shirt,check:null}};
  const{out,g}=parts(r,q,stand),n=g.attributes.position.count;
  out.push({pos:g.attributes.position.array,nor:g.attributes.normal.array,color:g.attributes.color.array,index:Array.from({length:n},(_,i)=>i),mats:g.attributes.aM.array});
  const R={pos:[],nor:[],color:[],index:[],mat:[],lean:[]};
  for(const p of out){const b=R.pos.length/3;
    for(let i=0;i<p.pos.length;i+=3){const x=p.pos[i],y=p.pos[i+1],z=p.pos[i+2],w=stand?step(-.5,.6,y):step(.08,.6,y)*(1-step(.12,.34,-z)*(1-step(.56,.64,y)));   // the hands on the wheel and the legs stay put
      R.pos.push(SEAT[0]+x*SIZE,SEAT[1]+y*SIZE,SEAT[2]+z*SIZE);R.nor.push(p.nor[i],p.nor[i+1],p.nor[i+2]);R.lean.push(w);R.mat.push(p.mats?p.mats[i/3]:p.mat);R.color.push(p.color[i],p.color[i+1],p.color[i+2])}
    for(const i of p.index)R.index.push(b+i)}
  shadeCreases(R);return kept[key]=R}

function shadeCreases(R){                                           // soft shadow baked into the colours, from a coarse grid of filled cells
  const S=.045,G=new Map(),K=(x,y,z)=>(Math.floor(x/S)+99)*40000+(Math.floor(y/S)+99)*200+Math.floor(z/S)+99,P=R.pos,N=R.nor;
  for(let i=0;i<P.length;i+=3)G.set(K(P[i]-N[i]*.012,P[i+1]-N[i+1]*.012,P[i+2]-N[i+2]*.012),1);
  const dirs=[[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75],[.55,.55],[-.55,-.55],[.55,-.55],[-.55,.55]];
  const o=new Float32Array(P.length/3);
  for(let i=0;i<P.length;i+=3){const n=[N[i],N[i+1],N[i+2]],u=Math.abs(n[1])<.9?[n[2],0,-n[0]]:[0,-n[2],n[1]],l=Math.hypot(...u)||1;u[0]/=l;u[1]/=l;u[2]/=l;const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];let hit=0;
    for(const[a,b]of dirs)for(const t of[.075,.13,.2])if(G.has(K(P[i]+(n[0]+u[0]*a+v[0]*b)*t,P[i+1]+(n[1]+u[1]*a+v[1]*b)*t,P[i+2]+(n[2]+u[2]*a+v[2]*b)*t))){hit+=1.15-t*3;break}
    o[i/3]=hit/9}
  // smooth it over the triangles so the grid does not show
  for(let pass=0;pass<4;pass++){const s=Float32Array.from(o),c=new Float32Array(o.length).fill(1),I=R.index;for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],d=I[i+2],m=o[a]+o[b]+o[d];s[a]+=m;s[b]+=m;s[d]+=m;c[a]+=3;c[b]+=3;c[d]+=3}for(let i=0;i<o.length;i++)o[i]=s[i]/c[i]}
  for(let i=0;i<o.length;i++){const k=1-.72*Math.min(1,o[i]*1.15);for(let j=0;j<3;j++)R.color[i*3+j]*=k}}
