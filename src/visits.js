import {inject,pageview} from '@vercel/analytics';

/* ---------- counts visits and races with Vercel Web Analytics: no cookies, no names. Only on the live site ---------- */
// Each thing worth counting is sent as a page: / for a visit, /play/MAP/MODE, /finish/MAP/MODE, /challenge/MAP for an opened challenge.
const LIVE=location.hostname==='bangkarera.andrew-robles.com';
// Challenge links hold a friend's name and race after the #, so only the path may ever leave the browser
const clean=e=>{try{const u=new URL(e.url);return{...e,url:u.origin+u.pathname}}catch(_){return null}};
const send=path=>{if(LIVE)try{pageview({route:path,path})}catch(e){}};
export const count=(what,map,mode)=>send('/'+[what,map,mode].filter(Boolean).join('/'));
export function startCounting(){                                      // changing the map reloads the page, which is not a new visit
  if(!LIVE)return;inject({mode:'production',disableAutoTrack:true,beforeSend:clean});
  try{if(sessionStorage.getItem('bangka-visit'))return;sessionStorage.setItem('bangka-visit','1')}catch(e){}send('/')}
