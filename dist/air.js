// What air does to light. A deck of cloud is marched through at low resolution, haze is worked
// out from height and distance, and both are laid over the finished frame using its depth.
// The sky dome, the haze and the clouds share one description of the sky, so they always agree.
import {T,V} from './art.js'
// All of this is in the frame of the land: x and z from the pad, y above it.
export const sunward=V(.67,.42,.48).normalize()
export const skyShare=.6                         // how much of the open sky's light the ground gets
export const curve=1/80000                       // the ground falls away by this much times distance squared
export const deck={base:166,top:300,high:470}    // the cumulus layer and the ice cloud over it
export const heavens={sunward:{value:sunward},zenith:{value:V(.055,.19,.46)},hazeTint:{value:new T.Color(.78,.84,.89)},airness:{value:1},dip:{value:0},starlight:{value:new T.Color(1,1,1)},
 // The weather in it: the colour of the light under heavy cloud and how much of it there is, the glow round the sun, and lightning.
 gloom:{value:new T.Vector4(.47,.51,.56,0)},glowHue:{value:new T.Vector4(1,.85,.68,.55)},flash:{value:0}}
// Colour of the open sky along a direction, as it looks on screen.
export const heaven=`uniform vec3 sunward,zenith,hazeTint,starlight;uniform vec4 gloom,glowHue;uniform float airness,dip,flash;
vec3 heaven(vec3 d){
  float y=max(0.,d.y+dip),s=max(dot(d,sunward),0.);
  vec3 up=mix(vec3(.004,.01,.035),zenith,airness);
  float veil=exp(-y*mix(11.,3.6,airness));
  // Pale toward the sun, a deeper blue with the sun behind you, and a blue rim from high up.
  vec3 c=mix(up,mix(hazeTint*vec3(.52,.8,1.12),hazeTint*mix(.76,1.02,pow(dot(d,sunward)*.5+.5,2.)),clamp(airness*1.5-.1,0.,1.)),veil);
  c=mix(c,glowHue.rgb,min(1.,veil*pow(s,6.)*glowHue.a*airness));
  // Heavy cloud is one grey, darkest overhead, and the sun no more than a paler place in it.
  if(gloom.a>0.)c=mix(c,gloom.rgb*(.6+.52*exp(-y*3.4)+.14*pow(s,3.)),gloom.a);
  return c+flash*vec3(.1,.115,.15)*(.35+.65*veil);
}
`
// Which way is up out there, and the point the ground falls away from. Seen from outside, up is
// up; from the bridge the world rolls and pitches round the captain's chair instead. There the
// lamps are the cabin's, so the world brings its own sun: a direction in the view, and a colour.
export const level={upright:{value:V(0,1,0)},pivot:{value:V()},sunAt:{value:new T.Vector4(0,1,0,0)},sunHue:{value:V(1,1,1)},skyHue:{value:1},clear:{value:1}}
// The ground falls away from the ship as a planet's does, so the horizon stands where it should.
export const falls=`uniform vec3 upright,pivot;vec3 falls(vec3 p){vec3 q=p-pivot;float y=dot(q,upright);return p-upright*(dot(q,q)-y*y)*${curve.toExponential(4)};}\n`
export function fallen(p){const q=p.clone().sub(level.pivot.value),y=q.dot(level.upright.value);return p.addScaledVector(level.upright.value,-(q.lengthSq()-y*y)*curve)}
// Sets the sky for this frame: the world's own colours in the light of the hour and the weather
// (climate.js). `haze` and `tone` are as they look on screen, `star` is the colour of the sun.
export function paintSky(l,{zenith,haze,tone,star}){
 const {high,low,hue}=l,{zenith:z,hazeTint:h,gloom:g,glowHue,flash,starlight}=heavens
 z.value.set(zenith[0]*high[0],zenith[1]*high[1],zenith[2]*high[2]);h.value.setRGB(haze.r*low[0],haze.g*low[1],haze.b*low[2])
 g.value.set(tone[0]*low[0],tone[1]*low[1],tone[2]*low[2],l.gloom);glowHue.value.set(...l.glow);flash.value=l.flash
 starlight.value.setRGB(star.r*hue[0],star.g*hue[1],star.b*hue[2]).multiplyScalar(l.sun)
}
// The same for a colour of the air that is worked out elsewhere, in linear light.
const murky=new T.Color()
export function weathered(color,l){
 const {x,y,z}=heavens.gloom.value;color.r*=l.low[0]**2.2;color.g*=l.low[1]**2.2;color.b*=l.low[2]**2.2
 return color.lerp(murky.setRGB(x,y,z).multiplyScalar(1.1).convertSRGBToLinear(),l.gloom)
}
const sunny='getDirectionalLightInfo( directionalLight, directLight );'
export function bend(m){
 const was=m.onBeforeCompile,key='bend'+m.customProgramCacheKey()
 m.onBeforeCompile=(s,r)=>{
   was.call(m,s,r);Object.assign(s.uniforms,level,heavens)
   // Where there is no picture of the air to go over the scene (lens.js), distance takes on the colour of
   // the sky behind it, so that a far mountain never stands out paler than the sky. Under water it is water.
   s.vertexShader='varying vec3 vAir;\n'+heaven+falls+s.vertexShader.replace('#include <project_vertex>',`vec4 at=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     at=instanceMatrix*at;
     #endif
     at=modelMatrix*at;at.xyz=falls(at.xyz);vec4 mvPosition=viewMatrix*at;gl_Position=projectionMatrix*mvPosition;
     #ifdef USE_FOG
     {vec3 d=normalize(transpose(mat3(modelMatrix))*(at.xyz-cameraPosition));vAir=max(heaven(vec3(d.x,max(d.y,.015),d.z)),0.);}
     #endif`)
    .replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );',`vec4 at=modelMatrix*vec4(0.,0.,0.,1.);at.xyz=falls(at.xyz);vec4 mvPosition=viewMatrix*at;`)
   const f='varying vec3 vAir;uniform float clear;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin).replace('#include <fog_fragment>',`#ifdef USE_FOG
     if(fogDensity>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,linearToOutputTexel(vec4(pow(vAir,vec3(2.2)),1.)).rgb,clear),1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth));
     #endif`);if(!f.includes(sunny)){s.fragmentShader=f;return}
   s.fragmentShader='uniform vec4 sunAt;uniform vec3 sunHue;uniform float skyHue;\n'+f.replaceAll(sunny,sunny+'if(UNROLLED_LOOP_INDEX==0&&sunAt.w>0.){directLight.direction=sunAt.xyz;directLight.color=sunHue;}')
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=skyHue;reflectedLight.indirectSpecular*=skyHue;')
 }
 m.customProgramCacheKey=()=>key;return m
}
// Tiling noise in three dimensions: billows in red, finer billows in green. It is made a slice
// at a time, so the work can be spread over the frames before it is needed.
const N=64
function mist(){
 const data=new Uint8Array(N*N*N*2),texture=new T.Data3DTexture(data,N,N,N)
 Object.assign(texture,{format:T.RGFormat,type:T.UnsignedByteType,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,wrapR:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,unpackAlignment:1})
 let seed=90210;const rand=()=>((seed=Math.imul(seed^seed>>>15,seed|1),seed^=seed+Math.imul(seed^seed>>>7,seed|61),(seed^seed>>>14)>>>0)/4294967296)
 const field=(c,k)=>Float32Array.from({length:c*c*c*k},rand),cells=[4,8,16,32].map(c=>[c,field(c,3)]),swell=[4,8,16].map(c=>[c,field(c,1)])
 const {floor,sqrt,min,max}=Math,[c0,c1,c2,c3]=cells,[s0,s1,s2]=swell
 // These two run some two million times while the game starts, so they make nothing the browser
 // has to clear away, and a neighbour that is too far off to be the nearest is not looked at.
 // One minus the distance to the nearest scattered point: round heads packed together.
 const billow=([c,f],x,y,z)=>{
   const u=x*c/N,v=y*c/N,w=z*c/N,i=floor(u),j=floor(v),k=floor(w);let best=1
   for(let d=0;d<3;d++){const r=k+(d>1?-1:d),far=d>1?w-k:d?k+1-w:0;if(far*far>=best)continue;const layer=(r+c)%c*c
     for(let b=0;b<3;b++){const q=j+(b>1?-1:b),off=b>1?v-j:b?j+1-v:0;if(far*far+off*off>=best)continue;const line=(layer+(q+c)%c)*c
       for(let a=0;a<3;a++){const p=i+(a>1?-1:a),n=(line+(p+c)%c)*3,e=p+f[n]-u,g=q+f[n+1]-v,h=r+f[n+2]-w,l=e*e+g*g+h*h;if(l<best)best=l}}}
   return 1-sqrt(best)
 }
 const ease=t=>t*t*(3-2*t),value=([c,f],x,y,z)=>{
   const u=x*c/N,v=y*c/N,w=z*c/N,i=floor(u),j=floor(v),k=floor(w),a=ease(u-i),b=ease(v-j),d=ease(w-k),i1=(i+1)%c,j1=(j+1)%c,k1=(k+1)%c
   const p=(k*c+j)*c,q=(k*c+j1)*c,r=(k1*c+j)*c,s=(k1*c+j1)*c
   return ((f[p+i]*(1-a)+f[p+i1]*a)*(1-b)+(f[q+i]*(1-a)+f[q+i1]*a)*b)*(1-d)+((f[r+i]*(1-a)+f[r+i1]*a)*(1-b)+(f[s+i]*(1-a)+f[s+i1]*a)*b)*d
 }
 let slice=0
 const tap=(x,y,z)=>slice<N?0:value3(data,(x%1+1)%1*N-.5,(y%1+1)%1*N-.5,(z%1+1)%1*N-.5)
 return {texture,tap,pump(n=1){
   for(;n-->0&&slice<N;slice++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const n0=billow(c0,x,y,slice),n1=billow(c1,x,y,slice),n2=billow(c2,x,y,slice),n3=billow(c3,x,y,slice),o=((slice*N+y)*N+x)*2
     const soft=value(s0,x,y,slice)*.54+value(s1,x,y,slice)*.3+value(s2,x,y,slice)*.16,round=n0*.6+n1*.27+n2*.13,fine=n1*.5+n2*.32+n3*.18
     data[o]=255*min(1,max(0,(round*.62+soft*.62-.3)*1.75));data[o+1]=255*min(1,max(0,(fine-.18)*1.6))
   }
   if(slice===N&&!texture.version)texture.needsUpdate=true
   return slice===N
 }}
}
const value3=(data,x,y,z)=>{
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),a=x-i,b=y-j,c=z-k,at=(p,q,r)=>data[(((r&N-1)*N+(q&N-1))*N+(p&N-1))*2]/255,mix=(p,q,t)=>p+(q-p)*t
 return mix(mix(mix(at(i,j,k),at(i+1,j,k),a),mix(at(i,j+1,k),at(i+1,j+1,k),a),b),mix(mix(at(i,j,k+1),at(i+1,j,k+1),a),mix(at(i,j+1,k+1),at(i+1,j+1,k+1),a),b),c)
}
const cloudField=`uniform sampler3D mist;uniform vec2 wind;uniform float cover;
// How much cloud stands over a place, from none to towering.
float cloudiness(vec2 p){p+=wind;
  float wide=textureLod(mist,vec3(p/3700.,.31),0.).r,local=textureLod(mist,vec3(p/1050.+.37,.77),0.).r;
  return smoothstep(1.-cover,1.4-cover,wide*.62+local*.46);}`
const eyeRay=`uniform mat4 toLand;uniform vec3 eye;uniform vec2 project,range;uniform float clear,haze,thin,split;
float depthAt(sampler2D from,vec2 at){float d=texture2D(from,at).x;if(d<split)d/=split;return d>=1.?-1.:range.x*range.y/(range.y-(range.y-range.x)*d);}
// Haze gathered along a sight line through air that thins with height.
float murk(float y,float up,float l){float k=up*l*thin;return haze*l*exp(-max(0.,y)*thin)*(abs(k)<.001?1.:(1.-exp(-k))/k);}
vec3 toLight(vec3 c){return pow(max(c,0.),vec3(2.2));}`
const march=`precision highp sampler3D;varying vec2 st;uniform sampler2D source;uniform float steps,strength;uniform vec3 sunlight;uniform vec4 spark;
${heaven}${cloudField}${eyeRay}
const float base=${deck.base.toFixed(1)},top=${deck.top.toFixed(1)},high=${deck.high.toFixed(1)},curve=${curve.toExponential(4)};
float water(vec3 p,float h,float lod,bool fine){
  float up=(h-base)/(top-base);if(up<=0.||up>=1.)return 0.;
  float c=cloudiness(p.xz);if(c<.02)return 0.;
  // Flat underneath, domed above, and only the thick ones grow tall.
  float tall=mix(.26,1.,c),room=c*smoothstep(0.,.07,up)*smoothstep(tall,tall*.38,up);
  vec3 q=vec3(p.x+wind.x,h*1.2,p.z+wind.y);
  float body=textureLod(mist,q/460.,lod*.6).r*.68+textureLod(mist,q/171.,lod).r*.32;
  float d=clamp((body-1.+room)/max(room*.62,.05),0.,1.);
  // Heads boil outward at the top and tear into wisps underneath.
  if(fine&&d>0.&&d<.98){float e=textureLod(mist,q/93.+.3,lod).g*.52+textureLod(mist,q.zxy/37.,lod+.3).g*.31+textureLod(mist,q.yzx/13.,lod+1.).g*.17;e=mix(e,1.-e,smoothstep(.04,.3,up));d=clamp((d-e*.66*(1.-d*.42))/(1.-e*.66),0.,1.);}
  return smoothstep(0.,.72,d)*mix(.55,1.,up);}
float pair(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return .0796*(1.-g*g)/(k*sqrt(k));}
// Where a sight line is at height y over ground that curves away: nearer and farther crossing.
vec2 meet(float y,float b,float a){float c=eye.y-y,q=b*b-4.*a*c;if(q<0.)return vec2(-1.);q=-.5*(b+(b<0.?-1.:1.)*sqrt(q));vec2 t=vec2(q/a,c/q);return t.x<t.y?t:t.yx;}
void main(){
  float z=depthAt(source,st);vec3 v=vec3((st*2.-1.)/project,-1.);float len=length(v);vec3 ray=mat3(toLand)*(v/len);
  float far=z<0.?14000.:z*len,a=max(1e-9,dot(ray.xz,ray.xz)*curve),b=ray.y,T=1.,sunny=dot(ray,sunward);vec3 sum=vec3(0.);
  vec3 blue=toLight(heaven(vec3(0.,1.,0.)))*1.7+toLight(hazeTint)*.3,low=toLight(hazeTint)*.4*vec3(.86,.95,1.1);
  // Ice cloud: a thin sheet, combed out by the wind.
  vec2 t=meet(high,b,a);float ti=eye.y<high?t.y:t.x;vec4 ice=vec4(0.);
  if(ti>clear&&ti<far){vec2 p=(eye.xz+ray.xz*ti+wind*2.4)*vec2(.42,1.);float n=textureLod(mist,vec3(p/2300.,.12),0.).r*.62+textureLod(mist,vec3(p/610.,.55),0.).g*.3+textureLod(mist,vec3(p/170.,.83),0.).g*.14;
    ice.a=smoothstep(.52,.9,n)*.42*exp(-ti*.0002)*(eye.y>high?.45:1.);ice.rgb=(sunlight*(.4+hg(sunny,.7)*.9)+blue*.6)*ice.a;}
  if(eye.y>high){sum+=ice.rgb;T*=1.-ice.a;}
  // The cumulus deck.
  vec2 lo=meet(base,b,a),hi=meet(top,b,a);float t0=-1.,t1=-1.;
  if(eye.y<=base){t0=lo.y;t1=hi.y;}
  else if(eye.y>=top){t0=hi.x;t1=lo.x>0.?lo.x:hi.y;}
  else{t0=0.;t1=min(lo.x>0.?lo.x:lo.y>0.?lo.y:1e6,hi.x>0.?hi.x:hi.y>0.?hi.y:1e6);}
  t0=max(t0,clear);t1=min(min(t1,far),t0+5200.);
  if(t0>=0.&&t1>t0&&t0<13000.){
    // Sixteen offsets in a 4x4 tile, spread evenly over its rows and columns, for the blur
    // afterwards to average out.
    float skip=pair(gl_FragCoord.xy*.5)*.25+pair(gl_FragCoord.xy)+.03;
    float dt=3.5+t0*.026,s=t0+dt*skip,seen=0.,weight=0.;
    float phase=mix(hg(sunny,.8),hg(sunny,-.18),.42),wide=mix(hg(sunny,.4),.0796,.5);
    for(int i=0;i<96;i++){
      if(float(i)>=steps||s>t1||T<.012)break;
      vec3 p=eye+ray*s;float h=p.y+dot(ray.xz,ray.xz)*s*s*curve,lod=clamp(log2(s*.0016+.35)+.6,0.,3.),d=water(p,h,lod,s<2600.)*smoothstep(clear-20.,clear+150.,s);
      if(d>.004){
        float thick=0.,r=7.;
        for(int k=0;k<5;k++){thick+=water(p+sunward*r,h+sunward.y*r,lod+.5,k<2)*r*.72;r*=1.95;}
        // Light that has bounced a few times goes farther and forgets where it came from.
        float up=(h-base)/(top-base),k=thick*.07;
        vec3 light=sunlight*(phase*exp(-k*1.25)*4.3+wide*exp(-k*.3)*1.2+.0796*exp(-k*.08)*.45)*(1.-.5*exp(-d*5.)*(.5-.5*sunny));
        light+=mix(low,blue,.2+.8*up)*(.34+.5*up)*(1.-.45*d);
        // Lightning, seen through the cloud it is in.
        if(spark.w>0.)light+=vec3(.72,.82,1.)*spark.w*7.*exp(-length(vec3(p.x,h,p.z)-spark.xyz)/110.);
        float pass=exp(-d*.11*dt);sum+=T*(1.-pass)*light;weight+=T*(1.-pass);seen+=T*(1.-pass)*s;T*=pass;
      }
      dt=(3.5+s*.026)*(d>.004?.8:1.25);s+=dt;
    }
    if(weight>.001){float f=1.-exp(-murk(eye.y,ray.y,seen/weight)*1.15);sum=mix(sum,toLight(heaven(vec3(ray.x,max(-dip,ray.y),ray.z)))*weight,f);}
    if(T<.02)T=0.;
  }
  if(eye.y<=high){sum+=T*ice.rgb;T*=1.-ice.a;}
  gl_FragColor=vec4(sum*strength,mix(1.,T,strength));
}`
// Averages the offsets away without mixing what is in front of the hull with what is behind it.
const settle=`varying vec2 st;uniform sampler2D source,depth;uniform vec2 texel;${eyeRay}
void main(){float z=log2(abs(depthAt(depth,st))+(texture2D(depth,st).x>=1.?1e5:0.));vec4 sum=vec4(0.);float total=0.;
  for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 at=st+vec2(float(x)+.5,float(y)+.5)*texel*.999;float o=depthAt(depth,at),w=max(.002,1.-abs(log2(o<0.?1e5:o)-z)*1.6);sum+=texture2D(source,at)*w;total+=w;}
  gl_FragColor=sum/total;}`
const cast=`precision highp sampler3D;varying vec2 st;uniform sampler2D source,depth,clouds;uniform vec2 cell;uniform float strength,curtain;
${heaven}${cloudField}${eyeRay}
void main(){
  vec3 c=texture2D(source,st).rgb;float d=texture2D(depth,st).x,z=depthAt(depth,st);
  vec3 v=vec3((st*2.-1.)/project,-1.);float len=length(v),l=z*len;vec3 ray=mat3(toLand)*(v/len);
  if(z>0.&&l>clear){
    vec3 at=eye+ray*l;
    // The deck throws its shadow on whatever is under it.
    if(at.y<${deck.base.toFixed(1)}){float shade=cloudiness(at.xz+sunward.xz/sunward.y*(${(deck.base+30).toFixed(1)}-at.y));c*=mix(vec3(1.),vec3(.5,.56,.66),smoothstep(.26,.8,shade)*strength*(1.-gloom.a)*smoothstep(55.,150.,l));}
    float veiled=1.;
    // What falls hangs in curtains: thick here, thin there, slanting with the wind and moving with it.
    if(curtain>0.){float s=0.,far0=min(l,1500.);for(int i=0;i<4;i++){vec3 q=eye+ray*far0*(.14+.26*float(i));s+=textureLod(mist,vec3((q.xz+wind*3.2+q.y*vec2(.5,.22))/430.,.2),0.).r;}veiled=max(.15,1.+curtain*(s*.25-.44)*4.6);}
    float f=(1.-exp(-murk(eye.y,ray.y,l-clear)*veiled))*strength;
    vec3 far=heaven(vec3(ray.x,max(-dip,min(ray.y,.2)),ray.z)),near=mix(zenith*1.5,far,mix(.45,1.,gloom.a));
    c=mix(c,toLight(mix(near,far,smoothstep(.1,.85,f))),f);
  }
  // Clouds were drawn small: take each from the neighbours that lie at this pixel's own depth.
  vec2 g=st/cell-.5,q=fract(g),b=(floor(g)+.5)*cell;vec4 k=vec4(0.);float total=0.,zz=log2(z<0.?1e5:z);
  for(int i=0;i<4;i++){vec2 o=vec2(float(i%2),float(i/2)),at=b+o*cell;float n=depthAt(depth,at),w=mix(1.-q.x,q.x,o.x)*mix(1.-q.y,q.y,o.y)*max(.0008,1.-abs(log2(n<0.?1e5:n)-zz)*2.)+1e-5;k+=texture2D(clouds,at)*w;total+=w;}
  k/=total;c=c*k.a+k.rgb;
  gl_FragColor=vec4(c,1.);gl_FragDepth=d;
}`
// How thick the cloud is at a point, worked out on this side with the shader's own formulas, so
// the ship shakes and hisses exactly when she is in one.
const step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
export function thickness(tap,x,h,z,{wind=0,cover=.56}={}){
 const up=(h-deck.base)/(deck.top-deck.base);if(up<=0||up>=1)return 0
 const u=x+wind*1.7,w=z+wind*.6,c=step(1-cover,1.4-cover,tap(u/3700,w/3700,.31)*.62+tap(u/1050+.37,w/1050+.37,.77)*.46);if(c<.02)return 0
 const tall=.26+.74*c,room=c*step(0,.07,up)*(1-step(tall*.38,tall,up)),body=tap(u/460,h*1.2/460,w/460)*.68+tap(u/171,h*1.2/171,w/171)*.32
 return step(.1,.7,Math.min(1,Math.max(0,(body-1+room)/Math.max(room*.62,.05))))
}
// The three passes, for the lens to run. `set` takes the state of the air for this frame.
export function airPasses(pass){
 const fog=mist(),shared={...Object.fromEntries(Object.entries(heavens)),mist:{value:fog.texture},wind:{value:new T.Vector2()},cover:{value:.5},toLand:{value:new T.Matrix4()},eye:{value:V()},project:{value:new T.Vector2()},range:{value:new T.Vector2()},clear:{value:0},haze:{value:.0006},thin:{value:1/150},strength:{value:1},split:{value:1},sunlight:{value:V(3.1,2.86,2.5)},steps:{value:56},curtain:{value:0},spark:{value:new T.Vector4()}}
 const make=(shader,extra,options)=>{const m=pass(shader,extra,options);Object.assign(m.uniforms,shared);return m}
 const passes={march:make(march,{}),settle:make(settle,{depth:null,texel:new T.Vector2()}),cast:make(cast,{depth:null,clouds:null,cell:new T.Vector2()},{depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth})}
 return {...passes,pump:fog.pump,tap:fog.tap,set(camera,{land,wind=0,cover=.56,clear=0,haze=.0006,strength=1,steps=56,star,sun=1,split=1,curtain=0,spark=null}){
   fog.pump(N)
   const m=camera.projectionMatrix.elements,u=shared
   u.toLand.value.copy(land.matrixWorld).invert().multiply(camera.matrixWorld);u.eye.value.setFromMatrixPosition(u.toLand.value)
   u.project.value.set(m[0],m[5]);u.range.value.set(camera.near,camera.far);u.wind.value.set(wind*1.7,wind*.6);Object.assign(u.cover,{value:cover});u.clear.value=clear;u.haze.value=haze;u.strength.value=strength;u.split.value=split;u.steps.value=steps;if(star)u.sunlight.value.set(3.1*star.r,3*star.g,2.8*star.b).multiplyScalar(sun);u.curtain.value=curtain;if(spark)u.spark.value.set(...spark);else u.spark.value.w=0
 }}
}
