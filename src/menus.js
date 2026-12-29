import {$} from './dom.js';
import {TUNE,RIVALS} from './config.js';
import {state,input} from './state.js';
import {fmt} from './utils.js';
import {MAPS,MAP,pickMap,slot} from './map.js';
import {HULLS} from './hulls.js';
import {RIDERS} from './riders.js';
import {PICK,setRide} from './boats.js';
import {SET,save,MODES,modeOf} from './settings.js';
import {show,on,screen} from './screens.js';
import {garage,leaveGarage} from './garage.js';
import {audio,volumes,tone} from './sound.js';
import {begin,quit,skipIntro} from './race.js';
import {duel,endDuel,dressDuel,challengeLink,runInfo} from './ghost.js';
import {MAXNAME,cleanName} from './link.js';
import {count} from './visits.js';
import {skipParty} from './party.js';
import {skipCoach} from './coach.js';
import './scores.js';
import {ICON,LABEL,NOTE,KINDS} from './powerups.js';

/* ---------- everything you can press outside the race ---------- */
const PIC=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}),pic=n=>PIC[`./img/${n}.webp`];
const read=k=>{try{return localStorage.getItem(k)}catch(e){return null}},NEXT='bangka-next';
const best=(map,kind)=>+read(slot('bangka-best',map,kind))||0;
const press=(box,id)=>{for(const b of $(box).querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',b.dataset.id===id)};
const pickIn=(box,f)=>$(box).onclick=e=>{const b=e.target.closest('[data-id]');if(b){press(box,b.dataset.id);f(b.dataset.id)}};
const hullOf=()=>HULLS.find(h=>h.id===PICK.hull),riderOf=()=>RIDERS.find(r=>r.id===PICK.rider);

/* title */
on('title',()=>{leaveGarage();$('badlink').hidden=!duel.broken;$('again').hidden=!SET.raced;$('againwhat').textContent=`${modeOf(SET.kind).name} · ${MAP.name}`});
$('play').onclick=()=>show('mode');
$('again').onclick=()=>go();

/* 1. mode */
$('modes').innerHTML=MODES.map(m=>`<button type="button" class="mode" data-id="${m.id}"><svg viewBox="0 0 48 48" aria-hidden="true">${{
  race:'<path d="M8 42V8"/><path class="f" d="M8 9h32l-7 9 7 9H8z"/><path class="k" d="M8 9h8v6H8zM24 9h8v6h-8zM16 15h8v6h-8zM8 21h8v6H8zM24 21h8v6h-8z"/>',
  trial:'<circle class="f" cx="24" cy="27" r="16"/><path d="M24 27V17M24 27l6 4M19 5h10M24 5v6M37 13l3-3"/>',
  practice:'<circle class="f" cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="7"/><path d="M24 6v11M24 31v11M6 24h11M31 24h11"/>'}[m.id]}</svg><span><small>${m.tag}</small><b>${m.name}</b><span>${m.note}</span></span><em hidden>New here? Start with this</em></button>`).join('');
on('mode',()=>{leaveGarage();press('modes',SET.kind);$('modes').querySelector('[data-id=practice] em').hidden=SET.taught||SET.raced;$('rivalrow').hidden=SET.kind!=='race'});
pickIn('modes',id=>{save({kind:id});$('rivalrow').hidden=id!=='race'});
$('modenext').onclick=()=>show('map');

/* 2. map. The town is built once per page, so a new map reloads and comes back at the next step */
let map=MAP.id;
$('maps').innerHTML=MAPS.map(m=>{const x=m.corners.map(c=>c[0]),z=m.corners.map(c=>c[1]),a=Math.min(...x),b=Math.min(...z),w=Math.max(...x)-a,h=Math.max(...z)-b,k=Math.max(w,h)*.09;
  return`<button type="button" class="map" data-id="${m.id}"><img src="${pic('map-'+m.id)}" alt="" loading="lazy"><svg viewBox="${a-k} ${b-k} ${w+2*k} ${h+2*k}" aria-hidden="true"><polygon points="${m.corners.join(' ')}" fill="none" stroke="currentColor" stroke-width="${k}" stroke-linejoin="round"/></svg><b>${m.name}</b></button>`}).join('');
const mapNote=()=>{const m=MAPS.find(m=>m.id===map),t=SET.kind==='practice'?0:best(m,SET.kind);$('mapnote').textContent=`${m.note}.`+(t?` Your best: ${fmt(t)}.`:'')};
on('map',()=>{leaveGarage();map=MAP.id;press('maps',map);mapNote()});
pickIn('maps',id=>{map=id;mapNote()});
$('mapnext').onclick=()=>{if(map===MAP.id)return show('rider');
  try{sessionStorage.setItem(NEXT,'rider')}catch(e){}$('loadmsg').textContent='Going to '+MAPS.find(m=>m.id===map).name;show('load');
  requestAnimationFrame(()=>setTimeout(()=>pickMap(map),60))};

/* 3 and 4. rider, then boat */
const cards=(list,p)=>list.map(v=>`<button type="button" data-id="${v.id}"><img src="${pic(p+'-'+v.id)}" alt=""><b>${v.name}</b></button>`).join('');
$('riders').innerHTML=cards(RIDERS,'rider');$('hulls').innerHTML=cards(HULLS,'hull');
const noteR=()=>{$('ridername').textContent=riderOf().name;$('ridernote').textContent=riderOf().note+'.'},noteH=()=>{$('hullname').textContent=hullOf().name;$('hullnote').textContent=hullOf().note+'. All boats are equally fast.'};
on('rider',()=>{garage(true);press('riders',PICK.rider);noteR()});on('boat',()=>{garage(false);press('hulls',PICK.hull);noteH()});
pickIn('riders',id=>{if(id!==PICK.rider)setRide({rider:id});garage(true);noteR()});
pickIn('hulls',id=>{if(id!==PICK.hull)setRide({hull:id});garage(false);noteH()});
$('ridernext').onclick=()=>show('boat');
$('boatnext').onclick=()=>go();

/* a friend's challenge: opened from a link. Leaving the race comes back here until you say Not now */
on('duel',()=>{leaveGarage();$('duelpic').src=pic('rider-'+duel.rider);$('duelwho').textContent=duel.name==='Friend'?'A friend challenges you!':duel.name+' challenges you!';
  $('duelwhat').textContent=`${MAP.name} · ${modeOf(duel.kind).name} · 3 laps`+(duel.kind==='race'?` · ${duel.rivals} rivals`:'');$('dueltime').textContent=fmt(duel.time);setTimeout(dressDuel,60)});
let kind0=SET.kind;
const join=()=>{if(!duel.on)kind0=SET.kind;duel.on=true;SET.kind=duel.kind},part=()=>{if(duel.on)save({kind:kind0});endDuel()};
$('duelgo').onclick=()=>{join();go()};$('duelride').onclick=()=>{join();show('rider')};$('duelno').onclick=()=>{part();show('title')};

/* send a challenge */
const NAME='bangka-name',local=/^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(location.hostname)||location.protocol==='file:';
let text='';$('myname').maxLength=MAXNAME;$('myname').value=cleanName(read(NAME)||'');$('send').hidden=!navigator.share;$('localnote').hidden=!local;
const link=()=>{const n=cleanName($('myname').value);try{localStorage.setItem(NAME,n)}catch(e){}text=`Kaya mo ba 'to? Beat my ${fmt(runInfo().time)} on ${MAP.name} in Bangkarera!`;return challengeLink(n)};
const told=t=>$('sent').textContent=t;
on('dare',()=>{$('daretime').textContent=fmt(runInfo().time);$('darewhere').textContent=`${MAP.name} · ${modeOf(runInfo().kind).name}`;$('rawlink').hidden=true;told('')});
$('dare').onclick=()=>show('dare');
on('results',()=>from='results');
$('send').onclick=async()=>{const url=link();try{await navigator.share({title:'Bangkarera',text,url});told('Sent!')}catch(e){if(e.name!=='AbortError')$('copy').click()}};
$('copy').onclick=async()=>{const url=link();try{await navigator.clipboard.writeText(text+' '+url);told('Copied. Paste it in a chat.')}catch(e){const r=$('rawlink');r.hidden=false;r.value=url;r.focus();r.select();told('Copy this link and paste it in a chat.')}};
$('myname').onkeydown=e=>{if(e.code==='Enter')e.target.blur()};
function go(){leaveGarage();audio();save({raced:true});begin(true)}

/* back buttons: each screen knows where it came from */
const BACK={mode:'title',map:'mode',rider:'map',boat:'rider',dare:'results',post:'results'};let from='title';
const back=()=>{const s=screen();if(s==='controls'||s==='settings'||s==='scores')show(from);else if(s==='rider'&&duel.on)show('duel');else if(BACK[s])show(BACK[s])};
for(const b of document.querySelectorAll('[data-back]'))b.onclick=back;
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>{from=screen();show(b.dataset.open)};

/* controls */
$('powerlist').innerHTML=KINDS.map(k=>`<li><svg viewBox="0 0 48 44" aria-hidden="true">${ICON[k]}</svg><span><b>${LABEL[k]}</b> ${NOTE[k]}.</span></li>`).join('');
on('controls',()=>{const t=document.body.classList.contains('touch');$('s-controls').classList.toggle('bytouch',t);$('trycoach').hidden=from==='pause'||duel.here});
$('trycoach').onclick=()=>{save({kind:'practice'});go()};

/* settings */
for(const box of document.querySelectorAll('[data-set]')){const k=box.dataset.set,paint=()=>{for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===String(SET[k]))};
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;save({[k]:typeof SET[k]==='boolean'?b.dataset.v==='true':b.dataset.v});for(const o of document.querySelectorAll(`[data-set=${k}]`))o.dispatchEvent(new Event('paint'));dispatchEvent(new Event('settings'))};
  box.addEventListener('paint',paint);paint()}
for(const k of['music','effects']){const r=$(k),label=()=>$(k+'v').textContent=Math.round(r.value)+'%';r.value=SET[k]*100;label();
  r.oninput=()=>{save({[k]:r.value/100,muted:false});label();mute();if(k==='effects')tone(520,1040,.15)}}
function mute(){state.muted=SET.muted;volumes();$('snd').classList.toggle('off',SET.muted);$('snd').ariaLabel=SET.muted?'Turn sound on':'Turn sound off'}
$('snd').onclick=()=>{save({muted:!SET.muted});mute();$('snd').blur()};mute();
let sure=0;
$('wipe').onclick=()=>{if(!sure){sure=1;$('wipe').textContent='Tap again to erase';setTimeout(()=>{sure=0;if($('wipe').textContent!=='Erased')$('wipe').textContent='Erase'},4000);return}
  sure=0;try{for(const m of MAPS)for(const k of['race','trial'])for(const n of['bangka-best','bangka-ghost'])localStorage.removeItem(slot(n,m,k))}catch(e){}$('wipe').textContent='Erased';setTimeout(()=>$('wipe').textContent='Erase',2500)};

/* pause */
const pause=()=>{if(screen()!=='race'||!['intro','count','race'].includes(state.mode))return;state.paused=true;for(const k in input)input[k]=0;show('pause')};
const resume=()=>{state.paused=false;show('race')};
on('pause',()=>$('pausewhat').textContent=`${modeOf(SET.kind).name} · ${MAP.name}`);
$('pau').onclick=pause;$('resume').onclick=resume;$('restart').onclick=()=>begin();$('leave').onclick=()=>quit();
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

/* results */
$('rematch').onclick=()=>begin();$('trytrial').onclick=()=>{save({kind:'trial'});go()};   // only Time Trial counts for the leaderboard
$('change').onclick=()=>{const d=duel.on;quit();show(d?'rider':'mode')};$('home').onclick=()=>{part();quit()};

/* keyboard: Escape goes back, arrows move between buttons */
addEventListener('keydown',e=>{const s=screen();
  if(s==='race'){if(e.code==='Escape'||e.code==='KeyP')pause();else if(state.mode==='intro'&&(e.code==='Space'||e.code==='Enter')&&!e.repeat)skipIntro();else if(state.mode==='done'&&!e.repeat&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();skipParty()}return}
  if(s==='pause'&&(e.code==='Escape'||e.code==='KeyP')){resume();return}
  if(e.code==='Escape'){back();return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code],a=document.activeElement;if(!d||a?.type==='range'||(a?.type==='text'&&d[0]))return;
  const all=[...document.querySelectorAll('.screen:not([hidden]) :is(button,input,a)')].filter(b=>b.offsetParent),mid=b=>{const r=b.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
  if(!all.length)return;if(!all.includes(a)){all[0].focus();return}const[x,y]=mid(a);let to=null,min=1e9;
  for(const b of all){if(b===a)continue;const[u,v]=mid(b),f=(u-x)*d[0]+(v-y)*d[1],o=Math.abs((u-x)*d[1])+Math.abs((v-y)*d[0]);if(f>4&&f+o*2.2<min){min=f+o*2.2;to=b}}
  if(to){to.focus();e.preventDefault()}});
$('c').addEventListener('pointerdown',()=>{if(state.mode==='intro')skipIntro();else if(state.mode==='done')skipParty()});
for(const t of['pointerdown','keydown'])addEventListener(t,()=>audio(),{passive:true});   // browsers allow sound only after a press
$('coachskip').onclick=()=>{skipCoach();$('coachskip').blur()};

/* where to start: the title, or the step after a map change */
export function open(){if(duel.here)count('challenge',MAP.id);let n=null;try{n=sessionStorage.getItem(NEXT);sessionStorage.removeItem(NEXT)}catch(e){}show(duel.here?'duel':n==='rider'?'rider':'title')}
