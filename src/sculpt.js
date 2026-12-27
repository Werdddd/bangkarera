/* ---------- sculpting: smooth shapes melted together, then turned into triangles ---------- */
// A shape is a function that gives the distance to its surface. sculpt() finds where the melted distance is zero.
const len=Math.hypot;
export const cap=(a,b,r,q=r,k=.01,col)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=x*x+y*y+z*z||1e-9,m=Math.max(r,q);   // rounded stick, may taper
  return{k,col,c:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],h:[Math.abs(x)/2+m,Math.abs(y)/2+m,Math.abs(z)/2+m],
    d(X,Y,Z){const u=X-a[0],v=Y-a[1],w=Z-a[2],t=Math.max(0,Math.min(1,(u*x+v*y+w*z)/L));return Math.sqrt((u-x*t)**2+(v-y*t)**2+(w-z*t)**2)-r-(q-r)*t}}};
export const ell=(c,r,k=.01,col)=>({k,col,c,h:r,                    // egg
  d(X,Y,Z){const u=(X-c[0])/r[0],v=(Y-c[1])/r[1],w=(Z-c[2])/r[2],a=Math.sqrt(u*u+v*v+w*w),b=len(u/r[0],v/r[1],w/r[2]);return b<1e-6?-Math.min(...r):a*(a-1)/b}});
export const box=(c,h,r=.01,k=.01,col)=>({k,col,c,h,               // block with round edges, h: half sizes
  d(X,Y,Z){const u=Math.abs(X-c[0])-h[0]+r,v=Math.abs(Y-c[1])-h[1]+r,w=Math.abs(Z-c[2])-h[2]+r;return len(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r}});
export const cut=p=>({...p,cut:true});                              // carve this shape away
export const flip=p=>({...p,c:[-p.c[0],p.c[1],p.c[2]],d:(x,y,z)=>p.d(-x,y,z)});
export const both=(...p)=>p.flatMap(q=>[q,flip(q)]);                // the same on the left and right

const melt=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4};
const field=(ps,x,y,z)=>{let d=1e3;for(const p of ps){const e=p.d(x,y,z);d=p.cut?-melt(-d,e,p.k):melt(d,e,p.k)}return d};

// part: {shapes, cell, col, mat, bend(x,y,z): extra height such as folds, paint(x,y,z,c): changes the colour}
export function sculpt({shapes,cell,col,mat,bend,paint}){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],B=6;
  for(const p of shapes)if(!p.cut)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.c[i]-p.h[i]);hi[i]=Math.max(hi[i],p.c[i]+p.h[i])}
  const pad=cell*2+.012,n=lo.map((v,i)=>Math.ceil((hi[i]-v+pad*2)/cell/B)*B+1),o=lo.map(v=>v-pad),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(1);
  const bx=Math.ceil(nx/B),by=Math.ceil(ny/B),bz=Math.ceil(nz/B),near=new Array(bx*by*bz),R=(B+2)*cell*.87+.006;
  const at=(ps,x,y,z)=>{const d=field(ps,x,y,z);return bend?d-bend(x,y,z):d};
  for(let c=0;c<bz;c++)for(let b=0;b<by;b++)for(let a=0;a<bx;a++){   // skip blocks far from the surface, and shapes far from the block
    const x=o[0]+(a+.5)*B*cell,y=o[1]+(b+.5)*B*cell,z=o[2]+(c+.5)*B*cell,d=field(shapes,x,y,z),skip=d>R*1.5||d<-R*2.5;let ps;
    if(!skip){let m=1e3;for(const p of shapes)if(!p.cut)m=Math.min(m,p.d(x,y,z));ps=shapes.filter(p=>p.d(x,y,z)<(p.cut?R*1.6+p.k:m+R*3+p.k));near[(c*by+b)*bx+a]=ps}
    for(let k=c*B;k<Math.min(nz,c*B+B);k++)for(let j=b*B;j<Math.min(ny,b*B+B);j++)for(let i=a*B;i<Math.min(nx,a*B+B);i++)F[(k*ny+j)*nx+i]=skip?d:at(ps,o[0]+i*cell,o[1]+j*cell,o[2]+k*cell)}
  const id=new Int32Array(F.length).fill(-1),pos=[],nor=[],color=[],index=[],sx=1,sy=nx,sz=nx*ny,C=[0,sx,sy,sx+sy,sz,sx+sz,sy+sz,sx+sy+sz];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const cells=(l,f)=>{for(let c=0;c<bz;c++)for(let b=0;b<by;b++)for(let a=0;a<bx;a++)if(near[(c*by+b)*bx+a])for(let k=Math.max(l,c*B);k<Math.min(nz-1,c*B+B);k++)for(let j=Math.max(l,b*B);j<Math.min(ny-1,b*B+B);j++)for(let i=Math.max(l,a*B);i<Math.min(nx-1,a*B+B);i++)f(i,j,k)};
  cells(0,(i,j,k)=>{const q=k*sz+j*sy+i;let m=0;for(let e=0;e<8;e++)if(F[q+C[e]]<0)m|=1<<e;if(!m||m===255)return;
    let x=0,y=0,z=0,s=0;for(let e=0;e<12;e++){const a=E[e][0],b=E[e][1];if((m>>a&1)!==(m>>b&1)){const u=F[q+C[a]],t=u/(u-F[q+C[b]]);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;s++}}
    x=o[0]+(i+x/s)*cell;y=o[1]+(j+y/s)*cell;z=o[2]+(k+z/s)*cell;
    const ps=near[((k/B|0)*by+(j/B|0))*bx+(i/B|0)]||shapes,h=cell*.5;let gx=at(ps,x+h,y,z)-at(ps,x-h,y,z),gy=at(ps,x,y+h,z)-at(ps,x,y-h,z),gz=at(ps,x,y,z+h)-at(ps,x,y,z-h);const g=len(gx,gy,gz)||1;
    let d=1e3,c=[col.r,col.g,col.b];for(const p of ps){if(p.cut)continue;const e=p.d(x,y,z),w=Math.max(p.k-Math.abs(d-e),0)/p.k,t=e<d?1-w*w/2:w*w/2,v=p.col||col;c=[c[0]+(v.r-c[0])*t,c[1]+(v.g-c[1])*t,c[2]+(v.b-c[2])*t];d=melt(d,e,p.k)}
    if(paint)c=paint(x,y,z,c)||c;
    id[q]=pos.length/3;pos.push(x,y,z);nor.push(gx/g,gy/g,gz/g);color.push(c[0],c[1],c[2])});
  const quad=(a,b,c,d,f)=>{a=id[a];b=id[b];c=id[c];d=id[d];if(a<0||b<0||c<0||d<0)return;f?index.push(a,b,c,a,c,d):index.push(a,c,b,a,d,c)};
  cells(1,(i,j,k)=>{const q=k*sz+j*sy+i,f=F[q]<0;
    if(f!==F[q+sx]<0)quad(q-sy-sz,q-sz,q,q-sy,f);if(f!==F[q+sy]<0)quad(q-sz-sx,q-sx,q,q-sz,f);if(f!==F[q+sz]<0)quad(q-sx-sy,q-sy,q,q-sx,f)});
  return{pos,nor,color,index,mat}}
