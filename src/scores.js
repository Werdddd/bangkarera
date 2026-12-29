import {$} from './dom.js';
import {MAPS,MAP} from './map.js';
import {RIDERS} from './riders.js';
import {on,show} from './screens.js';
import {packRun,runInfo} from './ghost.js';
import {cleanName,MAXNAME} from './link.js';
import {count} from './visits.js';

/* ---------- the leaderboard screens. The times live on the server: see api/scores.js ---------- */
const ME='bangka-player',NAME='bangka-name',PIC=import.meta.glob('./img/rider-*.webp',{eager:true,query:'?url',import:'default'});
let me=null;const player=()=>{                                       // a secret number that keeps your best time yours
  if(!me){try{me=localStorage.getItem(ME)}catch(e){}if(!/^[0-9a-f-]{36}$/.test(me||'')){const h=[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('');me=[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');try{localStorage.setItem(ME,me)}catch(e){}}}return me};
const local=/^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(location.hostname);
const AWAY=()=>local?'The leaderboard works on the live site.':'The leaderboard cannot be reached. Try again in a moment.';
async function ask(options={},q=''){const stop=new AbortController(),late=setTimeout(()=>stop.abort(),12000);
  try{const r=await fetch('/api/scores'+q,{...options,signal:stop.signal,headers:{'x-player':player(),...(options.body&&{'content-type':'application/json'})}}),b=await r.json();if(!r.ok)throw Error(b.error);return b}finally{clearTimeout(late)}}
const clock=s=>{const c=Math.round(s*100);return Math.floor(c/6000)+':'+String(Math.floor(c/100)%60).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')};

let map=MAP.id,span='week',data=null,turn=0;
$('scoremaps').innerHTML=MAPS.map(m=>`<button type="button" data-v="${m.id}">${m.name}</button>`).join('');
const press=()=>{for(const[box,v]of[['scoremaps',map],['scorespan',span]])for(const b of $(box).children)b.setAttribute('aria-pressed',b.dataset.v===v)};
function row(place,{name,time,rider,you}){const li=document.createElement('li'),img=document.createElement('img'),src=PIC[`./img/rider-${RIDERS[rider]?.id}.webp`];if(you)li.className='me';
  img.alt='';if(src)img.src=src;for(const[t,c]of[[place,'n'],[null],[you?name+' (you)':name,'who'],[clock(time),'t']]){if(t===null){li.append(img);continue}const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}return li}
function paint(note=''){press();const b=data?.[span],list=$('scorelist');list.replaceChildren();
  if(b){b.top.forEach((r,i)=>list.append(row(i+1,r)));if(b.you&&b.you.place>b.top.length){const mine=row(b.you.place,{name:'You',time:b.you.time,rider:-1});mine.className='me apart';list.append(mine)}
    if(!b.top.length)note=span==='week'?'No times this week yet. Be the first!':'No times yet. Be the first!'}
  $('scorenote').textContent=note}
async function load(){const t=++turn;data=null;paint('Loading…');try{const d=await ask({},'?map='+map);if(t!==turn)return;data=d;paint()}catch(e){if(t===turn)paint(AWAY())}}
$('scoremaps').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v&&v!==map){map=v;load()}};
$('scorespan').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v){span=v;paint(data?'':$('scorenote').textContent)}};
let posted=false;on('scores',()=>{if(posted){posted=false;paint();return}map=MAP.id;load()});

/* put your time on it, after a Time Trial */
const told=t=>$('posted').textContent=t;let busy=false;
on('post',()=>{$('posttime').textContent=clock(runInfo().time);$('postwhere').textContent=MAP.name+' · Time Trial';told('');try{$('racer').value=cleanName(localStorage.getItem(NAME)||'')}catch(e){}});
$('racer').maxLength=MAXNAME;$('racer').onkeydown=e=>{if(e.code==='Enter')$('postgo').click()};
$('post').onclick=()=>show('post');
$('postgo').onclick=async()=>{if(busy)return;const name=cleanName($('racer').value);$('racer').value=name;if(!name){told('Type a nickname first.');$('racer').focus();return}
  try{localStorage.setItem(NAME,name)}catch(e){}busy=true;$('postgo').disabled=true;told('Checking your run…');
  try{const d=await ask({method:'POST',body:JSON.stringify({map:MAP.id,id:player(),name,run:packRun('')})});count('post',MAP.id,'trial');turn++;data=d;map=MAP.id;span='week';posted=true;if(document.body.dataset.screen==='post')show('scores');else posted=false}
  catch(e){told({name:'Please pick another nickname.',slow:'Too many tries. Wait a minute.',run:'This run could not be checked, so it was not posted.',taken:'Somebody already posted this run.'}[e.message]||AWAY())}
  busy=false;$('postgo').disabled=false};
