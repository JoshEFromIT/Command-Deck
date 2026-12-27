// Living things and water: trees grown from a seed, lawns, planting and pools you can see into.
import {T,V,PI,tau,group,mesh,tile,finish,rng,handheld} from './art.js'
const breeze={value:0}
export const air=t=>{breeze.value=t}

// One species per row: how it branches, and the twig that stands for its leaves.
const species=[
 {twig:'oak',fork:[5,4,4],reach:[.44,.3,.2],lean:[.85,.8,.75],leaf:.17,trunk:.36,thick:.034,crown:.62},
 {twig:'ash',fork:[6,4,4],reach:[.4,.26,.18],lean:[.62,.7,.8],leaf:.17,trunk:.4,thick:.026,crown:.66},
 {twig:'aspen',fork:[7,4,3],reach:[.3,.2,.15],lean:[.7,.75,.8],leaf:.16,trunk:.5,thick:.022,crown:.64}
]
const bark=finish(0xffffff,0,.95,{map:tile('bark-color',true),normalMap:tile('bark-nor')})
const foliage=species.map(({twig})=>{
 const map=new T.TextureLoader().load('assets/leaves-'+twig+'.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=finish(0xf2f6ea,0,.62,{map,alphaTest:.42,side:T.DoubleSide,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.05})
 m.onBeforeCompile=shader=>{
   shader.uniforms.breeze=breeze
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float breeze;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat w=breeze*.9+position.x*5.+position.z*7.;transformed+=vec3(sin(w),.4*sin(w*1.7),cos(w*.8))*.006*(uv.y+.3);')
   // Every card is lit as part of the round crown, whichever way it faces.
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
 }
 return m
})
function limb(out,points,radii,sides){
 const first=out.p.length/3
 points.forEach((p,i)=>{
   const d=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize(),x=V(1,0,.3).cross(d).normalize(),z=d.clone().cross(x)
   for(let k=0;k<=sides;k++){const a=k/sides*tau,n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a));out.p.push(...p.clone().addScaledVector(n,radii[i]).toArray());out.n.push(...n.toArray());out.u.push(k/sides*2,p.y*7)}
 })
 for(let i=0;i<points.length-1;i++)for(let k=0;k<sides;k++){const a=first+i*(sides+1)+k,b=a+sides+1;out.i.push(a,b,a+1,b,b+1,a+1)}
}
const shape=o=>{const g=new T.BufferGeometry();g.setIndex(o.i);for(const [k,b,n] of [['position',o.p,3],['normal',o.n,3],['uv',o.u,2]])g.setAttribute(k,new T.Float32BufferAttribute(b,n));return g}
// A tree one unit tall. A few are grown and shared: every tree on the ship is a turned copy.
const grown=new Map()
function grow(kind,seed){
 const key=kind+'/'+seed%3;if(grown.has(key))return grown.get(key)
 const s=species[kind],rand=rng(311+kind*97+seed%3*13),wood={p:[],n:[],u:[],i:[]},leaves={p:[],n:[],u:[],i:[]},heart=V(0,s.crown,0)
 const card=(at,dir,size)=>{
   const up=dir.clone().add(V(rand()-.5,rand()*.5,rand()-.5)).normalize(),side=up.clone().cross(V(rand()-.5,rand()-.5,rand()-.5)).normalize(),i=leaves.p.length/3,out=at.clone().sub(heart).normalize().add(V(0,.35,0)).normalize()
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){leaves.p.push(...at.clone().addScaledVector(side,(u-.5)*size).addScaledVector(up,v*size-.02).toArray());leaves.n.push(...out.toArray());leaves.u.push(u,v)}
   leaves.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 const branch=(from,dir,length,r,level)=>{
   const pts=[from.clone()],radii=[r],d=dir.clone(),steps=level?4:7
   for(let i=1;i<=steps;i++){d.add(V((rand()-.5)*.3,level?.12:.04,(rand()-.5)*.3)).normalize();pts.push(pts[i-1].clone().addScaledVector(d,length/steps));radii.push(r*(1-.72*i/steps))}
   limb(wood,pts,radii,level>1?4:level?5:9)
   if(level>1)for(let i=0;i<4;i++){const k=1+Math.floor(rand()*steps);card(pts[Math.min(k,steps)],d,s.leaf*(.75+rand()*.5))}
   if(level<3){
     const n=s.fork[level],turn=rand()*tau
     for(let i=0;i<n;i++){
       const k=level?.35+.65*(i+1)/n:s.trunk+(1-s.trunk)*(i+rand()*.5)/n,at=pts[0].clone().lerp(pts[0],0);const f=Math.min(steps-.001,k*steps),a=Math.floor(f);at.copy(pts[a]).lerp(pts[a+1],f-a)
       const round=turn+i*2.4+rand()*.5,out=V(Math.cos(round),0,Math.sin(round)),grade=level?1:1-.55*(k-s.trunk)/(1-s.trunk)
       branch(at,d.clone().multiplyScalar(1-s.lean[level]*.55).addScaledVector(out,s.lean[level]).normalize(),s.reach[level]*grade*(.8+rand()*.35),radii[a]*.62,level+1)
     }
   }
 }
 branch(V(),V(0,1,0),.8,s.thick,0)
 // The flare where the trunk meets the ground.
 limb(wood,[V(0,-.01,0),V(0,.02,0),V(0,.06,0)],[s.thick*1.7,s.thick*1.25,s.thick*.98],9)
 const made=[shape(wood),shape(leaves)];grown.set(key,made);return made
}
export function tree(p,x,z,{size=8,kind=0,seed=0,y=0}={}){
 const g=group(p,x,y,z),[wood,leaves]=grow(kind,seed);g.rotation.y=seed*2.4;g.scale.setScalar(size)
 mesh(g,wood,bark);mesh(g,leaves,foliage[kind]).userData.keep=true;g.children[0].userData.keep=true
 return g
}
export const lawn=finish(0xffffff,0,.98,{map:tile('lawn-color',true)}),soil=finish(0xffffff,0,1,{map:tile('soil-color',true),normalMap:tile('soil-nor')})
// Tufts of grass over an area. `keep(x, z)` says where it may grow.
// How far a place is from the nearest of these points. Asked for every tuft of grass, so it is quick.
export const clearance=points=>(x,z)=>{let m=81;for(let i=0;i<points.length;i++){const a=points[i].x-x,b=points[i].z-z,d=a*a+b*b;if(d<m)m=d}return Math.sqrt(m)}
export function meadow(p,{x,z,n,tall=.16,keep,seed=1}){
 if(handheld)n>>=1
 const rand=rng(seed*733+5),pos=[],uv=[],nor=[]
 for(let b=0;b<5;b++){const a=b*1.31,r=.05+.02*b,X=Math.cos(a)*r,Z=Math.sin(a)*r,w=.011,lx=Math.cos(a*2.3)*.06,lz=Math.sin(a*2.3)*.06,h=.7+.3*((b*.37)%1)
   for(const [q,v] of [[-1,0],[1,0],[-.6,.55],[-.6,.55],[1,0],[.6,.55],[-.6,.55],[.6,.55],[0,1]]){pos.push(X+Math.cos(a+1.5)*w*q+lx*v*v,v*h,Z+Math.sin(a+1.5)*w*q+lz*v*v);uv.push(q*.5+.5,v);nor.push(lx*2,1,lz*2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 const m=finish(0xffffff,0,.8,{side:T.DoubleSide});m.onBeforeCompile=shader=>{
   shader.uniforms.breeze=breeze
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float breeze;varying float blade;').replace('#include <begin_vertex>','#include <begin_vertex>\nblade=uv.y;vec4 root=instanceMatrix[3];float w=breeze*1.2+root.x*.9+root.z*.7;transformed.xz+=vec2(sin(w),cos(w*.8))*.09*uv.y*uv.y;')
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float blade;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.05,.09,.025),vec3(.24,.36,.1),blade);')
     .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
 const o=new T.InstancedMesh(g,m,n),f=new T.Object3D(),c=new T.Color();let k=0
 for(let i=0;i<n*3&&k<n;i++){const a=x[0]+(x[1]-x[0])*rand(),b=z[0]+(z[1]-z[0])*rand();if(!keep(a,b))continue
   f.position.set(a,0,b);f.rotation.y=rand()*tau;const s=.7+rand()*.8;f.scale.set(s,tall*s*(.7+.6*Math.sin(a*.7)*Math.cos(b*.9)+.4),s);f.updateMatrix();o.setMatrixAt(k,f.matrix);o.setColorAt(k++,c.setRGB(.8+rand()*.5,.85+rand()*.3,.7+rand()*.4))}
 o.count=k;o.frustumCulled=false;o.receiveShadow=true;o.castShadow=false;o.userData.keep=true;p.add(o);return o
}
// Low planting for beds: broad leaves and a few flowers, as crossed twig cards.
export function bed(p,at,{seed=1,tall=.7,n=26,spread=1}={}){
 const rand=rng(seed*41+7),out={p:[],n:[],u:[],i:[]}
 for(let i=0;i<n;i++){const a=rand()*tau,r=Math.sqrt(rand())*spread,x=Math.cos(a)*r,z=Math.sin(a)*r,h=tall*(.6+rand()*.7),turn=rand()*PI,c=Math.cos(turn)*h*.5,s=Math.sin(turn)*h*.5,k=out.p.length/3,lx=(rand()-.5)*.3,lz=(rand()-.5)*.3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){out.p.push(x+c*(u*2-1)+lx*v,v*h-.04,z+s*(u*2-1)+lz*v);out.n.push(x*.4,1,z*.4);out.u.push(u,v)}out.i.push(k,k+1,k+2,k,k+2,k+3)}
 const o=mesh(p,shape(out),foliage[seed%2],...at);o.userData.keep=true;return o
}
// Still water in a box: light bends at the surface, so the floor and walls below shift as you
// walk; ripples carry broken reflections of the lights overhead.
export function water(p,{x,y,z,w,d,depth=1.8,round=false,kind='pool',roof=8,lamps=4}){
 const uniforms={time:breeze,reach:{value:new T.Vector2(w/2,d/2)},depth:{value:depth},mid:{value:V()},roof:{value:roof},lamps:{value:lamps},glow:{value:1},tint:{value:new T.Color(kind==='pool'?0x2ec4e6:0x3c6a55)}}
 const m=new T.ShaderMaterial({uniforms,defines:{[kind==='pool'?'TILED':'PEBBLED']:1,...(round?{ROUND:1}:{})},
   vertexShader:`varying vec3 at;void main(){vec4 q=modelMatrix*vec4(position,1.);at=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
   fragmentShader:`varying vec3 at;uniform float time,depth,roof,lamps,glow;uniform vec2 reach;uniform vec3 mid,tint;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   float swell(vec2 p){return .5*noise(p*1.1+vec2(time*.35,time*.2))+.3*noise(p*2.7-vec2(time*.5,-time*.3))+.13*noise(p*6.1+vec2(-time*.7,time*.6));}
   float net(vec2 p){float a=0.;for(int i=0;i<3;i++){p=mat2(.8,-.6,.6,.8)*p*1.3+vec2(time*.16,-time*.11);a+=abs(noise(p)-.5);}return pow(clamp(1.-a*1.35,0.,1.),6.);}
   vec3 bed(vec3 q,vec3 n){
     vec2 st=abs(n.y)>.5?q.xz:abs(n.x)>.5?q.zy:q.xy;
     #ifdef TILED
       vec2 g=abs(fract(st/.32)-.5);float grout=smoothstep(.455,.485,max(g.x,g.y));float v=hash(floor(st/.32));
       vec3 c=mix(vec3(.5,.78,.86),vec3(.66,.88,.93),v)*(1.-.38*grout);
       if(abs(n.y)>.5){float lane=abs(abs(q.x)-reach.x*.0);float line=min(abs(q.x-reach.x*.5),min(abs(q.x+reach.x*.5),abs(q.x)));if(line<.16&&abs(q.z)<reach.y-1.4)c=vec3(.02,.11,.24);}
     #else
       vec2 i=floor(st*5.),f=fract(st*5.);float best=9.;float id=0.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 k=vec2(a,b);float h=hash(i+k);float e=length(k+vec2(h,hash(i+k+7.))-f);if(e<best){best=e;id=h;}}
       vec3 c=mix(vec3(.12,.12,.1),vec3(.34,.31,.26),id)*(1.1-best*.9);
     #endif
     return c;}
   void main(){
     vec3 q=at-mid,rd=normalize(at-cameraPosition);
     #ifdef ROUND
       if(length(q.xz/reach)>1.)discard;
     #endif
     float e=.05,h0=swell(at.xz);vec3 n=normalize(vec3(h0-swell(at.xz+vec2(e,0.)),e*7.5,h0-swell(at.xz+vec2(0.,e))));
     vec3 rf=refract(rd,n,.75),side=(sign(rf)*vec3(reach.x,0.,reach.y)-q)/rf;float tx=side.x,tz=side.z,ty=-depth/min(rf.y,-.05),t=min(ty,min(tx,tz));
     #ifdef ROUND
       t=ty;
     #endif
     vec3 hit=q+rf*t,hn=t==ty?vec3(0,1,0):t==tx?vec3(1,0,0):vec3(0,0,1);
     vec3 c=bed(hit,hn)*(.42+.3*glow)+net(hit.xz*1.25+hit.y)*vec3(.75,.95,1.)*.55*glow;
     c=mix(tint*.42,c,exp(-t*vec3(.42,.13,.09)));
     vec3 r=reflect(rd,n);float up=(roof-at.y)/max(r.y,.06);vec2 o=at.xz+r.xz*up;
     float bar=smoothstep(.36,.44,abs(fract(o.y/lamps)-.5))*smoothstep(reach.x*1.1,reach.x*.8,abs(o.x-mid.x));
     vec3 sky=vec3(.05,.075,.1)*glow+bar*vec3(1.5,1.6,1.7)*glow;float f=.02+.98*pow(1.-max(dot(-rd,n),0.),5.);
     gl_FragColor=vec4(mix(c,sky,f),1.);
     #include <colorspace_fragment>
   }`})
 const o=mesh(p,new T.PlaneGeometry(w,d,1,1).rotateX(-PI/2),m,x,y,z);o.userData.keep=true;o.updateWorldMatrix(true,false);o.getWorldPosition(uniforms.mid.value)
 return {o,uniforms,place(){o.updateWorldMatrix(true,false);o.getWorldPosition(uniforms.mid.value)}}
}
