/* ---------- the leaderboard: a small function on Vercel that checks each run and keeps the best times in Upstash Redis ---------- */
// GET ?map=ID gives the top 10 of the week and of all time. POST {map, id, name, run} adds a run, packed like a challenge link.
// id is a secret made by the player's own browser. It is never sent back to anybody.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unpack,cleanName,TRACK} from '../src/link.js';

const MAPS=JSON.parse(readFileSync(new URL('../src/maps.json',import.meta.url),'utf8'));
const TOP=10,KEEP=500,ID=/^[0-9a-f-]{36}$/;
const say=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,32);

/* database */
function door(){const E=process.env,find=(...ends)=>{for(const e of ends){const k=E[e]?e:Object.keys(E).find(k=>k.endsWith('_'+e)&&E[k]);if(k)return E[k]}};   // Vercel may put a prefix before the names
  const url=find('KV_REST_API_URL','UPSTASH_REDIS_REST_URL','REDIS_REST_URL'),token=find('KV_REST_API_TOKEN','UPSTASH_REDIS_REST_TOKEN','REDIS_REST_TOKEN');if(!url||!token)throw Error('no database is connected');return{url,token}}
async function redis(...commands){const{url,token}=door(),r=await fetch(url+'/pipeline',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(commands),signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('database '+r.status);return(await r.json()).map(q=>{if(q.error)throw Error(q.error);return q.result})}
// weeks start on Monday, Philippine time
const week=()=>Math.floor((Math.floor((Date.now()+8*36e5)/864e5)+3)/7),keys=map=>{const k=`bangka:${TRACK}:${map}:`;return{all:k+'all',week:k+'w'+week()}},WHO='bangka:who';

/* is it a real run? The path has to start and end at the line, pass every checkpoint three times, stay in the streets and never be faster than a boat can go */
const toLine=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return Math.hypot(x-a-u*t,z-b-v*t)};
// Measured with a computer driver: honest runs average 21 to 25 m/s, and a boat with endless boost stays under 31 (43 over two seconds)
export function honest({d,time},m){
  const n=d.length/4,x=i=>d[i*4]/100,z=i=>d[i*4+1]/100,gates=[...m.gates,[0,m.start]],C=m.corners;let g=0,out=0,len=0;
  if(Math.hypot(x(0)-2.8,z(0)-m.start-15)>5)return'start';
  for(let i=0;i<n;i++){
    if(i){const s=Math.hypot(x(i)-x(i-1),z(i)-z(i-1));len+=s;if(s>8)return'jump'}
    if(i>=20&&Math.hypot(x(i)-x(i-20),z(i)-z(i-20))>96)return'speed';
    if(g<gates.length*3){const q=gates[g%gates.length];if(Math.hypot(x(i)-q[0],z(i)-q[1])<13)g++}
    if(!C.some((c,k)=>toLine(x(i),z(i),c,C[(k+1)%C.length])<8.5)&&!m.cuts.some(({line:[a,b,c,e]})=>toLine(x(i),z(i),[a,b],[c,e])<6.5))out++}
  return g<gates.length*3?'checkpoints':out>n*.02?'streets':len/time>31?'speed':null}

/* names everybody can read */
const RUDE=/putang|puta|gago|ulol|tarantad|kantot|pokpok|pukinang|puki|fuck|shit|bitch|cunt|nigg|fagg|penis|porn|hitler|nazi|rapist/;
const rude=s=>RUDE.test(s.toLowerCase().normalize('NFD').replace(/[0134578@$]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b','@':'a',$:'s'})[c]).replace(/[^a-z]/g,''));

async function boards(map,id){
  const K=keys(map),none=ID.test(id||'')?id:'-',R=await redis(...['week','all'].flatMap(k=>[['ZRANGE',K[k],0,TOP-1,'WITHSCORES'],['ZRANK',K[k],none],['ZSCORE',K[k],none],['ZCARD',K[k]]]));
  const ids=[...new Set([0,4].flatMap(i=>R[i].filter((_,j)=>j%2===0)))],who={};
  if(ids.length)(await redis(['HMGET',WHO,...ids]))[0].forEach((v,i)=>{try{who[ids[i]]=typeof v==='string'?JSON.parse(v):v}catch(e){}});
  const board=i=>({top:R[i].flatMap((v,j)=>j%2?[]:[{name:who[v]?.n||'Racer',rider:who[v]?.r||0,time:R[i][j+1]/1000,...(v===none&&{you:true})}]),you:R[i+1]===null?null:{place:R[i+1]+1,time:R[i+2]/1000},racers:R[i+3]});
  return{week:board(0),all:board(4)}}

export async function GET(req){
  const q=new URL(req.url,'http://x').searchParams,m=MAPS.find(m=>m.id===q.get('map'));if(!m)return say(400,{error:'map'});
  try{return say(200,await boards(m.id,req.headers.get('x-player')))}catch(e){console.error(e);return say(503,{error:'offline'})}}

export async function POST(req){
  let b;try{const t=await req.text();if(t.length>9000)return say(413,{error:'size'});b=JSON.parse(t)}catch(e){return say(400,{error:'format'})}
  const m=MAPS.find(m=>m.id===b?.map),name=cleanName(b?.name||'');if(!m||!ID.test(b.id||''))return say(400,{error:'format'});
  if(!name||rude(name))return say(422,{error:'name'});
  try{
    // at most 12 tries a minute from one address. Only a scrambled address is kept, for one minute
    const from='bangka:rate:'+digest((req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')||'').split(',')[0]+Math.floor(Date.now()/6e4)),[tries]=await redis(['INCR',from],['EXPIRE',from,70]);if(tries>12)return say(429,{error:'slow'});
    let run;try{run=unpack(b.run,m.id)}catch(e){return say(422,{error:'run'})}
    const why=run.kind!=='trial'||run.track!==TRACK?'mode':honest(run,m);if(why){console.warn('refused',m.id,why,run.time);return say(422,{error:'run'})}
    // challenge links hold a whole run, so the first player to post one owns it
    const mark='bangka:run:'+digest(m.id+run.time+run.d.join()),[fresh,owner]=await redis(['SET',mark,b.id,'NX','EX',7776e3],['GET',mark]);if(!fresh&&owner!==b.id)return say(422,{error:'taken'});
    const K=keys(m.id),ms=Math.round(run.time*1000);
    await redis(['ZADD',K.all,'LT',ms,b.id],['ZADD',K.week,'LT',ms,b.id],['EXPIRE',K.week,1296000],['ZREMRANGEBYRANK',K.all,KEEP,-1],['ZREMRANGEBYRANK',K.week,KEEP,-1],['HSET',WHO,b.id,JSON.stringify({n:name,r:run.rider})]);
    return say(200,await boards(m.id,b.id))
  }catch(e){console.error(e);return say(503,{error:'offline'})}}
