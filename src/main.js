import {fail} from './dom.js';
import {startCounting} from './visits.js';

startCounting();

// The game modules build the scene as they load, so load them only once there is a renderer.
(async()=>{
  try{
    // let the logo show before the heavy work starts
    await Promise.race([document.getElementById('loadlogo').decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
    await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));
    const {renderer}=await import('./renderer.js');
    if(renderer)await import('./game.js');
    else fail('This browser has 3D graphics (WebGL) turned off, so the game cannot run here.');
  }catch(e){fail('The game did not load. Check your connection and reload.');throw e}
})();
