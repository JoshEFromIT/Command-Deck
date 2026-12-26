// Surfaces of the city. Windows, floors, panel seams, sun shadows and haze are all computed in
// the fragment shader from where a point is in the station, so two thousand towers cost ten
// draw calls and no texture memory, and stay sharp from a kilometre or a metre away.
import {T} from './art.js'
import {R,hoop,discs,core,sunward} from './concord.js'

// Shared by every surface in the city; the scene writes them once a frame.
export const city={toCity:{value:new T.Matrix4()},eyeCity:{value:new T.Vector3()},sunCity:{value:new T.Vector3(...sunward)},clock:{value:0},cabin:{value:0},sunOut:{value:new T.Vector3(...sunward)},
 glow:{value:1.75},alarm:{value:0},air:{value:.24},
 plateAt:{value:discs.map(d=>new T.Vector4(...d.at,d.r))},plateUp:{value:discs.map(d=>new T.Vector3(...d.up))}}

const common=`
uniform mat4 toCity;uniform vec3 eyeCity,sunCity;uniform float clock,glow,alarm,air;uniform vec4 plateAt[${discs.length}];uniform vec3 plateUp[${discs.length}];
float chash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float cnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(chash(i),chash(i+vec2(1.,0.)),f.x),mix(chash(i+vec2(0.,1.)),chash(i+1.),f.x),f.y);}
// Share of a pixel covered by a band of width w (as a share of the cell) centred on the cell's edge.
float band(float f,float w,float px){float d=min(f,1.-f);return mix(1.-smoothstep(w*.5-px*.5,w*.5+px*.5,d),w,smoothstep(.4,1.1,px));}
// Shadow of one great hoop: where the ray toward the sun meets the ribbon, softer with distance.
float hoopShade(vec2 q,float h,vec2 l,float m){
  float a=dot(l,l);if(a<1e-4)return 1.;
  float b=dot(q,l),c=dot(q,q)-${(hoop.r**2).toFixed(1)},d=b*b-a*c;if(d<0.)return 1.;
  d=sqrt(d);float s=1.;
  for(int i=0;i<2;i++){float t=(-b+(i==0?d:-d))/a;if(t>1.5)s*=smoothstep(${hoop.half.toFixed(1)}-1.,${hoop.half.toFixed(1)}+1.5+t*.014,abs(h+m*t));}
  return s;}
float daylight(vec3 p){
  vec3 l=sunCity;float s=hoopShade(p.yz,p.x,l.yz,l.x)*hoopShade(p.xz,p.y,l.xz,l.y)*hoopShade(p.xy,p.z,l.xy,l.z);
  for(int i=0;i<${discs.length};i++){float k=dot(l,plateUp[i]);if(abs(k)<.02)continue;float t=dot(plateAt[i].xyz-p,plateUp[i])/k;
    if(t>1.5)s*=smoothstep(plateAt[i].w-1.,plateAt[i].w+1.+t*.014,length(p+l*t-plateAt[i].xyz));}
  float t=-dot(p,l);if(t>0.)s*=smoothstep(${(core.r-1).toFixed(1)},${(core.r+4).toFixed(1)}+t*.014,length(p+l*t)+step(length(p),${(core.r+2).toFixed(1)})*9.);
  return s;}
// The air inside the sphere: only the part of the sight line that runs through it counts.
vec3 throughAir(vec3 c,vec3 p){
  vec3 d=p-eyeCity;float len=length(d);d/=len;
  float b=dot(eyeCity,d),q=dot(eyeCity,eyeCity)-${(R*R).toFixed(1)},disc=b*b-q;if(disc<=0.)return c;
  disc=sqrt(disc);float path=max(0.,min(len,-b+disc)-max(0.,-b-disc)),f=1.-exp(-path*.00125);
  vec3 sky=mix(vec3(.34,.5,.78),vec3(1.15,1.02,.84),pow(max(dot(d,sunCity),0.),5.)*.55)*air;
  sky=mix(sky,vec3(.3,.05,.05)*air*2.,alarm*.35);
  return mix(c,sky,f);}`

const vertexPars='varying vec3 vCity;varying vec2 vFace;flat varying vec4 vLook;uniform mat4 toCity;\n#ifdef TOWER\nattribute vec4 look;\n#endif\n'
const place=`#include <project_vertex>
 {vec4 cw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 cw=instanceMatrix*cw;
 #endif
 vCity=(toCity*modelMatrix*cw).xyz;}
 #ifdef TOWER
 vLook=look;vFace=uv.y<0.?vec2(uv.x*look.z,uv.y):vec2(uv.x*look.z,uv.y*look.w);
 #else
 vLook=vec4(0.);vFace=uv;
 #endif`

const tower=`
 float s=vLook.x,style=vLook.y;vec3 lamp=vec3(0.);float ao=1.,rough=.5,metal=.1;
 if(vFace.y<0.){
   // Roofs: plant rooms, pads and a good many gardens.
   vec2 q=vec2(vFace.x,vFace.y*vLook.z);float grow=step(.52,fract(s*13.7)),n=cnoise(q*1.7)+.5*cnoise(q*5.);
   diffuseColor.rgb=mix(vec3(.42,.46,.5)*(.8+.25*n),mix(vec3(.05,.12,.045),vec3(.16,.24,.08),n*.7),grow*smoothstep(.35,.5,n));rough=.9;metal=0.;
   lamp+=vec3(.5,.85,1.)*step(.985,chash(floor(q*2.4)+s*9.))*1.6;
 }else{
   float bay=style<.5?.82:style<1.5?.5:style<2.5?.46:1.3;vec2 cell=vFace/vec2(bay,.62),id=floor(cell),f=fract(cell),px=fwidth(cell)+.0001;
   float up=band(f.x,style<.5?.36:style<1.5?.09:style<2.5?.3:.5,px.x),across=band(f.y,style<1.5&&style>.5?.16:style<.5?.42:.24,px.y),pane=(1.-up)*(1.-across);
   vec3 frame=style<.5?mix(vec3(.62,.66,.7),vec3(.62,.56,.48),step(.7,fract(s*23.))):style<1.5?vec3(.2,.29,.4):style<2.5?vec3(.72,.76,.8):vec3(.3,.35,.41);
   vec3 tint=style<.5?vec3(.16,.27,.38):style<1.5?mix(vec3(.12,.33,.62),vec3(.2,.5,.66),fract(s*5.3)):vec3(.14,.26,.42);
   // Every tenth floor or so is a plant level: recessed, with a line of light.
   float n=8.+floor(fract(s*31.)*7.),level=mod(id.y+floor(s*9.),n),deck=step(level,.5)*(1.-smoothstep(.6,1.4,px.y));
   float busy=style<.5?.34:style<1.5?.5:.42,who=chash(id+vec2(s*171.,floor(clock*.01+chash(id+s)*7.))),whole=step(.86,chash(vec2(id.y,s*77.)));
   float on=mix(step(1.-busy,who)+whole*(1.-step(1.-busy,who)),busy+.1,smoothstep(.45,1.2,max(px.x,px.y)));
   vec3 hue=mix(vec3(1.,.66,.34),vec3(.72,.88,1.),clamp(chash(id*1.7+s*3.)*1.25-(style<.5?.5:.12),0.,1.));
   lamp+=hue*on*pane*(.18+.75*chash(id+5.))*(1.-deck);
   lamp+=vec3(.25,.72,1.)*deck*(1.-smoothstep(.05,.1+px.y,abs(f.y-.5)))*1.5;
   diffuseColor.rgb=mix(frame*(.84+.2*fract(s*17.)),tint,pane);diffuseColor.rgb*=1.-.6*deck;
   rough=mix(.52,.07,pane*(1.-deck));metal=mix(.12,.74,pane*(1.-deck));
   // Light at the crown and at the doors, shade between towers at street level.
   float top=vLook.w-vFace.y;lamp+=(style<1.5&&style>.5?vec3(.3,.78,1.):vec3(1.,.86,.66))*(1.-smoothstep(.12,.2,abs(top-.5)))*1.3*step(.4,fract(s*3.1));
   lamp+=vec3(1.,.8,.55)*exp(-vFace.y*1.5)*.7;ao=mix(.3,1.,smoothstep(-1.,15.,vFace.y));
 }`
const street=`
 vec3 lamp=vec3(0.);float ao=1.,rough=roughnessFactor,metal=metalnessFactor;`
// Made plate: pearl panels in courses, service hatches, and rows of windows where asked for.
// Numbers that differ between parts are uniforms, so every part shares one program.
const works=`
 vec3 lamp=vec3(0.);float ao=1.,rough=roughnessFactor,metal=metalnessFactor;
 {vec2 q=vFace/vec2(course*2.,course);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q),px=fwidth(q);float k=chash(id);
 if(k<.34){id.x+=.5*step(.5,f.x);f.x=fract(f.x*2.);px.x*=2.;}
 float seam=max(band(f.x,.014,px.x),band(f.y,.024,px.y));vec2 g=vFace/(course*.31),gp=fwidth(g);float fine=max(band(fract(g.x),.03,gp.x),band(fract(g.y),.03,gp.y))*step(.62,chash(floor(g/3.)+4.));
 float hatch=step(.9,chash(floor(g*.5)+9.))*(1.-smoothstep(.5,1.,gp.x));
 diffuseColor.rgb*=1.+(chash(id+3.)-.5)*.13-hatch*.2;diffuseColor.rgb*=1.-.5*seam-.22*fine;diffuseColor.rgb*=.93+.12*cnoise(vFace*.21);
 rough=clamp(rough+(chash(id+7.)-.5)*.16+seam*.2,.12,1.);}
 if(rows.x>0.&&vFace.y>rows.y&&vFace.y<rowEnd.x){// Window rows: pitch, first, height, bay.
 vec2 cell=vec2(vFace.x/rows.w,(vFace.y-rows.y)/rows.x),id=floor(cell),f=fract(cell),px=fwidth(cell)+.0001;
 float tall=rows.z/rows.x,open=(1.-band(f.x,.26,px.x))*mix(1.-smoothstep(tall*.5-px.y*.5,tall*.5+px.y*.5,abs(f.y-.5)),tall,smoothstep(.5,1.4,px.y));
 float on=mix(step(rowEnd.y,chash(id+11.)),1.-rowEnd.y,smoothstep(.5,1.3,max(px.x,px.y)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.08,.12),open);rough=mix(rough,.08,open);
 lamp+=mix(vec3(1.,.74,.44),vec3(.75,.9,1.),step(.45,chash(id+2.)))*open*on*(.3+.8*chash(id+6.));}
 if(strip.y>0.){float v=abs(vFace.y-strip.x),px=fwidth(vFace.y);lamp+=stripHue*(1.-smoothstep(strip.y,strip.y+px,v))*clamp(strip.y*2./px,0.,1.)*2.;}`
// Streets on the great hoops: a canal between trees, roads with moving lights, side streets.
const avenue=`
 vec3 lamp=vec3(0.);float ao=1.,rough=.78,metal=0.;
 {vec2 q=vFace;float t=abs(q.y),px=fwidth(q.x)+fwidth(q.y),n=cnoise(q*.35),m=cnoise(q*2.6),pitchLen=${(2*Math.PI*hoop.r/188).toFixed(4)};
 float f=fract(q.x/pitchLen+.5),side=1.-smoothstep(.07,.09,min(f,1.-f));
 vec3 pave=vec3(.5,.54,.58)*(.82+.2*n+.1*m),grass=mix(vec3(.035,.085,.03),vec3(.15,.23,.07),m*.6+n*.4);
 vec2 slab=fract(q*1.3);pave*=1.-.16*max(band(slab.x,.05,px*1.3),band(slab.y,.05,px*1.3));
 float road=max(smoothstep(4.7,4.8,t)*(1.-smoothstep(6.9,7.,t)),max(smoothstep(18.1,18.2,t)*(1.-smoothstep(19.1,19.2,t)),side*step(7.,t)*step(t,30.)));
 vec3 c=mix(pave,vec3(.085,.095,.11)*(.8+.4*n),road);
 float green=max(smoothstep(2.1,2.25,t)*(1.-smoothstep(4.3,4.45,t)),smoothstep(30.2,30.35,t));green*=1.-side*step(t,5.)*.0;
 c=mix(c,grass,green*(.75+.25*m));
 float canal=1.-smoothstep(1.55,1.65,t);c=mix(c,vec3(.012,.045,.065),canal);rough=mix(rough,.05+.05*m,canal);rough=mix(rough,.55,road);
 // Lamps along the promenade and at the corners; traffic as lights that move.
 float along=fract(q.x/5.)-.5,pool=exp(-(along*along*25.+pow(t-4.55,2.))*1.6)+exp(-(pow((fract(q.x/7.5)-.5)*7.5,2.)+pow(t-18.65,2.))*.9);
 lamp+=vec3(1.,.72,.42)*pool*.34*(1.-canal);
 for(int i=0;i<4;i++){float k=float(i),lane=k<2.?5.25+k*1.1:k<3.?18.42:18.88,way=mod(k,2.)<.5?1.:-1.;way*=q.y>0.?1.:-1.;
   float x=q.x*.42-way*clock*(1.1+.25*k),id=floor(x),fx=fract(x),w=fwidth(x),hot=step(.58,chash(vec2(id,k+step(0.,q.y)*7.)));
   float body=exp(-pow((fx-.5)*7.,2.))*exp(-pow((t-lane)*6.,2.));
   lamp+=mix(vec3(1.,.93,.8),vec3(1.,.22,.12),step(way*(q.y>0.?1.:-1.),0.))*mix(hot*body*2.4,.1*exp(-pow((t-lane)*3.,2.)),smoothstep(.4,1.2,w));}
 diffuseColor.rgb=c;ao=mix(1.,.5,smoothstep(7.5,9.5,t)*(1.-smoothstep(29.,30.,t))*(1.-side*.6));}`
// Floors of the suspended districts, in plan: ring streets and radial avenues, or a park with a lake.
const plaza=`
 vec3 lamp=vec3(0.);float ao=1.,rough=.8,metal=0.;
 {vec2 q=vFace;float r=length(q),a=atan(q.y,q.x)/6.28318,px=fwidth(q.x)+fwidth(q.y),n=cnoise(q*.3)*.6+cnoise(q*1.1)*.4,m=cnoise(q*2.7);
 vec3 pave=vec3(.56,.6,.64)*(.85+.2*m),grass=mix(vec3(.03,.08,.028),vec3(.16,.24,.075),m*.55+n*.45);
 vec2 slab=fract(q*1.1);pave*=1.-.16*max(band(slab.x,.05,px*1.1),band(slab.y,.05,px*1.1));
 vec3 c;float edge=smoothstep(disc.x-4.6,disc.x-4.4,r);
 if(disc.y>.5){
   float shore=r+7.*cnoise(q*.07+3.)+3.*cnoise(q*.19),lake=1.-smoothstep(disc.x*.4,disc.x*.4+.6,shore),sand=1.-smoothstep(disc.x*.4+.5,disc.x*.4+2.4,shore);
   float bend=q.x*.11+1.6*sin(q.y*.09),path=1.-smoothstep(.55,.75,min(abs(sin(bend))*8.,min(abs(r-disc.x*.63),abs(r-disc.x*.52-3.*sin(a*31.4)))));
   c=mix(grass,pave*vec3(1.,.95,.86),path);c=mix(c,vec3(.56,.5,.38)*(.8+.3*m),sand);c=mix(c,mix(vec3(.02,.09,.1),vec3(.01,.03,.05),smoothstep(0.,14.,disc.x*.4-shore)),lake);
   rough=mix(.9,.04+.03*m,lake);lamp+=vec3(1.,.74,.44)*path*pow(max(0.,cnoise(q*.9)-.62)*3.,2.)*.6;
 }else{
   float ringRoad=abs(fract((r-7.5)/11.+.5)-.5)*11.,ray=abs(fract(a*6.+.5)-.5)/6.*6.28318*r,road=max(1.-smoothstep(1.3,1.4,ringRoad),1.-smoothstep(1.7,1.8,ray))*step(9.,r)*step(r,disc.x-6.);
   float lawn=smoothstep(.45,.5,n)*step(r,disc.x-6.)*step(12.,r)*.9;
   c=mix(mix(pave,grass,lawn),vec3(.09,.1,.115)*(.85+.3*m),road);
   float pond=1.-smoothstep(6.,6.1,r);c=mix(c,vec3(.015,.05,.07),pond);rough=mix(rough,.05,pond);
   float run=r*.4+clock*1.4*(fract(a*6.)>.5?1.:-1.),hot=step(.6,chash(vec2(floor(run),floor(a*12.))));
   lamp+=vec3(1.,.9,.76)*hot*exp(-pow((fract(run)-.5)*6.,2.))*exp(-pow((ray-.8)*3.5,2.))*step(9.,r)*step(r,disc.x-6.)*1.6*(1.-smoothstep(.5,1.4,px));
   lamp+=vec3(1.,.74,.46)*exp(-pow((ringRoad-1.7)*1.6,2.))*exp(-pow((fract(a*r*.9)-.5)*7.,2.))*.4;
 }
 c=mix(c,vec3(.74,.78,.82),edge);diffuseColor.rgb=c;ao=mix(.72,1.,edge);}`

const kinds={tower,street,works,avenue,plaza}
// Give a standard material the city's light. `kind` picks what is drawn on it; the rest are the
// numbers a part may set: panel course, window rows [pitch, first, height, bay, last, dark share],
// a light strip [at, half width, colour], and [radius, park] for a disc.
export function civic(material,kind='works',{panel=3,rows,line,disc}={}){
 const own={course:{value:panel},rows:{value:new T.Vector4(...(rows||[0,0,0,1]))},rowEnd:{value:new T.Vector2(rows?.[4]??1e6,rows?.[5]??.42)},
  strip:{value:new T.Vector2(...(line||[0,0]))},stripHue:{value:new T.Vector3(...(line?.[2]||[.32,.76,1]))},disc:{value:new T.Vector2(...(disc||[1,0]))}}
 material.defines={...material.defines,CITY:'',...(kind==='tower'?{TOWER:''}:{})}
 material.customProgramCacheKey=()=>'civic-'+kind
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,city,own)
   shader.vertexShader=vertexPars+shader.vertexShader.replace('#include <project_vertex>',place)
   shader.fragmentShader=('varying vec3 vCity;varying vec2 vFace;flat varying vec4 vLook;uniform float course;uniform vec4 rows;uniform vec2 rowEnd,strip,disc;uniform vec3 stripHue;\n'+common+'\nuniform float cabin;uniform vec3 sunOut;\n'+shader.fragmentShader)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat metalnessFactor=metalness;')
    .replace('#include <metalnessmap_fragment>',kinds[kind]+'\nroughnessFactor=rough;metalnessFactor=metal;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lamp*glow*mix(vec3(1.),vec3(1.,.35,.28),alarm);\nfloat sunHere=daylight(vCity);')
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=sunHere*mix(1.,ao,.5);'))
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=ao*.62;reflectedLight.indirectSpecular*=ao*.8;')
    .replace('#include <opaque_fragment>',`// Through a window the lamps of the cabin must not reach the city, so it lights itself.
     if(cabin>.5){float k=max(dot(normal,normalize((viewMatrix*vec4(sunOut,0.)).xyz)),0.);outgoingLight=diffuseColor.rgb*(1.-.35*metalnessFactor)*(vec3(1.,.96,.9)*k*sunHere*mix(1.,ao,.5)*.86+vec3(.21,.25,.32)*ao)+totalEmissiveRadiance;}
     #include <opaque_fragment>`+'\ngl_FragColor.rgb=throughAir(gl_FragColor.rgb,vCity);')
 }
 return material
}

// ---- Things made of light.
const pass=`varying vec3 at,n,e;varying vec2 st;void main(){st=uv;at=position;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}`
const film=(fragmentShader,uniforms={},more={})=>new T.ShaderMaterial({uniforms:{...city,...uniforms},vertexShader:pass,fragmentShader:'varying vec3 at,n,e;varying vec2 st;uniform vec3 eyeCity,sunCity;uniform float clock,glow,alarm;\nfloat chash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat cnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(chash(i),chash(i+vec2(1.,0.)),f.x),mix(chash(i+vec2(0.,1.)),chash(i+1.),f.x),f.y);}\n'+fragmentShader,
 transparent:true,depthWrite:false,...more})
// The sphere: thin glass in long panes, bright at the limb, with the shield moving over it.
export const canopy=side=>film(`uniform float ripple;
 void main(){
   vec3 p=normalize(at),N=normalize(n)*${side===T.BackSide?'-1.':'1.'};if(p.z>0.&&length(p.xy)<.134)discard;if(p.z<0.&&length(p.xy)<.134)discard;
   float face=abs(dot(N,normalize(e))),rim=pow(1.-face,${side===T.BackSide?'3.4':'2.6'});
   float a=atan(p.y,p.x)/6.28318,b=acos(clamp(p.z,-1.,1.))/3.14159,near=sin(b*3.14159);vec2 q=vec2(a*48.,b*30.),px=fwidth(q);if(px.x>4.)px.x=.02;
   vec2 d=min(fract(q),1.-fract(q));float bar=max((1.-smoothstep(.012,.012+px.x,d.x))*clamp(.03/px.x,0.,1.)*smoothstep(.1,.3,near),(1.-smoothstep(.012,.012+px.y,d.y))*clamp(.03/px.y,0.,1.));
   vec2 g=q*4.,gx=px*4.;vec2 dd=min(fract(g),1.-fract(g));bar+=.35*max((1.-smoothstep(.02,.02+gx.x,dd.x))*clamp(.05/gx.x,0.,1.),(1.-smoothstep(.02,.02+gx.y,dd.y))*clamp(.05/gx.y,0.,1.))*smoothstep(.3,.6,near);
   vec3 view=normalize(at-eyeCity),r=reflect(view,p*${side===T.BackSide?'-1.':'1.'});float s=max(dot(r,sunCity),0.),spec=pow(s,2600.)*2.2+pow(s,60.)*.12;
   float veil=pow(cnoise(vec2(a*22.+clock*.02,b*26.-clock*.03))*cnoise(vec2(a*51.-clock*.05,b*47.)),1.6);
   float wave=exp(-pow((acos(clamp(p.z,-1.,1.))-ripple*.55)*14.,2.))*exp(-ripple*1.4)*step(.001,ripple);
   vec3 c=vec3(.2,.46,.9)*rim*${side===T.BackSide?'.42':'.95'}+vec3(.6,.78,1.)*bar*(.05+.3*rim)+vec3(1.,.95,.86)*spec+vec3(.2,.55,1.)*(veil*.1*(.4+rim*3.)+wave*.7);
   c=mix(c,vec3(1.,.2,.14)*(rim*.8+bar*.2),alarm*.5);
   gl_FragColor=vec4(c,clamp(rim*.34+bar*.16+.02,0.,1.));
   #include <colorspace_fragment>
 }`,{ripple:{value:0}},{side,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
// Atmosphere held back by a field across the gate. It rings where the hull parts it.
export const curtain=()=>film(`uniform float hull;uniform vec2 where;
 void main(){
   float r=length(at.xy)/37.,edge=smoothstep(.72,1.,r),d=length((at.xy-where)*vec2(1.,1.9));
   float flow=cnoise(at.xy*.16+vec2(0.,-clock*.7))*.6+cnoise(at.xy*.5+vec2(clock*.4,-clock*1.3))*.4,lines=pow(.5+.5*sin(at.y*2.2+flow*7.-clock*2.),6.);
   float touch=hull*(exp(-abs(d-10.5)*.42)*1.6+.5*pow(.5+.5*sin(d*1.5-clock*9.),5.)*exp(-max(d-9.,0.)*.12));
   vec3 c=vec3(.12,.42,1.)*(.05+.13*flow+.08*lines+edge*.75)+vec3(.55,.85,1.)*(touch*.55+pow(edge,6.)*.8);
   c*=.5;c=mix(c,vec3(1.,.16,.1)*(edge+.2*lines),alarm*.7);gl_FragColor=vec4(c,.03+edge*.08);
   #include <colorspace_fragment>
 }`,{hull:{value:0},where:{value:new T.Vector2()}},{side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
// Transit tubes: clear walls, a lit rail and pulses that run along it.
export const tube=()=>film(`void main(){
   float face=abs(dot(normalize(n),normalize(e))),rim=pow(1.-face,2.2),px=fwidth(st.x*1.);
   float hoopLine=(1.-smoothstep(.06,.06+px*.4,abs(fract(st.x*.25)-.5)))*clamp(1.-px*.2,0.,1.);
   float pulse=pow(.5+.5*sin(st.x*.045-clock*2.4),18.);
   gl_FragColor=vec4(vec3(.24,.62,1.)*(rim*.75+.05)+vec3(.6,.9,1.)*(hoopLine*.12+pulse*.45),.05+rim*.22);
   #include <colorspace_fragment>
 }`,{},{side:T.FrontSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
// Lamps by the thousand: a point each, never smaller than a pixel, some of them blinking.
export function lamps(list){
 const g=new T.BufferGeometry(),p=[],c=[],k=[],col=new T.Color()
 for(const [x,y,z,color,size=1,phase=0,rate=0] of list){p.push(x,y,z);col.set(color);c.push(col.r,col.g,col.b);k.push(size,phase,rate)}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('kind',new T.Float32BufferAttribute(k,3))
 const m=new T.ShaderMaterial({uniforms:{...city,tall:{value:720}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
  vertexShader:`attribute vec3 kind;varying vec3 hue;uniform float clock,tall;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    float s=kind.x*projectionMatrix[1][1]*tall/max(-p.z,.1),show=max(s,2.2),beat=kind.z>0.?pow(.5+.5*sin(clock*kind.z-kind.y*6.28318),8.):1.;
    gl_PointSize=min(show,90.);hue=color*beat*min(1.,s*s/(show*show)*1.4+.12);}`,
  fragmentShader:`varying vec3 hue;void main(){float r=length(gl_PointCoord-.5)*2.,k=exp(-r*r*5.5)*.5+exp(-r*r*60.)*2.2;gl_FragColor=vec4(hue*k*(1.-smoothstep(.8,1.,r)),1.);
    #include <colorspace_fragment>
  }`})
 const o=new T.Points(g,m);o.frustumCulled=false;return o
}
