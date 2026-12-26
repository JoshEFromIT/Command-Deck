// What the city on the coast is made of. Windows, brick, roofs, streets, sun, shade and damage
// are worked out per pixel from where a point is in its own building and in the city, so a
// thousand buildings share a handful of draw calls and stay sharp from any distance.
import {T} from './art.js'
import {shapes,long,cross,plan,walk,lane} from './capital.js'
import {sunward,skyShare} from './air.js'
import {scars,scarred} from './scars.js'
const {hypot}=Math

// The part of the town plane that the pictures from above cover.
export const view={u:-300,v:-330,w:560,d:630}
export const shared={clock:{value:0},eyeLand:{value:new T.Vector3()},shipAt:{value:new T.Vector4(0,900,0,0)},shade:{value:null},soot:{value:null},
 power:{value:1},cover:{value:new T.Vector4(.7,.75,.8,0)},sunHere:{value:new T.Vector3(1,1,1)},green:{value:new T.Vector3(.09,.12,.04)},...scars}
export const kinds=['core','mid','homes','old','works','villa','park','field','landmark','bank']

export const grit=`float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);vec2 h=vec2(1.,0.);
 return mix(mix(mix(h3(a),h3(a+h.xyy),t.x),mix(h3(a+h.yxy),h3(a+h.xxy),t.x),t.y),mix(mix(h3(a+h.yyx),h3(a+h.xyx),t.x),mix(h3(a+h.yxx),h3(a+h.xxx),t.x),t.y),t.z);}
float seam(float f,float w,float px){float d=min(f,1.-f)*2.;return clamp((w-d)/max(px*2.,1e-4)+.5,0.,1.)*clamp(w/max(px,1e-4),0.,1.);}
float line(float d,float w){float px=fwidth(d)+1e-5;return clamp((w-abs(d))/px+.5,0.,1.);}
float over(float d){float px=fwidth(d)+1e-5;return clamp(d/px+.5,0.,1.);}
`
// Sun and sky as they reach a place in the city. The picture holds, for every spot, how high the
// shadow stands over it, how built up it is around, and how soft the shadow's edge is.
export const daylight=`uniform sampler2D shade;uniform vec4 shipAt;
const vec3 sunL=vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()});
float shipShade(vec3 p){
  float up=shipAt.y-p.y;if(up<1.||up>520.)return 1.;
  vec2 q=p.xz+sunL.xz/sunL.y*up-shipAt.xz;float c=cos(shipAt.w),s=sin(shipAt.w);q=vec2(abs(q.x*c-q.y*s),q.x*s+q.y*c);
  float d=min(min((length((q-vec2(0.,-6.05))/vec2(9.4,7.8))-1.)*8.2,max(q.x-1.9,abs(q.y-1.)-9.)),min(max(abs(q.x-7.4)-1.15,abs(q.y-7.8)-6.9),max(abs(q.y-3.6-.7*q.x)-1.6,q.x-7.4)));
  float soft=.5+up*.016;return 1.-.82*smoothstep(soft,-soft,d)*(1.-smoothstep(260.,520.,up))*smoothstep(1.,6.,up);}
// x is the share of the sun, y the share of the sky.
vec2 daylight(vec3 p){
  vec2 m=(toTown(p.xz)-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});vec2 inside=smoothstep(vec2(0.),vec2(.03),m)*smoothstep(vec2(0.),vec2(.03),1.-m);float in0=inside.x*inside.y;
  if(in0<=0.)return vec2(shipShade(p),1.);
  vec4 s=texture2D(shade,m);float sun=smoothstep(-s.b,s.b,p.y-s.r+.25),deep=max(0.,s.g*1.5+1.-(p.y+3.));
  return vec2(mix(1.,sun,in0)*shipShade(p),mix(1.,1.-.66*deep/(deep+9.),in0));}
`
const lights=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=UNROLLED_LOOP_INDEX==0?day.x:.16;')
// Build a standard material whose surface is worked out by `body`. It may write the variables
// rough, metal, glow (light given off), lean (added to the normal) and day (sun and sky).
export function surface(key,{vertex,normal='',varyings='',tools='',body,head='',uniforms={},options={},after=''}){
 const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,...options})
 m.customProgramCacheKey=()=>'city-'+key
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared,uniforms)
   if(normal)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',normal)
   s.vertexShader='uniform vec3 eyeLand;uniform float clock;\n'+varyings+tools+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
   s.fragmentShader='uniform vec3 eyeLand;uniform float clock,power;uniform vec4 cover;uniform vec3 green;\n'+varyings.replace(/attribute[^;]+;/g,'')+grit+shapes+daylight+head+'\n'+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat rough=roughness,metal=metalness,range=length(vViewPosition);vec3 glow=vec3(0.),lean=vec3(0.);vec2 day=vec2(1.);\n'+body)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+lean);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')
    .replace('#include <lights_fragment_begin>',lights)
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=day.y*'+skyShare+';reflectedLight.indirectSpecular*=mix(.35,1.,day.y)*day.y;'+after)
 }
 return m
}

// ---- Buildings. `look` is seed, style, length round the walls and height; `harm` is how high the
// building still stands, how ragged the break is (below zero: the part above the break), how
// burnt it is and how hot. Each `wound` is a hole: where it is in the building, and how wide. The
// third can be a slope instead, where one side has come away: -1 keeps what is under it, -2 what is over it.
const building=`attribute vec4 look;flat varying vec4 vLook;varying vec3 vLocal,vLand,vEye;varying vec2 vFace;varying vec3 vOut;flat varying vec3 vSun;flat varying vec3 vSize;
#ifdef BROKEN
attribute vec4 harm,woundA,woundB,woundC;flat varying vec4 vHarm,vA,vB,vC;
#endif
`
const raise=`{vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 axes=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
 vLook=look;vSize=size;vLocal=position*size-vec3(0.,.6,0.);vOut=normalize(normal/size);vec3 at0=(instanceMatrix*vec4(position,1.)).xyz;vLand=at0;vEye=(at0-eyeLand)*axes;vSun=vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()})*axes;
 vLook.w-=.6;vFace=uv.y<0.?uv:vec2(uv.x*look.z,max(.001,uv.y*look.w-.6));        // walls start a little under the street
 #ifdef BROKEN
 vHarm=harm;vA=woundA;vB=woundB;vC=woundC;
 #endif
}`
// Where the walls stop, and what is left of the rooms inside a hole.
const ruin=`
#ifdef BROKEN
float crest(vec3 p){vec2 c=floor(p.xz/.9),k=floor(p.xz/.34);float r=abs(vHarm.y);return vHarm.x+r*(1.7*h1(c+vLook.x*91.)-.85)+min(r,1.)*(.7*h1(k+7.)-.35)+.12*n3(p*5.);}
// The slope ends floor by floor and bay by bay, each at its own length. Below zero is what has gone.
float slope0(vec3 p){if(vC.w>-.5)return 9.;float bay=floor((abs(vC.x)>abs(vC.z)?p.z:p.x)/1.15),d=(vC.y+vC.x*p.x+vC.z*p.z-p.y)/length(vec3(vC.x,1.,vC.z))+.75*h1(vec2(floor(p.y/.62)+floor(vLook.x*91.),bay))-.42+.18*n3(p*3.1);return vC.w<-1.5?-d:d;}
float bite(vec4 w,vec3 p){return w.w<=0.?9.:length((p-w.xyz)*vec3(1.,.82,1.))/w.w;}
// Below one inside a hole: distance from its middle, with a ragged rim.
float cavity(vec3 p){float rag=.5*n3(p*1.35+vLook.x*50.)+.3*n3(p*4.1);return min(min(bite(vA,p),bite(vB,p)),bite(vC,p))+rag-.34;}
// How open it is round a place, below one where the walls between the rooms are gone.
float wreck(vec3 p){return min(cavity(p),slope0(p)*.62+.75*h3(floor(p/vec3(1.7,.62,1.9))+vLook.x));}
// Walk from the wall inward, past every floor and partition the blast has taken, to one still there.
vec3 rooms(vec3 p,vec3 d,float hot,out float deep){
  vec3 cell=vec3(1.7,.62,1.9),way=sign(d)+1e-5;float t=0.;vec3 q=p+d*.02,n=vec3(0.,1.,0.);
  for(int i=0;i<9;i++){
    vec3 next=(floor(q/cell+way*1e-3)+step(0.,way))*cell,s=(next-q)/(d+1e-5*way);s=max(s,1e-3);float m=min(s.x,min(s.y,s.z));
    t+=m;q+=d*(m+.004);n=m==s.y?vec3(0.,-way.y,0.):m==s.x?vec3(-way.x,0.,0.):vec3(0.,0.,-way.z);
    if(wreck(q)>1.||t>7.)break;
    if(max(abs(q.x)-vSize.x*.5,abs(q.z)-vSize.z*.5)>0.){t=9.;break;}
  }
  deep=t;float c=wreck(q),edge=smoothstep(1.5,1.,c);vec3 tone=n.y>.5?vec3(.26,.25,.235):n.y<-.5?vec3(.34,.335,.32):mix(vec3(.42,.4,.36),vec3(.3,.36,.38),h3(floor(q/cell)));
  tone*=.55+.6*n3(q*3.);tone*=mix(1.,.16,edge*.8+.2*vHarm.z);
  float open0=smoothstep(1.35,.6,wreck(q+vSun*1.1))*max(0.,dot(n,vSun)),dim=exp(-t*.55);
  vec3 c0=tone*(vec3(2.6,2.45,2.2)*open0+vec3(.42,.5,.6)*dim);
  float ember=smoothstep(.62,.9,n3(q*4.+vec3(0.,-clock*.5,0.)))*edge*hot;c0+=vec3(1.,.28,.05)*ember*3.+vec3(1.,.36,.08)*hot*dim*.35*(.7+.3*sin(clock*9.+q.y*3.));
  // Too far off to tell the rooms apart: the dark of a hole, a little lighter toward its rim.
  float blur0=smoothstep(.12,.5,length(fwidth(p.xy)+fwidth(p.zz)));c0=mix(c0,vec3(.05,.053,.058)*(.6+.8*edge)+vec3(1.,.3,.06)*hot*.12,blur0);
  return t>8.?vec3(.05,.06,.07):c0;}
#endif
`
const facade=`
float s=vLook.x,style=vLook.y,near=1.-smoothstep(70.,150.,range);vec3 base=vec3(.5),paint=vec3(0.);
day=daylight(vLand+vec3(vOut.x,0.,vOut.z)*.8);       // a step off the wall, clear of the shadow its own roof throws
#ifdef BROKEN
float brim=crest(vLocal),into=vHarm.y<0.?vLocal.y-brim:brim-vLocal.y;into=min(into,slope0(vLocal));if(into<0.)discard;
#endif
// The palette of each trade, and one of its colours for every building.
float pick=fract(s*7.31),shadeOf=.82+.36*fract(s*13.7);
base=style<.5?mix(vec3(.17,.19,.215),vec3(.4,.42,.43),step(.55,pick)):style<1.5?(pick<.34?vec3(.47,.425,.34):pick<.67?vec3(.35,.345,.33):vec3(.41,.315,.205)):style<2.5?vec3(.6,.605,.595):style<3.5?(pick<.45?vec3(.25,.105,.065):pick<.75?vec3(.37,.24,.115):vec3(.42,.37,.29)):style<4.5?(pick<.4?vec3(.32,.355,.37):pick<.7?vec3(.22,.29,.26):vec3(.3,.18,.115)):vec3(.33,.325,.31);
base*=shadeOf;
if(vFace.y<0.){
  float part=floor(.5-vFace.y);vec2 q=vLocal.xz;float n=n2(q*.9+s*60.)*.55+n2(q*3.7)*.3+n2(q*13.)*.15;
  if(part<1.){
    // Flat roofs: gravel, felt, planting or panels, with a parapet where the roof meets the wall.
    float sort=fract(s*29.3);vec3 r=sort<.34?vec3(.3,.295,.28):sort<.62?vec3(.13,.135,.14):sort<.84?vec3(.4,.4,.385):vec3(.24,.2,.16);r*=.68+.6*n;
    vec2 sheet=q/vec2(1.7,.55),px=fwidth(sheet);r*=1.-.22*max(seam(fract(sheet.x),.03,px.x),seam(fract(sheet.y),.05,px.y))*step(.34,sort);
    if(fract(s*41.7)>.72&&style>.5&&style<3.5){float bed0=smoothstep(.42,.5,n2(q*.42+s*9.));r=mix(r,green*mix(.6,1.5,n),bed0);}
    if(fract(s*53.1)>.8){vec2 g=q/vec2(1.05,.52),gp=fwidth(g);float row=step(.3,fract(q.y/1.56)),pan=row*step(max(abs(q.x)/vSize.x,abs(q.y)/vSize.z),.4);r=mix(r,vec3(.018,.03,.06)*(1.+1.5*max(seam(fract(g.x),.06,gp.x),seam(fract(g.y),.08,gp.y))),pan);rough=mix(.9,.22,pan);}
    vec2 rim0=(.5-abs(vLocal.xz)/vSize.xz)*vSize.xz;float lip=1.-smoothstep(.1,.16,min(rim0.x,rim0.y));r=mix(r,base*1.05,lip);
    base=r;rough=max(rough,.86);
  }else if(part<3.){base=green*mix(.6,1.5,n);base*=1.+.16*step(.5,fract(q.y*.7));rough=.95;}
  else if(part<4.){vec2 g=vec2(atan(q.x,q.y)*7.,length(q)*1.3),px=fwidth(g);base=vec3(.66,.67,.66)*(.88+.14*n)*(1.-.2*max(seam(fract(g.x),.04,px.x),seam(fract(g.y),.05,px.y)));rough=.42;}
  else if(part<5.){
    // Tiles, laid in courses.
    float roof0=fract(s*3.77);vec3 r=roof0<.5?vec3(.3,.115,.06):roof0<.78?vec3(.095,.1,.115):vec3(.2,.13,.085);vec2 g=vec2(vFace.x*2.6,vLocal.y*3.6),px=fwidth(g);g.x+=.5*mod(floor(g.y),2.);
    base=r*(.7+.5*n+.22*h1(floor(g)))*(1.-.45*seam(fract(g.y),.2,px.y)-.2*seam(fract(g.x),.12,px.x));rough=.82;}
  else if(part<6.){vec2 g=vLocal.xz/vec2(.7,.7),px=fwidth(g);float bar=max(seam(fract(g.x),.08,px.x),seam(fract(g.y),.08,px.y));base=mix(vec3(.03,.05,.065),vec3(.5),bar);rough=mix(.06,.5,bar);metal=.6*(1.-bar);}
  else{base=vec3(.035,.037,.04)*(.7+.6*n);rough=.95;}
}else{
  float storeys=style<4.5&&style>3.5?1.5:.62,bay=style<.5?.42:style<1.5?.5:style<2.5?1.5:style<3.5?.46:style<4.5?.3:.95;
  vec2 q=vFace/vec2(bay,storeys),id=floor(q),f=fract(q),px=fwidth(q)+1e-4;float far=smoothstep(.55,1.5,max(px.x,px.y)),who=h1(id+floor(s*991.));
  float grain=n2(vFace*vec2(2.3,2.9)+s*40.)*.6+n2(vFace*9.)*.4;
  if(style>3.5&&style<4.5){
    // Sheet metal: ribs, laps, a row of high lights and a few great doors.
    float rib=.5+.5*sin(vFace.x*21.),lap=seam(fract(vFace.y/1.5),.02,fwidth(vFace.y)/1.5),flat0=1.-smoothstep(.1,.3,fwidth(vFace.x)*2.);base*=mix(1.,.78+.34*rib,flat0)*(1.-.35*lap)*(.8+.3*grain);
    float rust=smoothstep(.62,.8,n2(vFace*vec2(1.3,.35)+s*17.))*.5;base=mix(base,vec3(.19,.09,.045),rust);rough=.5;metal=.35*(1.-rust);lean=vec3(cos(vFace.x*21.))*.12*flat0*(1.-far);
    float strip=step(vLook.w-.75,vFace.y)*step(vFace.y,vLook.w-.35);base=mix(base,vec3(.05,.07,.08),strip*.85);rough=mix(rough,.15,strip);
    float door=step(.62,h1(vec2(floor(vFace.x/3.),s*77.)))*step(abs(fract(vFace.x/3.)-.5),.31)*step(vFace.y,1.7);base=mix(base,mix(vec3(.2),vec3(.3,.24,.09),step(.5,fract(s*19.)))*(.85+.15*step(.5,fract(vFace.y*4.))),door);
  }else if(style>4.5){
    // Bare concrete: the marks of its shuttering, stains, and hoops on anything round.
    vec2 g=vFace/vec2(1.9,.95),gp=fwidth(g);base*=(.72+.42*grain)*(1.-.35*max(seam(fract(g.x),.012,gp.x),seam(fract(g.y),.03,gp.y)))*(1.+.1*(h1(floor(g))-.5));base*=1.-.3*smoothstep(.45,.8,n2(vec2(vFace.x*2.4,vFace.y*.12)+s*7.));rough=.88;
  }else{
    float bars=style<.5?seam(f.x,.09,px.x):style<1.5?seam(f.x,.54,px.x):style<2.5?seam(f.x,.045,px.x):seam(f.x,.58,px.x),sill=style<.5?seam(f.y,.3,px.y):style<1.5?seam(f.y,.46,px.y):style<2.5?seam(f.y,.56,px.y):seam(f.y,.5,px.y),pane=(1.-bars)*(1.-sill);
    float street0=(1.-smoothstep(.84,.9,vFace.y))*step(2.2,vLook.w);
    vec3 wall=base;
    if(style>2.5){vec2 k=vFace/vec2(.12,.045);k.x+=.5*mod(floor(k.y),2.);vec2 kp=fwidth(k);wall*=(1.-.4*max(seam(fract(k.x),.12,kp.x),seam(fract(k.y),.22,kp.y)))*(.9+.25*h1(floor(k))*(1.-smoothstep(.4,1.,kp.y)));wall=mix(wall,vec3(.4,.37,.31),.75*step(.86,f.y)*step(.2,abs(f.x-.5)*0.+.3)*(1.-far)*step(abs(f.x-.5),.28));}
    else if(style>.5){vec2 k=vFace/vec2(1.,.62);vec2 kp=fwidth(k);wall*=1.-.28*max(seam(fract(k.x+.5*mod(floor(k.y),2.)),.015,kp.x),seam(fract(k.y),.025,kp.y));}
    wall*=.8+.34*grain;
    // Glass over spandrels: every panel its own shade, and never quite true.
    vec3 tint=style<.5?(fract(s*5.3)<.4?vec3(.018,.034,.05):fract(s*5.3)<.72?vec3(.02,.045,.045):vec3(.045,.034,.022)):vec3(.02,.026,.032);
    if(style<.5)wall=mix(wall,tint*2.6+.02,.7*step(.5,abs(f.y-.5)*0.+step(bars,.5)));
    float shut=step(style<.5?.95:.8,who)*.8,calm=smoothstep(.12,.55,max(px.x,px.y));vec3 blind=mix(vec3(.3,.29,.265),vec3(.18,.2,.215),h1(id+2.));
    vec3 room=vec3(0.);float lamp=mix(step(.8,h1(id*1.3+floor(s*517.))),.2,calm);vec3 hue=mix(vec3(1.,.7,.4),vec3(.8,.92,1.),step(.55,h1(id+9.)));
    if(near>0.&&pane>.01){
      // A room behind each pair of panes, found by following the line of sight into it.
      vec3 side=vec3(-vOut.z,0.,vOut.x),v=normalize(vEye);vec3 d=vec3(dot(v,side),v.y,max(-dot(v,vOut),.02));d.x=abs(d.x)<1e-3?1e-3:d.x;d.y=abs(d.y)<1e-3?1e-3:d.y;float w0=bay*(style>1.5&&style<2.5?1.:3.),dep=1.1+.8*h1(id+6.);vec2 r=vec2(mod(vFace.x,w0),mod(vFace.y,storeys));
      vec3 t0=vec3(((d.x>0.?w0:0.)-r.x)/d.x,((d.y>0.?storeys:0.)-r.y)/d.y,dep/d.z);float t=min(t0.x,min(t0.y,t0.z));vec3 at0=vec3(r,0.)+d*t;vec2 rid=vec2(floor(vFace.x/w0),id.y);float rh=h1(rid+floor(s*313.));lamp=step(.7,rh);
      vec3 tone=mix(vec3(.45,.42,.37),vec3(.33,.38,.42),h1(rid+3.));tone=t==t0.z?tone*(.7+.4*step(.4,h1(vec2(floor(at0.x*5.),rid.y+rh*9.)))*step(at0.y,.4)):t==t0.y?(d.y>0.?vec3(.55):vec3(.16,.12,.085)):tone*.8;
      float shine=lamp*(.55+.9*exp(-6.*pow(length(vec2(at0.x-w0*.5,at0.z-dep*.5)),2.))*step(0.,d.y)*step(t0.y,min(t0.x,t0.z)));room=tone*(hue*shine+vec3(.34,.4,.47)*exp(-at0.z*1.7)*day.y);
    }
    vec3 dusk=hue*lamp*.13;room=mix(dusk*.5,room,near);float veil=pane*(1.-shut*(1.-far));
    base=mix(wall,mix(tint*(style<.5?.85+.3*who:.6+.8*who),blind,shut*(1.-far*.7)),pane);rough=mix(style<.5?.38:.74,.055+.1*shut,pane);metal=mix(style<.5?.3:0.,.55*(1.-shut),pane);
    glow=room*veil*power*(1.-.55*metal)*.8;lean=vec3(h1(id+3.)-.5,h1(id+5.)-.5,h1(id+7.)-.5)*.045*pane*(1.-far);
    // Shops and doors along the pavement, under awnings and signs.
    if(street0>0.){float shop=floor(vFace.x/2.1),u0=fract(vFace.x/2.1),k=h1(vec2(shop,s*91.));vec3 trade=.5+.5*cos(6.283*(k*1.7+vec3(0.,.33,.67)));trade=mix(vec3(dot(trade,vec3(.33))),trade,.3)*.2;
      float sign0=step(.62,vFace.y),mullion=max(seam(u0,.07,fwidth(vFace.x/2.1)),line(fract(u0*3.)-.5,.0));vec3 front=mix(vec3(.03,.036,.04),wall*.8,mullion);front=mix(front,trade,sign0);base=mix(base,front,street0);
      glow=mix(glow,(hue*.0+vec3(1.,.8,.55))*.34*(1.-sign0)*(1.-mullion)*(.5+.6*n2(vec2(vFace.x*4.,vFace.y*3.)+k*30.))*power+trade*sign0*.22*power*step(.55,k),street0);rough=mix(rough,mix(.1,.6,max(sign0,mullion)),street0);metal=mix(metal,.4*(1.-max(sign0,mullion)),street0);}
    // Now and then a floor of machines, or an open terrace.
    float deck=step(mod(id.y+floor(s*9.),11.+floor(s*7.)),.5)*step(12.,vLook.w)*(1.-smoothstep(.6,1.4,px.y));base=mix(base,vec3(.06,.065,.07)*(1.+.8*step(.5,fract(f.x*4.))),deck*.85);glow*=1.-deck;rough=mix(rough,.7,deck);metal*=1.-deck;
  }
  // Rain streaks, soot under every edge and dirt where the wall meets the street.
  base*=.84+.24*n2(vec2(vFace.x*1.9+s*40.,vFace.y*.13));base*=mix(.6,1.,smoothstep(-.4,1.5,vFace.y));
}
// Frost, snow or blown sand lies on whatever faces up.
{float lies=smoothstep(.2,.75,vOut.y+.5*(n2(vLand.xz*.7)-.5)+.25*(n2(vLocal.xy*2.)-.5))*cover.w;base=mix(base,cover.rgb*(.8+.3*n2(vLand.xz*2.)),lies);rough=mix(rough,.85,lies);metal*=1.-lies;glow*=1.-lies;}
#ifdef BROKEN
{
  float worst=cavity(vLocal),char0=smoothstep(2.3,1.05,worst)*.9+smoothstep(1.6,0.,into)*.75,soot0=n3(vLocal*vec3(1.1,.45,1.1)+s*30.);
  char0=max(char0,vHarm.z*smoothstep(.25,.75,soot0+vHarm.z*.45));
  // Dust from what has fallen lies over everything that still stands.
  base=mix(base,vec3(.36,.34,.31)*(.7+.5*soot0),.34*abs(sign(vHarm.y)));base=mix(base,vec3(.012,.011,.01),clamp(char0,0.,.94));glow*=1.-step(.02,vHarm.z+smoothstep(3.,1.,worst));rough=mix(rough,.95,clamp(char0,0.,1.));metal*=1.-clamp(char0*1.3,0.,1.);
  if(!gl_FrontFacing){
    // The inside of a wall that has lost its building: floors torn off along it.
    float fl=fract(vLocal.y/.62),edge=seam(fl,.2,fwidth(vLocal.y/.62));base=mix(vec3(.2,.19,.175)*(.6+.6*soot0),vec3(.4,.39,.36)*(.7+.5*h1(floor(vLocal.xz*2.)+floor(vLocal.y/.62))),edge)*(1.-.6*vHarm.z);rough=.95;metal=0.;glow=vec3(1.,.3,.06)*vHarm.w*smoothstep(.7,.95,n3(vLocal*2.3-vec3(0.,clock*.4,0.)))*1.6;day.y*=.6;day.x*=smoothstep(2.4,.2,into);
  }else if(worst<1.){float deep;vec3 seen=rooms(vLocal,normalize(vEye),vHarm.w,deep);base=vec3(0.);metal=0.;rough=1.;glow=mix(seen,vec3(.015),smoothstep(.93,1.,worst)*.7);}
  else glow+=vec3(1.,.3,.05)*vHarm.w*1.7*smoothstep(1.3,1.02,worst)*smoothstep(.5,.85,n3(vLocal*3.1+vec3(0.,-clock*.3,0.))*.7+n3(vLocal*9.)*.3);
}
#endif
diffuseColor.rgb=base;
`
export const walls=()=>surface('walls',{varyings:building,vertex:raise,body:facade,head:ruin})
export const broken=()=>{const m=surface('broken',{varyings:building,vertex:raise,body:facade,head:ruin,options:{side:T.DoubleSide}});m.defines={...m.defines,BROKEN:''};return m}

// What is left where one side of a block has come away: a sheet laid over the slope, through which
// the ends of the floors and the rooms behind them are looked up, line of sight by line of sight.
const slice=`{vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 axes=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
 vec3 k=woundC.xyz,face=normalize(vec3(-k.x,1.,-k.z));bool across=abs(k.x)>abs(k.z);float run=across?k.x:k.z,wide=.5*(across?size.x:size.z),lo=max(0.,k.y-abs(run)*wide),hi=min(min(harm.x,size.y-.6),k.y+abs(run)*wide),y=mix(lo,hi,position.y),s=(y-k.y)/run;
 vLook=look;vLook.w-=.6;vSize=size;vLocal=(across?vec3(s,y,position.x*size.z):vec3(position.x*size.x,y,s))+face*.44;vOut=face;vHarm=harm;vA=woundA;vB=woundB;vC=woundC;vFace=vec2(0.);
 transformed=(vLocal+vec3(0.,.6,0.))/size;vec3 at0=(instanceMatrix*vec4(transformed,1.)).xyz;vLand=at0;vEye=(at0-eyeLand)*axes;vSun=vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()})*axes;}`
const inside=`
vec3 d=normalize(vEye),q=vLocal;float lean0=-dot(d,vOut),got=0.,hop=.1/max(.22,lean0);if(lean0<.03)discard;
for(int i=0;i<16;i++){if(slope0(q)>0.){got=1.;break;}q+=d*hop;}
if(got<.5||max(abs(q.x)-vSize.x*.5,abs(q.z)-vSize.z*.5)>-.02||q.y>crest(q)-.1||q.y<0.||cavity(q)<1.)discard;
vec3 cell=vec3(1.7,.62,1.9),f=fract(q/cell),px=fwidth(vLocal/cell)+1e-4;float far=smoothstep(.2,.7,max(px.y,max(px.x,px.z)*.4)),ends=max(step(f.y,.2),max(step(f.x,.075),step(f.z,.065))),n=n3(q*3.7+vLook.x*9.);
day=daylight(vLand+vOut*.6);rough=.95;
vec3 cut0=mix(vec3(.4,.39,.365),vec3(.44,.4,.33),step(.2,f.y))*(.5+.7*n);cut0=mix(cut0,vec3(.02,.018,.016),vHarm.z*.8*smoothstep(.2,.7,n+vHarm.z*.3));
// Only a few of the rooms are on fire.
float alight=vHarm.w*step(.8,h3(floor(q/cell)+floor(vLook.x*77.)))*.8,deep;vec3 seen=ends<.5||far>0.?rooms(q,d,alight,deep):vec3(0.);
diffuseColor.rgb=mix(cut0*ends,vec3(.15,.147,.14)*(.6+.6*n),far);glow=mix(seen*(1.-ends),vec3(.05,.053,.058)+vec3(1.,.3,.06)*alight*.12,far);
`
export const sliced=()=>{const m=surface('slice',{varyings:building,normal:'vec3 objectNormal=normalize(vec3(-woundC.x,1.,-woundC.z))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));',vertex:slice,body:inside,head:ruin,options:{side:T.DoubleSide}});m.defines={...m.defines,BROKEN:''};return m}

// ---- Streets. Two small tables say which street is nearest to a place and what kind of block it
// stands in; everything painted on the ground follows from the distance to the kerb.
function tables(){
 const n=512,data=new Float32Array(n*2*4),pick=(list,at)=>{let k=0;list.forEach(([c],i)=>{if(Math.abs(at-c)<Math.abs(at-list[k][0]))k=i});let b=list.findIndex(([c])=>c>at)-1;if(b<-1)b=list.length-1;return [list[k][0],list[k][1]/2,k,b]}
 for(let i=0;i<n;i++){data.set(pick(long,i-255.5),i*4);data.set(pick(cross,i-255.5),(n+i)*4)}
 const lanes=new T.DataTexture(data,n,2,T.RGBAFormat,T.FloatType);lanes.needsUpdate=true
 const W=16,H=20,cells=new Float32Array(W*H*4);for(const b of plan().blocks){const k=kinds.indexOf(b.kind);cells.set([k<0?(b.kind==='plant'?4:8):k,(b.i*7+b.j*13)%17/17,b.u,b.v],(b.j*W+b.i)*4)}
 const blocks=new T.DataTexture(cells,W,H,T.RGBAFormat,T.FloatType);blocks.needsUpdate=true
 return {lanes,blocks}
}
const street=`
vec2 t=vTown;float px=fwidth(t.x)+fwidth(t.y),n=n2(t*.21)*.5+n2(t*1.07)*.3+n2(t*5.3)*.2,fine=n2(t*17.);day=daylight(vLand);
vec4 A=texelFetch(lanes,ivec2(int(t.x+256.),0),0),B=texelFetch(lanes,ivec2(int(t.y+256.),1),0);float a=t.x-A.x,b=t.y-B.x,da=abs(a)-A.y,db=abs(b)-B.y;
float r=.8,kerb=max(da,db)<r?r-length(vec2(r)-vec2(da,db)):min(da,db),wet=townWater(t);vec3 c;
vec4 lot=texelFetch(blocks,ivec2(clamp(int(A.x>t.x?A.z-1.:A.z),0,15),clamp(int(B.x>t.y?B.z-1.:B.z),0,19)),0);float kind=lot.x,luck=lot.y;
if(vFacing.y<.5){
  // Quay walls: courses of stone, weed and the mark of the tide.
  vec2 q=vec2(t.x+t.y,vLand.y)/vec2(2.1,.7);q.x+=.5*mod(floor(q.y),2.);vec2 qp=fwidth(q);c=vec3(.27,.26,.235)*(.7+.5*n2(q*vec2(3.,2.)))*(1.-.5*max(seam(fract(q.x),.02,qp.x),seam(fract(q.y),.05,qp.y)));float low=smoothstep(-3.2,-4.3,vLand.y+(n-.5)*.8);c=mix(c,vec3(.035,.05,.03),low*.85);rough=mix(.9,.35,low);
}else if(kerb<0.){
  // Carriageway: worn in the wheel tracks, patched, and marked.
  bool along=da<0.&&(db>=0.||A.y>=B.y);float half0=along?A.y:B.y,w=along?a:b,run=along?t.y:t.x,mouth=along?db:da,wide=step(1.7,half0);
  float patchy=step(.83,h1(floor(vec2(run*.23,w*.8)+floor(luck*40.))));c=vec3(.088,.09,.094)*(.72+.5*n)*(.92+.16*fine);c=mix(c,vec3(.05,.051,.054),patchy*.6);c*=1.+.2*exp(-pow((fract(abs(w)/LANE)-.5)*4.,2.));
  float seen=1.-smoothstep(.05,.5,px),mark=0.,gold0=0.,open0=step(1.2,mouth);
  if(wide>.5){gold0=line(abs(w)-.055,.022)*open0;mark=line(fract(abs(w)/LANE+.5)*LANE-.5*LANE,.022)*step(.5,fract(run*.62))*step(.4,abs(w))*step(abs(w),half0-.4)*open0;}
  else mark=line(w,.022)*step(.5,fract(run*.62))*open0;
  mark=max(mark,line(half0-abs(w)-.42,.018)*step(.12,fract(run*.9))*open0*.7);
  float zebra=step(.45,fract(w*3.4))*step(.3,mouth)*step(mouth,.85)*step(abs(w),half0-.12),stop=line(mouth-1.05,.035)*step(abs(w),half0-.4);
  float worn=.55+.45*n2(t*3.1);c=mix(c,vec3(.55,.55,.52),max(max(mark,zebra),stop)*worn*mix(.35,1.,seen));c=mix(c,vec3(.5,.33,.05),gold0*worn);
  // Iron covers, and oil where cars wait.
  vec2 g=vec2(run/3.7,w/1.15),gi=floor(g);float cover0=step(.72,h1(gi+5.))*(1.-smoothstep(.1,.13,length((fract(g)-.5)*vec2(3.7,1.15))));c=mix(c,vec3(.05,.045,.04),cover0*seen);c*=1.-.3*smoothstep(4.,1.5,mouth)*smoothstep(.4,.7,n2(t*vec2(2.3,2.1)));rough=mix(.86,.62,patchy);
}else{
  vec2 slab=t/.55,sp=fwidth(slab);float joints=max(seam(fract(slab.x),.05,sp.x),seam(fract(slab.y),.05,sp.y));vec3 flag=vec3(.29,.285,.27)*(.74+.42*n)*(1.-.3*joints)*(.93+.14*h1(floor(slab)));rough=.86;c=flag;
  float in0=kerb-WALK;                                    // how far inside the block's own boundary
  if(in0>0.&&wet>1.1){
    vec3 lawn=green*mix(.55,1.45,n)*(.82+.3*fine),yard=vec3(.105,.105,.105)*(.7+.6*n);
    if(kind<.5){vec2 g=t/1.6,gp=fwidth(g);c=mix(vec3(.33,.31,.275),vec3(.22,.225,.23),step(.5,h1(floor(t/1.6)+luck*9.)))*(.8+.3*n)*(1.-.35*max(seam(fract(g.x),.02,gp.x),seam(fract(g.y),.02,gp.y)));c=mix(c,lawn,smoothstep(.62,.66,n2(t*.31+luck*30.)));}
    else if(kind<1.5)c=mix(mix(flag*.9,yard,step(.5,luck)),lawn,smoothstep(.5,.54,n2(t*.27+luck*50.)));
    else if(kind<2.5){float path=1.-smoothstep(.34,.4,min(abs(t.x-lot.z+1.5*sin(t.y*.4)),abs(t.y-lot.w)));c=mix(lawn,flag,path);c=mix(c,vec3(.2,.14,.09)*(.7+.5*n),(1.-path)*smoothstep(.66,.7,n2(t*.6+20.)));}
    else if(kind<3.5){vec2 g=t/.3;g.x+=.5*mod(floor(g.y),2.);vec2 gp=fwidth(g);c=vec3(.21,.18,.15)*(.7+.5*h1(floor(g))*(1.-smoothstep(.4,1.,gp.x))+.25*n)*(1.-.4*max(seam(fract(g.x),.16,gp.x),seam(fract(g.y),.16,gp.y)));}
    else if(kind<4.5){vec2 g=t/3.1,gp=fwidth(g);c=vec3(.2,.198,.19)*(.62+.6*n)*(1.-.35*max(seam(fract(g.x),.01,gp.x),seam(fract(g.y),.01,gp.y)));c=mix(c,vec3(.06,.055,.05),.6*smoothstep(.6,.75,n2(t*.5+luck*70.)));c=mix(c,vec3(.5,.36,.06),.6*line(fract(t.x/6.)*6.-.3,.05)*step(.4,luck));rough=.9;}
    else if(kind<5.5){vec2 g=(t-lot.zw)/7.6,gi=floor(g),gf=fract(g);float hedge=smoothstep(.06,.045,min(min(gf.x,1.-gf.x),min(gf.y,1.-gf.y)));c=mix(lawn*1.1,vec3(.022,.045,.014),hedge);c=mix(c,flag*.8,step(abs(gf.x-.5),.07)*step(gf.y,.3)*(1.-hedge));
      vec2 pool=abs(gf-vec2(.76,.72))-vec2(.11,.075);float water0=1.-smoothstep(0.,.01,max(pool.x,pool.y));if(h1(gi+luck*20.)>.62){c=mix(c,vec3(.5,.49,.45),1.-smoothstep(.012,.02,max(pool.x,pool.y)));c=mix(c,vec3(.03,.24,.3),water0);rough=mix(rough,.06,water0);}}
    else if(kind<6.5){float bend0=min(abs(length(t-lot.zw)-7.)-.35,min(abs(t.x-lot.z+2.2*sin(t.y*.23))-.4,abs(t.y-lot.w+1.8*sin(t.x*.27))-.4)),path=1.-smoothstep(0.,px+.02,bend0);c=lawn*(.86+.3*step(.5,fract((t.x+t.y)*.16)));c=mix(c,vec3(.33,.29,.215)*(.8+.3*n),path);
      float pond=length((t-lot.zw)*vec2(1.,1.35))-3.4-1.1*n2(t*.4);if(luck>.4){c=mix(c,vec3(.02,.05,.055),1.-smoothstep(0.,.1,pond));rough=mix(rough,.05,1.-smoothstep(0.,.1,pond));}}
    else if(kind<7.5){vec2 g=t/2.6,gp=fwidth(g);c=vec3(.26,.258,.25)*(.74+.4*n)*(1.-.35*max(seam(fract(g.x),.012,gp.x),seam(fract(g.y),.012,gp.y)));}
    else if(kind<8.5){vec2 q=t-lot.zw;float ring0=fract(length(q)/2.4);c=mix(vec3(.36,.345,.31),vec3(.24,.24,.24),step(.72,ring0))*(.82+.3*n);}
    else c=flag*vec3(1.03,1.,.95);
  }
  // A pale kerb, and coping stones along the water.
  c=mix(c,vec3(.4,.395,.375),line(kerb-.05,.045)*.8);
  // At the edge of the city the ground goes back to country.
  c=mix(c,green*mix(.6,1.5,n)*(.82+.3*fine),smoothstep(-9.,-3.,townEdge(t)+(n-.5)*8.)*smoothstep(-170.,-120.,t.x));c=mix(c,vec3(.42,.4,.36)*(.85+.25*n),(1.-smoothstep(.55,.62,wet))*.85);
}
if(vFacing.y>.5){
  // The port's own field, painted across several blocks at once.
  vec2 f0=t-vec2(-183.,163.);float fr=length(f0);if(fr<26.&&kerb<9e9&&abs(f0.x)<30.){vec2 g=t/2.6,gp=fwidth(g);vec3 pad0=vec3(.17,.172,.175)*(.72+.42*n)*(1.-.4*max(seam(fract(g.x),.012,gp.x),seam(fract(g.y),.012,gp.y)));float in1=1.-smoothstep(21.4,21.5,fr);
    float paint0=max(line(fr-20.6,.2),max(line(fr-8.,.12)*step(.1,abs(fract(atan(f0.y,f0.x)/6.28318*4.+.125)-.5)),max(line(f0.x,.1)*step(8.,fr),line(f0.y,.1)*step(8.,fr))*step(fr,20.)));pad0=mix(pad0,vec3(.6,.6,.57),paint0*(.5+.5*n2(t*2.7)));pad0=mix(pad0,vec3(.6,.38,.05),line(fr-14.,.2)*step(.5,fract(atan(f0.y,f0.x)*6.))*.8);pad0*=1.-.5*exp(-fr*fr*.02);c=mix(c,pad0,in1);}
  vec4 fell=texture2D(soot,(t-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)}));
  float dust0=fell.g*smoothstep(.1,.6,n+fell.g*.5),black=fell.r*smoothstep(.15,.7,n2(t*.8)*.6+n2(t*3.)*.4+fell.r*.5);c=mix(c,vec3(.34,.32,.29)*(.6+.6*fine),dust0*.9);c=mix(c,vec3(.014,.013,.012),black*.92);rough=mix(rough,.95,max(dust0,black));
  vec3 pit=scarred(vLand.xz);if(pit.x>.5)discard;c=mix(c,vec3(.02,.018,.016),max(pit.y*smoothstep(.2,.7,n+pit.y*.4)*.9,pit.z*.85));rough=mix(rough,.95,pit.y);
  float lies=cover.w*smoothstep(.3,.62,n2(t*.5)*.6+n2(t*2.1)*.4+cover.w*.25-.25*step(kerb,0.));c=mix(c,cover.rgb*(.84+.26*n),lies);rough=mix(rough,.85,lies);
}
diffuseColor.rgb=c;
`
export function paving(){
 const {lanes,blocks}=tables()
 return surface('paving',{uniforms:{lanes:{value:lanes},blocks:{value:blocks}},varyings:'varying vec2 vTown;varying vec3 vLand,vFacing;\n',vertex:'vTown=uv;vLand=position;vFacing=normal;',head:'precision highp sampler2D;uniform sampler2D lanes,blocks,soot;'+scarred,body:street.replaceAll('LANE',lane.toFixed(2)).replaceAll('WALK',walk.toFixed(2))})
}
// Plain painted or metal parts of the city, with the city's light on them.
export const fitting=(key,color,roughness=.5,metalness=.3,options={})=>surface('fitting',{varyings:'varying vec3 vLand;\n',vertex:`
#ifdef USE_INSTANCING
vLand=(instanceMatrix*vec4(position,1.)).xyz;
#else
vLand=position;
#endif
`,body:'day=daylight(vLand);{float n=n2(vLand.xz*1.7+vLand.y)*.6+n2(vLand.xy*5.)*.4;diffuseColor.rgb*=.82+.34*n;}',options:{color,roughness,metalness,...options}})

// ---- The pictures from above: first how high everything stands, then what that does to the light.
export function picture(renderer,twins,trees,size=1024){
 const flat={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false}
 const tall=new T.WebGLRenderTarget(size,size,{...flat,depthBuffer:true}),out=new T.WebGLRenderTarget(size,size,flat),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene(),sheet=new T.Scene()
 const heights=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`${shapes}
  #ifdef BROKEN
  attribute vec4 harm,woundC;
  #endif
  varying float y;void main(){vec3 q=position;vec4 p=instanceMatrix*vec4(q,1.);
  #ifdef BROKEN
  p.y=min(p.y,instanceMatrix[3].y+.6+harm.x);if(woundC.w<-.5&&woundC.w>-1.5)p.y=min(p.y,max(instanceMatrix[3].y+.6,instanceMatrix[3].y+.6+woundC.y+woundC.x*q.x*length(instanceMatrix[0].xyz)+woundC.z*q.z*length(instanceMatrix[2].xyz)));
  #endif
  y=p.y;vec2 m=(toTown(p.xz)-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});gl_Position=vec4(m*2.-1.,.9-(y+20.)/90.,1.);}`,fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}'})
 const cut=heights.clone();cut.defines={BROKEN:''}
 for(const {mesh,broken} of twins){const m=new T.InstancedMesh(mesh.geometry,broken?cut:heights,1);m.instanceMatrix=mesh.instanceMatrix;m.frustumCulled=false;m.userData.of=mesh;stage.add(m)}
 if(trees){const m=new T.Mesh(trees,new T.ShaderMaterial({vertexShader:`${shapes}
  attribute vec4 where;attribute float side;varying float y;varying vec2 q;void main(){q=position.xy*vec2(1.,2.)-vec2(0.,1.);y=where.y+1.15*where.w;vec2 m=(toTown(where.xz+q*.62*where.w)-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});gl_Position=side>.5?vec4(2.,2.,2.,1.):vec4(m*2.-1.,.9-(y+20.)/90.,1.);}`,fragmentShader:'varying float y;varying vec2 q;void main(){if(dot(q,q)>1.)discard;gl_FragColor=vec4(y-.5*dot(q,q),0.,0.,1.);}'}));m.frustumCulled=false;m.userData.of={};stage.add(m)}
 const flatSun=hypot(sunward.x,sunward.z),toward=[sunward.x/flatSun,sunward.z/flatSun],fall=sunward.y/flatSun
 const cast=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tall:{value:tall.texture}},vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 st;uniform sampler2D tall;${shapes}
  // Where nothing stands the picture is empty.
  float high(vec2 at){vec4 q=texture2D(tall,at);return q.a>.4?q.r/q.a:-30.;}
  void main(){vec2 size=vec2(${view.w.toFixed(1)},${view.d.toFixed(1)}),way=(toTown(vec2(${toward[0].toFixed(5)},${toward[1].toFixed(5)}))-toTown(vec2(0.)))/size;float t=1.,s=-40.,far=0.;
   for(int i=0;i<118;i++){vec2 at=st+way*t;if(at.x>1.||at.y>1.)break;float h=high(at)-t*${fall.toFixed(5)};if(h>s){s=h;far=t;}t+=.62+t*.019;}
   float m=0.;for(int i=0;i<20;i++){float a=float(i)*2.4,r=2.2+float(i)*.62;m+=max(0.,high(st+vec2(cos(a),sin(a))*r/size)+3.);}
   gl_FragColor=vec4(s,m/20.,.3+far*.013,high(st));}`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),cast);quad.frustumCulled=false;sheet.add(quad)
 shared.shade.value=out.texture
 return {tall,out,take(){
   const was=renderer.getRenderTarget(),auto=renderer.autoClear,shadows=renderer.shadowMap.needsUpdate,color=new T.Color();renderer.getClearColor(color);const alpha=renderer.getClearAlpha()
   for(const m of stage.children)if(m.isInstancedMesh)m.count=m.userData.of.count
   renderer.shadowMap.needsUpdate=false;renderer.autoClear=true;renderer.setClearColor(0x000000,0)
   renderer.setRenderTarget(tall);renderer.render(stage,eye);renderer.setRenderTarget(out);renderer.render(sheet,eye)
   renderer.setRenderTarget(was);renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shadows;renderer.setClearColor(color,alpha)
 }}
}
