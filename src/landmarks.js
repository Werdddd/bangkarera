/* ---------- landmarks, in simple shapes after photos of the real ones. Front at z = 0 facing +z, unless turned ---------- */
const pane=(m,x,y,z,w,h,c='#2b4a48')=>m.mat(2).box(x,y,z,w,h,.1,c).mat(3);
// a filled arch standing at height y: straight sides, round top
function arch(m,x,y,z,w,h,col,mat=3){const r=w/2,n=14,P=[[x-r,y],[x+r,y]];for(let i=0;i<=n;i++){const a=i/n*Math.PI;P.push([x+Math.cos(a)*r,y+h-r+Math.sin(a)*r])}
  m.mat(mat);for(let i=1;i<P.length-1;i++)m.tri([...P[0],z],[...P[i],z],[...P[i+1],z],col);m.mat(3)}
function rim(m,x,y,z,w,h,t,col){const r=w/2+t/2,n=14;for(const s of[-1,1])m.box(x+s*r,y,z,t,h-w/2,.4,col);
  for(let i=0;i<n;i++){const p=[i,i+1].flatMap(k=>{const a=k/n*Math.PI;return[[x+Math.cos(a)*(r-t/2),y+h-w/2+Math.sin(a)*(r-t/2)],[x+Math.cos(a)*(r+t/2),y+h-w/2+Math.sin(a)*(r+t/2)]]});m.quad([...p[0],z+.2],[...p[1],z+.2],[...p[3],z+.2],[...p[2],z+.2],col)}}
const cross=(m,x,y,z,h,c)=>m.box(x,y,z,h*.11,h,h*.11,c).box(x,y+h*.6,z,h*.6,h*.11,h*.11,c);
const gable=(m,w,y,r,z0,z1,col,mat=0)=>{m.mat(mat);for(const z of[z0,z1])m.tri([-w/2,y,z],[w/2,y,z],[0,y+r,z],col);m.mat(3)};
const roof=(m,w,y,r,z0,z1,col)=>{for(const s of[-1,1])m.yero([0,y+r,z0],[0,y+r,z1],[s*w/2,y,z1],[s*w/2,y,z0],col,Math.round(Math.abs(z1-z0)))};

export const LANDMARKS={
  cityhall(m){const g='#c9c8c2',d='#a9a8a2';
    m.mat(3).box(0,0,-13,50,17,17,g).mat(3);
    for(const s of[-1,1]){m.mat(3).box(s*18.5,0,-3.6,13,18,7,g).mat(3).box(s*18.5,18,-3.6,13.8,.5,7.8,'#8a5a42');   // glass wings
      for(let y=5;y<17;y+=2.05)for(let i=0;i<5;i++)pane(m,s*(14.3+i*2.1),y,-.06,1.9,1.85,y%4<2?'#31564f':'#26443f');
      for(let y=.8;y<4;y+=2)pane(m,s*18.5,y,-.06,9,1.3,'#26383a')}
    for(let y=11.2;y<16;y+=2.2)for(let i=-5;i<=5;i++)pane(m,i*2.05,y,-4.4,1.9,2,'#33625a');
    m.box(0,14.4,-3.9,21,1.9,1,'#d98a3d');for(const s of[-1,1])m.box(s*10.8,9.6,-3.7,1.2,7.2,1.2,'#b5432f');       // orange balcony between red posts
    m.mat(3).box(0,7.6,-1.6,24,2.9,5,'#dddcd6').box(0,0,-3.6,24,4.6,1,d).box(0,4.6,-2,25,.8,5.4,d).mat(3).box(0,5.4,-3.4,23,2.2,.4,'#23292b');
    for(const s of[-1,1])m.mat(3).box(s*11.4,0,0,1.6,7.6,1.8,d).mat(3);
    for(let k=0;k<2;k++)for(let i=0;i<12;i++){const p=j=>{const a=j/12*Math.PI,r=8.6-k*1.6;return[Math.cos(a)*r,17+Math.sin(a)*r*.5,-5]};m.tube(p(i),p(i+1),.16,.16,'#8f989b',6)}   // round metal arch on the roof
    for(let i=1;i<12;i++){const a=i/12*Math.PI;m.tube([Math.cos(a)*7,17+Math.sin(a)*3.5,-5],[Math.cos(a)*8.6,17+Math.sin(a)*4.3,-5],.08,.08,'#8f989b',5)}
    m.tube([0,10,1.4],[0,25,1.4],.12,.07,'#d5d8da').quad([0,24.8,1.4],[3.6,24.6,1.7],[3.6,23.7,1.7],[0,23.9,1.4],'#2350a0').quad([0,23.9,1.4],[3.6,23.7,1.7],[3.6,22.8,1.7],[0,23,1.4],'#b8232f').tri([0,24.8,1.45],[1.4,23.9,1.6],[0,23,1.45],'#f4f1e6')},

  sanjose(m){const st='#a39a88',lt='#d5cdbd',tr='#7c5a4c';
    m.mat(4).box(0,0,-24,30,11.4,44,st).mat(3);roof(m,32,11.4,6.6,-47,-1.5,'#6f5a50');gable(m,30,11.4,6.4,-46,-1.6,lt);
    m.mat(4).box(0,0,-1.1,37,11.6,2.2,st).mat(3).box(0,11.4,-1,38,.7,2.9,lt).box(0,.1,-.9,37.6,1.1,2.5,tr);              // wide stone front
    gable(m,31,12.1,6.8,-1.8,.1,lt);for(const s of[-1,1])m.tube([s*16.2,12.1,.2],[0,19.2,.2],.42,.42,tr,6);
    arch(m,0,13,.24,3.6,3.4,'#4c4640');for(const s of[-1,1])arch(m,s*4.6,13,.24,2.4,2.4,'#4c4640');for(let i=-3;i<=3;i++)m.box(i*1.9,12.2,.5,.16,1.1,.16,lt);
    m.mat(4).box(0,0,1.2,13.4,10.4,2.6,'#b0a693').mat(3).box(0,10.2,1.2,14.2,.8,3.2,lt).box(0,.1,1.2,14,1.2,3.1,tr);       // the porch
    for(const s of[-1,1])m.box(s*5.6,0,2.7,1.5,10.6,.6,lt).box(s*17.2,0,.2,1.6,11.5,.6,lt).box(s*8.4,0,.1,.9,11.5,.4,lt);
    arch(m,0,0,2.56,6.4,8.2,'#201b18');rim(m,0,0,2.56,6.4,8.2,.9,lt);
    for(const s of[-1,1]){arch(m,s*12.8,0,.06,3.6,5.6,'#241e1a');rim(m,s*12.8,0,.06,3.6,5.6,.5,lt);arch(m,s*12.8,7,.06,1.7,2.9,'#33424a',2);rim(m,s*12.8,7,.06,1.7,2.9,.35,lt)}
    m.mat(4).box(13,0,-9,6.4,17,6.4,st).mat(3).box(13,17,-9,7.2,.6,7.2,lt);                                                  // bell tower
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])m.box(13+a*2.1,17.6,-9+b*2.1,1.1,4.6,1.1,lt);m.box(13,22,-9,5.8,.6,5.8,lt).box(13,19,-9,1.2,1.5,1.2,'#6b5a34');
    for(let i=0;i<8;i++){const a=i/8*6.2832,b=(i+1)/8*6.2832;m.tri([13+Math.cos(a)*2.6,22.6,-9+Math.sin(a)*2.6],[13+Math.cos(b)*2.6,22.6,-9+Math.sin(b)*2.6],[13,25.4,-9],'#8d8474',i%2?1:.86)}
    cross(m,13,25.2,-9,2,'#e8e2d2');cross(m,0,19.2,-.6,2.6,'#e8e2d2')},

  church(m){const w='#e4e1d8',go='#a88a3a';                                                                                  // San Roque: white tiles, gold edges
    m.mat(0).box(0,0,-14,21,10.6,26,w).mat(3);gable(m,21,10.6,5.6,-27,0,w);roof(m,23.5,9.9,6.6,-27.6,.7,'#7c6440');
    for(const s of[-1,1])m.box(s*10.3,0,.1,1.5,11,1,go).tube([s*11.4,10.4,.5],[0,16.6,.5],.5,.5,go,6);
    for(let y=1.6;y<13;y+=1.5)m.box(0,y,.02,Math.min(19,(16.2-y)*3.6),.05,.06,'#b7b3a8');
    arch(m,0,3.6,.1,9,9.4,'#4f6f86',2);rim(m,0,3.6,.1,9,9.4,.8,go);m.box(0,7.7,.2,9,1.5,.2,w).box(0,3.2,.4,11.4,.6,1,go);
    const hue=['#a8503a','#c9a13a','#3f7a6a','#5a5f9a','#b8743c'];for(let i=0;i<7;i++){m.mat(2).box(-3.6+i*1.2,3.9,.2,1,3.6,.1,hue[i%5]);if(i>0&&i<6)m.box(-3.6+i*1.2,9.4,.2,1,2.6-Math.abs(i-3)*.55,.1,hue[(i+2)%5])}m.mat(3);
    m.box(0,2.2,1.3,22,.35,3.2,'#7c6440');for(let i=-3;i<=3;i+=2)m.box(i*3.2,0,2.5,.6,2.2,.6,go);arch(m,0,0,.12,4,2.2,'#2b2622');
    m.mat(0).box(-14.5,0,-3.4,5.4,15,5.4,w).mat(3);for(const s of[-1,1])m.box(-14.5+s*2.6,0,-.7,.5,15,.5,go);arch(m,-14.5,9,-.66,2.4,4.4,'#8a5a3a',2);rim(m,-14.5,9,-.66,2.4,4.4,.35,go);   // bell tower
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])m.box(-14.5+a*1.9,15,-3.4+b*1.9,1,3.6,1,w);m.ball(-14.5,18.6,-3.4,2.8,2.3,2.8,w,14).box(-14.5,16.2,-3.4,1.1,1.3,1.1,'#6b5a34');
    cross(m,-14.5,20.7,-3.4,2.2,'#d8d4c8');cross(m,0,16.6,.3,3.4,'#8f8a7c')},

  // A Bombastik pumping station, after the one on C-4 Road: red walls, green doors and flat roof, on a base above the flood. The outlet is at x = 3.3
  pump(m){const R='#cf2f28',G='#1d7a56',L='#2a9a6c',C='#aaa498',P='#8f979a';
    m.mat(0).box(0,0,-2.95,9.2,4,5.9,C).mat(3).box(0,3.85,-2.95,9.4,.18,6.1,'#bdb7aa');                                                  // base
    m.mat(7).box(-1.1,4,-3.5,6.4,3.55,4.2,R).mat(3).box(-1.1,4,-1.25,6.6,.22,.5,'#b9261f').box(-1.1,4,-.95,6.6,.12,.5,'#b9261f');           // walls and steps
    m.mat(7).box(-1.1,7.55,-3.05,7.6,.42,5.5,G).mat(3).box(-1.1,7.97,-3.05,7.2,.05,5.1,'#2b8f67').tube([-1.1,7.9,-.9],[-1.1,8.4,-.9],.07,.07,P,6);   // flat roof with a lamp on it
    m.box(-1.1,4.22,-1.38,2.2,2.45,.06,'#15201d');for(const s of[-1,1]){m.box(-1.1+s*1.62,4.2,-1.26,1.05,2.5,.08,L);                         // doors, folded open
      for(const y of[4.32,5.5])m.box(-1.1+s*1.62,y,-1.2,.85,1.02,.04,G);m.box(-1.1+s*1.18,5.35,-1.17,.06,.3,.08,'#d5d8d6')}
    m.box(-1.1,4.3,-1.36,.9,1.7,.05,'#51605f').box(-1.35,5.2,-1.33,.14,.14,.04,'#e8453a').box(-.95,5.2,-1.33,.14,.14,.04,'#3dff9a');         // control panel inside
    for(let i=0;i<4;i++)m.box(-4.33,5.1+i*.42,-3.4,.06,.2,1.9,'#4a1512').box(2.13,5.1+i*.42,-4.4,.06,.2,1.3,'#4a1512');                       // vents
    m.mat(4).box(3.3,4,-1.75,2.2,1.05,3.1,'#9c968a').mat(7).box(3.3,5,-1.35,1.85,1.25,2.8,L).mat(3).box(3.3,5.12,.02,1.5,.98,.1,'#0e1614').box(3.3,6.25,-1.35,2,.1,2.95,G);   // the green outlet box
    m.tube([2.05,6.75,-3.6],[3.3,6.75,-3.6],.42,.42,P,12).tube([3.3,6.75,-3.7],[3.3,6.15,-1.9],.42,.42,P,12).tube([2.12,6.75,-3.6],[2.28,6.75,-3.6],.56,.56,'#6f777a',12);     // big pipe into it
    for(const x of[-3.9,-3])m.tube([x,.2,.12],[x,4.3,.12],.24,.24,P,10).tube([x,4.3,.12],[x,4.5,-1.4],.24,.24,P,10).tube([x,2.6,.12],[x,2.8,.12],.34,.34,'#6f777a',10);          // pipes that suck up the flood
    for(const[a,b]of[[-2.5,1.9]]){for(let x=a;x<=b+.01;x+=(b-a)/4)m.tube([x,4,-.12],[x,4.95,-.12],.035,.035,'#e8c53a',5);for(const y of[4.5,4.95])m.tube([a,y,-.12],[b,y,-.12],.035,.035,'#e8c53a',5)}},

  // M/S Noah, the ship-shaped building on Sampaguita Street. The bow points to +z
  ship(m){const S=[];for(let i=0;i<=22;i++){const t=i/22;S.push([-19+t*38,5*Math.pow(Math.min(1,(1-t)*2.3),.62)*Math.min(1,.8+t*2),8.6+3.4*Math.pow(Math.max(0,t-.55)/.45,2)])}
    const flare=(w,y,t)=>w*(t>.6?.55+.45*Math.min(1,y/9):.93+.07*Math.min(1,y/6));
    for(let i=0;i<22;i++){const[a,w,h]=S[i],[b,v,k]=S[i+1],t=i/22,u=(i+1)/22;for(const s of[-1,1]){const L=[[0,'#b3262c'],[.27,'#b3262c'],[.62,'#1c4fa8'],[1,'#2058b8']];
      for(let q=0;q<3;q++){const y0=L[q][0]*h,y1=L[q+1][0]*h,z0=L[q][0]*k,z1=L[q+1][0]*k,rk=y=>Math.max(0,t-.6)*y*.32,rj=y=>Math.max(0,u-.6)*y*.32;
        m.quad([s*flare(w,y0,t),y0,a+rk(y0)],[s*flare(v,z0,u),z0,b+rj(z0)],[s*flare(v,z1,u),z1,b+rj(z1)],[s*flare(w,y1,t),y1,a+rk(y1)],L[q+1][1])}
      m.quad([s*w,h,a+Math.max(0,t-.6)*h*.32],[s*v,k,b+Math.max(0,u-.6)*k*.32],[s*v,k+.5,b+Math.max(0,u-.6)*k*.32],[s*w,h+.5,a+Math.max(0,t-.6)*h*.32],'#e8e8e4')}
      m.quad([-w,h-.4,a],[w,h-.4,a],[v,k-.4,b],[-v,k-.4,b],'#8f9a90')}
    m.quad([-S[0][1],0,-19],[S[0][1],0,-19],[S[0][1],8.6,-19],[-S[0][1],8.6,-19],'#1c4fa8').ball(0,1.3,20.4,1.2,1.2,2.6,'#b3262c');
    const W='#e6e6e0';let y=8.2;for(const[l,z,w]of[[27,-4,8.6],[21,-3,7.6],[9,2.5,6.4]]){m.box(0,y,z,w,2.9,l,W).box(0,y+2.9,z,w+1.2,.22,l+1.6,'#d5d5ce');      // three white decks
      for(const s of[-1,1])for(let k=-l/2+1.4;k<l/2-.8;k+=1.9)m.mat(2).box(s*w/2,y+1,z+k,.12,1.2,1.3,'#23363f').mat(3);
      for(let k=-2;k<=2;k++)m.mat(2).box(k*w*.18,y+1.1,z+l/2+.02,w*.15,1.2,.1,'#23363f').mat(3);
      for(const s of[-1,1])m.tube([s*(w/2+.5),y+4,z-l/2],[s*(w/2+.5),y+4,z+l/2+.6],.06,.06,'#f2f2ee',5);y+=3.1}
    m.box(0,y,-6,2.6,3.4,3,'#1c4fa8').box(0,y+2.3,-6,2.7,.6,3.1,'#e8c53a').tube([0,y,3],[0,y+6,3],.14,.07,'#e8e8e4').tube([-1.6,y+3.6,3],[1.6,y+3.6,3],.06,.06,'#e8e8e4');
    for(const s of[-1,1])m.tube([s*4.1,8.6,10.8],[s*4.2,6.4,11],.16,.16,'#15202c').tube([s*4.6,6.5,10.2],[s*3.9,6.5,11.9],.16,.16,'#15202c')}};
// words on them: text, background, ink, width, height, then where it stands: x, y, z, turn
export const WORDS={
  cityhall:[['NAVOTAS CITY HALL','#dddcd6','#5d625f',17,1.9,0,9.05,.95,0]],
  sanjose:[['San Jose de Navotas','#d5cdbd','#4f3d33',11,.8,0,10.6,2.85,0]],
  pump:[['Bombastik','#1d7a56','#fff8ea',5.4,.92,-1.1,7.08,-1.33,0,'Pumping Station']],
  church:[],ship:[['M/S NOAH','#1f55b0','#f4f4ee',4,1,4.02,7.5,8,1.35],['M/S NOAH','#1f55b0','#f4f4ee',4,1,-4.02,7.5,8,-1.35]]};
