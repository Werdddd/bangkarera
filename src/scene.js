import * as THREE from 'three';

/* ---------- scene ---------- */
export const scene=new THREE.Scene(),FOG=new THREE.Color('#f0bd95');
scene.fog=new THREE.Fog(FOG,45,190);
export const cam=new THREE.PerspectiveCamera(65,1,.2,600);
scene.add(new THREE.HemisphereLight('#ffe9d6','#6d7a5c',1.9));
export const SUN=new THREE.Vector3(-.55,.42,-.72).normalize();
const sun=new THREE.DirectionalLight('#ffdcae',2.3);sun.position.copy(SUN);scene.add(sun);
export const uni={uT:{value:0},uL:{value:1},uS:{value:new THREE.Vector4(0,0,1,0)},uA:{value:0}};

// sky
export const sky=new THREE.Mesh(new THREE.SphereGeometry(400,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{a:{value:FOG},b:{value:new THREE.Color('#5fa6b8')},c:{value:new THREE.Color('#2f6f8f')},s:{value:SUN}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b,c,s;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
   vec3 k=mix(a,b,smoothstep(.03,.38,h));k=mix(k,c,smoothstep(.35,.9,h));
   float q=sin(n.x*7.+n.y*22.)+sin(n.z*9.-n.y*31.+1.)+.6*sin(n.x*19.+n.z*13.);
   k=mix(k,vec3(1.,.72,.55),smoothstep(.7,1.5,q)*smoothstep(.05,.16,h)*(1.-smoothstep(.3,.55,h))*.65);
   float m=dot(n,s);k+=vec3(1.,.7,.35)*(.35*pow(max(m,0.),24.)+smoothstep(.9975,.9985,m));
   gl_FragColor=vec4(k,1.);
   #include <colorspace_fragment>
   }`}));
scene.add(sky);
