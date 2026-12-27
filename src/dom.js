export const $=i=>document.getElementById(i);
export const fail=m=>{document.body.classList.add('failed');$('loadmsg').textContent=m};
