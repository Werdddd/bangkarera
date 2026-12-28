import * as THREE from 'three';
import {uni,SUN,SKY} from './scene.js';

/* ---------- surfaces for boats and riders. M gives each surface its number, used in the shader below ---------- */
export const M={skin:0,cloth:1,hair:2,paint:3,wood:4,metal:5,plastic:6,foam:7,eye:8,printed:9,straw:10,named:11,rubber:12,check:13,dots:14,tube:15,vest:16};
const is=(...k)=>'('+k.map(n=>`abs(vM-${M[n]}.)<.5`).join('||')+')';

// One picture per boat: the name on the hull in the top quarter, the print on the rider's back below it.
export function paintNames(g,name,ink,print,ink2){
  const t=g.canvas;g.clearRect(0,0,512,512);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  if(name){g.font='76px Bungee,Impact,sans-serif';const k=Math.min(1,480/g.measureText(name).width);g.save();g.translate(256,66);g.scale(k,1);g.lineWidth=12;g.strokeStyle=ink==='#fff8ea'?'#1b2a2e':'#fff8ea';g.strokeText(name,0,0);g.fillStyle=ink;g.fillText(name,0,0);g.restore()}
  if(print?.[0]){const big=print[1];g.fillStyle=ink2||'#fff4dc';g.font=`${big?84:96}px Bungee,Impact,sans-serif`;g.save();g.translate(256,big?190:310);const k=Math.min(1,470/g.measureText(print[0]).width);g.scale(k,1);g.fillText(print[0],0,0);g.restore();if(big){g.font='250px Bungee,Impact,sans-serif';g.fillText(big,256,378)}}}

export function finish(){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),names=new THREE.CanvasTexture(c);names.colorSpace=THREE.SRGBColorSpace;names.anisotropy=8;
  const own={uP:{value:names},uD:{value:new THREE.Vector4(-1.2,.3,.8,.12)},uLean:{value:new THREE.Vector2()}};
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.7,metalness:0});
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,own,{uN:uni.uN,uL:uni.uL,uF:uni.uF,uW:uni.uW,uSun:{value:SUN}});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute float aM,aW;varying float vM;varying vec3 vO,vQ,vW;uniform vec2 uLean;
      vec3 bend(vec3 p){float a=uLean.x*aW,b=uLean.y*aW;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;return p;}`)
     .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvM=aM;vO=position;vQ=normal;objectNormal=bend(objectNormal);')
     .replace('#include <begin_vertex>','vec3 piv=vec3(0.,.6,1.06),transformed=aW>0.?bend(position-piv)+piv:position;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying float vM;varying vec3 vO,vQ,vW;uniform sampler2D uN,uP;uniform vec4 uD;uniform float uL,uF;uniform vec3 uSun;float hgt,rough,metal,gloss;${SKY}`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      if(uF>.5&&vW.y<uL-.05)discard;
      {vec3 an=abs(vQ);vec2 p=an.y>.6?vO.xz:an.x>an.z?vO.zy:vO.xy;vec2 along=an.y>.6?vO.zx:an.x>an.z?vO.zy:vO.yx;
      vec4 n1=texture2D(uN,p*.35),n2=texture2D(uN,p*1.9),n3=texture2D(uN,p*7.);vec3 c=diffuseColor.rgb;
      float fine=1.-smoothstep(3.,13.,length(vViewPosition));hgt=0.;rough=.75;metal=0.;gloss=.25;
      if(${is('skin')}){c*=.9+.2*n2.r;c=mix(c,c*vec3(1.06,.92,.88),n1.g*.5);hgt=(n3.g*.5+texture2D(uN,p*23.).r*.5)*.0012;rough=.52-.12*n2.b;gloss=.5;}
      else if(${is('cloth','printed','check','dots','vest')}){vec2 w=p*900.;float weave=sin(w.x)*sin(w.y);c*=(.84+.26*n2.r)*(1.+.07*weave*fine);hgt=n2.g*.003+weave*.0001*fine;rough=.92;gloss=.05;
        if(${is('check')}){vec2 k=abs(fract(vec2(p.x+n1.r*.02,p.y+n1.g*.02)*13.)-.5);float e=fwidth(p.x)*13.+.02;c*=mix(vec3(.5,.56,.62),vec3(1.),smoothstep(.12-e,.12+e,k.x))*mix(vec3(.62,.68,.74),vec3(1.),smoothstep(.12-e,.12+e,k.y));}
        if(${is('dots')}){vec2 k=p*17.;k.x+=.5*mod(floor(k.y),2.);vec2 id=floor(k);k=fract(k)-.5;float a=atan(k.y,k.x)+id.x,r=.24+.07*cos(a*5.),e=fwidth(length(k))+.02;c=mix(c,vec3(.72,.5,.62),(1.-smoothstep(r-e,r+e,length(k)))*.9);c=mix(c,vec3(.75,.55,.15),1.-smoothstep(.07,.1+e,length(k)));}
        if(${is('vest')}){float e=fwidth(vO.y);c=mix(c,vec3(.02,.022,.026),1.-smoothstep(.014-e,.014+e,min(abs(vO.y-.818),abs(vO.y-.998))));c=mix(c,vec3(.72,.74,.7),1.-smoothstep(.018-e,.018+e,abs(vO.y-.908)));}
        if(${is('printed','vest')}&&(vQ.z>.25||(vQ.z<-.25&&vM<9.5))){vec2 u=vec2(vO.x*sign(vQ.z)/.4+.5,(vO.y-(vQ.z<0.?.82:.88))/.36);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<.95){vec4 d=texture2D(uP,vec2(u.x,u.y*.74));c=mix(c,d.rgb*(.85+.2*n2.r),d.a*.95);}}}
      else if(${is('hair')}){float st=texture2D(uN,vec2(p.x*9.,p.y*.8)).r;c*=.6+.8*st;hgt=st*.004;rough=.45;gloss=.3;}
      else if(${is('paint','named','tube')}){
        if(!${is('paint')}){float sd=sign(vO.x);vec2 u=vec2(.5-sd*(vO.z-uD.x)/(2.*uD.z),.5+(vO.y-uD.y)/(2.*uD.w));if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&vQ.x*sd>.2){vec4 d=texture2D(uP,vec2(u.x,.75+u.y*.25));c=mix(c,d.rgb,d.a);}}
        float brush=texture2D(uN,along*vec2(.35,7.)).g,chip=smoothstep(.735,.765,n3.r*.3+n2.r*.42+n1.b*.34+smoothstep(.35,-.1,vO.y)*.05)*(1.-step(14.5,vM));
        c*=.86+.16*brush+.1*n1.r;c=mix(c,vec3(.23,.15,.085)*(.6+.8*brush),chip*.85);hgt=brush*.0022-chip*.004;rough=.3+.25*n2.g+chip*.4;gloss=.85*(1.-chip);
        float plank=abs(fract(vO.y*4.2+.1)-.5);if(an.x>.45&&vO.y<.7&&vM<14.5)c*=1.-.45*smoothstep(.47-fwidth(vO.y)*4.,.5,plank)*fine;}
      else if(${is('wood')}){float gr=texture2D(uN,along*vec2(.22,3.4)).r,g2=texture2D(uN,along*vec2(.9,15.)).b;c*=.6+.5*gr+.28*g2;hgt=(gr+g2*.5)*.003;rough=.62-.2*n1.g;gloss=.35;}
      else if(${is('straw')}){float w=sin(atan(vO.x,vO.z-1.)*150.)*sin(length(vO.xz-vec2(0.,1.))*320.);c*=.82+.3*n3.r+.14*w*fine;hgt=(w*fine+n3.g)*.0012;rough=.85;gloss=.08;}
      else if(${is('metal')}){c*=.8+.35*n2.r;float ru=smoothstep(.66,.78,n2.g*.6+n1.r*.45);c=mix(c,vec3(.2,.09,.04),ru*.6);rough=.32+.3*n3.r+ru*.3;metal=.65*(1.-ru);gloss=1.;hgt=n3.b*.0008;}
      else if(${is('plastic')}){c*=.9+.16*n1.r;c*=1.-.25*smoothstep(.62,.8,n2.b);rough=.3+.2*n2.g;gloss=.8;hgt=n1.g*.004;}
      else if(${is('rubber')}){c*=.85+.2*n2.r;rough=.68;gloss=.3;hgt=n3.r*.001;}
      else if(${is('foam')}){vec4 b=texture2D(uN,p*13.);c*=.78+.26*n1.r+.12*b.r;hgt=b.g*.004;rough=.9;gloss=.06;c=mix(c,c*vec3(.72,.66,.5),smoothstep(.55,.8,n2.g));}
      else{rough=.08;gloss=1.3;}
      // wet and muddy near the waterline
      if(!${is('skin','cloth','printed','check','dots','vest','hair','eye')}){float wet=smoothstep(.22,-.05,vO.y+(n1.g-.5)*.22)*step(vO.y,.5);c=mix(c,c*vec3(.5,.46,.36)+vec3(.018,.014,.006),wet*.8);rough=mix(rough,.16,wet);gloss=max(gloss,wet);}
      diffuseColor.rgb=c;}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
     .replace('#include <normal_fragment_maps>',`{vec3 q=-vViewPosition,sx=dFdx(q),sy=dFdy(q),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
       vec3 gr=sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2);normal=normalize(mix(normal,normalize(abs(dt)*normal-gr),.85));}`)
     .replace('#include <opaque_fragment>',`{vec3 V=normalize(vViewPosition),R=inverseTransformDirection(reflect(-V,normal),viewMatrix);float nv=max(dot(normal,V),0.),F=.04+.96*pow(1.-nv,5.);
       vec3 up=skyAt(R,uSun)*smoothstep(-.35,.25,R.y)+vec3(.09,.075,.05)*smoothstep(.2,-.3,R.y);F=mix(F,.55,metal);
       outgoingLight+=up*F*gloss*(1.-rough*.75)*mix(vec3(1.),diffuseColor.rgb*2.2,metal);
       if(${is('skin')})outgoingLight+=diffuseColor.rgb*vec3(.4,.17,.1)*pow(1.-nv,2.5);}   // light that glows through skin
      #include <opaque_fragment>`)};
  mat.customProgramCacheKey=()=>'boat';
  return Object.assign(mat,{own,names,g})}
