// What the city on the coast is made of. Windows, brick, roofs, streets, sun, shade and damage
// are worked out per pixel from where a point is in its own building and in the city, so a
// thousand buildings share a handful of draw calls and stay sharp from any distance.
import {T} from './art.js'
import {shapes,long,cross,plan,walk,lane} from './capital.js'
import {sunward,skyShare,heavens,heaven} from './air.js'
import {fronts,front} from './fronts.js'
import {scars,scarred} from './scars.js'
const {hypot}=Math

// The part of the town plane that the pictures from above cover: the city, the landing pad and its port.
export const view={u:-300,v:-330,w:560,d:850}
// The same part in squares, for what has been burnt, dusted over or flattened.
export const marks={w:256,h:352}
export const shared={clock:{value:0},eyeLand:{value:new T.Vector3()},shipAt:{value:new T.Vector4(0,900,0,0)},shade:{value:null},soot:{value:null},
 // How far the lamps have come out; and the rain: how wet everything is, how hard it falls, how high the wind has the sea.
 dusk:{value:0},thin:{value:0},soak:{value:new T.Vector4()},
 // Snow, sand or ash driven along the ground: which way, how far it has come, and how much of it there is.
 gale:{value:new T.Vector4(1,0,0,0)},
 power:{value:1},cover:{value:new T.Vector4(.7,.75,.8,0)},sunHere:{value:new T.Vector3(1,1,1)},green:{value:new T.Vector3(.09,.12,.04)},finery:{value:1},...heavens,...scars}
// Where a place is in the pictures of the town taken from above. For vertex shaders.
export const townOf=`${shapes}
vec2 cityAt(vec2 g){return (toTown(g)-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});}
`
export const lampGap=5.2                         // from one street lamp to the next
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
// Where a place is in the picture from above.
vec2 overhead(vec3 p){return (toTown(p.xz)-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});}
// x is the share of the sun, y the share of the sky.
vec2 daylight(vec3 p){
  vec2 m=overhead(p);vec2 inside=smoothstep(vec2(0.),vec2(.03),m)*smoothstep(vec2(0.),vec2(.03),1.-m);float in0=inside.x*inside.y;
  if(in0<=0.)return vec2(shipShade(p),1.);
  // Whether the sun gets there is asked of the four nearest squares, and the answers are blended:
  // blending the heights instead would draw the edge of every shadow as a staircase.
  vec2 g=m*vec2(textureSize(shade,0))-.5,f=fract(g);ivec2 i=ivec2(floor(g));vec4 a=texelFetch(shade,i,0),b=texelFetch(shade,i+ivec2(1,0),0),c=texelFetch(shade,i+ivec2(0,1),0),d=texelFetch(shade,i+ivec2(1,1),0),
    soft=vec4(a.b,b.b,c.b,d.b),v=smoothstep(-soft,soft,p.y+.25-vec4(a.r,b.r,c.r,d.r));f=f*f*(3.-2.*f);
  float sun=mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y),deep=max(0.,mix(mix(a.g,b.g,f.x),mix(c.g,d.g,f.x),f.y)*1.5+1.-(p.y+3.));
  return vec2(mix(1.,sun,in0)*shipShade(p),mix(1.,1.-.66*deep/(deep+9.),in0));}
`
// Rain on a surface: everything darkens, what lies flat shines, and water stands in the hollows with
// rings running out where drops go in. `driven` is what the wind carries over the ground in streaks.
export const drips=`vec2 dripping(vec2 p){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.9+float(k)*1.3)+float(k)*17.3,i=floor(q);float t=clock*1.25+h1(i+float(k)*31.),n=floor(t);t-=n;vec2 d=fract(q)-.5-(vec2(h1(i+n),h1(i+n+57.))-.5)*.5;float l=length(d),w=l-t*.46;s+=d/max(l,.02)*sin(w*46.)*exp(-w*w*420.)*(1.-t)*(1.-t);}return s;}
`
const weathered=`uniform vec4 soak,gale;uniform float dusk;
${drips}float driven(vec2 p){vec2 w=gale.xy,q=vec2(dot(p,w)-gale.z*3.,dot(p,vec2(-w.y,w.x)));q.y+=2.4*n2(q*vec2(.045,.09));return smoothstep(.5,.76,n2(q*vec2(.1,1.1))*.6+n2(q*vec2(.21,2.6)+9.)*.4)*smoothstep(.3,.62,n2(vec2(q.x*.02+gale.z*.05,q.y*.05)));}
`
const soaked=`
if(soak.x>.01){
 float up0=dot(normalize(vNormal),normalize(normalMatrix*vec3(0.,1.,0.))),lies0=smoothstep(.5,.92,up0),level0=smoothstep(.985,.998,up0),stands=level0*smoothstep(.3,.95,soak.x)*smoothstep(.56,.63,n2(vLand.xz*.47)*.62+n2(vLand.xz*1.7)*.38),dull=smoothstep(.12,.4,rough);
 diffuseColor.rgb*=1.-soak.x*dull*(1.-metal)*mix(.2,.44,max(lies0,stands));rough=mix(rough,mix(mix(.3,.42,dull),.045,stands),soak.x*lies0*dull);rough*=1.-.25*soak.x*(1.-lies0)*dull;metal*=1.-.6*stands;
 if(soak.y>.02&&range<60.)lean+=normalMatrix*vec3(dripping(vLand.xz),0.).xzy*soak.y*level0*(.12+.5*stands)*(1.-smoothstep(25.,60.,range));
}`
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
   s.fragmentShader='uniform mat3 normalMatrix;uniform vec3 eyeLand;uniform float clock,power;uniform vec4 cover;uniform vec3 green;\n'+varyings.replace(/attribute[^;]+;/g,'')+grit+weathered+shapes+daylight+head+'\n'+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat rough=roughness,metal=metalness,range=length(vViewPosition);vec3 glow=vec3(0.),lean=vec3(0.);vec2 day=vec2(1.);\n'+body+soaked)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+lean);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')
    .replace('#include <lights_fragment_begin>',lights)
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=day.y*'+skyShare+';reflectedLight.indirectSpecular*=mix(.35,1.,day.y)*day.y;'+after)
 }
 return m
}

// ---- Buildings. `look` is seed, style, length round the walls and height. `wall` says where each
// wall starts, how long it is and between which heights it stands, or for a roof its middle and
// half its size; both reach the pixels in the spare places of vLook and vFace. `harm` is how high the
// building still stands, how ragged the break is (below zero: the part above the break), how
// burnt it is and how hot. Each `wound` is a hole: where it is in the building, and how wide. The
// third can be a slope instead, where one side has come away: -1 keeps what is under it, -2 what is over it.
const building=`attribute vec4 look,wall;flat varying vec4 vLook;varying vec3 vLocal,vLand,vEye;varying vec4 vFace;varying vec3 vOut;flat varying vec3 vSun;flat varying vec3 vSize;
#ifdef BROKEN
attribute vec4 harm,woundA,woundB,woundC;flat varying vec4 vHarm,vA,vB,vC;
#endif
`
const raise=`{vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 axes=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
 vLook=look;vSize=size;vLocal=position*size-vec3(0.,.6,0.);vOut=normalize(normal/size);vec3 at0=(instanceMatrix*vec4(position,1.)).xyz;vLand=at0;vEye=(at0-eyeLand)*axes;vSun=vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()})*axes;
 float part=uv.y<0.?floor(.5-uv.y):-1.;vLook.y+=10.*(part+1.);vLook.zw=part<0.?wall.xy*look.z:wall.xy*size.xz;        // walls start a little under the street
 vFace=part<0.?vec4(uv.x*look.z,uv.y*look.w-.6,wall.zw*look.w-.6):vec4(uv.x*(abs(normal.x)>abs(normal.z)?size.z:size.x),uv.y,wall.zw*size.xz);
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
// What the ship has cut is a flat slot, torn and not burnt: its width comes with a hundred added.
float bite(vec4 w,vec3 p){float cut=step(50.,w.w);return w.w<=0.?9.:length((p-w.xyz)*vec3(1.,mix(.82,2.3,cut),1.))/(w.w-100.*cut);}
float ripped(vec3 p){float a=bite(vA,p),b=bite(vB,p),c=bite(vC,p);return a<=b&&a<=c?step(50.,vA.w):b<=c?step(50.,vB.w):step(50.,vC.w);}
// Below one inside a hole: distance from its middle, with a ragged rim.
float cavity(vec3 p){float rag=.5*n3(p*1.35+vLook.x*50.)+.3*n3(p*4.1);return min(min(bite(vA,p),bite(vB,p)),bite(vC,p))+rag-.34;}
// How open it is round a place, below one where the walls between the rooms are gone.
float wreck(vec3 p){return min(cavity(p),slope0(p)*.62+.75*h3(floor(p/vec3(1.7,.62,1.9))+vLook.x));}
// Walk from the wall inward, past every floor and partition the blast has taken, to one still there.
// Where the ship may be inside, the walk is longer, and what it finds has its true depth.
#ifdef CARVED
#define PACES 20
#define FAR0 22.
uniform mat4 projectionMatrix;
#else
#define PACES 9
#define FAR0 7.
#endif
vec3 rooms(vec3 p,vec3 d,float hot,out float deep){
  vec3 cell=vec3(1.7,.62,1.9),way=sign(d)+1e-5;float t=0.;vec3 q=p+d*.02,n=vec3(0.,1.,0.);
  for(int i=0;i<PACES;i++){
    vec3 next=(floor(q/cell+way*1e-3)+step(0.,way))*cell,s=(next-q)/(d+1e-5*way);s=max(s,1e-3);float m=min(s.x,min(s.y,s.z));
    t+=m;q+=d*(m+.004);n=m==s.y?vec3(0.,-way.y,0.):m==s.x?vec3(-way.x,0.,0.):vec3(0.,0.,-way.z);
    if(wreck(q)>1.||t>FAR0)break;
    if(max(abs(q.x)-vSize.x*.5,abs(q.z)-vSize.z*.5)>0.){t=99.;break;}
  }
  deep=t;float c=wreck(q),edge=smoothstep(1.5,1.,c);vec3 tone=n.y>.5?vec3(.26,.25,.235):n.y<-.5?vec3(.34,.335,.32):mix(vec3(.42,.4,.36),vec3(.3,.36,.38),h3(floor(q/cell)));
  tone*=.55+.6*n3(q*3.);tone*=mix(1.,.16,edge*.8+.2*vHarm.z);
  float open0=smoothstep(1.35,.6,wreck(q+vSun*1.1))*max(0.,dot(n,vSun)),dim=exp(-t*.55);
  vec3 c0=tone*(vec3(2.6,2.45,2.2)*starlight*open0+pow(hazeTint,vec3(2.2))*.86*dim*(.35+.65*airness));
  float cut=ripped(q),lit=mix(1.,step(.86,h3(floor(q/cell)+floor(vLook.x*63.)))*.8,cut);hot*=lit;float ember=smoothstep(.62,.9,n3(q*4.+vec3(0.,-clock*.5,0.)))*edge*hot;c0+=vec3(1.,.28,.05)*ember*3.+vec3(1.,.36,.08)*hot*dim*.35*(.7+.3*sin(clock*9.+q.y*3.));
  // Too far off to tell the rooms apart: the dark of a hole, a little lighter toward its rim.
  float blur0=smoothstep(.12,.5,length(fwidth(p.xy)+fwidth(p.zz)));c0=mix(c0,vec3(.05,.051,.053)*starlight*(.6+.8*edge)+vec3(1.,.3,.06)*hot*.12,blur0);
  return t>90.?hazeTint*.07:c0;}
#endif
`
const facade=front+`
// Frost, snow or blown sand lies on whatever faces up.
{float lies=smoothstep(.2,.75,vOut.y+.5*(n2(vLand.xz*.7)-.5)+.25*(n2(vLocal.xy*2.)-.5))*cover.w;base=mix(base,cover.rgb*(.8+.3*n2(vLand.xz*2.)),lies);rough=mix(rough,.85,lies);metal*=1.-lies;glow*=1.-lies;}
#ifdef BROKEN
{
  float worst=cavity(vLocal),torn0=ripped(vLocal),char0=smoothstep(2.3,1.05,worst)*.9*mix(1.,.34,torn0)+smoothstep(1.6,0.,into)*.75,soot0=n3(vLocal*vec3(1.1,.45,1.1)+s*30.);
  #ifdef CARVED
  gl_FragDepth=gl_FragCoord.z;if(worst<1.&&!gl_FrontFacing)discard;
  // Scraped along by her plating, all in one direction.
  float near0=torn0*smoothstep(2.1,1.05,worst),score=n2(vec2((vLocal.x+vLocal.z)*.5+s*9.,vLocal.y*7.))*.6+n2(vec2((vLocal.x+vLocal.z)*1.7,vLocal.y*23.))*.4;base=mix(base,mix(vec3(.05,.048,.045),vec3(.42,.41,.39),smoothstep(.42,.72,score)),near0*.75);metal*=1.-near0;rough=mix(rough,.8,near0);
  #endif
  char0=max(char0,vHarm.z*smoothstep(.25,.75,soot0+vHarm.z*.45));
  // Dust from what has fallen lies over everything that still stands.
  base=mix(base,vec3(.36,.34,.31)*(.7+.5*soot0),.34*abs(sign(vHarm.y)));base=mix(base,vec3(.012,.011,.01),clamp(char0,0.,.94));glow*=1.-max(smoothstep(3.6,1.3,worst+1.4*n3(vLocal*vec3(.9,1.7,.9)+s*11.)),clamp(char0*1.5,0.,1.)); // panes are out and lamps dead round a wound
  rough=mix(rough,.95,clamp(char0,0.,1.));metal*=1.-clamp(char0*1.3,0.,1.);
  if(!gl_FrontFacing){
    // The inside of a wall that has lost its building: floors torn off along it.
    float fl=fract(vLocal.y/.62),edge=seam(fl,.2,fwidth(vLocal.y/.62));base=mix(vec3(.2,.19,.175)*(.6+.6*soot0),vec3(.4,.39,.36)*(.7+.5*h1(floor(vLocal.xz*2.)+floor(vLocal.y/.62))),edge)*(1.-.6*vHarm.z);rough=.95;metal=0.;glow=vec3(1.,.3,.06)*vHarm.w*smoothstep(.7,.95,n3(vLocal*2.3-vec3(0.,clock*.4,0.)))*1.6;day.y*=.6;day.x*=smoothstep(2.4,.2,into);
  }else if(worst<1.){float deep;vec3 seen=rooms(vLocal,normalize(vEye),vHarm.w,deep);
    #ifdef CARVED
    if(deep>90.)discard;gl_FragDepth=clamp(gl_FragCoord.z+.5*projectionMatrix[3][2]*gl_FragCoord.w*(1./(1.+deep/length(vEye))-1.),0.,1.);
    #endif
    base=vec3(0.);metal=0.;rough=1.;glow=mix(seen,vec3(.015),smoothstep(.93,1.,worst)*.7);}
  else glow+=vec3(1.,.3,.05)*vHarm.w*mix(1.7,.12,torn0)*smoothstep(1.2,1.02,worst)*smoothstep(.55,.9,n3(vLocal*3.1+vec3(0.,-clock*.3,0.))*.7+n3(vLocal*9.)*.3);
}
#endif
diffuseColor.rgb=base;
`
export const walls=()=>surface('walls',{varyings:building,vertex:raise,body:facade,head:heaven+fronts+ruin,after:'\nreflectedLight.indirectSpecular*=1.-own;'})
export const broken=()=>{const m=surface('broken',{varyings:building,vertex:raise,body:facade,head:heaven+fronts+ruin,after:'\nreflectedLight.indirectSpecular*=1.-own;',options:{side:T.DoubleSide}});m.defines={...m.defines,BROKEN:''};return m}
// The same for the few buildings the ship has cut into. It writes its own depth, so that she can be
// seen lying in the hole. That costs more, because hidden walls can no longer be left out early.
export const carved=()=>{const m=broken();m.defines.CARVED='';m.customProgramCacheKey=()=>'city-carved';return m}

// What is left where one side of a block has come away: a sheet laid over the slope, through which
// the ends of the floors and the rooms behind them are looked up, line of sight by line of sight.
const slice=`{vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 axes=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
 vec3 k=woundC.xyz,face=normalize(vec3(-k.x,1.,-k.z));bool across=abs(k.x)>abs(k.z);float run=across?k.x:k.z,wide=.5*(across?size.x:size.z),lo=max(0.,k.y-abs(run)*wide),hi=min(min(harm.x,size.y-.6),k.y+abs(run)*wide),y=mix(lo,hi,position.y),s=(y-k.y)/run;
 vLook=look;vSize=size;vLocal=(across?vec3(s,y,position.x*size.z):vec3(position.x*size.x,y,s))+face*.44;vOut=face;vHarm=harm;vA=woundA;vB=woundB;vC=woundC;vFace=vec4(0.);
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
diffuseColor.rgb=mix(cut0*ends,vec3(.15,.147,.14)*(.6+.6*n),far);glow=mix(seen*(1.-ends),vec3(.05,.051,.053)*starlight+vec3(1.,.3,.06)*alight*.12,far);
`
export const sliced=()=>{const m=surface('slice',{varyings:building,normal:'vec3 objectNormal=normalize(vec3(-woundC.x,1.,-woundC.z))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));',vertex:slice,body:inside,head:heaven+ruin,options:{side:T.DoubleSide}});m.defines={...m.defines,BROKEN:''};return m}

// What has come down on open ground: dust and soot, and a hole where it has been blown open.
// `t` is a place on the ground for the grain of it, `n` and `fine` are noise the caller has already.
export const battered='uniform sampler2D soot;'+scarred+`
vec3 dirtied(vec3 c,vec2 t,float n,float fine,inout float rough){vec4 fell=texture2D(soot,overhead(vLand));
  float dust0=fell.g*smoothstep(.1,.6,n+fell.g*.5),black=fell.r*smoothstep(.15,.7,n2(t*.8)*.6+n2(t*3.)*.4+fell.r*.5);
  rough=mix(rough,.95,max(dust0,black));return mix(mix(c,vec3(.34,.32,.29)*(.6+.6*fine),dust0*.9),vec3(.014,.013,.012),black*.92);}
vec3 holed(vec3 c,vec2 g,float n,inout float rough){vec3 pit=scarred(g);if(pit.x>.5)discard;rough=mix(rough,.95,pit.y);
  return mix(c,vec3(.02,.018,.016),max(pit.y*smoothstep(.2,.7,n+pit.y*.4)*.9,pit.z*.85));}
`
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
  c=dirtied(c,t,n,fine,rough);c=holed(c,vLand.xz,n,rough);
  float lies=cover.w*smoothstep(.3,.62,n2(t*.5)*.6+n2(t*2.1)*.4+cover.w*.25-.25*step(kerb,0.));c=mix(c,cover.rgb*(.84+.26*n),lies);rough=mix(rough,.85,lies);
  if(gale.w>.02)c=mix(c,cover.rgb*1.12,driven(vLand.xz)*gale.w*.75*(1.-smoothstep(200.,600.,range)));
  // After dark every lamp along the kerb lights a round of the street.
  if(dusk>.01){vec2 s0=vec2(LAMPS),q0=vec2(da,t.y),q1=vec2(db,t.x);float x0=(fract(q0.y/s0.x)-.5)*s0.x,x1=(fract(q1.y/s0.x)-.5)*s0.x,pool0=max(exp(-q0.x*q0.x*.42-x0*x0*.42)*step(1.,A.y),exp(-q1.x*q1.x*.42-x1*x1*.42)*step(1.,B.y));glow+=c*vec3(1.,.66,.34)*(pool0*1.9*(1.-.55*smoothstep(60.,240.,range))+.05)*dusk*power*(1.-smoothstep(-9.,-3.,townEdge(t)));}
}
diffuseColor.rgb=c;
`
export function paving(){
 const {lanes,blocks}=tables()
 return surface('paving',{uniforms:{lanes:{value:lanes},blocks:{value:blocks}},varyings:'varying vec2 vTown;varying vec3 vLand,vFacing;\n',vertex:'vTown=uv;vLand=position;vFacing=normal;',head:'precision highp sampler2D;uniform sampler2D lanes,blocks;'+battered,body:street.replaceAll('LANE',lane.toFixed(2)).replaceAll('WALK',walk.toFixed(2)).replace('LAMPS',lampGap.toFixed(1))})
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
 const deep=Math.round(size*.89*view.d/view.w),tall=new T.WebGLRenderTarget(size,deep,{...flat,depthBuffer:true}),out=new T.WebGLRenderTarget(size,deep,flat),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene(),sheet=new T.Scene()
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
