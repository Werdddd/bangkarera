import * as THREE from 'three';

/* ---------- one small noise picture, used by the walls, roofs, water and clouds ---------- */
const N=256,data=new Uint8Array(N*N*4);let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
for(let ch=0;ch<4;ch++){const out=new Float32Array(N*N);let amp=1;
  for(let c=[4,8,16,6][ch];c<=128;c*=2,amp*=.55){const g=Float32Array.from({length:c*c},r),k=c/N;   // smooth noise that wraps at the edges
    for(let y=0;y<N;y++){const v=y*k,j=v|0,b=v-j,t=b*b*(3-2*b),j1=(j+1)%c;
      for(let x=0;x<N;x++){const u=x*k,i=u|0,a=u-i,q=a*a*(3-2*a),i1=(i+1)%c,p=g[j*c+i],w=g[j1*c+i];out[y*N+x]+=amp*((p+(g[j*c+i1]-p)*q)*(1-t)+(w+(g[j1*c+i1]-w)*q)*t)}}}
  let lo=1e9,hi=-1e9;for(const v of out){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<N*N;i++)data[i*4+ch]=(out[i]-lo)/(hi-lo)*255}
export const noise=new THREE.DataTexture(data,N,N);
noise.wrapS=noise.wrapT=THREE.RepeatWrapping;noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.anisotropy=4;noise.needsUpdate=true;
