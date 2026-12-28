/* ---------- one lot of houses, built the way they are in Navotas: narrow, tall, added to floor by floor ---------- */
// Local frame: the front is on z=0 facing +z, the depth runs towards -z. Upper floors may lean out over the street.
// Surfaces (see townMat): 0 painted wall, 1 roof sheet, 2 glass, 3 plain, 4 hollow blocks, 5 leaves, 6 boards, 7 new smooth wall
const PAINT=['#8fc2ae','#e0a493','#e6cd86','#a9c9dc','#e8dcc4','#d9b6bd','#b9cf95','#cfcabd','#e3b277','#7fb0b8','#d8d6cc','#c98a72','#9fb3cf','#efe6cf'];
const LOW=['#7c4038','#5f7f78','#8a8378','#a08a6a','#6d7f94','#9a6a58','#b0a795','#58705c'];
const TIMBER=['#8a6a4c','#74583f','#97806a','#6b5a4a','#7f9a92','#a58a62','#86705e'];
const SHEET=['#a4a8aa','#8c9296','#b2b0a8','#8a5a48','#5b7284','#64786a','#8d4b41'],PATCH=['#b9bdbd','#7a4a35','#8f6a50','#9a9c98'];
const STEEL=['#f0ede2','#3a4146','#2f5f58','#6b3a30','#35506e','#c9b98a'],CLOTH=['#e6e2d6','#b5483a','#456f94','#d1ab45','#c58a98','#6d9a86','#3c4a5c','#e0d2b8','#8d5f8f'],GLASS=['#24343a','#2b4a48','#2a4258','#3a3630'];
const NEW=[['#ece9e1','#4a4d50'],['#d9d6ce','#7a5a40'],['#f1ede2','#8a8f92'],['#c9c5bb','#3c3f42'],['#e9dfcb','#6d4f3a'],['#8e9396','#e9e6de'],['#dfe4e4','#35506e'],['#e6d3b8','#5a4a40']];   // modern houses: wall and accent
const FL=3.1;

// the glass of a window. Six in ten light up at dusk, chosen from where the window is
const glow=(m,x,y)=>{const h=Math.abs(Math.sin((m.o[0]+x)*12.9898+(m.o[2]+y)*78.233)*43758.5)%1;return h<.6?2.1+h*.5:2};
export function house(m,W,D,h,front){                               // returns places on the roof where people can stand, and walls where a shop sign fits
  let s=Math.abs(Math.round(m.o[0]*7919+m.o[2]*104729+W*331))%2147483646+1;   // its own random numbers, so a change here does not move anything else
  const r=()=>(s=s*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*r(),pick=a=>a[r()*a.length|0],yes=p=>r()<p,out={stand:[],signs:[]};

  /* small parts */
  const bar=(x,y,z,w,hh,col)=>{const a=x-w/2,b=x+w/2,f=z+w/2,k=z-w/2;m.quad([a,y,f],[b,y,f],[b,y+hh,f],[a,y+hh,f],col).quad([b,y,f],[b,y,k],[b,y+hh,k],[b,y+hh,f],col,.8).quad([a,y,k],[a,y,f],[a,y+hh,f],[a,y+hh,k],col,.8)};
  const rail=(x,y,z,w,t,col)=>m.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+t,z],[x-w/2,y+t,z],col).quad([x-w/2,y+t,z],[x+w/2,y+t,z],[x+w/2,y+t,z-t],[x-w/2,y+t,z-t],col,1.1);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function sheets(a,b,c,d,col,n){n=Math.ceil(n/3);m.mat(1);let run=0,k=col;for(let i=0;i<n;i++){if(run--<=0){run=r()*3|0;k=yes(.2)?pick(PATCH):col}   // corrugated sheets, some replaced over the years
      const t=i/n,u=(i+1)/n;m.quad(mix(a,b,t),mix(a,b,u),mix(d,c,u),mix(d,c,t),k,rr(.9,1.05))}m.mat(3)}
  function plant(x,y,z,k=1){m.mat(3).box(x,y,z,.24*k,.2*k,.22*k,pick(['#8d5a3b','#d8d4c8','#3b6c8a','#5a5a5a'])).mat(5);
    for(let i=0;i<9;i++){const a=rr(0,6.28),l=rr(.22,.5)*k,q=.07*k,c=Math.cos(a),n=Math.sin(a),t=rr(.25,.9),Y=y+.18*k;m.quad([x,Y,z],[x+c*l*.5*t-n*q,Y+l*.7,z+n*l*.5*t+c*q],[x+c*l*t,Y+l*rr(.75,1.1),z+n*l*t],[x+c*l*.5*t+n*q,Y+l*.7,z+n*l*.5*t-c*q],pick(['#5d8a3f','#7a9f4a','#4c7538','#8fae58']),rr(.8,1.2))}m.mat(3)}
  function washing(x,y,z,w){let a=x-w/2;rail(x,y,z,w,.02,'#3a3a38');while(a<x+w/2-.25){const k=rr(.3,.62),l=rr(.45,1),c=pick(CLOTH);if(a+k>x+w/2)break;m.quad([a,y,z],[a+k,y,z],[a+k*.97,y-l,z+rr(-.04,.08)],[a+.02,y-l*rr(.92,1),z+rr(-.04,.08)],c);if(yes(.35))m.quad([a-.12,y,z],[a+k+.12,y,z],[a+k+.14,y-.26,z+.01],[a-.14,y-.26,z+.01],c,.95);a+=k+rr(.06,.22)}}
  function window(x,y,z,w,hh,kind,steel){                           // y: bottom edge
    m.mat(3).box(x,y-.09,z+.04,w+.2,.09,.16,'#b8b2a4').mat(glow(m,x,y)).quad([x-w/2,y,z+.02],[x+w/2,y,z+.02],[x+w/2,y+hh,z+.02],[x-w/2,y+hh,z+.02],pick(GLASS)).mat(3);
    const fr=kind==='wood'?'#5c4632':kind==='slide'?'#d6d8d4':'#8b8578';for(const e of[-1,1])bar(x+e*w/2,y,z+.05,.07,hh,fr);rail(x,y+hh-.03,z+.085,w+.07,.07,fr);
    if(yes(.45)){const c=pick(CLOTH),k=w*rr(.25,.5),e=yes(.5)?-1:1;m.quad([x+e*(w/2-.05),y+.02,z+.03],[x+e*(w/2-k),y+.02,z+.03],[x+e*(w/2-k*.8),y+hh-.04,z+.03],[x+e*(w/2-.05),y+hh-.04,z+.03],c,.62)}   // curtain
    if(kind==='jal'){for(let i=0;i<7;i++){const b=y+.05+i*(hh-.08)/7;m.mat(glow(m,x,y)).quad([x-w/2+.04,b,z+.1],[x+w/2-.04,b,z+.1],[x+w/2-.04,b+hh/7*.86,z+.04],[x-w/2+.04,b+hh/7*.86,z+.04],i%3?'#5d7a78':'#7e9692')}m.mat(3);bar(x,y,z+.1,.05,hh,fr)}
    else if(kind==='slide'){bar(x,y,z+.06,.06,hh,fr);if(w>1.5)for(const e of[-1,1])bar(x+e*w/4,y,z+.05,.035,hh,fr);rail(x,y+hh*.72,z+.075,w,.045,fr)}
    else if(kind==='wood')for(const e of[-1,1]){const a=e*w/2,q=rr(.3,.62);m.mat(6).quad([x+a,y,z+.06],[x+a+e*w*.34,y,z+q],[x+a+e*w*.34,y+hh,z+q],[x+a,y+hh,z+.06],pick(TIMBER)).mat(3)}
    if(steel&&kind!=='wood'){                                       // window grille: flat, or a cage people use as a shelf
      const cage=yes(.5)?rr(.28,.42):0,q=z+.12+cage,n=Math.round(w/.2);for(let i=0;i<=n;i++)bar(x-w/2+i*w/n,y-.02,q,.026,hh+.02,steel);for(const t of[0,.5,1])rail(x,y+t*hh-.02,q+.02,w+.04,.035,steel);
      if(cage){for(const e of[-1,1])for(const t of[0,.5,1])m.quad([x+e*w/2,y+t*hh,z],[x+e*w/2,y+t*hh,q],[x+e*w/2,y+t*hh+.035,q],[x+e*w/2,y+t*hh+.035,z],steel);m.box(x,y-.04,z+cage/2+.06,w,.03,cage+.12,steel);if(yes(.6))for(let i=0;i<2;i++)plant(x+rr(-.4,.4)*w,y,z+.08+cage*.55,.85)}}}
  const awning=(x,y,z,w)=>{const o=rr(.55,.85);sheets([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y-.36,z+o],[x-w/2,y-.36,z+o],pick(SHEET),Math.round(w*3))};
  const cooler=(x,y,z)=>{m.box(x,y,z+.2,.72,.46,.44,'#d9d8cf').box(x-.09,y+.06,z+.425,.46,.34,.02,'#6e726f').box(x,y-.06,z+.2,.78,.05,.4,'#5a4a3c')};
  function tire(x,y,z){const P=(i,k)=>{const a=i/9*6.283,q=.2+Math.cos(k*1.571)*.09;return[x+Math.cos(a)*q,y+.07+Math.sin(k*1.571)*.075,z+Math.sin(a)*q]};for(let i=0;i<9;i++)for(let k=0;k<3;k++)m.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),'#1f2021')}
  function dish(x,y,z){const a=rr(-.7,.7),R=.42;bar(x,y,z,.05,.8,'#8a8f90');for(let i=0;i<10;i++){const e=i/10*6.283,f=(i+1)/10*6.283,Q=t=>{const u=Math.cos(t)*R,v=Math.sin(t)*R;return[x+u*Math.cos(a)+(v*.5+.12)*Math.sin(a),y+.85+v*.86,z-u*Math.sin(a)+(.16-v*.5)*Math.cos(a)]};m.tri([x,y+.85,z],Q(e),Q(f),'#c9ccc8',i%2?.95:1.05)}}
  function tank(x,y,z){const steel=yes(.6),k=steel?'#c3c9ca':pick(['#3f78a8','#2f5f8a']),n=12,R=.55,H=1.35;m.mat(3);for(const a of[-1,1])for(const b of[-1,1])bar(x+a*.38,y,z+b*.38,.06,.7,'#5c5a55');m.box(x,y+.66,z,1.1,.06,1.1,'#6a665e');
    for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,P=(t,q,Y)=>[x+Math.cos(t)*q,y+.72+Y,z+Math.sin(t)*q],l=steel?1+.22*Math.cos(a*2+1):1;m.quad(P(a,R,0),P(b,R,0),P(b,R,H),P(a,R,H),k,l).quad(P(a,R,H),P(b,R,H),P(b,.16,H+.24),P(a,.16,H+.24),k,l*1.05);if(steel)for(const Y of[.4,.85])m.quad(P(a,R+.015,Y),P(b,R+.015,Y),P(b,R+.015,Y+.05),P(a,R+.015,Y+.05),'#8f9798')}m.tri([x-.16,y+2.3,z-.16],[x+.16,y+2.3,z-.16],[x,y+2.34,z+.18],k)}

  /* one narrow house */
  function unit(cx,w,d,floors,edge,same){
    const k=r(),type=same?same.type:k<.5?'paint':k<.74?'new':k<.9?'bare':k<.97?'timber':'sheet';if(type==='new')return modern(cx,w,d,floors,edge,same?.look||pick(NEW));
    const col=same?.col||pick(PAINT),low=pick(LOW),trim=pick(['#e9e4d6','#c9c2b2','#8f7f6c',low]),steel=pick(STEEL),wood=pick(TIMBER),tin=pick(SHEET);
    const lean=front?pick([0,0,0,.25,.4]):0,H=floors*FL+.25,shop=front&&w>3.3&&yes(.3),glass=type==='timber'?pick(['wood','wood','jal']):pick(['jal','slide','slide','jal']);
    let zt=0;
    for(let y=0;y<floors;y++){const b=y*FL,top=y===floors-1?H:b+FL,z=y?lean:0,surf=!y?(type==='bare'||yes(.4)?4:0):type==='bare'?4:type==='paint'?0:y<floors-1&&yes(.7)?0:type==='timber'?6:1;
      const c=surf===4?'#aaa59a':surf===6?wood:surf===1?tin:!y?(yes(.5)?low:col):col,porch=front&&y&&w>2.9&&yes(.28),zf=porch?z-1.15:z;zt=z;
      m.mat(surf===1?3:surf).box(cx,b,(zf-d)/2,w,top-b,d+zf,surf===1?'#6f6a60':c);
      if(surf===1){const n=Math.round(w*3.2);sheets([cx-w/2,top,zf+.03],[cx+w/2,top,zf+.03],[cx+w/2,b,zf+.03],[cx-w/2,b,zf+.03],tin,n);if(edge)sheets([cx+edge*(w/2+.03),top,zf],[cx+edge*(w/2+.03),top,-d],[cx+edge*(w/2+.03),b,-d],[cx+edge*(w/2+.03),b,zf],tin,Math.round(d*2.4))}
      if(y){m.mat(surf===6||surf===1?6:0).box(cx,b-.14,(z-d)/2,w+.04,.24,d+z+.08,surf===6||surf===1?'#5d4936':trim);if(lean&&y===1&&surf!==6)m.mat(3)}
      if(type==='bare'&&front)for(const e of[-1,1])m.mat(0).box(cx+e*(w/2-.13),b,zf-.08,.26,top-b,.3,'#b7b2a6');
      m.mat(3);if(!front){if(edge&&yes(.7))window2(cx+edge*w/2,b+1,-d*.4,edge);continue}
      if(edge&&d>4)for(const t of d>7?[.2,.5,.8]:[.45])if(yes(.7))window2(cx+edge*w/2,b+1,-d*t,edge);
      if(!y){ground(cx,w,shop,steel,low);continue}
      if(porch){for(const e of[-1,1])m.mat(surf===1?6:surf).box(cx+e*(w/2-.06),b,z-.6,.12,top-b,1.2,surf===1?wood:c);m.mat(3);
        const dx=w*.24*(yes(.5)?1:-1);m.box(cx+dx,b+.1,zf+.02,.86,2.1,.06,pick(['#5a4030','#3a4146','#7a3b30','#e0dccf']));window(cx-dx,b+1,zf,Math.min(1.3,w*.36),1.15,glass,null);
        const kind=r();if(kind<.55){const n=Math.round((w-.2)/.17);for(let i=0;i<=n;i++)bar(cx-w/2+.1+i*(w-.2)/n,b+.1,z-.03,.028,.9,steel);for(const Y of[.14,.55,.98])rail(cx,b+Y,z-.01,w-.1,.05,steel)}
        else if(kind<.8)m.mat(surf===6?6:0).box(cx,b+.1,z-.06,w-.1,.85,.1,surf===6?wood:trim).mat(3);
        else{const n=Math.round(w/.36);for(let i=0;i<n;i++)m.box(cx-w/2+(i+.5)*w/n,b+.1,z-.07,.14,.75,.12,trim);m.box(cx,b+.85,z-.07,w-.06,.12,.2,trim)}
        if(yes(.4))washing(cx,b+2.55,z-.12,w-.5);if(yes(.6))for(let i=0;i<2;i++)plant(cx+rr(-.42,.42)*w,b+.98,z-.05,.9);continue}
      const n=w>3.9?2:1,ww=Math.min(1.75,w/n-.75),up=shop&&y===1?1.55:.95,hh=shop&&y===1?1.05:rr(1.2,1.4);
      for(let i=0;i<n;i++){const x=cx-w/2+(i+.5)*w/n;window(x,b+up,z,ww,hh,glass,yes(.62)?steel:null);if(yes(.38))awning(x,Math.min(b+up+hh+.42,top-.1),z,ww+.6);else if(yes(.12)&&!(shop&&y===1))washing(x,b+up-.05,z+.55,ww+.3)}
      if(type!=='timber'&&yes(.3)&&!(shop&&y===1))cooler(cx+(n>1?0:(w/2-.5)*(yes(.5)?1:-1)),b+rr(.15,.4),z)}
    if(front){                                                      // pipes and the electric meter
      const e=yes(.5)?1:-1;bar(cx+e*(w/2-.12),2.6,zt+.07,.09,H-2.7,pick(['#d9d5c8','#7c8a90','#a39a8a']));
      if(yes(.7)){m.box(cx-e*(w/2-.42),FL+.35,zt+.1,.26,.36,.16,'#8f9490').mat(2).box(cx-e*(w/2-.42),FL+.47,zt+.19,.17,.17,.05,'#9fb0b2').mat(3)}
      if(shop)out.signs.push([cx,zt+.2,w])}
    roof(cx,w,d,H,zt,type,col,tin,trim,steel,edge)}
  /* a newer house: smooth walls, wide windows in dark frames, one accent wall, a flat roof */
  function modern(cx,w,d,floors,edge,[wall,accent]){
    const H=floors*FL+.25,side=yes(.5)?1:-1,aw=Math.min(1.25,w*.3),ax=cx+side*(w/2-aw/2-.1),wx=cx-side*(aw/2+.05),ww=w-aw-.75,out0=front?.35:0,frame=yes(.7)?'#2b2e30':'#d8dad8',slat=yes(.4),clear=yes(.5),deck=yes(.75);
    m.mat(7).box(cx,0,-d/2,w,H,d,wall);
    if(edge&&d>4)for(let y=1;y<floors;y++)for(const t of[.25,.62])window2(cx+edge*w/2,y*FL+.9,-d*t,edge,frame);
    if(!front){m.mat(7).box(cx,H,-d/2,w+.1,.35,d+.1,wall).mat(3);return}
    m.mat(slat?6:7).box(ax,0,.08,aw,H+.5,.22,accent);
    // ground floor: garage gate and a stone base
    m.mat(4).box(cx,0,.04,w,.7,.1,'#8f8b82').mat(3).box(wx,.05,.08,Math.max(1.4,ww),2.45,.08,'#35393b');for(let j=1;j<8;j++)rail(wx,j*.3,.13,Math.max(1.4,ww),.04,'#5a6063');
    const porch=yes(.45)?1+(r()*(floors-1)|0):0;
    for(let y=1;y<floors;y++){const b=y*FL,p=y===porch,hh=p?2.15:1.55,Y=p?b+.12:b+.8,z=.03;
      m.mat(glow(m,wx,Y)).quad([wx-ww/2,Y,z],[wx+ww/2,Y,z],[wx+ww/2,Y+hh,z],[wx-ww/2,Y+hh,z],pick(['#24343a','#2a4258','#2b3a40'])).mat(3);
      const n=Math.max(2,Math.round(ww/.85));for(let i=0;i<=n;i++)bar(wx-ww/2+i*ww/n,Y,z+.04,.055,hh,frame);for(const t of[0,1])rail(wx,Y+t*(hh-.06),z+.07,ww+.06,.06,frame);
      if(yes(.6)){const c=pick(['#e8e2d2','#cfc6b4','#b7bfc2','#d8c9a8']),e=yes(.5)?1:-1;m.quad([wx+e*(ww/2-.05),Y+.05,z+.01],[wx+e*ww*.2,Y+.05,z+.01],[wx+e*ww*.2,Y+hh-.05,z+.01],[wx+e*(ww/2-.05),Y+hh-.05,z+.01],c,.7)}
      m.mat(7).box(wx,Y+hh+.12,out0/2+.1,ww+.3,.12,out0+.2,wall).mat(3);                        // thin ledge above the window
      if(p){m.mat(7).box(wx,b-.12,.4,ww+.3,.2,.8,wall).mat(3);const l=wx-ww/2-.1,q=wx+ww/2+.1;
        if(clear){m.mat(2).quad([l,b+.12,.76],[q,b+.12,.76],[q,b+.95,.76],[l,b+.95,.76],'#5f7f88').mat(3)}else{const k=Math.round(ww/.2);for(let i=0;i<=k;i++)bar(l+i*(q-l)/k,b+.08,.75,.025,.9,'#2b2e30')}
        rail(wx,b+.96,.79,ww+.24,.05,frame);if(yes(.6))for(const e of[-1,1])plant(wx+e*ww*.4,b+.08,.55,.95)}
      else if(yes(.35))cooler(ax,b+.9,.17)}
    m.mat(7).box(cx,H,-d/2,w+.06,.18,d+.08,wall);
    if(deck){m.box(cx,H+.18,-.08,w,clear?.25:.85,.16,wall).mat(3);if(clear){m.mat(2).quad([cx-w/2,H+.43,-.06],[cx+w/2,H+.43,-.06],[cx+w/2,H+1.05,-.06],[cx-w/2,H+1.05,-.06],'#5f7f88').mat(3);rail(cx,H+1.05,-.03,w,.05,frame)}
      out.stand.push([cx,H+.18,-.95,Math.max(0,w/2-.75)]);if(d>4.6)m.mat(7).box(cx-side*w*.2,H+.18,-d+1.4,Math.min(2.4,w*.55),2.2,2.2,wall).mat(3);if(d>4.6&&w>3.4)tank(cx+side*(w/2-.8),H+.18,-d+1.1);if(yes(.5))for(const e of[-1,1])plant(cx+e*(w/2-.35),H+.18,-.4,1.2)}
    else{m.box(cx,H+.18,-d/2,w,.4,d,wall).mat(3)}}
  function window2(x,y,z,e,fr='#7d786c'){                                        // a simple window on a side wall
    const P=(a,Y,o)=>[x+e*o,Y,z-e*a];m.mat(glow(m,x,y)).quad(P(-.55,y,.03),P(.55,y,.03),P(.55,y+1.1,.03),P(-.55,y+1.1,.03),pick(GLASS)).mat(3);
    for(const a of[-.6,-.3,0,.3,.55])m.quad(P(a,y-.03,.07),P(a+.05,y-.03,.07),P(a+.05,y+1.12,.07),P(a,y+1.12,.07),fr);for(const Y of[-.09,1.1])m.quad(P(-.66,y+Y,.08),P(.66,y+Y,.08),P(.66,y+Y+.09,.08),P(-.66,y+Y+.09,.08),'#b0aa9c')}
  function ground(cx,w,shop,steel,low){                             // mostly under water, so it stays simple
    const n=w>3.4?2:1,flip=yes(.5);
    for(let i=0;i<n;i++){const x=cx-w/2+((flip?n-1-i:i)+.5)*w/n,k=Math.min(2.1,w/n-.35);
      if(i===0&&(shop||yes(.4))){for(let j=0;j<9;j++)m.mat(3).quad([x-k/2,j*.27,.05],[x+k/2,j*.27,.05],[x+k/2,j*.27+.27,.09],[x-k/2,j*.27+.27,.09],shop?'#8f9a9c':'#7c8a80',j%2?.9:1.05);m.mat(3).box(x,2.42,.1,k+.1,.26,.24,'#6d7374')}   // roll-up door
      else if(i===0){const c=pick(['#7a2f28','#2f5f58','#35506e','#3a3f42','#8a6a3a']);m.box(x,.05,.05,Math.min(k,1.5),2.25,.08,c);for(let j=-2;j<3;j++)bar(x+j*.27,.1,.1,.04,2.1,c)}   // steel gate
      else window(x,1.05,0,Math.min(1.4,k),1.15,'jal',steel)}
    if(yes(.35))awning(cx,FL-.15,.02,w*.8)}
  function roof(cx,w,d,H,zt,type,col,tin,trim,steel,edge){
    const L=d+zt,mid=(zt-d)/2,flat=type==='bare'||(type==='paint'&&yes(.45)),o=.32,n=Math.max(4,Math.round(w*2.3));
    if(!flat){const back=yes(.45),q=.05,y1=H+(back?rr(.7,1.2):rr(.8,1.4)),a=cx-w/2-q,b=cx+w/2+q;
      if(back){sheets([a,y1,-d-o],[b,y1,-d-o],[b,H+.08,zt+o+.1],[a,H+.08,zt+o+.1],tin,n);for(const s of[-1,1])m.mat(type==='timber'?6:0).tri([cx+s*w/2,H,zt],[cx+s*w/2,H,-d],[cx+s*w/2,y1-.05,-d],col)}
      else{sheets([a,y1,mid],[b,y1,mid],[b,H-.08,zt+o],[a,H-.08,zt+o],tin,n);sheets([a,y1,mid],[b,y1,mid],[b,H-.08,-d-o],[a,H-.08,-d-o],tin,n);for(const s of[-1,1])m.mat(type==='timber'?6:0).tri([cx+s*w/2,H,zt],[cx+s*w/2,H,-d],[cx+s*w/2,y1-.05,mid],col)}
      m.mat(3);const Y=z=>back?H+.08+(y1-H-.08)*(zt+o+.1-z)/(L+2*o+.1):H-.08+(y1-H+.08)*(zt+o-z)/(zt+o-mid);
      if(front&&yes(.55))for(let i=0;i<3;i++){const z=rr(mid*.9,zt-.5);tire(cx+rr(-.4,.4)*w,Y(z)+.02,z)}
      if(front&&yes(.25)){const z=rr(mid*.8,zt-.8);dish(cx+rr(-.3,.3)*w,Y(z)-.05,z)}return}
    // a flat roof people use: railing, tank, washing, a lean-to, and steel left out for the next floor
    m.mat(0).box(cx,H,mid,w+.05,.2,L+.1,'#bdb7aa').mat(3);const y=H+.2;
    if(!front)return;
    if(type==='bare'){for(const e of[-1,1])for(const z of[zt-.16,-d+.2]){const x=cx+e*(w/2-.15),k=rr(.35,1);m.mat(0).box(x,y,z,.26,k,.26,'#b0ab9f').mat(3);for(const a of[-.08,.08])for(const c of[-.08,.08])bar(x+a,y+k,z+c,.022,rr(.5,.9),'#6e4030')}
      for(let i=0;i<3;i++)m.mat(4).box(cx-w/2+.5+(i+.5)*(w-1)/3,y,zt-.1,(w-1)/3,[.2,.4,.6][r()*3|0],.15,'#aaa59a').mat(3)}
    else if(yes(.5)){m.mat(0).box(cx,y,zt-.05,w,.62,.12,trim).mat(3)}
    else{const k=Math.round(w/.2);for(let i=0;i<=k;i++)bar(cx-w/2+.04+i*(w-.08)/k,y,zt-.05,.028,.92,steel);for(const Y of[.08,.9])rail(cx,y+Y,zt-.03,w,.05,steel)}
    out.stand.push([cx,y,zt-.95,Math.max(0,w/2-.75)]);
    const deep=L>4.6;
    if(deep&&yes(.5)){const z0=zt-2.2,z1=-d+.2,Y=y+rr(2,2.3);for(const e of[-1,1])bar(cx+e*(w/2-.15),y,z0,.1,Y-y+.1,'#6a5a48');m.mat(6).box(cx,y,z1+.1,w-.1,Y-y+.3,.12,pick(TIMBER));sheets([cx-w/2,Y+.35,z1-.2],[cx+w/2,Y+.35,z1-.2],[cx+w/2,Y,z0+.3],[cx-w/2,Y,z0+.3],pick(SHEET),n);if(yes(.45))washing(cx,Y-.12,z0+.05,w-.5)}
    else{if(deep&&yes(.6))tank(cx+(w/2-.8)*(yes(.5)?1:-1),y,-d+1.1);const z=zt-1.9;if(L>3&&yes(.35)){for(const e of[-1,1])bar(cx+e*(w/2-.2),y,z,.06,1.75,'#7d8386');washing(cx,y+1.7,z,w-.6)}if(yes(.3))dish(cx+rr(-.3,.3)*w,y,-d+.8)}
    if(yes(.5))plant(cx+(w/2-.35)*(yes(.5)?1:-1),y,zt-.4,1.3)}

  /* fill the lot: row houses along the street, one plain block behind them */
  const n=front?Math.max(1,Math.round(W/4.3)):W>14?Math.round(W/9):1,cuts=[0];for(let i=1;i<n;i++)cuts.push((i+rr(-.14,.14))/n);cuts.push(1);
  const deep=Math.min(D,front?9:12),known=h?Math.max(2,Math.min(4,h)):0;
  const twin=n>1&&yes(.3)?{type:yes(.55)?'new':'paint',look:pick(NEW),col:pick(PAINT)}:null,tall=pick([2,2,3]);   // a row of matching townhouses
  for(let i=0;i<n;i++){const a=cuts[i]*W-W/2,b=cuts[i+1]*W-W/2;unit((a+b)/2,b-a,deep,known||(twin?tall:pick([2,2,2,3,3])),n===1?(yes(.5)?1:-1):i===0?-1:i===n-1?1:0,twin)}
  if(D-deep>1.5){const H=FL*(known||2)-.4,z=-deep-(D-deep)/2;m.mat(4).box(0,0,z,W-.1,H,D-deep,'#a7a297');sheets([-W/2,H+1,-D],[W/2,H+1,-D],[W/2,H+.05,-deep],[-W/2,H+.05,-deep],pick(SHEET),Math.round(W));m.mat(3)}
  return out}
