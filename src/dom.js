export const $=i=>document.getElementById(i);
export const fail=m=>{$('lead').textContent=m;$('start').textContent='Cannot start'};
