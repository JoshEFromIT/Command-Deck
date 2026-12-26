// A room that can be somewhere else. Walls, floor and ceiling are one screen drawn for the eye
// that is looking: each point shows what lies beyond it, so the scenery keeps its distance as you
// walk and the room seems to have no edges.
import {T,mesh} from './art.js'
export function lightroom(p,r){
 const uniforms={time:{value:0},scene:{value:1},mixing:{value:1},was:{value:0},origin:{value:new T.Vector3()},glow:{value:1}}
 const m=new T.ShaderMaterial({uniforms,side:T.BackSide,
  vertexShader:`varying vec3 at;void main(){vec4 q=modelMatrix*vec4(position,1.);at=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader:`varying vec3 at;uniform float time,mixing,glow;uniform float scene,was;uniform vec3 origin;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  float ridge(float a,float k,float s){return fbm(vec2(a*k+s,s*3.1))*.9+.25*fbm(vec2(a*k*4.+s,2.));}
  vec3 shore(vec3 o,vec3 d){
    float sun=max(dot(d,normalize(vec3(.35,.075,-1.))),0.);
    vec3 sky=mix(vec3(1.,.5,.24),vec3(.12,.2,.42),pow(clamp(d.y*1.7,0.,1.),.55));sky=mix(sky,vec3(.72,.28,.32),exp(-abs(d.y-.12)*9.)*.5);sky+=vec3(1.,.55,.22)*(pow(sun,18.)*.55+pow(sun,1400.)*6.);
    if(d.y>.0){vec2 q=d.xz/(d.y+.12);float c=smoothstep(.5,.85,fbm(q*.8+time*.004));sky=mix(sky,mix(vec3(.95,.46,.34),vec3(.34,.24,.36),c),c*.75*smoothstep(0.,.12,d.y));return sky;}
    float t=o.y/-d.y;vec2 g=(o+d*t).xz;float line=-9.+1.2*sin(g.x*.12)+1.5*sin(time*.4)*.6;
    vec3 sand=vec3(.55,.42,.3)*(.8+.3*fbm(g*3.))*(.92+.08*sin(g.y*9.+fbm(g)*6.));sand*=mix(vec3(.55,.5,.55),vec3(1.),smoothstep(line,line+5.,g.y));
    if(g.y>line){float foam=smoothstep(.7,0.,abs(g.y-line-.2+.5*fbm(g*1.4)));return mix(sand*vec3(1.05,.85,.8),vec3(.95,.86,.8),foam*.8);}
    vec2 w=g*vec2(.25,.6);float e=fbm(w+vec2(time*.12,time*.35)),f=fbm(w+vec2(.12,0.)+vec2(time*.12,time*.35)),h=fbm(w+vec2(0.,.12)+vec2(time*.12,time*.35));vec3 n=normalize(vec3((e-f)*2.6,1.,(e-h)*2.6)/vec3(1.+t*.03,1.,1.+t*.03));vec3 rr=reflect(d,n);rr.y=abs(rr.y);
    float s2=max(dot(rr,normalize(vec3(.35,.075,-1.))),0.);vec3 k=mix(vec3(1.,.5,.26),vec3(.16,.24,.44),pow(clamp(rr.y*1.7,0.,1.),.5))*.75+vec3(1.,.6,.3)*pow(s2,60.)*1.4;k=mix(vec3(.03,.09,.13),k,.25+.75*pow(1.-max(dot(-d,n),0.),3.));
    float brk=smoothstep(.72,.8,e)*smoothstep(-40.,-9.,g.y);return mix(k+brk*.35,vec3(1.,.55,.3),1.-exp(-t*.004));}
  vec3 meadow(vec3 o,vec3 d){
    float a=atan(d.x,-d.z);vec3 sky=mix(vec3(.72,.85,.95),vec3(.16,.38,.76),pow(clamp(d.y*1.4,0.,1.),.6));if(d.y>0.){vec2 q=d.xz/(d.y+.2);float c=smoothstep(.45,.75,fbm(q*.9+vec2(time*.006,0.)));sky=mix(sky,mix(vec3(1.),vec3(.7,.76,.84),smoothstep(.6,.95,fbm(q*.9+.3))),c*.9*smoothstep(.02,.2,d.y));}
    float far=.05+.2*ridge(a,2.2,3.);if(d.y<far){float s=fbm(vec2(a*14.,d.y*30.));sky=mix(vec3(.3,.38,.5),vec3(.95,.97,1.),smoothstep(.09,.17,d.y+.06*s-.02))*(.7+.4*s);sky=mix(sky,vec3(.66,.79,.92),.42);}
    float mid=.015+.075*ridge(a,3.4,9.);if(d.y<mid){float s=fbm(vec2(a*60.,d.y*90.));sky=mix(vec3(.05,.13,.07),vec3(.14,.26,.12),s);sky=mix(sky,vec3(.6,.75,.88),.28);}
    if(d.y>0.)return sky;float t=o.y/-d.y;vec2 g=(o+d*t).xz;float b=fbm(g*vec2(7.,5.)+vec2(0.,time*.25)),wave=noise(g*.35+vec2(time*.5,time*.2));vec3 k=mix(vec3(.06,.14,.025),vec3(.33,.45,.12),b)*(.75+.5*wave);float f=hash(floor(g*4.));if(f>.93&&length(fract(g*4.)-.5)<.24)k=mix(k,f>.97?vec3(.95,.85,.3):vec3(.85,.88,1.),exp(-t*.04));return mix(k,vec3(.42,.56,.44),1.-exp(-t*.02));}
  vec3 ice(vec3 o,vec3 d){
    float a=atan(d.x,-d.z);vec3 dir=d;bool mirror=d.y<0.;if(mirror)dir.y=-dir.y;vec3 sky=mix(vec3(.05,.12,.2),vec3(.005,.012,.035),clamp(dir.y*1.6,0.,1.));vec2 c=dir.xz/(dir.y+.1);
    for(int i=0;i<3;i++){float f=float(i);float w=fbm(vec2(c.x*.55+f*3.+time*.03,f*7.+time*.02));float x=c.y*.35+w*2.4-1.6-f*.7;float curtain=exp(-x*x*16.)*smoothstep(.02,.24,dir.y)*(.45+.75*fbm(vec2(c.x*9.+time*.2,f)));sky+=curtain*mix(vec3(.1,.95,.5),vec3(.5,.2,.9),smoothstep(.2,.75,dir.y))*.75;}
    vec2 st=vec2(a*70.,dir.y*110.);float h=hash(floor(st));if(h>.985)sky+=smoothstep(.2,0.,length(fract(st)-.5))*(.5+.5*sin(time*2.+h*900.));
    float m=.02+.12*ridge(a,2.6,5.);if(dir.y<m)sky=mix(vec3(.07,.12,.18),vec3(.32,.46,.56),smoothstep(.35,.7,fbm(vec2(a*26.,dir.y*50.))))*.8;
    if(!mirror)return sky;float t=o.y/-d.y;vec2 g=(o+d*t).xz;float crack=smoothstep(.035,0.,abs(fbm(g*.7)-.5))+.5*smoothstep(.03,0.,abs(fbm(g*1.9+4.)-.5));float snow=smoothstep(.48,.62,fbm(g*.32+8.));vec3 k=mix(vec3(.01,.05,.075),sky,.2+.6*pow(1.+d.y,5.))+crack*vec3(.12,.28,.34);k=mix(k,vec3(.34,.45,.55)*(.7+.4*fbm(g*4.)),snow);return mix(k,vec3(.07,.16,.24),1.-exp(-t*.012));}
  vec3 canyon(vec3 o,vec3 d){
    float a=atan(d.x,-d.z);vec3 sky=mix(vec3(.98,.74,.5),vec3(.22,.42,.68),pow(clamp(d.y*1.5,0.,1.),.7));float cl=smoothstep(.55,.9,fbm(d.xz/(max(d.y,0.)+.15)*vec2(.5,1.6)));sky=mix(sky,vec3(1.,.86,.72),cl*.5*smoothstep(0.,.1,d.y));
    for(int i=0;i<4;i++){float f=float(i);float n=fbm(vec2(a*(1.8+f*.9)+f*5.,f*2.));float top=(.3-.065*f)*smoothstep(.42,.5,n)+.06*smoothstep(.34,.4,n)+.012*noise(vec2(a*40.,f));if(d.y<top){float s=d.y*(70.+f*20.)+1.4*fbm(vec2(a*9.,d.y*12.));float band=.5+.5*sin(s)+.35*sin(s*2.7);vec3 r=mix(vec3(.42,.15,.08),vec3(.83,.43,.24),band*.5+.4*fbm(vec2(a*34.,d.y*9.)));r*=.62+.6*smoothstep(-.6,.7,sin(a*2.+n*8.));sky=mix(r,vec3(.95,.72,.52),.62-.17*f);}}
    if(d.y>0.)return sky;float t=o.y/-d.y;vec2 g=(o+d*t).xz;float n=fbm(g*1.2);vec3 k=mix(vec3(.38,.17,.09),vec3(.74,.44,.26),n)*(.9+.12*sin(g.y*7.+n*8.));float peb=smoothstep(.72,.78,noise(g*5.5));k=mix(k,k*.55,peb*exp(-t*.08));return mix(k,vec3(.88,.62,.42),1.-exp(-t*.014));}
  vec3 room(vec3 o,vec3 d){vec3 n=abs(fract(at/1.5)-.5);float line=max(smoothstep(.485,.497,n.x)*step(n.x,.4999),max(smoothstep(.485,.497,n.y),smoothstep(.485,.497,n.z)));vec3 f=abs(fract(at/1.5+.5)-.5);vec3 face=abs(normalize(cross(dFdx(at),dFdy(at))));float g=0.;if(face.y>.5)g=max(step(.488,n.x),step(.488,n.z));else if(face.x>.5)g=max(step(.488,n.y),step(.488,n.z));else g=max(step(.488,n.x),step(.488,n.y));return vec3(.018,.024,.034)*(1.+.6*face.y)+g*vec3(.1,.3,.5)*(.5+.5*sin(time*.7+at.x+at.z));}
  vec3 view(float k,vec3 o,vec3 d){return k<.5?room(o,d):k<1.5?shore(o,d):k<2.5?meadow(o,d):k<3.5?ice(o,d):canyon(o,d);}
  void main(){vec3 o=cameraPosition-origin,d=normalize(at-cameraPosition);vec3 c=view(scene,o,d);
    // One picture dissolves into the next from the floor upward, in small tiles.
    if(mixing<1.){vec3 q=floor((at-origin)*2.5);float h=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);float k=smoothstep(0.,.12,mixing*1.6-(at.y-origin.y)/6.6*.45-h*.45);c=mix(view(was,o,d)+vec3(.1,.4,.7)*k*(1.-k)*4.,c,k);}
    gl_FragColor=vec4(c*glow,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})
 const w=r.x[1]-r.x[0]-.1,d=r.z[1]-r.z[0]-.1,shell=new T.BoxGeometry(w,r.h,d,40,20,48),at=shell.attributes.position,R=.9
 // Rounded where the walls meet, so that no corner gives away how small the room is.
 for(let i=0;i<at.count;i++){const v=new T.Vector3().fromBufferAttribute(at,i),q=v.clone().clamp(new T.Vector3(R-w/2,R-r.h/2,R-d/2),new T.Vector3(w/2-R,r.h/2-R,d/2-R)),out=v.sub(q);if(out.lengthSq()>1e-6)q.addScaledVector(out.normalize(),R);at.setXYZ(i,q.x,q.y,q.z)}
 const o=mesh(p,shell,m,(r.x[0]+r.x[1])/2,r.h/2+.004,(r.z[0]+r.z[1])/2);o.userData.keep=true;o.castShadow=o.receiveShadow=false
 let shown=1,t0=-99
 return {update(s,at,dt){
   o.getWorldPosition(uniforms.origin.value);uniforms.origin.value.y-=r.h/2;uniforms.time.value=s.t
   const want=s.hab.scene??1;if(want!==shown){uniforms.was.value=shown;shown=uniforms.scene.value=want;t0=s.t}
   uniforms.mixing.value=Math.min(1,Math.max(0,(s.t-t0)/2.2));uniforms.glow.value=(1-s.blackout*.9)*(1-.95*(at.dark||0))
 }}
}
