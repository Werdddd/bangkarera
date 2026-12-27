import * as THREE from 'three';
import {Mesher} from './mesher.js';
import {cap,ell,box,cut,both,sculpt} from './sculpt.js';
import {clamp} from './utils.js';
import {M} from './finish.js';

/* ---------- the people you can race as. Add one here and it shows up in the menu ---------- */
// skin, hair: colours. jaw, nose: width, 1 is average. soft: a softer brow. top.arms: none, short or long. legs: shorts or long. belly, bust, wide: body shape. print: on the back.
export const RIDERS=[
  {id:'nestor',jaw:.97,nose:1.15,name:'Mang Nestor',note:'Fisherman. He reads the tide better than any app',skin:'#85593d',hair:'#8d8a84',cut:'short',tache:true,old:1,hat:'salakot',top:{arms:'long',col:'#6f8fa6',check:1},legs:{kind:'shorts',col:'#4b4a40'},feet:'#30566e'},
  {id:'liza',soft:1,jaw:.88,nose:.92,name:'Ate Liza',note:'Nurse. Commutes by boat every high tide',skin:'#b58763',hair:'#1a1210',cut:'tail',hat:'cap',hatCol:'#f4efe2',bust:.55,wide:.92,lips:'#a5484a',top:{arms:'short',col:'#1f9a93'},legs:{kind:'long',col:'#2a3448'},feet:'#e8e4da',print:['LIZA','']},
  {id:'jun',jaw:.96,name:'Jun-jun',note:'Point guard. Quick hands on and off the court',skin:'#946848',hair:'#15100e',cut:'fade',hat:'none',wide:.95,top:{arms:'none',col:'#c9302c',edge:'#fff4dc'},legs:{kind:'shorts',col:'#c9302c'},feet:'#20242a',print:['NAVOTAS','7']},
  {id:'nena',soft:1,jaw:1.04,nose:1.12,name:'Aling Nena',note:'Fish port vendor. Up at 2 a.m., never late',skin:'#a37652',hair:'#241815',cut:'bun',hat:'scarf',hatCol:'#c43d5b',bust:.9,belly:.035,wide:1.05,lips:'#9c4242',top:{arms:'short',col:'#6a4a8c',dots:1},apron:'#e9dfc6',legs:{kind:'long',col:'#3a3a48'},feet:'#d8b13a'},
  {id:'rey',jaw:1.05,nose:1.1,name:'Kuya Rey',note:'Rescue volunteer. First boat out when it floods',skin:'#8d6243',hair:'#17110f',cut:'short',hat:'helmet',hatCol:'#f1efe8',wide:1.06,vest:'#f0621c',top:{arms:'long',col:'#27384f'},legs:{kind:'long',col:'#23272e'},feet:'#16181b',print:['RESCUE','']},
  {id:'ising',soft:1,jaw:.92,name:'Lola Ising',note:'Has raced these streets since they were dry',skin:'#ac7f5d',hair:'#c9c6c0',cut:'bun',old:1,glasses:true,hat:'none',bust:.6,belly:.02,wide:.92,lips:'#a0524c',coat:true,top:{arms:'long',col:'#f2c21f'},legs:{kind:'long',col:'#54606e'},feet:'#2f7f6a'}];

export const SEAT=[0,.56,1.06],SIZE=1.2,GRIP=[.14,.335,.42];         // where riders sit in every boat, and the hand on the tiller
export const world=p=>p.map((v,i)=>SEAT[i]+v*SIZE);
const C=h=>Mesher.col(h),shade=(h,k)=>{const c=C(h).clone();return c.multiplyScalar(k)},mixc=(a,b,t)=>C(a).clone().lerp(C(b),t);
const wob=(x,y,z)=>Math.sin(x*31+y*17+Math.sin(z*23)*1.7)*Math.sin(y*37-z*29+Math.sin(x*19)*2);
const on=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),step=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

// All sizes below are metres for a real person sitting on y = 0 and facing -z.
function parts(r,q){                                                // q: 1 for close up, larger for rougher and faster
  const out=[],add=(cell,mat,col,shapes,more)=>out.push(sculpt({cell:cell*(cell<.005?Math.sqrt(q):q),mat,col:C(col),shapes,...more}));
  const W=r.wide||1,belly=r.belly||0,bust=r.bust||0,sho=.182*W,skin=r.skin,red=mixc(skin,'#a8503c',.18),dark=shade(skin,.72);
  const SR=[sho,.515,.005],ER=[.275*W,.325,.13],WR=[.178,.378,.335],SL=[-sho,.515,.005],EL=[-.285*W,.31,-.075],WL=[-.172,.232,-.262];
  const KN=[.135,.13,-.385],AN=[.135,-.262,-.47],HIP=[.085,.075,.005];

  // head
  const h=(x,y,z)=>[x*1.09,.758+y,-.05+z],lip=r.lips?C(r.lips):mixc(skin,'#8c3b32',.5),o=r.old?1:0,J=r.jaw||1,Y=r.nose||1,f=r.soft?1:0;
  add(.0043,M.skin,skin,[
    ell(h(0,.02,.012),[.08,.086,.092]),ell(h(0,-.034,-.024),[.061*J,.071,.064],.045),cap(h(-.016,-.088,-.054),h(.016,-.088,-.054),.02,.02,.035),
    ...both(cap(h(.045*J,-.05,-.002),h(.023*J,-.085,-.043),.019,.017,.04),ell(h(.038,-.022,-.064),[.022,.02+f*.003,.02],.035,red)),
    cap(h(-.03,.026,-.082),h(.03,.026,-.082),.011-f*.003,.011-f*.003,.022),
    ...both(cut(ell(h(.031,.004,-.098),[.0185,.0142,.017],.013))),
    ...both(ell(h(.031,.0122,-.0765),[.0168,.0078,.0145],.004,dark),ell(h(.031,-.0098,-.0765),[.0155,.0058,.0125],.005)),
    cap(h(0,.012,-.088),h(0,-.026,-.106),.0075,.0105,.014),ell(h(0,-.031,-.1065),[.013*Y,.0115,.0115],.009,red),...both(ell(h(.0135*Y,-.034,-.097),[.0095,.0085,.0105],.006,red)),
    ...both(cut(ell(h(.0065,-.0425,-.1035),[.0042,.0035,.0055],.003))),
    ell(h(0,-.063,-.0775),[.02,.012,.0105],.016),
    ...both(ell(h(.076,-.004,.01),[.0085,.031,.019],.007,red),cut(ell(h(.0855,-.002,.006),[.005,.017,.0095],.004))),
    ...(o?both(cut(cap(h(.02,-.036,-.1),h(.031,-.062,-.09),.0022,.0014,.008))):[]),
    cap([0,.53,.012],h(0,-.06,.012),.057*W,.052*W,.03),...both(cap([.016,.585,-.04],h(.045,-.06,.012),.009,.012,.02))],
    {bend:o?(x,y,z)=>y>.795&&z<-.09?.0007*Math.sin(y*520+Math.sin(x*60)):0:null,
     paint:(x,y,z,c)=>r.cut==='bun'||r.cut==='tail'||y>.728||z>-.1||y<.65?null:c.map((v,i)=>v*[.9,.92,.95][i])});   // a little beard shadow
  add(.0024,M.skin,skin,[...both(cap(h(.002,-.0597,-.0905),h(.0135,-.0592,-.0895),.0046,.004,.005,lip),cap(h(.0135,-.0592,-.0895),h(.0265,-.0585,-.0835),.004,.0022,.005,lip),cap(h(0,-.0678,-.0893),h(.0125,-.0665,-.0885),.0055,.0048,.005,lip),cap(h(.0125,-.0665,-.0885),h(.0255,-.0602,-.083),.0048,.0022,.005,lip)),...both(cut(cap(h(0,-.0638,-.0965),h(.014,-.0628,-.0948),.0014,.0013,.002)),cut(cap(h(.014,-.0628,-.0948),h(.029,-.0592,-.0865),.0013,.001,.002)))]);
  // eyes are real balls, so the iris stays sharp
  const m=new Mesher();
  for(const s of[-1,1]){const e=h(s*.0305,.0015,-.0755),R=.0128,ring=[0,.17,.19,.46,.52,.9,1.5],tone=['#0a0706','#0a0706','#3a2012','#28150b','#e6ddd2','#dccfc4'];m.mat(M.eye);
    for(let i=0;i<6;i++)for(let k=0;k<18;k++){const P=(a,t)=>[e[0]+Math.sin(a)*Math.cos(t)*R,e[1]+Math.sin(a)*Math.sin(t)*R,e[2]-Math.cos(a)*R],t=k/9*Math.PI,u=(k+1)/9*Math.PI;m.quad(P(ring[i],t),P(ring[i],u),P(ring[i+1],u),P(ring[i+1],t),tone[i])}
    m.mat(M.hair);const brow=[[.0145,.0275,-.0955],[.025,.0315,-.0935],[.036,.031,-.0885],[.0475,.0245,-.0785]].map(p=>h(p[0]*s,p[1],p[2]));
    for(let i=0;i<3;i++)m.tube(brow[i],brow[i+1],[.0028,.0034,.0026][i]*(1-f*.3),[.0034,.0026,.001][i]*(1-f*.3),r.hair,6)}
  if(r.tache)for(const s of[-1,1])m.tube(h(s*.002,-.0505,-.102),h(s*.016,-.053,-.0965),.0045,.004,r.hair,7).tube(h(s*.016,-.053,-.0965),h(s*.027,-.061,-.083),.004,.0014,r.hair,7);
  if(r.glasses){m.mat(M.metal);for(const s of[-1,1]){const g=k=>h(s*(.031+Math.cos(k)*.0215),.001+Math.sin(k)*.0175,-.1015+Math.abs(Math.cos(k))*.002);for(let k=0;k<20;k++)m.tube(g(k/10*Math.PI),g((k+1)/10*Math.PI),.0013,.0013,'#6d4a2a',5);m.tube(h(s*.053,.004,-.099),h(s*.08,.006,.004),.0012,.0012,'#6d4a2a',5)}m.tube(h(-.0095,.004,-.1015),h(.0095,.004,-.1015),.0013,.0013,'#6d4a2a',5)}

  // hair and hats
  const strand=(x,y,z)=>.0016*Math.sin(x*420+Math.sin(z*60+y*40)*3)+.0014*Math.sin((x+z)*230+y*90),covered=r.hat==='helmet'||r.hat==='scarf';
  const low=r.cut==='tail'||r.cut==='bun'?-.075:-.045,face=cut(ell(h(0,-.05,-.098),[.071,.108,.076],.012)),ears=both(cut(ell(h(.082,-.012,-.004),[.022,.036,.03],.01)));
  if(!covered||r.cut!=='bun')add(.0058,M.hair,r.hair,[ell(h(0,.026,.016),r.cut==='fade'?[.0775,.098,.096]:[.081,.094,.1]),
    ...(r.cut==='fade'?[ell(h(0,.082,-.012),[.058,.03,.072],.025)]:[]),ell(h(0,-.03,.045),[.066,.06,.056],.03),face,...ears,cut(box(h(0,low-.1,.02),[.2,.1,.2],.005,.012)),
    ...(r.cut==='tail'?[cap(h(0,.03,.1),h(0,.012,.135),.02,.026,.012),cap(h(0,.012,.135),h(.006,-.1,.152),.028,.024,.02),cap(h(.006,-.1,.152),h(0,-.19,.135),.024,.007,.02)]:[]),
    ...(r.cut==='bun'?[ell(h(0,.045,.115),[.043,.04,.036],.012)]:[])],{bend:strand});
  if(r.hat==='cap'){add(.0062,M.cloth,r.hatCol,[ell(h(0,.035,.012),[.0885,.085,.106]),cut(box(h(0,-.072,.01),[.2,.1,.2],.002,.004)),cut(ell(h(0,.022,.12),[.03,.018,.04],.004)),
      cap(h(-.045,.03,-.115),h(.045,.03,-.115),.008,.008,.012),cap(h(-.035,.026,-.145),h(.035,.026,-.145),.007,.007,.04),ell(h(0,.121,.012),[.008,.005,.008],.002)]);}
  if(r.hat==='helmet'){add(.0066,M.plastic,r.hatCol,[ell(h(0,.036,.012),[.1,.1,.122]),cut(box(h(0,-.082,.01),[.2,.1,.2],.002,.004)),cap(h(-.05,.022,-.112),h(.05,.022,-.112),.006,.006,.012),cap(h(0,.137,-.06),h(0,.137,.08),.008,.008,.018)]);
    m.mat(M.cloth);for(const s of[-1,1])m.tube(h(s*.092,.02,.01),h(s*.064,-.07,-.015),.004,.004,'#20242a',6).tube(h(s*.064,-.07,-.015),h(0,-.117,-.05),.004,.004,'#20242a',6);m.mat(M.metal).tube(h(0,.06,-.109),h(0,.06,-.128),.018,.021,'#23272b',12).mat(M.eye).ball(...h(0,.06,-.127),.017,.017,.006,'#fff6d8',12)}
  if(r.hat==='scarf')add(.0062,M.cloth,r.hatCol,[ell(h(0,.03,.018),[.085,.095,.104]),ell(h(0,-.02,.055),[.07,.05,.058],.03),cut(ell(h(0,-.05,-.1),[.074,.108,.078],.008)),...both(cut(ell(h(.085,-.02,-.006),[.022,.034,.03],.008)),cap(h(.006,-.03,.108),h(.04,-.085,.135),.011,.005,.01)),ell(h(0,-.028,.112),[.016,.013,.012],.008)],
    {bend:(x,y,z)=>.0018*Math.sin(y*150-z*110+Math.sin(x*70)),paint:(x,y,z,c)=>Math.sin(x*190)*Math.sin(y*190)*Math.sin(z*190)>.32?[.85,.78,.62]:c});
  if(r.hat==='salakot'){m.mat(M.straw);const N=48,rows=[[0,.212],[.03,.203],[.08,.178],[.14,.142],[.195,.105],[.228,.086],[.234,.08]],P=(i,k,d=0)=>{const a=i/N*2*Math.PI;return h(Math.cos(a)*rows[k][0],rows[k][1]-.02+d,.008+Math.sin(a)*rows[k][0])};
    for(let i=0;i<N;i++)for(let k=0;k<6;k++)m.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),k===5?'#7d5a2c':(i+k)%2?'#c39c5c':'#b58d4e').quad(P(i,k,-.006),P(i+1,k,-.006),P(i+1,k+1,-.006),P(i,k+1,-.006),'#6e5230');
    for(let i=0;i<8;i++)for(let k=1;k<5;k++)m.tube(P(i*6,k,.002),P(i*6,k+1,.002),.0028,.0028,'#8a6431',5);for(const s of[-1,1])m.tube(h(s*.085,.09,0),h(s*.06,-.07,-.02),.002,.002,'#3a2c1e',5).tube(h(s*.06,-.07,-.02),h(0,-.117,-.055),.002,.002,'#3a2c1e',5)}

  // arms and hands
  const bare=r.top.arms==='none',long=r.top.arms==='long',nail=mixc(skin,'#e8b9a0',.45),arms=[];
  if(!long)arms.push(...(bare?[ell([sho,.51,.005],[.047,.05,.047],.03),ell([-sho,.51,.005],[.047,.05,.047],.03)]:[]),cap(on(SR,ER,.05),ER,.044*W,.037,.02),cap(SL,EL,.044*W,.037,.02),ell(on(SR,ER,.55),[.043*W,.07,.046],.03),ell(on(SL,EL,.55),[.043*W,.07,.046],.03),
    cap(ER,WR,.036,.0245,.02),cap(EL,WL,.036,.0245,.02),ell(on(ER,WR,.25),[.04,.036,.055],.03),ell(on(EL,WL,.25),[.04,.036,.055],.03));
  else arms.push(cap(on(ER,WR,.8),WR,.027,.0245,.01),cap(on(EL,WL,.8),WL,.027,.0245,.01));
  arms.push(cap(WR,[.163,.367,.375],.0235,.024,.02),cap([.163,.367,.375],[.158,.363,.44],.021,.019,.02),cap(WL,[-.16,.214,-.31],.0235,.025,.02),cap([-.17,.206,-.335],[-.125,.208,-.335],.017,.017,.02),
    cap([.172,.352,.375],[.174,.322,.397],.0125,.0105,.01),cap([.174,.322,.397],[.152,.309,.405],.0105,.0085,.005,nail),cap([-.13,.208,-.3],[-.095,.195,-.325],.0125,.0105,.01),cap([-.095,.195,-.325],[-.084,.182,-.345],.0105,.0085,.005,nail));
  for(let i=0;i<4;i++){const z=.379+i*.0195,R=[.0095,.0102,.0098,.0084][i];
    arms.push(cap([.152,.368,z],[.119,.357,z],R*1.1,R,.006),cap([.119,.357,z],[.112,.329,z],R,R*.95,.003),cap([.112,.329,z],[.13,.311,z],R*.95,R*.85,.003,nail));
    const x=-.177+i*.0185,e=[.006,0,-.002,.004][i];arms.push(cap([x+.004,.206,-.335],[x,.204,-.375+e],R*1.1,R,.005),cap([x,.204,-.375+e],[x-.001,.19,-.405+e],R,R*.95,.003),cap([x-.001,.19,-.405+e],[x-.001,.169,-.42+e],R*.95,R*.8,.003,nail))}
  add(.0062,M.skin,skin,arms);
  // clothes
  const folds=(x,y,z)=>{const e=Math.min(Math.hypot(x-ER[0],y-ER[1],z-ER[2]),Math.hypot(x-EL[0],y-EL[1],z-EL[2])),k=.5+.9*Math.exp(-e*e*160)+.8*Math.exp(-((y-.17)**2)*190);return.0031*k*wob(x*1.1,y*1.5,z*1.1)+.0014*Math.sin(y*95+Math.sin(x*26+z*31)*2.4)*k};
  const body=(g=0)=>[ell([0,.11,.005],[.16*W+belly*.6+g,.115+g,.125+belly*.6+g]),ell([0,.26,-.012-belly*.5],[.14*W+belly*.7+g,.16,.106+belly+g],.09),ell([0,.43,-.002],[.158*W+g,.15,.1+g],.09),cap([-.135*W,.515,.005],[.135*W,.515,.005],.045+g,.045+g,.07),
    ...both(cap([.035,.572,.015],[.13*W,.533,.008],.034+g,.03+g,.05)),...(bust?both(ell([.068,.405,-.078],[.058,.056,.03+.03*bust+g],.05)):[])],neck=cut(cap([0,.598,-.022],[0,.76,-.08],.064,.075,.012));
  const sleeve=(a,b,w,t)=>t==='short'?[cap(a,on(a,b,.6),.053*W,.059,.035),cut(cap(on(a,b,.92),on(a,b,1.3),.07,.07,.006))]:[cap(a,b,.052*W,.047,.035),cap(b,on(b,w,.86),.047,.036,.02),cut(cap(on(b,w,1.08),on(b,w,1.5),.05,.05,.006))];
  const {col,check,dots,edge}=r.top,k4=edge&&C(edge),rgb=c=>[c.r,c.g,c.b];
  add(.0108,r.coat?M.plastic:r.print&&!r.vest?M.printed:check?M.check:dots?M.dots:M.cloth,col,[...body(r.coat?.014:0),...(bare?both(cut(ell([.2*W,.515,.005],[.052,.08,.07],.012))):[...sleeve(SR,ER,WR,r.top.arms),...sleeve(SL,EL,WL,r.top.arms)]),
    ...(r.coat?[cap([-.075,.6,.03],[0,.592,.085],.026,.032,.02),cap([.075,.6,.03],[0,.592,.085],.026,.032,.02),...both(cap([.075,.6,.03],[.04,.555,-.075],.022,.012,.02))]:[]),neck],
    {bend:(x,y,z)=>folds(x,y,z)*(r.coat?1.5:1),paint:(x,y,z,c)=>k4&&Math.abs(x)>.115&&y<.44&&Math.abs(z)<.03?rgb(k4):null});
  if(r.apron)add(.0105,M.cloth,r.apron,[...body(.012),cut(box([0,.35,.235],[.5,.6,.2],.01,.004)),cut(box([0,.75,-.1],[.5,.22,.4],.01,.01)),...both(cut(box([.24,.5,0],[.11,.14,.4],.02,.02))),neck],{bend:folds});
  if(r.vest)add(.0105,M.vest,r.vest,[...body(.034),cut(box([0,-.08,0],[.5,.2,.5],.01,.012)),...both(cut(ell([.235*W,.47,.005],[.075,.12,.085],.02))),cut(cap([0,.56,-.03],[0,.78,-.08],.07,.09,.015)),cut(box([0,.4,-.2],[.004,.4,.09],.002,.008))],
    {bend:(x,y,z)=>.004*Math.min(1,Math.abs(Math.sin(y*24+.6))*4)-.004});
  // legs and feet
  const shorts=r.legs.kind==='shorts',A=[.085,.07,-.01],end=on(A,KN,.8);
  add(.0115,M.cloth,r.legs.col,[ell([0,.075,.005],[.157*W+belly*.5,.09,.125+belly*.5]),...both(...(shorts?[cap(A,end,.088*W,.08,.05),cut(cap(on(A,KN,1.08),on(A,KN,1.4),.1,.1,.006))]:[cap(A,KN,.084*W,.061,.05),cap(KN,on(KN,AN,.9),.06,.05,.03),cut(cap(on(KN,AN,1.1),on(KN,AN,1.4),.06,.06,.006))]))],
    {bend:(x,y,z)=>.0038*wob(x*1.1,y*1.3,z*1.4)*(.6+Math.exp(-((z+.36)**2)*130)),paint:shorts&&k4?(x,y,z)=>Math.abs(x)>.16&&Math.abs(y-.075)<.022?rgb(k4):null:null});
  const foot=[cap(on(KN,AN,.85),AN,.034,.031,.02),cap(AN,[.135,-.297,-.455],.03,.027,.025),cap([.135,-.3,-.46],[.138,-.306,-.59],.027,.021,.03),cap([.116,-.308,-.585],[.158,-.31,-.575],.016,.014,.02)];
  for(let i=0;i<5;i++){const x=.111+i*.0125,l=[.655,.652,.644,.635,.624][i],R=[.0115,.0085,.0082,.0078,.0075][i];foot.push(cap([x,-.309,-.6],[x+.001,-.315,-l],R,R*.9,.005),ell([x+.001,-.309,-l-.003],[R*.6,R*.45,R*.55],.002,nail))}
  if(shorts)foot.push(cap(on(A,KN,.7),KN,.066,.05,.03),cap(KN,on(KN,AN,.5),.049,.043,.03),cap(on(KN,AN,.5),AN,.043,.031,.03),ell([.135,-.03,-.4],[.045,.095,.05],.04),ell([.135,.128,-.415],[.036,.038,.03],.02));
  add(.0068,M.skin,skin,both(...foot));
  add(.0068,M.rubber,r.feet,both(cap([.135,-.333,-.45],[.139,-.333,-.62],.036,.044,.02),cut(box([.137,-.29,-.54],[.2,.03,.3],.002,.003)),cut(box([.137,-.373,-.54],[.2,.03,.3],.002,.003)),
    cap([.122,-.3,-.628],[.138,-.281,-.585],.005,.005,.004),cap([.138,-.281,-.585],[.171,-.313,-.52],.0055,.0055,.004),cap([.138,-.281,-.585],[.103,-.313,-.52],.0055,.0055,.004)));
  return{out,m}}

/* ---------- one rider as plain arrays, already seated in boat coordinates ---------- */
const kept={};
export function rider(id,q=1,shirt){
  const key=[id,q,shirt].join();if(kept[key])return kept[key];
  let r=RIDERS.find(v=>v.id===id)||RIDERS[0];if(shirt)r=r.vest?r:{...r,top:{...r.top,col:shirt,check:null}};
  const{out,m}=parts(r,q),g=m.geo(true),n=g.attributes.position.count;
  out.push({pos:g.attributes.position.array,nor:g.attributes.normal.array,color:g.attributes.color.array,index:Array.from({length:n},(_,i)=>i),mats:g.attributes.aM.array});
  const R={pos:[],nor:[],color:[],index:[],mat:[],lean:[]};
  for(const p of out){const b=R.pos.length/3;
    for(let i=0;i<p.pos.length;i+=3){const x=p.pos[i],y=p.pos[i+1],z=p.pos[i+2],w=step(.08,.6,y)*(1-step(.1,.33,z));   // the hand on the tiller and the legs stay put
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
