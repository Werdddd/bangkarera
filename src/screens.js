import {$} from './dom.js';

/* ---------- which screen is showing. Every screen is a <section id="s-NAME"> in index.html ---------- */
const enter={};let now='load';
export const on=(name,f)=>enter[name]=f;                         // f runs each time that screen opens
export const screen=()=>now;
export function show(name){
  now=name;document.body.dataset.screen=name;
  for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!=='s-'+name;
  $('hud').hidden=!(name==='race'||name==='pause');
  enter[name]?.();
  const s=$('s-'+name);if(s){s.scrollTop=0;(s.querySelector('[data-first]:not([hidden])')||s.querySelector('button:not([hidden])'))?.focus({preventScroll:true})}else document.activeElement?.blur()}
