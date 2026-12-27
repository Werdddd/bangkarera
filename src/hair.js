import {Mesher} from './mesher.js';
import {cap,ell,box,cut,both} from './sculpt.js';
import {M} from './finish.js';

/* ---------- hair: a smooth base, covered with separate locks that follow the head ---------- */
const dir=(az,el)=>[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)];   // az: 0 is the face, half a turn is the back. el: up
const mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
// how low the hair starts, all around the head
const LINE=[[0,.56],[.75,.5],[1.05,.22],[1.32,-.2],[1.5,.02],[1.9,-.25],[2.3,-.6],[3.15,-.68]];
const line=az=>{const a=Math.abs(az);for(let i=1;i<LINE.length;i++)if(a<=LINE[i][0]){const[p,q]=[LINE[i-1],LINE[i]];return mix(p[1],q[1],(a-p[0])/(q[0]-p[0]))}return-.68};

export function hairdo(r,{add,out,m,h,q,mouth}){
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),base=Mesher.col(r.hair),many=q<1.5?1:.7;
  const at=(d,l)=>h(d[0]*(.0815+l),.022+d[1]*(.09+l),.014+d[2]*(.0965+l));
  // one lock: a flat tube along the points that ends in a tip. up: which way its flat side faces
  const G={pos:[],nor:[],color:[],index:[],mat:M.hair};
  function sweep(P,up,w,th,{tip=1,root=.6,col=base,to=G,dark=.62}={}){const n=P.length-1,S=q<1.5?7:5,b0=to.pos.length/3,k=rr(.82,1.2);
    for(let i=0;i<=n;i++){const t=i/n,a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],T=b.map((v,j)=>v-a[j]),l=Math.hypot(...T)||1,N=up[i],X=[T[1]*N[2]-T[2]*N[1],T[2]*N[0]-T[0]*N[2],T[0]*N[1]-T[1]*N[0]].map(v=>v/l),xl=Math.hypot(...X)||1;for(let j=0;j<3;j++)X[j]/=xl;
      const s=(root+(1-root)*sm(Math.min(1,t*3)))*(tip?Math.sqrt(Math.max(0,1-t**3))*.97+.03:1),c=mix(dark,1.12,sm(Math.min(1,t*1.6)))*k;
      for(let e=0;e<S;e++){const g=e/S*2*Math.PI,u=Math.cos(g),v=Math.sin(g);to.pos.push(...P[i].map((p,j)=>p+X[j]*u*w*s+N[j]*v*th*s));const o=X.map((x,j)=>x*u*th+N[j]*v*w),ol=Math.hypot(...o)||1;to.nor.push(...o.map(z=>z/ol));to.color.push(col.r*c,col.g*c,col.b*c)}
      if(i)for(let e=0;e<S;e++){const A=b0+(i-1)*S+e,B=b0+(i-1)*S+(e+1)%S;to.index.push(A,B+S,B,A,A+S,B+S)}}}
  // a lock that lies on the head from one direction to another. l0, l1: how far off the head at the root and the tip; arch: extra in the middle
  function lock(A,B,w,th,l0=.003,l1=.003,arch=0,o={}){const n=q<1.5?7:4,P=[],N=[],c=Math.min(1,Math.max(-1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])),g=Math.acos(c)||.01;
    for(let i=0;i<=n;i++){const t=i/n,a=Math.sin((1-t)*g)/Math.sin(g),b=Math.sin(t*g)/Math.sin(g),d=A.map((v,j)=>v*a+B[j]*b);P.push(at(d,mix(l0,l1,t)+arch*Math.sin(t*Math.PI)));N.push(d)}sweep(P,N,w,th,o)}
  const free=(P,w,th,o)=>{const n=P.length-1;sweep(P,P.map((p,i)=>{const c=h(0,p[1]-.758,.014),d=[p[0]-c[0],.001,p[2]-c[2]],l=Math.hypot(...d);return d.map(v=>v/l)}),w,th,o)};
  const curve=(pts,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n*(pts.length-1),k=Math.min(pts.length-2,t|0),u=t-k,p=j=>pts[Math.max(0,Math.min(pts.length-1,j))];return pts[0].map((_,j)=>{const[a,b,c,d]=[p(k-1)[j],p(k)[j],p(k+1)[j],p(k+2)[j]];return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u)})});
  const face=cut(ell(h(0,-.05,-.098),[.0715,.111,.077],.008)),ears=both(cut(ell(h(.083,-.012,-.002),[.022,.034,.026],.008)));
  const shell=(lift,low)=>add(.0056,M.hair,'#'+base.clone().multiplyScalar(.85).getHexString(),[ell(h(0,.022,.014),[.0815+lift,.09+lift,.0965+lift]),ell(h(0,-.03,.045),[.062,.055,.054],.03),face,...ears,cut(box(h(0,low-.1,.02),[.2,.1,.2],.005,.01))]);

  const HAIR={
    // short and brushed down
    short(){shell(.0005,-.055);for(let i=0,n=64*many;i<n;i++){const az=mix(1.02,2*Math.PI-1.02,(i+rnd()*.6)/n),s=az>Math.PI?az-2*Math.PI:az,e=line(s);for(const[a,b]of[[.95,.3],[.45,e]])lock(dir(s,a),dir(s+rr(-.06,.06),b+rr(-.03,.08)),rr(.0075,.011),.0036,.002,.003)}
      for(let i=0;i<22*many;i++){const az=rr(-1,1);lock(dir(az*2.5,1.4),dir(az,line(az)+.05),.011,.0036)}},
    // pulled back into a pony tail through the cap
    tail(){shell(-.0005,-.075);pull(dir(Math.PI,.0),0,true);const a=h(0,.022,.112);
      for(let i=0;i<26*many;i++){const x=rr(-1,1),z=rr(-1,1),l=rr(.8,1.08);free(curve([a,h(x*.012,.03,.146+z*.008),h(x*.03+.004,-.03,.158+z*.018),h(x*.034+.012,-.03-.09*l,.14+z*.02),h(x*.016+.022,-.03-.185*l,.128+z*.014)]),.0095,.0065,{root:.5})}
      add(.005,M.cloth,'#c43d5b',[ell(h(0,.022,.12),[.019,.019,.0095],.004)]);
      for(const s of[-1,1])for(let i=0;i<4;i++)free(curve([h(s*(.066-.003*i),.036,-.038-.004*i),h(s*(.081-.002*i),-.002,-.056-.003*i),h(s*(.079+.002*i),-.045,-.048+.004*i),h(s*(.07+.004*i),-.07-.009*i,-.05+.006*i)]),.0036,.0024)},   // strands beside the face
    // short sides (painted on the skin) and a messy top
    crop(){for(let ring=0;ring<6;ring++){const el=[1.5,1.27,1.05,.86,.72,.55][ring],n=Math.round([3,11,17,21,22,24][ring]*many);for(let i=0;i<n;i++){const az=(i+rnd()*.7+ring*.4)/n*2*Math.PI,d=dir(az,el),front=-d[2],fwd=[d[0]*.92+rr(-.13,.13),d[1]-.03,d[2]-rr(.3,.46)],l=Math.hypot(...fwd);if((ring===4&&d[2]>.35)||(ring===5&&d[2]>-.45))continue;
        lock(d,fwd.map(v=>v/l),rr(.0095,.0135),rr(.006,.0085),.003,rr(.012,.021)+Math.max(0,front)*.006,.006,{dark:.7})}}
      add(.0056,M.hair,r.hair,[ell(h(0,.04,.012),[.0745,.079,.09]),cut(box(h(0,-.034,.02),[.2,.1,.2],.005,.014)),face])},
    // brushed back into a bun
    bun(){shell(.001,-.075);pull(dir(Math.PI,.42),.006);const c=h(0,.072,.128);add(.0056,M.hair,r.hair,[ell(c,[.034,.032,.026])]);
      for(let i=0;i<22*many;i++){const a=i/(22*many)*2*Math.PI,g=k=>{const t=a+k*2.1,R=.037*Math.sin(.3+k*1.25);return[c[0]+Math.cos(t)*R,c[1]+Math.sin(t)*R,c[2]+.030*Math.cos(.35+k*1.25)]},P=Array.from({length:7},(_,k)=>g(k/6*1.12-.12));sweep(P,P.map(p=>{const d=p.map((v,j)=>v-c[j]+(j===2?.004:0)),l=Math.hypot(...d)||1;return d.map(v=>v/l)}),.0085,.005)}
      for(const s of[-1,1])free(curve([h(s*.066,.035,-.062),h(s*.079,.002,-.056),h(s*.081,-.035,-.045),h(s*.073,-.062,-.047)]),.004,.0028)},
    // swept up from the forehead and back
    quiff(){shell(.001,-.05);
      for(let i=0,n=70*many;i<n;i++){const az=mix(1.02,2*Math.PI-1.02,(i+rnd()*.5)/n),s=az>Math.PI?az-2*Math.PI:az,b=Math.abs(s)>2.2;lock(dir(s,b?1:.6),b?dir(s+rr(-.08,.08),line(s)+rr(0,.08)):dir(s+Math.sign(s)*rr(.25,.45),line(s)+.16+rr(0,.1)),rr(.006,.009),.004,.003,.004)}
      for(let row=0;row<4;row++)for(let i=0,n=Math.round([24,23,20,15][row]*many);i<n;i++){const x=(i+rnd()*.7)/n*2-1,az=x*[.92,1.05,1.3,1.6][row],a=dir(az,[.33,.62,.95,1.2][row]-Math.max(0,Math.abs(az)-.7)*.5),b=dir(Math.PI-x*1.1+rr(-.1,.1),[1.3,1.05,.8,.5][row]+rr(-.1,.1)),c=1-x*x*.55;
        lock(a,b,rr(.0062,.0098),rr(.0045,.007),.0015,rr(.004,.02),[.027,.024,.016,.008][row]*c+rr(-.004,.007),{dark:.66})}},
    // a soft perm
    curls(){const L=[];for(let i=0,n=118;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,e=Math.asin(y),az=Math.atan2(Math.sin(a),Math.cos(a));if(e<line(az)-.2)continue;const p=at(dir(az,e),.007+rr(0,.006)),R=rr(.0125,.0165);L.push(ell(p,[R,R*rr(.85,1),R],.009))}
      add(.0046,M.hair,r.hair,[...L,ell(h(0,.022,.014),[.0825,.092,.098],.004),cut(ell(h(0,-.05,-.1),[.066,.098,.07],.006)),...ears,cut(box(h(0,-.165,.02),[.2,.1,.2],.005,.01))],{bend:(x,y,z)=>.0009*Math.sin(x*520+Math.sin(y*300)*2)*Math.sin(y*470+z*380)});
      for(let i=0;i<80*many;i++){const az=rr(-3.1,3.1),e=rr(line(az)+.12,1.35),d=dir(az,e),c=at(d,.014),u=[d[2],0,-d[0]],l=Math.hypot(...u)||1;u[0]/=l;u[2]/=l;const v=[d[1]*u[2],d[2]*u[0]-d[0]*u[2],-d[1]*u[0]],s=rnd()*6.3,P=Array.from({length:8},(_,k)=>{const t=s+k*.72,R=.0128-.0011*k;return c.map((p,j)=>p+(u[j]*Math.cos(t)+v[j]*Math.sin(t))*R+d[j]*.0045)});sweep(P,P.map(()=>d),.0038,.0034,{dark:.85})}}};
  // every lock runs from the hairline to one point at the back
  function pull(to,l,hat){for(let i=0,n=58*many;i<n;i++){const az=((i+rnd()*.5)/n*2-1)*Math.PI;if(hat&&Math.abs(az)<1.25)continue;lock(dir(az,line(az)-.03+rr(0,.05)),to,rr(.012,.016),hat?.003:.0048,.001,hat?.002:.004,l)}if(hat)return;
    for(let i=0;i<14*many;i++){const x=rr(-1,1);lock(dir(x*1.1,.95),to,.013,.0045,.003,.004,l+.002)}}
  HAIR[r.style]();

  const bristle=(x,y,z)=>.0007*Math.sin(x*900+Math.sin(y*260)*2);
  if(r.beard==='full'){                                              // short grey beard and moustache
    add(.0036,M.hair,r.hair,[...both(cap(h(.052,-.03,.004),h(.049,-.056,-.008),.014,.0235,.012),cap(h(.049,-.056,-.008),h(.026,-.09,-.049),.0235,.0245,.02)),cap(h(-.013,-.095,-.061),h(.013,-.095,-.061),.0265,.0265,.02),cut(ell(h(0,-.047,-.098),[.043,.036,.055],.006))],{bend:bristle});
    for(const s of[-1,1])for(let i=0;i<7;i++){const k=i/6;free(curve([h(s*(.001+.003*k),-.0465-.003*k,-.1005),h(s*(.013+.003*k),-.048-.003*k,-.0995),h(s*(.027+.002*k),-.0565-.003*k,-.088),h(s*(.034+.001*k),-.068-.004*k,-.076)],6),.0032,.0026,{dark:.85})}}
  if(r.beard==='chin')add(.0032,M.hair,r.brows||r.hair,[ell(h(0,-.096,-.0755),[.019,.0165,.0125],.004),cap(h(0,-.078,-.083),h(0,-.088,-.083),.0035,.0055,.006)],{bend:bristle});
  out.push(G);
  if(r.hat==='band'){                                                // a scarf tied on top
    const K={pos:[],nor:[],color:[],index:[],mat:M.cloth},c=Mesher.col(r.hatCol),n=26,P=[],N=[];for(let i=0;i<=n;i++){const a=mix(-1.95,1.95,i/n),d=[Math.sin(a),Math.cos(a)*.93,-.36*Math.cos(a)+.2*(1-Math.cos(a))],l=Math.hypot(...d),e=d.map(v=>v/l);P.push(at(e,.0125));N.push(e)}
    sweep(P,N,.0215,.0042,{tip:0,root:1,col:c,to:K,dark:1});out.push(K);const k=P[13];
    add(.0048,M.cloth,r.hatCol,[ell([k[0],k[1]+.007,k[2]],[.0125,.0115,.0125],.006),...both(ell([.026,k[1]+.017,k[2]-.002],[.0205,.0125,.009],.006),ell([.044,k[1]+.026,k[2]-.002],[.0105,.0095,.0075],.008))])}
}
