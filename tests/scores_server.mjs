// Serves dist/ and api/scores.js on this computer, with a small stand-in for the Redis database. Prints its port. Used by scores.py
import http from 'node:http';import {readFileSync,existsSync} from 'node:fs';
const DB=new Map(),ttl=c=>c;let down=false;
const order=k=>[...(DB.get(k)||new Map())].sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1)),str=v=>v===undefined?null:String(v);
const DO={INCR:k=>{const v=(+DB.get(k)||0)+1;DB.set(k,v);return v},EXPIRE:()=>1,GET:k=>str(DB.get(k)),SET:(k,v,nx)=>nx==='NX'&&DB.has(k)?null:(DB.set(k,v),'OK'),
  ZADD:(k,_,s,id)=>{const z=DB.get(k)||DB.set(k,new Map()).get(k);if(z.has(id)&&z.get(id)<=+s)return 0;const n=z.has(id)?0:1;z.set(id,+s);return n},
  ZRANGE:(k,a,b)=>order(k).slice(a,+b+1).flatMap(([i,s])=>[i,String(s)]),ZRANK:(k,id)=>{const i=order(k).findIndex(q=>q[0]===id);return i<0?null:i},ZSCORE:(k,id)=>str(DB.get(k)?.get(id)),ZCARD:k=>DB.get(k)?.size||0,
  ZREMRANGEBYRANK:(k,a)=>{for(const[i]of order(k).slice(a))DB.get(k).delete(i);return 0},HSET:(k,f,v)=>{(DB.get(k)||DB.set(k,new Map()).get(k)).set(f,v);return 1},HMGET:(k,...f)=>f.map(q=>str(DB.get(k)?.get(q)))};
process.env.KV_REST_API_URL='http://redis.test';process.env.KV_REST_API_TOKEN='secret';
globalThis.fetch=async(u,o)=>{if(down||u!=='http://redis.test/pipeline'||o.headers.authorization!=='Bearer secret')return new Response('no',{status:500});return new Response(JSON.stringify(JSON.parse(o.body).map(([c,...a])=>({result:DO[c](...a)}))))};
const api=await import('../api/scores.js'),TYPE={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',m4a:'audio/mp4'};
http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x');let body='';for await(const c of q)body+=c;
  if(u.pathname==='/down'){down=u.search==='?1';r.end();return}
  if(u.pathname==='/api/scores'){const a=await api[q.method](new Request('http://x'+q.url,{method:q.method,headers:q.headers,...(body&&{body})}));r.writeHead(a.status,Object.fromEntries(a.headers));r.end(await a.text());return}
  const f='dist'+(u.pathname==='/'?'/index.html':u.pathname);if(!existsSync(f)){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':TYPE[f.split('.').pop()]||'application/octet-stream'});r.end(readFileSync(f))
}).listen(0,'127.0.0.1',function(){console.log(this.address().port)});
