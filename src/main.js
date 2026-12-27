import {fail} from './dom.js';

// The game modules build the scene as they load, so load them only once there is a renderer.
(async()=>{
  try{
    const {renderer}=await import('./renderer.js');
    if(renderer)await import('./game.js');
    else fail('This browser has 3D graphics (WebGL) turned off, so the game cannot run here.');
  }catch(e){fail('The game did not load. Check your connection and reload.');throw e}
})();
