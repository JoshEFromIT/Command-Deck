// Light inside the ship comes from the lamps you can see. For every deck the graphics chip sends
// rays from some tens of thousands of points through the grid of voxels.js and keeps what they
// meet: a lamp, or a surface with the light that fell on it the round before. After a few rounds
// the light has gone round the corners, taken colour from the carpet and thinned out under the
// tables. Each point remembers how much arrives and mostly from where, for red, green and blue, and
// every surface and every person looks its light up from the points round it. Lamps are read anew
// each frame, so an alert or a power cut needs nothing of its own: the deck simply goes red or dark.
import {T} from './art.js'
import './probe.js'
import {grid,fill,OUTSIDE} from './voxels.js'

// ---- What the surfaces read. One vector each: low corner and points per metre; how many points,
// and how far this counts; the size of a texel, how far off the surface to look, how much of the
// light the shade from above takes away; how bright the lamps are next to when the light was worked
// out, the same for when the reflections were photographed, and how strong the pictures of the
// surroundings are, where those have to do all the work.
const lattice=new Float32Array(16).fill(1,14,15),sheet=(w,h,more)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...more})
const shown=sheet(4,4)
// three gives each material a copy of every picture it is handed. This one is to be shared.
Object.defineProperty(shown.texture,'isTexture',{value:false})
Object.assign(T.ShaderLib.physical.uniforms,{lattice:{value:lattice},lightfield:{value:shown.texture}})
const chunk=T.ShaderChunk,swap=(name,from,to)=>{if(!chunk[name].includes(from))throw Error('three changed: '+from);chunk[name]=chunk[name].replace(from,to)}
swap('envmap_physical_pars_fragment','uniform vec3 probe[4];',`uniform vec3 probe[4];
 uniform vec4 lattice[4];uniform sampler2D lightfield;
 // Shade thrown from above by people and furniture, and how bright it is here next to where the
 // reflections were photographed.
 float ceilingShade=1.,here=1.,indoor=0.;vec3 nook;
 // Outside the hull, and in rooms not worked out yet, the old lights go on.
 void enter(){
   if(lattice[1].w<.001)return;
   nook=(cameraPosition-vViewPosition*mat3(viewMatrix)-lattice[0].xyz)*lattice[0].w;
   if(all(greaterThan(nook,vec3(.2)))&&all(lessThan(nook,lattice[1].xyz-.2)))indoor=lattice[1].w;}
 vec4 shelf(vec2 uv,float y,float f){return mix(texture2D(lightfield,vec2(uv.x+y*lattice[1].x,uv.y)*lattice[2].xy),texture2D(lightfield,vec2(uv.x+(y+1.)*lattice[1].x,uv.y)*lattice[2].xy),f);}
 // Light that comes mostly from one side falls off toward the other the way it does from a lamp.
 float lobe(vec4 s,vec3 n){float m=max(s.x,1e-5),l=length(s.yzw),r=min(l/m,.98),q=.5+.5*dot(s.yzw,n)/max(l,1e-6),a=(1.-r)/(1.+r);return m*(a+(1.-a)*(2.+2.*r)*pow(q,1.+2.*r));}
 vec3 lightfall(vec3 n){
   vec3 g=clamp(nook+n*lattice[2].z-.5,vec3(0.),lattice[1].xyz-1.001);
   float y=floor(g.y),f=g.y-y,k=lattice[1].z;vec2 uv=g.xz+.5;
   vec4 r=shelf(uv,y,f),v=shelf(uv+vec2(0.,k),y,f),b=shelf(uv+vec2(0.,2.*k),y,f);
   here=dot(vec3(r.x,v.x,b.x),vec3(.3,.6,.1))/max(texture2D(lightfield,vec2(.5,3.*k+.5)*lattice[2].xy).x,1e-4)*lattice[3].y;
   return lattice[3].x*vec3(lobe(r,n),lobe(v,n),lobe(b,n))*mix(1.,ceilingShade,lattice[2].w*clamp(n.y*1.2,0.,1.));}
 // Gloss mirrors the lamps themselves, whatever falls on the spot. Dull surfaces show the light round them.
 float dimmed(float roughness){return mix(1.,clamp(here,.08,1.5),indoor*smoothstep(.12,.55,roughness));}`)
swap('envmap_physical_pars_fragment','vec4 envMapColor = textureCubeUV( envMap, parallax(worldNormal',`vec3 fell=vec3(0.);
   if(indoor>.001){fell=lightfall(worldNormal);if(indoor>.999)return PI*fell;}
   vec4 envMapColor = textureCubeUV( envMap, parallax(worldNormal`)
swap('envmap_physical_pars_fragment','return PI * envMapColor.rgb * envMapIntensity;','return PI*mix(envMapColor.rgb*envMapIntensity*lattice[3].z,fell,indoor);')
swap('envmap_physical_pars_fragment','return envMapColor.rgb * envMapIntensity;','return envMapColor.rgb*envMapIntensity*lattice[3].z*dimmed(roughness);')
swap('lights_fragment_begin','directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',`float unshaded=( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]`)
swap('lights_fragment_begin','vDirectionalShadowCoord[ i ] ) : 1.0;',`vDirectionalShadowCoord[ i ] ) : 1.0;directLight.color*=unshaded*DAYLIGHT(.08);
  #ifdef LIT_BY_LAMPS
  ceilingShade=min(ceilingShade,unshaded);
  #endif`)
swap('lights_fragment_begin','irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );','irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )*DAYLIGHT(0.);')
chunk.lights_fragment_begin=`#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
  #define LIT_BY_LAMPS
  #define DAYLIGHT(rest) mix(1.,rest,indoor)
  enter();
 #else
  #define DAYLIGHT(rest) 1.
 #endif
`+chunk.lights_fragment_begin

// ---- What works the light out.
// Each round takes a part of one even spread of directions, so that a whole cycle leaves no gaps.
const RAYS=24,CYCLE=33,WARM=5,ROUNDS=WARM+CYCLE
const common=`precision highp sampler3D;uniform sampler3D matter;uniform vec3 cells;
 bool open(ivec3 v){return texelFetch(matter,v,0).a<.5;}
 // Some free cube of a cell of eight, tried from the one numbered \`first\` on.
 vec3 footing(ivec3 c,int first){for(int i=0;i<8;i++){int k=(first+i)&7;ivec3 v=c*2+ivec3(k&1,(k>>1)&1,k>>2);if(open(v))return vec3(v);}return vec3(-1.);}`
const trace=`${common}
 layout(location=0) out vec4 red;layout(location=1) out vec4 green;layout(location=2) out vec4 blue;
 uniform sampler2D palette,wasR,wasG,wasB;uniform float share,part;uniform int turns;uniform vec3 up,level,low,orbLight;uniform vec4 orb;
 uint state;float chance(){state=state*747796405u+2891336453u;uint w=((state>>((state>>28u)+4u))^state)*277803737u;w=(w>>22u)^w;return float(w)*2.3283064e-10;}
 vec3 sky(vec3 d){return (d.y>0.?mix(level,up,sqrt(d.y)):mix(level,low,sqrt(-d.y)))+orbLight*smoothstep(orb.w-.05,orb.w+.05,dot(d,orb.xyz));}
 // The light of the last round on a surface at p that faces n. All of it in cubes.
 vec3 fallen(vec3 p,vec3 n){
   vec3 g=clamp(p*.5-.5,vec3(0.),cells-1.001);float y=floor(g.y),f=g.y-y;vec2 k=1./vec2(cells.x*cells.y,cells.z),a=vec2(g.x+.5+y*cells.x,g.z+.5)*k,b=a+vec2(cells.x*k.x,0.);vec4 m=vec4(1.,2.*n);
   return max(vec3(0.),vec3(dot(mix(texture(wasR,a),texture(wasR,b),f),m),dot(mix(texture(wasG,a),texture(wasG,b),f),m),dot(mix(texture(wasB,a),texture(wasB,b),f),m)));}
 vec3 seen(vec3 p,vec3 d){
   vec3 k=1./d,ahead=step(0.,d),face=-d;
   for(int i=0;i<80;i++){
     vec3 c=floor(p);vec4 v=texelFetch(matter,ivec3(c),0);float a=v.a*255.;
     if(a>127.5){
       if(a>254.5||chance()<(a-128.)/127.){
         int who=int(v.r*255.+.5);if(who==${OUTSIDE})return sky(d);
         return mix(texelFetch(palette,ivec2(who,0),0).rgb*fallen(p+face*1.1,face),texelFetch(palette,ivec2(int(v.g*255.+.5),1),0).rgb,v.b);
       }
       a=1.;
     }
     // Through what is surely empty in one go, then from cube to cube.
     if(a>1.5)p+=d*(a-1.);
     else{vec3 f=(c+ahead-p)*k;float s=min(f.x,min(f.y,f.z));face=-sign(d)*vec3(f.x<=s,f.y<=s&&f.x>s,f.z<=s&&f.x>s&&f.y>s);p+=d*(s+1e-3);}
   }
   return vec3(0.);}
 void main(){
   ivec2 px=ivec2(gl_FragCoord.xy);int w=int(cells.x);ivec3 c=ivec3(px.x%w,px.x/w,px.y);
   state=uint(px.x)*1973u+uint(px.y)*9277u+1u;chance();
   float a=sqrt(chance()),b=6.2831853*chance(),e=6.2831853*chance(),h=sqrt(1.-a*a);vec4 q=vec4(h*sin(b),h*cos(b),a*sin(e),a*cos(e));
   state+=uint(turns)*26699u;chance();
   red=texelFetch(wasR,px,0);green=texelFetch(wasG,px,0);blue=texelFetch(wasB,px,0);
   vec3 from=footing(c,int(chance()*8.));
   if(from.x<0.){
     // Inside a wall: the mean of what is round it, so that no dark creeps out of there.
     vec4 r=vec4(0.),g=r,b=r;float n=0.;
     for(int i=0;i<6;i++){ivec3 q=c;q[i>>1]+=(i&1)*2-1;if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,ivec3(cells))))continue;ivec2 t=ivec2(q.x+q.y*w,q.z);vec4 e=texelFetch(wasG,t,0);if(e.x>1e-6){r+=texelFetch(wasR,t,0);g+=e;b+=texelFetch(wasB,t,0);n+=1.;}}
     if(n>0.){red=r/n;green=g/n;blue=b/n;}return;
   }
   vec4 r=vec4(0.),g=r,u=r;
   for(int i=0;i<${RAYS};i++){
     float k=float(i)*${CYCLE}.+part,z=1.-(2.*k+1.)/${RAYS*CYCLE}.,s=sqrt(1.-z*z),t=k*2.3999632;vec3 d=vec3(cos(t)*s,z,sin(t)*s);d+=2.*cross(q.xyz,cross(q.xyz,d)+q.w*d);d+=step(abs(d),vec3(1e-4))*1e-4;
     vec3 l=min(seen(from+.15+.7*vec3(chance(),chance(),chance()),d),vec3(60.));vec4 y=vec4(1.,d);r+=l.r*y;g+=l.g*y;u+=l.b*y;
   }
   red=mix(red,r/${RAYS}.,share);green=mix(green,g/${RAYS}.,share);blue=mix(blue,u/${RAYS}.,share);
 }`
// One sheet for the surfaces: red over green over blue, each smoothed a little with the points it
// has a clear way to, and a last row with the brightness at the eye of the reflections.
const present=`${common}
 layout(location=0) out vec4 o;uniform sampler2D wasR,wasG,wasB;uniform vec3 eye;
 vec4 get(int k,ivec2 at){return k==0?texelFetch(wasR,at,0):k==1?texelFetch(wasG,at,0):texelFetch(wasB,at,0);}
 void main(){
   int w=int(cells.x),d=int(cells.z);ivec2 px=ivec2(gl_FragCoord.xy);int k=px.y/d;
   if(k>2){ivec3 c=ivec3(clamp(eye,vec3(0.),cells-1.));float s=0.;for(int i=0;i<8;i++){ivec3 q=min(c+ivec3(i&1,(i>>1)&1,i>>2),ivec3(cells)-1);ivec2 t=ivec2(q.x+q.y*w,q.z);s+=.3*get(0,t).x+.6*get(1,t).x+.1*get(2,t).x;}o=vec4(s/8.);return;}
   px.y-=k*d;ivec3 c=ivec3(px.x%w,px.x/w,px.y);o=get(k,px);if(footing(c,0).x<0.)return;
   float n=1.;o*=n;
   for(int i=0;i<6;i++){ivec3 q=c;q[i>>1]+=(i&1)*2-1;if(any(lessThan(q,ivec3(0)))||any(greaterThanEqual(q,ivec3(cells))))continue;
     ivec3 v=c*2+ivec3(0);v[i>>1]+=(i&1)==1?2:-1;ivec3 v1=c*2+ivec3(1);v1[i>>1]=v[i>>1];if(!open(v)||!open(v1))continue;
     o+=.45*get(k,ivec2(q.x+q.y*w,q.z));n+=.45;}
   o/=n;
 }`

// How bright it is where the captain stands, for the eye to get used to.
const measure=`layout(location=0) out vec4 o;uniform sampler2D field;uniform vec3 at,cells;
 void main(){vec3 g=clamp(at-.5,vec3(0.),cells-1.001);float y=floor(g.y),f=g.y-y,s=0.;vec2 k=1./vec2(textureSize(field,0));
   for(int i=0;i<3;i++){vec2 a=vec2(g.x+.5,g.z+.5+float(i)*cells.z);s+=(i==0?.3:i==1?.6:.1)*mix(texture(field,(a+vec2(y*cells.x,0.))*k).x,texture(field,(a+vec2((y+1.)*cells.x,0.))*k).x,f);}
   o=vec4(s);}`

// ---- What a deck is made of.
// The mean of a picture in linear light, which is all that light sees of it. Most bring it along.
const swatch=document.createElement('canvas');swatch.width=swatch.height=8
const pen=swatch.getContext('2d',{willReadFrequently:true}),means=new Map(),linear=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4
function mean(map){
 const {source}=map,known=source.mean||means.get(source);if(known)return known
 const from=map.image;if(!from||!(from.width>0))return null
 try{
   pen.clearRect(0,0,8,8);pen.imageSmoothingQuality='high';pen.drawImage(from,0,0,8,8);const {data}=pen.getImageData(0,0,8,8),sum=[0,0,0];let n=0
   for(let i=0;i<256;i+=4){const a=data[i+3]/255;n+=1/64;for(let k=0;k<3;k++)sum[k]+=linear(data[i+k]/255)*a/64}
   means.set(source,sum);return sum
 }catch{return null}
}
const flat=[1,1,1],unknown=[.35,.35,.35]
// What moves about is not part of the building. `whole` marks something that is only hidden while nobody looks.
const loose=o=>o.isSkinnedMesh||o.userData.loose
// The corners of a shape as plain numbers, whichever way the file has them.
function spelled(p){
 if(p.array instanceof Float32Array&&!p.normalized&&!p.isInterleavedBufferAttribute)return p.array
 const all=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){all[i*3]=p.getX(i);all[i*3+1]=p.getY(i);all[i*3+2]=p.getZ(i)}return all
}
// Everything under `roots` that stands still, as parts for the grid, with the lists of surfaces and lamps.
export function* survey(roots){
 const skins=[null],lamps=[null],numbers=new Map(),corners=new Map(),parts=[],number=(list,m)=>{let k=numbers.get(m);if(k===undefined){k=list.length<254?list.push(m)-1:253;numbers.set(m,k)}return k}
 // `stands` is the height a root is to be drawn at. It may be a lift on its way, so how far off it is
 // gets read at the same moment as the part itself.
 const walk=function*(o,root,stands,top){
   if(!top&&!o.visible&&!o.userData.whole||loose(o))return
   const m=o.isMesh&&[].concat(o.material)[0]
   if(m&&!m.transparent&&m.depthWrite!==false&&o.geometry.attributes.position){
     const g=o.geometry,p=g.attributes.position;let pos=corners.get(p);if(!pos){corners.set(p,pos=spelled(p));if(pos!==p.array)yield}
     const shines=m.isMeshBasicMaterial||m.userData.glow,part={pos,index:g.index?.array,count:Math.floor((g.index?g.index.count:p.count)/3),skin:shines?0:number(skins,m),lamp:shines?number(lamps,m):0}
     if(o.isInstancedMesh){for(let i=0;i<o.count;i++)parts.push({...part,matrix:new T.Matrix4().fromArray(o.instanceMatrix.array,i*16).premultiply(o.matrixWorld).elements})}
     else{const e=o.matrixWorld.elements.slice();if(stands!==undefined)e[13]+=stands-root.matrixWorld.elements[13];parts.push({...part,matrix:e})}
   }
   for(const c of o.children)yield* walk(c,root,stands)
 }
 for(const [root,stands] of roots){root.updateWorldMatrix(true,true);yield* walk(root,root,stands,true)}
 return {parts,skins,lamps}
}

// Lamps shine more strongly than a picture of them can show: this many times as bright as they look.
const GAIN=4
export function radiance(renderer){
 const supported=renderer.capabilities.isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'))
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;stage.add(quad);stage.matrixWorldAutoUpdate=false
 const pass=(fragmentShader,names,options)=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,uniforms:Object.fromEntries(Object.entries(names).map(([k,value])=>[k,{value}])),...options})
 // What shines in through the windows: from above, from the side, from below, and one bright body.
 const V=()=>new T.Vector3(),sky={up:V(),level:V(),low:V(),orb:new T.Vector4(0,1,0,2),orbLight:V()}
 const casting=pass(trace,{matter:null,cells:V(),palette:null,wasR:null,wasG:null,wasB:null,share:1,part:0,turns:0,...Object.fromEntries(Object.entries(sky).map(([k,v])=>[k,v.clone()]))})
 const printing=pass(present,{matter:null,cells:V(),wasR:null,wasG:null,wasB:null,eye:V()},{transparent:true,blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor})
 const metering=pass(measure,{field:null,at:V(),cells:V()},{transparent:true,blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor}),meter=sheet(1,1)
 const colours=new Float32Array(256*2*4),now=new Float32Array(256*3),palette=new T.DataTexture(colours,256,2,T.RGBAFormat,T.FloatType),eye=V();palette.needsUpdate=true
 // The deck you see, and the one being got ready for when the lift doors open. Grids of decks that
 // have been left are kept for a while.
 const sets=[0,1].map(()=>({sheets:[0,1].map(()=>new T.WebGLMultipleRenderTargets(4,4,3,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false})),deck:null,rounds:0,row:0,turn:0})),kept=[]
 // The three shaders are made ahead of time, one at a call.
 const cold=[[casting,sets[0].sheets[0]],[printing,shown],[metering,meter]]
 let [front,back]=sets,job=null,urgent=null,strength=0,turns=0,gain=1,calm=0,owed=0,mixed=null
 function run(material,target,row=0,rows=0){
   const clear=renderer.autoClear;renderer.autoClear=false;quad.material=material
   if(rows){target.scissorTest=true;target.scissor.set(0,row,target.width,rows)}else target.scissorTest=false
   renderer.setRenderTarget(target);renderer.render(stage,view);renderer.setRenderTarget(null);renderer.autoClear=clear
 }
 const wear=(m,set)=>{const u=m.uniforms,[r,g,b]=set.sheets[set.turn].texture;u.matter.value=set.deck.matter;u.cells.value.copy(set.deck.cells);u.wasR.value=r;u.wasG.value=g;u.wasB.value=b}
 // Reads the lamps and surfaces as they are at this moment and says what has become of them: true if
 // the light has to be worked out again. A flicker of all of them together only scales it.
 function look(deck,dt){
   const u=casting.uniforms;let all=0,was=0,odd=0,other=mixed!==deck
   for(let i=1;i<deck.lamps.length;i++){const m=deck.lamps[i],k=i*3,own=m.userData.glow?.(),by=own?1:m.userData.gain??GAIN,c=m.color,s=m.map&&!own?mean(m.map)||unknown:flat
     now[k]=own?own[0]:c.r*s[0]*by;now[k+1]=own?own[1]:c.g*s[1]*by;now[k+2]=own?own[2]:c.b*s[2]*by
     for(let j=0;j<3;j++){all+=now[k+j];was+=colours[(256+i)*4+j]}}
   const r=was>1e-4?all/was:1;for(let i=1;i<deck.lamps.length;i++)for(let j=0;j<3;j++)odd+=Math.abs(now[i*3+j]-r*colours[(256+i)*4+j])
   for(let i=1;i<deck.skins.length;i++){const m=deck.skins[i],c=m.color,s=m.map?mean(m.map)||unknown:flat;for(let j=0;j<3;j++){const v=c?Math.min(.86,(j?j>1?c.b:c.g:c.r)*s[j]):.35,at=i*4+j;if(Math.abs(v-colours[at])>.02)other=true;colours[at]=v}}
   const drift=v=>Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.z);for(const k of ['up','level','low','orbLight']){const a=sky[k],b=u[k].value;if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z)>.02+.12*drift(b))other=true}
   if(drift(sky.orbLight)>.05&&sky.orb.x*u.orb.value.x+sky.orb.y*u.orb.value.y+sky.orb.z*u.orb.value.z<.997)other=true
   calm=Math.abs(r-gain)<.01?calm+dt:0;gain=r
   if(!other&&odd<=.07*Math.max(all,1e-3)&&!(calm>.35&&Math.abs(r-1)>.04))return false
   for(let i=1;i<deck.lamps.length;i++)for(let j=0;j<3;j++)colours[(256+i)*4+j]=now[i*3+j]
   for(const k in sky)u[k].value.copy(sky[k]);palette.needsUpdate=true;mixed=deck;gain=1;calm=0;return true
 }
 function* make({key,roots,zones,deck}){
   const {parts,skins,lamps}=yield* survey(roots()),g=grid(zones());yield* fill(g,parts)
   const [x,y,z]=g.n,matter=new T.Data3DTexture(g.data,x,y,z);matter.minFilter=matter.magFilter=T.NearestFilter;matter.needsUpdate=true
   matter.onUpdate=()=>{matter.source.data={data:null,width:x,height:y,depth:z};g.data=null}       // the graphics chip has it now
   return {key,deck,g,skins,lamps,matter,cells:new T.Vector3(x/2,y/2,z/2)}
 }
 // The grid of a deck: one that has been kept, or a little more of a new one. Nothing until it is done.
 function gridOf(goal,ms){
   const old=kept.find(d=>d.key===goal.key);if(old||goal.waiting)return old
   if(job?.key!==goal.key)job={key:goal.key,work:make(goal)}
   const until=performance.now()+ms;let step;do step=job.work.next();while(!step.done&&performance.now()<until)
   if(!step.done)return
   const deck=step.value;job=null;kept.push(deck);while(kept.length>5){const [gone]=kept.splice(kept.findIndex(d=>d!==front.deck&&d!==deck),1);gone.matter.dispose()}
   return deck
 }
 function begin(set,deck){
   set.deck=deck;set.rounds=set.row=set.turn=0;const w=deck.cells.x*deck.cells.y,h=deck.cells.z
   for(const s of set.sheets){s.setSize(w,h);renderer.setRenderTarget(s);renderer.clearColor()}renderer.setRenderTarget(null)
 }
 // Goes on with a set for about `points` points. The first rounds only count until the next is
 // there, because each brings light that has been reflected once more. The rest are averaged.
 function cast(set,points){
   const {x,y,z}=set.deck.cells,n=Math.min(Math.max(2,Math.ceil(points/(x*y))),z-set.row),u=casting.uniforms;wear(casting,set)
   u.palette.value=palette;u.turns.value=turns;u.part.value=set.rounds*13%CYCLE;u.share.value=set.rounds<WARM?1:1/(set.rounds-WARM+1)
   run(casting,set.sheets[1-set.turn],set.row,n);set.row+=n;if(set.row<z)return false
   set.row=0;set.turn=1-set.turn;set.rounds++;turns++;return true
 }
 // Hands the light over to the surfaces, a part of it each time, so that they brighten and darken smoothly.
 function print(part){
   const {g,cells}=front.deck,w=cells.x*cells.y,h=cells.z*3+1;if(shown.width!==w||shown.height!==h){shown.setSize(w,h);part=1}
   wear(printing,front);printing.blendAlpha=part;printing.uniforms.eye.value.set((eye.x-g.low[0])/g.size/2-.5,(eye.y-g.low[1])/g.size/2-.5,(eye.z-g.low[2])/g.size/2-.5);run(printing,shown)
 }
 return {sky,supported,meter:meter.texture,get on(){return lattice[7]},get ready(){return !!front.deck},get left(){return front.deck?Math.max(0,ROUNDS-front.rounds)+(owed>0):ROUNDS},front:()=>front,
   // Makes the next shader and says whether there are more.
   warm(){
     const next=supported&&cold.shift();if(!next)return false
     quad.material=next[0];renderer.setRenderTarget(next[1]);renderer.compile(stage,view);renderer.setRenderTarget(null);return cold.length>0
   },
   // Whether this deck is lit by its own lamps already, or never will be.
   lit:deck=>!supported||front.deck?.deck===deck,
   // Works ahead on a deck that will be wanted. What is wanted at this moment goes first.
   foresee(goal,ms){if(supported&&ms>0&&(!urgent||urgent===goal.key))gridOf(goal,ms)},
   // The reflections have just been photographed in this light.
   photographed(){lattice[13]=1/Math.max(.05,gain)},
   // Once a frame. Indoors `want` says which deck, what stands on it and what else is coming.
   // Without it the old lights have to do, turned down for rooms in white. After a `cut` nobody has
   // seen those, and the lamps are simply on. `ms` is for the grid, and as many `lots` of `points`
   // are cast from it in one go for a deck that is not in sight yet.
   update(dt,want,{ms=4,points=24000,lots=1,inside=false,cut=false}={}){
     lattice[14]=inside?.5+.5*strength:1;urgent=null
     if(!supported||!want){strength=lattice[7]=0;return}
     const goal=want.next||want
     if(front.deck?.key!==goal.key&&back.deck?.key!==goal.key){
       const deck=gridOf(goal,ms);if(deck)begin(back,deck);else urgent=goal.key
     }
     const seen=front.deck&&(front.deck.deck===want.deck||want.riding)
     if(back.deck?.key===goal.key&&front.deck!==back.deck){
       // While the old deck is still in view the lamps are read for both in turn, the new one first.
       look(back.deck,dt);for(let i=0;i<(seen?lots:Math.max(3,lots));i++)cast(back,points)
       if(back.rounds>WARM+3&&(!want.riding||want.key===goal.key)){[front,back]=[back,front];owed=0;if(want.eye)eye.set(want.eye[0],want.eye[1]-want.level-6*front.deck.deck,want.eye[2]);print(1)}
     }else if(seen){
       if(look(front.deck,dt)){front.rounds=0;owed=.6}
       if(front.rounds<ROUNDS&&cast(front,points))owed=.6
       if(want.eye){const [x,y,z]=want.eye,h=y-want.level-6*front.deck.deck;if(Math.abs(eye.x-x)+Math.abs(eye.y-h)+Math.abs(eye.z-z)>.01){eye.set(x,h,z);owed=Math.max(owed,.01)}}
       if(owed>0){owed-=dt;print(owed>0?1-Math.exp(-dt*9):1)}
     }
     if(seen){
       const {g,cells}=front.deck;lattice[0]=g.low[0];lattice[1]=g.low[1]+(want.level+6*front.deck.deck);lattice[2]=g.low[2];lattice[3]=.5/g.size
       lattice[4]=cells.x;lattice[5]=cells.y;lattice[6]=cells.z;lattice[8]=1/shown.width;lattice[9]=1/shown.height;lattice[10]=.62;lattice[11]=.6;lattice[12]=gain
       // It takes the eye about a second. Coming in, or stepping out of the lift, it is ready.
       const u=metering.uniforms;u.field.value=shown;u.cells.value.copy(cells);u.at.value.set(want.at[0]-lattice[0],want.at[1]-lattice[1],want.at[2]-lattice[2]).multiplyScalar(lattice[3])
       metering.blendAlpha=strength?1-Math.exp(-dt*1.7):1;run(metering,meter)
     }
     lattice[7]=strength=seen?cut?1:Math.min(1,strength+dt*2.4):0
   }
 }
}
