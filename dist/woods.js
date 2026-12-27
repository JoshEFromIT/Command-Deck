// Woodland over the hills, and what grows below it. grove.js says where each plant stands and the
// album in arbor.js what it looks like from every side, so a tree is one card. Only the few right
// before the eye are drawn leaf by leaf. The sun sees the same cards: their shadows are drawn once
// from above into a picture that rides along with the ship.
import {T,V} from './art.js'
import {bend,skyShare,sunward} from './air.js'
import {album,compass,portrait,flesh,plant,across,down} from './arbor.js'
import {ring,tree,brush,gap,sprig,plantWorld,wild} from './grove.js'
import {scars,scarred} from './scars.js'
import {shared as town} from './masonry.js'
const {min,max,hypot,round}=Math
const loader=new T.TextureLoader(),leaf=n=>{const m=loader.load('assets/leaves-'+n+'.webp');m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m}
const twigs={oak:leaf('oak'),ash:leaf('ash'),aspen:leaf('aspen')},handheld=matchMedia('(pointer:coarse)').matches

// How far each ring of cells reaches: every other tree a long way out, the ones between them near by, and the undergrowth.
const far=520,near=handheld?200:250,low=64
// Closer than so many times its own height a plant is drawn leaf by leaf, if there are not too many of them.
const intimate=5.4,crowd=handheld?22:44
export const breeze={value:new T.Vector4(1,0,.2,0)}             // where the wind goes, how hard, and the time
const tints=Array.from({length:across*down},()=>V(1,1,1))
// The trees' shadow on the ground, for whatever wants to stand in it.
export const canopy={canopy:{value:null},canopyAt:{value:V(1e6,0,handheld?190:240)},aglow:{value:0}}
export const undertrees=`uniform sampler2D canopy;uniform vec3 canopyAt;uniform float aglow;
// What shines in the crowns lights the ground around: a blurred look at the same picture.
float lantern(vec2 g){vec2 q=(g-canopyAt.xy)/canopyAt.z;float e=max(abs(q.x),abs(q.y));return e>.99?0.:aglow*texture2D(canopy,q*.5+.5,4.6).r*(1.-smoothstep(.7,.98,e));}
float undertrees(vec2 g){vec2 q=(g-canopyAt.xy)/canopyAt.z;float e=max(abs(q.x),abs(q.y));return e>.99?0.:texture2D(canopy,q*.5+.5).r*(1.-smoothstep(.84,.98,e));}`

// The leaves catch the sun on one side and pass some of it on to the other. Deep in a wood only the tops do.
export const foliage={
 vertex:'uniform vec4 breeze;varying vec4 vMood;',
 // sun: which way it is, in the plant's own frame. How much of it comes through the crown to this leaf.
 fragment:`uniform vec3 tints[${across*down}];varying vec4 vMood;vec3 facing=vec3(0.,1.,0.),within=vec3(0.);float openness=1.,sunlit=1.,backlit=0.;
 void leafLight(vec3 sun){vec4 s=slots[int(vKind+.5)];vec3 at=within*s.y/vec3(s.z,s.w,s.z);float deep=dot(at,sun),low=smoothstep(-.75,.62,at.y);
   sunlit=mix(.16,1.,smoothstep(-.75,.45,deep))*mix(.38,1.,openness)*mix(1.,low*low,vMood.w*.9);openness*=mix(1.,.45+.55*low,vMood.w*.8);backlit=pow(max(0.,-dot(normalize(vLook),sun)),3.)*smoothstep(-.2,.9,length(at.xz))*openness;}`
}
const turned=v=>`vec3(cos(vMood.x)*${v}.x-sin(vMood.x)*${v}.z,${v}.y,sin(vMood.x)*${v}.x+cos(vMood.x)*${v}.z)`
const sun=`vec3(${sunward.toArray().map(v=>v.toFixed(5)).join(',')})`
const instances=(g,n)=>{for(const [k,w] of [['root',4],['look',4],['lie',3]]){const a=new T.InstancedBufferAttribute(new Float32Array(n*w),w);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;return g}
// Hands `each` plant that is to be drawn on to the graphics card, with the number of the ring it belongs to.
const write=(g,each)=>{
 const {root,look,lie}=g.attributes,R=root.array,L=look.array,S=lie.array;let n=0
 each((o,k)=>{const a=n*4,b=n++*3;R[a]=o.x;R[a+1]=o.y;R[a+2]=o.z;R[a+3]=o.tall;L[a]=o.turn;L[a+1]=o.kind;L[a+2]=o.tone;L[a+3]=k;S[b]=o.sx;S[b+1]=o.sz;S[b+2]=o.dense})
 g.instanceCount=n;for(const a of [root,look,lie]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}return n
}

export function woodland(parent){
 const book=album(twigs,handheld?{n:7,px:104}:{n:8,px:128}),shy={value:intimate}
 const own={ship:{value:new T.Vector2()},tints:{value:tints},breeze,shy,...Object.fromEntries(Object.entries(twigs).map(([k,value])=>[k,{value}])),...book.uniforms}
 const card=new T.PlaneGeometry(2,2),rings=[
   {cells:ring({every:2,reach:far,cell:gap,make:tree,slack:3}),edge:far},
   {cells:ring({reach:near,cell:gap,make:tree,skip:(i,j)=>!(i&1)&&!(j&1),slack:4}),edge:near},
   {cells:ring({reach:low,cell:sprig,make:brush,slack:3}),edge:low}]
 for(const r of rings){const g=new T.InstancedBufferGeometry();g.setIndex(card.index);for(const k of ['position','normal','uv'])g.setAttribute(k,card.attributes[k]);r.g=instances(g,r.cells.size)}
 // The same cards as the sun sees them, laid down along its light on the slope they stand on.
 const cast=new T.ShaderMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{...book.uniforms,...canopy,...scars},
   vertexShader:`attribute vec4 root,look;attribute vec3 lie;uniform vec4 slots[${across*down}];uniform vec2 views;uniform vec3 canopyAt;varying vec2 at;varying float gone;${compass}${scarred}
   void main(){
     vec3 L=${sun};float c=cos(look.x),k=sin(look.x);vec4 s=slots[int(look.y+.5)];vec3 r=acrossOf(L),u=cross(L,r),P=r*position.x*s.z+u*position.y*(s.w*length(L.xz)+s.z*L.y),q=P*root.w+vec3(0.,s.x*root.w,0.);
     float t=(q.y-dot(lie.xy,q.xz))/max(.13,L.y-dot(lie.xy,L.xz));vec2 g=root.xz+q.xz-L.xz*t;
     vec3 own=vec3(c*L.x-k*L.z,L.y,k*L.x+c*L.z);P=vec3(c*P.x-k*P.z,P.y,k*P.x+c*P.z)/s.y;vec2 e=floor(toSky(own)*(views.x-1.)+.5);vec3 d=fromSky(e/(views.x-1.)),a=acrossOf(d);
     vec2 cell=vec2(mod(floor(look.y+.5),${across}.),floor((look.y+.5)/${across}.));at=(cell*views.x+e+clamp(vec2(dot(P,a),dot(P,cross(d,a)))*.5+.5,.01,.99))/(vec2(${across}.,${down}.)*views.x);
     gone=smoothstep(.2,.5,scarred(root.xz).y);gl_Position=vec4((g-canopyAt.xy)/canopyAt.z,0.,1.);}`,
   fragmentShader:`uniform sampler2D hues;varying vec2 at;varying float gone;void main(){gl_FragColor=vec4(texture2D(hues,at).a*(1.-gone));}`})
 const wide=handheld?1024:2048,sheet=new T.WebGLRenderTarget(wide,wide,{format:T.RedFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),above=new T.Scene(),lens=new T.Camera();canopy.canopy.value=sheet.texture
 for(const r of rings){const m=new T.Mesh(r.g,cast);m.frustumCulled=false;above.add(m)}
 let world=0,stale=true,kinds=[],dressed='',solid=null,grain='',rime=null;const was=V(1e6,0,0),close=[]
 // One material for the cards, and the same for what is drawn leaf by leaf.
 function cloth(real){
   const m=new T.MeshStandardMaterial({roughness:.86,metalness:0,alphaToCoverage:true,side:real?T.DoubleSide:T.FrontSide}),{vertex,fragment}=real?flesh:portrait;m.shadowSide=T.DoubleSide;m.customProgramCacheKey=()=>'woods-'+real
   m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,own,scars,{frost:rime,soak:town.soak,dusk:town.dusk})
     s.vertexShader=`attribute vec4 root,look;attribute vec3 lie;uniform vec2 ship;uniform float frost,shy;flat varying vec2 vBurn;flat varying float vRime,vHere;\n${grain}\n${foliage.vertex}\n${vertex}\n${scarred}\n`+s.vertexShader
       .replace('#include <begin_vertex>',`vec3 eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);float away=length(root.xz-ship),edge0=look.w<.5?${far}.:look.w<1.5?${near}.:${low}.;
         // Past the reach of the denser ring the trees that are left stand for those that are not.
         vec4 stand=root;stand.w*=(1.-smoothstep(edge0*.84,edge0-2.,away))*(1.-smoothstep(.2,.55,scarred(root.xz).y));if(look.w<.5)stand.w*=1.+.34*smoothstep(${(near*.8).toFixed(1)},${near}.,away);
         vBurn=singed(root.xz);if(vBurn.x>.5)stand.w*=.88;vHere=smoothstep(shy*.84,shy,distance(eye,root.xyz+vec3(0.,slots[int(look.y+.5)].x*root.w,0.))/root.w);
         vec3 transformed=card(position${real?'':'.xy'},stand,look.x,look.y,eye);vMood=vec4(look.x,look.z,look.w,lie.z);vRime=smoothstep(frost-30.,frost+6.,root.y);
         // The wind leans on it, and lets go again.
         float up0=max(0.,transformed.y-root.y),sigh=breeze.w*1.15+root.x*.21+root.z*.17;transformed.xz+=breeze.xy*up0*up0/max(root.w,.2)*breeze.z*(.05+.035*sin(sigh)+.02*sin(sigh*2.7+1.))*(look.w>1.5?1.6:1.);`)
     s.fragmentShader=`uniform vec4 soak;uniform float dusk;flat varying vec2 vBurn;flat varying float vRime,vHere;uniform mat3 normalMatrix;\n${fragment}\n${foliage.fragment}\n`+s.fragmentShader
       .replace('#include <map_fragment>',`vec3 leaf0;float cover=portrait(leaf0,facing,openness,within);${real?'cover*=1.-vHere;':'cover*=vHere;'}if(cover<.06)discard;facing=vec3(cos(vMood.x)*facing.x+sin(vMood.x)*facing.z,facing.y,-sin(vMood.x)*facing.x+cos(vMood.x)*facing.z);float open0=openness;
         leafLight(${turned(sun)});diffuseColor.rgb=leaf0*tints[int(vKind+.5)]*vMood.y*mix(vec3(1.16,1.02,.78),vec3(.88,.97,1.06),fract(vMood.x*1.37));float lamp0=smoothstep(.2,.95,leaf0.b)*step(leaf0.r*1.4,leaf0.b);
         // Snow lies on what faces the sky; fire leaves the wood and takes the leaves.
         float rime0=vRime*smoothstep(.18,.62,facing.y+open0*.25-.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.76,.83),rime0*.92);backlit*=1.-rime0;
         if(vBurn.x>.01){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.012,.011),vBurn.x);cover*=1.-.45*vBurn.x*open0;backlit*=1.-vBurn.x;}
         diffuseColor.rgb*=(1.-.3*soak.x*(1.-rime0))*(1.-.5*lamp0);diffuseColor.a=${real?'cover':'clamp((cover-.5)/max(fwidth(cover),.12)+.5,0.,1.)'};`)
       .replace('#include <alphatest_fragment>','if(diffuseColor.a<.06)discard;')
       .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(normalMatrix*facing);vec3 nonPerturbedNormal=normal;')
       .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.3;')
       .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );if(UNROLLED_LOOP_INDEX==0){directLight.color*=sunlit;glowing=directLight.color*backlit;}else directLight.color*=.3;'))
       .replace('void main() {','vec3 glowing=vec3(0.);\nvoid main() {')
       .replace('#include <aomap_fragment>',`#include <aomap_fragment>\n// Far off, light that has wandered through the whole wood fills in what the card shows as shade.
reflectedLight.indirectDiffuse*=${skyShare}*mix(.36,1.1,openness)*(1.+1.1*smoothstep(70.,330.,length(vViewPosition)));reflectedLight.directDiffuse+=glowing*diffuseColor.rgb*vec3(.44,.42,.14);`)
       .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight+vec3(2.4,.62,.09)*vBurn.y*(.2+leaf0.g*5.)+leaf0*tints[int(vKind+.5)]*lamp0*(.05+.4*dusk)*mix(.16,1.2,pow(max(0.,normal.z),2.2)),diffuseColor.a);'+(real?'\n// The camera darkens every crevice, and a crown is nothing but crevices. It knows its own shade already.\nif(vLeaf.z>.5&&vLeaf.z<5.5)gl_FragColor.rgb*=1.9;':''))
   }
   bend(m);return m
 }
 return {own,book,rings,close,get kinds(){return kinds},
 // The look of a world: which kinds there are and how they are coloured. Their pictures are taken while nothing else is going on.
 dress(key){
   if(key===dressed)return kinds;dressed=key;kinds=plantWorld(key);world++;stale=true;book.choose(kinds.map(k=>k.kind));canopy.aglow.value=kinds.some(k=>k.kind==='lantern')?1:0;tints.forEach((t,i)=>t.set(...(kinds[i]?.tint||[1,1,1])));was.x=1e6
   for(const o of close){parent.remove(o);o.geometry.dispose()}close.length=0;return kinds
 },
 make(noise,frost){
   grain=noise;rime=frost;const material=cloth(false);solid=cloth(true)
   this.meshes=rings.map(r=>{const o=new T.Mesh(r.g,material);o.frustumCulled=false;o.castShadow=o.receiveShadow=false;parent.add(o);return o});return this.meshes
 },
 // Where the ship is and where it is seen from. Plants are looked up a few at a time, nearest first.
 update(at,eye,share=1,most=1400){
   own.ship.value.set(at.x,at.z);const on=wild.thick.value>0&&at.h<520&&book.ready;let changed=false
   for(const [k,r] of rings.entries()){
     const mesh=this.meshes[k],here=k<2?at:eye,show=on&&(k<1||(k<2?share>.3:eye.y<95));mesh.visible=show&&r.g.instanceCount>0;if(!show)continue
     if(!r.cells.move(here.x,here.z,most,world))continue
     mesh.visible=write(r.g,put=>r.cells.each(o=>put(o,k)))>0;changed=true
   }
   stale||=changed;if(on&&share>.3)this.closer(eye,changed);else for(const o of close)o.visible=false
   return on
 },
 // The plants right before the eye, leaf by leaf. Where they crowd together only the nearest are.
 closer(eye,changed){
   if(!changed&&was.distanceToSquared(eye)<.16)return
   was.copy(eye);const found=[];for(const [k,r] of rings.entries())r.cells.about(eye.x,eye.z,k<2?intimate*5.4:intimate*1.3,o=>{const s=hypot(o.x-eye.x,o.y+o.tall*.5-eye.y,o.z-eye.z)/o.tall;if(s<intimate)found.push([o,k,s])})
   found.sort((a,b)=>a[2]-b[2]);shy.value=found.length>crowd?found[crowd][2]:intimate;found.length=min(found.length,crowd)
   for(const [i,k] of kinds.entries()){
     const list=found.filter(f=>f[0].kind===i);let o=close[i];if(!o&&!list.length)continue
     if(!o){const from=plant(k.kind),g=new T.InstancedBufferGeometry();g.setIndex(from.index);for(const n of ['position','normal','tint','leaf'])g.setAttribute(n,from.attributes[n]);o=close[i]=new T.Mesh(instances(g,crowd),solid);o.frustumCulled=false;o.castShadow=o.receiveShadow=false;parent.add(o)}
     o.visible=write(o.geometry,put=>{for(const f of list)put(f[0],f[1])})>0
   }
 },
 // Draws the shadows again when the ship has left the middle of the picture. Cheap enough to do on the way.
 shade(renderer,at,force){
   const c=canopy.canopyAt.value;if(!force&&!(stale&&rings[1].cells.done)&&hypot(at.x-c.x,at.z-c.y)<c.z*.14)return
   if(wild.thick.value<=0||!book.ready)return
   const texel=c.z*2/wide;c.set(round(at.x/texel)*texel,round(at.z/texel)*texel,c.z);stale=false
   const before=renderer.getRenderTarget(),clear=renderer.autoClear,ink=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.autoClear=false;renderer.setClearColor(0,0);renderer.setRenderTarget(sheet);renderer.clear(true,false,false);renderer.render(above,lens);renderer.setRenderTarget(before);renderer.setClearColor(ink,alpha);renderer.autoClear=clear
 },
 // Trees that something heavy comes down on. How many fell?
 fell(x,z,r,test){let n=0;for(const q of rings){const k=q.cells.fell(x,z,r,test);if(k){const i=rings.indexOf(q);write(q.g,put=>q.cells.each(o=>put(o,i)));if(i<2)n+=k}}if(n){stale=true;was.x=1e6}return n}}
}
