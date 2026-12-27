import * as THREE from 'three';
import {$} from './dom.js';

// null when the browser has no WebGL; main.js checks before it loads the game
export let renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}
catch(e){}
