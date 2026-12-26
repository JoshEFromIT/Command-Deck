// Woodland over the hills. A disc of cells rides along with the ship and the graphics card does
// the planting: each cell looks up its own ground in the survey and decides whether a tree
// stands there, how tall, and of which kind. Nothing is stored, however far the ship flies.
import {T,rng} from './art.js'
import {terrain,reach,cells,sites,ground} from './world.js'
import {bend,skyShare} from './air.js'
import {shapes,offTown} from './capital.js'
import {scars,scarred} from './scars.js'

export const wild={thick:{value:0},pine:{value:1},autumn:{value:0}}      // set per world
const clearings=Object.values(sites).filter(s=>s.kind==='land').map(s=>`smoothstep(${(s.r*1.5+(s.x?0:30)).toFixed(1)},${(s.r*2.6+(s.x?0:46)).toFixed(1)},length(g-vec2(${s.x.toFixed(1)},${s.z.toFixed(1)})))`).concat('smoothstep(6.,46.,townEdge(toTown(g)))').join('*')
// How close the trees stand at a place, from open ground to forest. Needs value2 and hash2.
export const grove=`${shapes}uniform float thick,pine,autumn,frost;
float grove(vec2 g,float y){
  float n=value2(g*.0057+11.)*.5+value2(g*.019+3.)*.3+value2(g*.057+7.)*.2,line=min(frost,420.);
  return thick<=0.?0.:smoothstep(.66-.3*thick,.78-.3*thick,n)*smoothstep(3.5,8.,y)*(1.-smoothstep(line-70.,line-22.,y+(n-.5)*60.))*${clearings};}`
const gap=5.2,rings=78
// The same question asked by the program, for a fire that looks for wood: the noise is the one above.
const fract=v=>v-Math.floor(v),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
const hash=(x,y)=>{let a=fract(x*.1031),b=fract(y*.113);const d=a*(b+33.33)+b*(a+33.33);a+=d;b+=d;return fract((a+b)*a)}
const value=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),f),mix(hash(i,j+1),hash(i+1,j+1),f),g)}
const open=Object.values(sites).filter(s=>s.kind==='land').map(s=>[s.x,s.z,s.r*1.5+(s.x?0:30),s.r*2.6+(s.x?0:46)])
export function wooded(x,z){
 const thick=wild.thick.value,y=ground(x,z);if(thick<=0||y<3.5||Math.max(Math.abs(x),Math.abs(z))>reach-30)return 0
 const n=value(x*.0057+11,z*.0057+11)*.5+value(x*.019+3,z*.019+3)*.3+value(x*.057+7,z*.057+7)*.2,line=Math.min(wild.frost?.value??420,420)
 let k=smooth(.66-.3*thick,.78-.3*thick,n)*smooth(3.5,8,y)*(1-smooth(line-70,line-22,y+(n-.5)*60))*smooth(6,46,offTown(x,z));for(const [a,b,r,q] of open)k*=smooth(r,q,Math.hypot(x-a,z-b));return k
}

function survey(){
 const {n,heights}=terrain(),map=new T.DataTexture(heights,n,n,T.RedFormat,T.FloatType);map.needsUpdate=true;return map
}
const plant=`uniform sampler2D ground;uniform vec2 ship;attribute vec2 cell;attribute float side;varying vec2 vLeaf,vBurn;varying float vTone;
float post(ivec2 i){return texelFetch(ground,i,0).r;}
vec2 unwarp(vec2 x){vec2 t=x/${(reach*1.5).toFixed(1)},q=sqrt(t*t+1./729.);return pow(t+q,vec2(1./3.))-pow(q-t,vec2(1./3.));}
vec2 warp(vec2 u){return ${reach.toFixed(1)}*(.25*u+.75*u*u*u);}
// Height and slope of the drawn mesh, from the triangle under the point.
vec3 lie(vec2 g){
  vec2 u=clamp((unwarp(g)+1.)*${(cells/2).toFixed(1)},0.,${cells}.-.001),i=floor(u),a=warp(i/${(cells/2).toFixed(1)}-1.),b=warp((i+1.)/${(cells/2).toFixed(1)}-1.),f=clamp((g-a)/(b-a),0.,1.);ivec2 k=ivec2(i);
  float p=post(k),q=post(k+ivec2(1,0)),r=post(k+ivec2(0,1)),s=post(k+1);
  return f.x+f.y<1.?vec3(p+(q-p)*f.x+(r-p)*f.y,vec2(q-p,r-p)/(b-a)):vec3(s+(r-s)*(1.-f.x)+(q-s)*(1.-f.y),vec2(s-r,s-q)/(b-a));}`
const raise=`
  vec2 home=floor(ship/${gap.toFixed(1)})+cell;float h1=hash2(home*.731+.17),h2=hash2(home*1.37+5.3),h3=hash2(home*.913+9.7);
  vec2 g=(home+.5+(vec2(h1,h2)-.5)*.95)*${gap.toFixed(1)};vec3 at0=lie(g);float dense=grove(g,at0.x),steep=length(at0.yz);
  float grows=step(h3*.92+.04,dense)*(1.-smoothstep(.62,.95,steep))*step(max(abs(g.x),abs(g.y)),${(reach-30).toFixed(1)});
  float mood=value2(g*.021+19.),form=h1<pine*(.55+mood)?3.:mood<autumn*.8+.1*h2?2.:h2<.5?0.:1.;
  vec2 size=form>2.5?vec2(.418,.98)*(2.3+2.5*h2*h2+.5*h1):(form>1.5?vec2(.662,1.266):form>.5?vec2(.804,1.366):vec2(1.008,1.311))*(1.35+1.1*h2);
  size*=grows*(1.-smoothstep(.2,.55,scarred(g).y))*mix(.55,1.,dense)*(1.-smoothstep(${((rings-9)*gap).toFixed(1)},${((rings-1)*gap).toFixed(1)},length(g-ship)));
  // What a fire has been through is black and bare.
  vBurn=singed(g);size*=mix(1.,.86,vBurn.x);
  float turn=h2*6.2832+side*1.5708;vec2 way=vec2(cos(turn),sin(turn));
  vec3 transformed=side<1.5?vec3(way*position.x*size.x,position.y*size.y).xzy:vec3(position.x*size.x*way.x-(position.y*2.-1.)*size.x*way.y,size.y*(form>2.5?.2:.72),position.x*size.x*way.y+(position.y*2.-1.)*size.x*way.x);
  transformed+=vec3(g.x,at0.x-.06*size.x-.25*steep*size.x,g.y);
  vLeaf=vec2((form+uv.x)*.25,side<1.5?.5+uv.y*.5:uv.y*.5);vTone=.72+.5*h3+.25*(mood-.5);`

export function woodland(parent){
 const card=[[-1,0],[1,0],[1,1],[-1,1]],pos=[],uv=[],nor=[],side=[],index=[],list=[],rand=rng(77)
 for(let k=0;k<3;k++){for(const [x,y] of card){pos.push(x,y,0);uv.push(x*.5+.5,y);side.push(k);nor.push(0,1,0)}index.push(...[0,1,2,0,2,3].map(i=>i+k*4))}
 for(let a=-rings;a<=rings;a++)for(let b=-rings;b<=rings;b++)if(Math.hypot(a,b)<rings)list.push([a,b])
 // Nearest first, so drawing fewer simply brings the edge of the wood closer.
 list.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
 const geometry=new T.InstancedBufferGeometry();geometry.setIndex(index)
 for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['side',side,1]])geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
 geometry.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(list.flat()),2));geometry.instanceCount=list.length
 const map=new T.TextureLoader().load('assets/woods.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const own={ground:{value:survey()},ship:{value:new T.Vector2()},leaves:{value:map}}
 const material=new T.MeshStandardMaterial({roughness:.9,metalness:0,side:T.DoubleSide,alphaToCoverage:true})
 return {own,make(noise,frost){
   wild.frost=frost
   material.onBeforeCompile=s=>{
     Object.assign(s.uniforms,own,wild,scars,{frost})
     s.vertexShader=`${noise}\n${grove}\n${scarred}\n${plant}\n`+s.vertexShader.replace('#include <begin_vertex>',raise).replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
       // Lit as a round crown: the outside faces out, the top faces the sky.
       .replace('#include <defaultnormal_vertex>',`float spin0=hash2((floor(ship/${gap.toFixed(1)})+cell)*1.37+5.3)*6.2832+side*1.5708;objectNormal=normalize(side<1.5?vec3(cos(spin0)*position.x*.8,.45+.6*position.y,sin(spin0)*position.x*.8):vec3(position.x*.4,1.,(position.y*2.-1.)*.4));\n#include <defaultnormal_vertex>`)
     s.fragmentShader='uniform sampler2D leaves;varying vec2 vLeaf,vBurn;varying float vTone;\n'+s.fragmentShader
       .replace('#include <map_fragment>',`vec4 leaf=texture2D(leaves,vLeaf);vec2 px=fwidth(vLeaf)*vec2(1024.,512.);float mip=clamp(log2(max(px.x,px.y)),0.,6.);
         // Small and far away, a tree thins out in the texture: hold on to its coverage.
         leaf.a*=1.+mip*.32;diffuseColor.rgb=leaf.rgb*vTone*(vLeaf.x<.75?vec3(.6,.55,.5):vec3(.9));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.012,.011),vBurn.x);leaf.a*=1.-.34*vBurn.x*smoothstep(.1,.5,fract(vLeaf.y*2.));diffuseColor.a=clamp((leaf.a-.45)/max(fwidth(leaf.a),.08)+.5,0.,1.);`)
       .replace('#include <alphatest_fragment>','if(diffuseColor.a<.06)discard;')
       .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
       .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*='+skyShare+';')
       .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight+vec3(2.4,.62,.09)*vBurn.y*(.25+leaf.g*3.),diffuseColor.a);')
   }
   bend(material);const o=new T.Mesh(geometry,material);o.frustumCulled=false;o.castShadow=false;o.receiveShadow=false;parent.add(o);this.mesh=o;return o
 },update(x,z,h,share){own.ship.value.set(x,z);this.mesh.visible=wild.thick.value>0&&h<430;geometry.instanceCount=Math.round(list.length*share)}}
}
