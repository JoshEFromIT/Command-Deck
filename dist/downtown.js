// The city on the coast, built from its plan: every building as an instance of one of a few
// forms, its streets, quays, bridges, trees and roof plant. A building that is hurt moves from
// the sound crowd of its form to the broken one, which is drawn with its wounds in it; what
// falls off is drawn by the same material with the cut turned round.
import {T,group,picture as photo} from './art.js'
import {forms,block,slab,round} from './skyline.js'
import {plan,shapes,shapesOf,dry,level,bed,bounds,bridges,channel,turn as heading,toWorld,standing} from './capital.js'
import {walls,broken,carved,sliced,paving,fitting,shared,picture,view,marks,daylight,townOf} from './masonry.js'
import {bend} from './air.js'
import {traffic,flow} from './traffic.js'
import {rooftops} from './rooftops.js'
import {lamps} from './lamps.js'
const {sin,cos,PI,hypot,max,min,abs,floor,ceil,sign}=Math,tau=2*PI
// The town's plan and its light, for shaders that are not built by `surface`.
,lightOf=`uniform vec4 cover;${shapes}${daylight}`

// ---- Forms this city adds to the ones the harbour city uses. All stand in a unit box. Surfaces
// that are not walls say what they are in their second texture coordinate, below zero.
export const mark={roof:-.2,grass:-2,canopy:-3,tile:-4,glass:-5,dark:-6}
const cube=(g,x0,x1,z0,z1,y0,y1,more)=>block(g,[[x1,z0],[x1,z1],[x0,z1],[x0,z0]],{y0,y1,...more})
// A flat face through its corners, turned so that it looks along `n`.
function face(g,pts,kind,n){
 const [a,b,c]=pts,p=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);let m=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];const l=hypot(...m)||1;m=m.map(v=>v/l);const flip=m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<0;if(flip)m=m.map(v=>-v)
 // Measured along the wall the way the other walls are; a gable says so by a length below zero.
 const run=v=>(m[0]*v[2]-m[2]*v[0])/3.2+.5,ends=pts.map(run),own=kind===0?[min(...ends),min(...ends)-max(...ends),min(...pts.map(v=>v[1])),max(...pts.map(v=>v[1]))]:[0,0,0,0]
 for(let i=1;i<pts.length-1;i++)for(const k of flip?[0,i+1,i]:[0,i,i+1]){const v=pts[k];g.p.push(...v);g.n.push(...m);g.w.push(...own);kind===0?g.u.push(run(v),v[1]):g.u.push(abs(m[0])>abs(m[2])?v[2]:v[0],kind)}
}
// A pitched roof with its ridge along z, and the gables under it.
function pitched(g,x0,x1,z0,z1,y0,y1,over=.05,kind=mark.tile){
 const m=(x0+x1)/2,drop=over*(y1-y0)*1.4
 face(g,[[x0-over,y0-drop,z0-over],[m,y1,z0-over],[m,y1,z1+over],[x0-over,y0-drop,z1+over]],kind,[-1,1,0]);face(g,[[x1+over,y0-drop,z0-over],[m,y1,z0-over],[m,y1,z1+over],[x1+over,y0-drop,z1+over]],kind,[1,1,0])
 for(const [z,k] of [[z0,-1],[z1,1]])face(g,[[x0,y0,z],[m,y1,z],[x1,y0,z]],0,[0,0,k])
}
// A profile of [radius, height, kind] turned about the middle: up the outside, over, down the inside.
const unit=v=>{const l=hypot(...v)||1;return v.map(q=>q/l)}
function turned(g,n,rows){
 for(let j=1;j<rows.length;j++){
   const [r0,y0]=rows[j-1],[r1,y1,kind=0]=rows[j]
   for(let i=0;i<n;i++){
     const ring=[[r0,i,y0],[r1,i,y1],[r1,i+1,y1],[r0,i+1,y0]].map(([r,t,y])=>{const a=t/n*tau;return {v:[cos(a)*r,y,sin(a)*r],n:unit([cos(a)*(y1-y0),r0-r1,sin(a)*(y1-y0)]),u:kind?[t/n*8,kind]:[t/n*.98,y]}})
     for(const k of [0,1,2,0,2,3]){g.p.push(...ring[k].v);g.n.push(...ring[k].n);g.u.push(...ring[k].u);g.w.push(...(kind?[0,0,0,0]:[-1,.98,min(y0,y1),max(y0,y1)]))}
   }
 }
}
const shell=(g,z0,z1,h,w)=>{const n=14,rows=6,at=(i,j)=>{const a=i/n*PI,t=j/rows,s=1-t*t*.55,x=cos(a)*w*s,y=sin(a)**.8*h*(1-t*t*.7);return [x,y,z0+(z1-z0)*t]}
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],a=(i+.5)/n*PI;face(g,q,mark.canopy,[cos(a),sin(a)+.2,0])}
 for(let i=0;i<n;i++)face(g,[at(i,0),at(i+1,0),[0,0,z0]],mark.glass,[0,0,z0-z1])}
const more={
 plain:g=>{block(g,slab(.5,.5,.025),{y0:0,y1:.94});block(g,slab(.3,.22,.02),{x:.06,z:-.1,y0:.94,y1:1})},
 court:g=>{cube(g,-.5,.5,-.5,-.27,0,1);cube(g,-.5,.5,.27,.5,0,1);cube(g,-.5,-.27,-.27,.27,0,1);cube(g,.27,.5,-.27,.27,0,1)},
 corner:g=>{cube(g,-.5,.5,-.5,-.06,0,1);cube(g,-.5,-.04,-.06,.5,0,.82)},
 gable:g=>{cube(g,-.44,.44,-.5,.5,0,.6,{roof:false});pitched(g,-.44,.44,-.5,.5,.6,1,.04);cube(g,-.26,-.14,-.3,-.18,.7,1.06)},
 shed:g=>{cube(g,-.5,.5,-.5,.5,0,.78,{roof:false});for(let i=0;i<3;i++)pitched(g,-.5+i/3,-.5+(i+1)/3,-.5,.5,.78,1,.004,mark.roof)},
 tank:g=>turned(g,26,[[.5,0],[.5,.86],[.34,.97,mark.roof],[0,1,mark.roof]]),
 stack:g=>turned(g,14,[[.5,0],[.31,1],[.24,1,mark.dark],[.2,.9,mark.dark]]),
 cooling:g=>turned(g,30,[[.5,0],[.43,.2],[.36,.48],[.335,.7],[.36,1],[.345,1,mark.roof],[.32,.7,mark.dark],[.3,.62,mark.dark],[0,.62,mark.dark]]),
 podium:g=>{block(g,slab(.5,.5,.03),{y0:0,y1:1});block(g,slab(.51,.51,.03),{y0:.2,y1:.23})},
 arcology:g=>{for(let i=0;i<9;i++){const r=.5-i*.045;block(g,slab(r,r,.12),{y0:i*.1,y1:i*.1+.085});block(g,slab(r-.03,r-.03,.11),{y0:i*.1+.085,y1:i*.1+.1,roof:false})}turned(g,20,[[.11,.9],[.09,1],[0,1.04,mark.glass]])},
 arena:g=>turned(g,44,[[.44,0],[.5,.62],[.46,.95,mark.canopy],[.27,1,mark.canopy],[.265,.97,mark.dark],[.42,.7,mark.dark],[.2,.1,mark.roof],[0,.1,mark.grass]]),
 hall:g=>{shell(g,.5,-.3,1,.5);shell(g,-.5,.22,.66,.4)},
 block:g=>{block(g,slab(.5,.5,.01),{y0:0,y1:.965});block(g,slab(.14,.3,.01),{x:-.2,y0:.965,y1:1})},
 // A control tower: a stalk drawn in toward the top, and a cab whose glass leans out over the field.
 control:g=>turned(g,30,[[.3,0],[.21,.26],[.165,.58],[.17,.8],[.37,.828,mark.canopy],[.37,.842,mark.canopy],[.34,.85,mark.glass],[.475,.93,mark.glass],[.5,.936,mark.canopy],[.49,.952,mark.canopy],[.2,.957,mark.roof],[.19,.99,mark.canopy],[0,1,mark.roof]])
}
const drafts=shapesOf.map((name,i)=>i<9?forms[i]:more[name])
const drawn=draw=>{const out={p:[],n:[],u:[],w:[]};draw(out);return out}
function solid(out){const g=new T.BufferGeometry();for(const [k,v,w] of [['position',out.p,3],['normal',out.n,3],['uv',out.u,2],['wall',out.w,4]])g.setAttribute(k,new T.Float32BufferAttribute(v,w));return g}

// ---- Crowds: instances that can join and leave. `rows` are the extra numbers each one carries.
export function crowd(parent,geometry,material,room,rows={}){
 const g=geometry.clone(),extra=Object.entries(rows).map(([k,w])=>{const a=new T.InstancedBufferAttribute(new Float32Array(room*w),w);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return [k,a]}),mesh=new T.InstancedMesh(g,material,room),where=new Map(),who=[]
 mesh.count=0;mesh.frustumCulled=false;mesh.userData.keep=true;mesh.castShadow=mesh.receiveShadow=false;parent.add(mesh)
 const write=(slot,matrix,data)=>{mesh.setMatrixAt(slot,matrix);mesh.instanceMatrix.needsUpdate=true;for(const [k,a] of extra)if(data?.[k]){a.array.set(data[k],slot*a.itemSize);a.needsUpdate=true}}
 return {mesh,where,room,put(id,matrix,data){let slot=where.get(id);if(slot===undefined){if(mesh.count>=room)return;slot=mesh.count++;where.set(id,slot);who[slot]=id}write(slot,matrix,data)},
   drop(id){const slot=where.get(id);if(slot===undefined)return;const last=--mesh.count,w=mesh.instanceMatrix.array;where.delete(id)
     if(last!==slot){w.copyWithin(slot*16,last*16,last*16+16);for(const [,a] of extra)a.array.copyWithin(slot*a.itemSize,last*a.itemSize,(last+1)*a.itemSize);who[slot]=who[last];where.set(who[slot],slot)}
     mesh.instanceMatrix.needsUpdate=true;for(const [,a] of extra)a.needsUpdate=true},
   clear(){mesh.count=0;where.clear();who.length=0}}
}
const spin=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),size=new T.Vector3()
export const matrixOf=o=>new T.Matrix4().compose(at.set(o.x,o.y-.6,o.z),spin.setFromAxisAngle(up,-(heading+o.turn)),size.set(o.w,o.h+.6,o.d))
export const lookOf=o=>[o.seed,o.style,1.6*(o.w+o.d),o.h+.6]

// ---- The ground. Squares wholly on dry land are laid as they are; those the water or the edge
// runs through are cut along it, and a wall goes down from the cut.
function streets(parent){
 const step=4,pos=[],nor=[],uv=[],index=[],wall=bed-1.5,own=new Map()
 const add=(u,v,y,n)=>{const [x,z]=toWorld(u,v);pos.push(x,y,z);nor.push(...n);uv.push(u,v);return pos.length/3-1}
 const corner=(i,j)=>{const k=i*4096+j;if(!own.has(k)){const u=bounds.west+i*step,v=bounds.north+j*step;own.set(k,add(u,v,level(u),[0,1,0]))}return own.get(k)}
 const nu=ceil((bounds.east-bounds.west)/step),nv=ceil((bounds.south-bounds.north)/step)
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const u=bounds.west+i*step,v=bounds.north+j*step,c=[[u,v],[u+step,v],[u+step,v+step],[u,v+step]],d=c.map(([a,b])=>dry(a,b))
   if(d.every(q=>q<0)){const [a,b,e,f]=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)];index.push(a,f,b,b,f,e);continue}
   if(d.every(q=>q>=0))continue
   const ring=[],cut=[]
   for(let k=0;k<4;k++){const p=c[k],q=c[(k+1)%4],a=d[k],b=d[(k+1)%4];if(a<0)ring.push(p);if(a<0!==b<0){const t=a/(a-b),m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];ring.push(m);cut.push([m])}}
   const ids=ring.map(([a,b])=>add(a,b,level(a),[0,1,0]));for(let k=1;k<ids.length-1;k++)index.push(ids[0],ids[k+1],ids[k])
   if(cut.length===2){
     // The wall looks the way the ground runs out.
     const [[p],[q]]=cut,nx=dry(p[0]+.05,p[1])-dry(p[0]-.05,p[1]),nz=dry(p[0],p[1]+.05)-dry(p[0],p[1]-.05),l=hypot(nx,nz)||1,[ax,az]=toWorld(nx/l,nz/l),[bx,bz]=toWorld(0,0),n=[ax-bx,0,az-bz]
     const a=add(...p,level(p[0]),n),b=add(...q,level(q[0]),n),e=add(...q,wall,n),f=add(...p,wall,n),A=pos.slice(a*3,a*3+3),B=pos.slice(b*3,b*3+3)
     ;(B[2]-A[2])*n[0]-(B[0]-A[0])*n[2]>0?index.push(a,b,e,a,e,f):index.push(a,e,b,a,f,e)
   }
 }
 // Decks of the bridges are more street, laid over the water.
 for(const b of bridges){const y=b.y,u0=b.u-b.w/2,u1=b.u+b.w/2,v0=b.v-b.span/2,v1=b.v+b.span/2,q=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>add(u,v,y+.01,[0,1,0]));index.push(q[0],q[3],q[1],q[1],q[3],q[2])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 const m=new T.Mesh(g,paving());m.receiveShadow=true;m.castShadow=false;m.frustumCulled=false;m.userData.keep=true;parent.add(m);return m
}
// Steel, concrete and cable, gathered into one geometry with a colour for each part.
function works(){
 const p=[],n=[],c=[],hue=new T.Color()
 const quad=(v,m,k)=>{for(const i of [0,1,2,0,2,3]){p.push(...v[i]);n.push(...m);c.push(k.r,k.g,k.b)}}
 // A beam between two places in town coordinates, w wide and h deep.
 const beam=(a,b,w,h,color)=>{
   const A=new T.Vector3(...world(a)),B=new T.Vector3(...world(b)),d=B.clone().sub(A).normalize(),s=(abs(d.y)>.98?new T.Vector3(cos(heading),0,sin(heading)):new T.Vector3(0,1,0).cross(d)).normalize().multiplyScalar(w/2),t=d.clone().cross(s).normalize().multiplyScalar(h/2),k=hue.set(color).clone()
   const q=(o,i,j)=>o.clone().addScaledVector(s,i).addScaledVector(t,j).toArray()
   for(const [i,j,e,f] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]]){const m=s.clone().normalize().multiplyScalar(i+e).add(t.clone().normalize().multiplyScalar(j+f)).normalize().toArray();quad([q(A,i,j),q(A,e,f),q(B,e,f),q(B,i,j)],m,k)}
   quad([q(A,1,1),q(A,-1,1),q(A,-1,-1),q(A,1,-1)],d.clone().negate().toArray(),k);quad([q(B,1,1),q(B,1,-1),q(B,-1,-1),q(B,-1,1)],d.toArray(),k)
 }
 const world=([u,y,v])=>{const [x,z]=toWorld(u,v);return [x,y,z]}
 return {beam,mesh(parent){const g=new T.BufferGeometry();for(const [k,v] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));const m=fitting('works',0xffffff,.6,.2,{vertexColors:true,side:T.DoubleSide}),o=new T.Mesh(g,m);o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.userData.keep=true;parent.add(o);return o}}
}
function structures(parent){
 const {beam,mesh}=works(),pale=0xc3c8ca,steel=0x59646c,brick=0x8d877b
 for(const b of bridges){
   const {u,v,w,span,kind,y}=b,half=span/2
   for(const s of [-1,1]){beam([u+s*(w/2),y-.5,v-half],[u+s*(w/2),y-.5,v+half],.5,1.1,kind===1?pale:steel);beam([u+s*(w/2-.1),y+.42,v-half],[u+s*(w/2-.1),y+.42,v+half],.07,.07,pale);for(let k=0;k<=18;k++)beam([u+s*(w/2-.1),y,v-half+k*span/18],[u+s*(w/2-.1),y+.42,v-half+k*span/18],.05,.05,pale)}
   beam([u,y-.55,v-half],[u,y-.55,v+half],w,.7,brick)
   if(kind===0)for(const s of [-1,1]){let was=null;for(let k=0;k<=16;k++){const t=k/16*2-1,at=[u+s*(w/2+.15),y+.2+4.6*(1-t*t),v+t*half];if(was)beam(was,at,.42,.55,pale);if(k%2===0&&k&&k<16)beam(at,[at[0],y,at[2]],.09,.09,steel);was=at}}
   else if(kind===1){for(const s of [-1,1]){beam([u+s*(w/2+.2),bed,v-half*.55],[u+s*(w/2-.4),y+11,v-half*.55],.8,1.1,pale);for(let k=1;k<11;k++){const d=v-half*.55+k*half*.145;beam([u+s*(w/2-.38),y+10.6-k*.12,v-half*.55],[u+s*(w/2-.1),y+.1,d],.06,.06,0xe4e8ea);if(k<5)beam([u+s*(w/2-.38),y+10.6-k*.12,v-half*.55],[u+s*(w/2-.1),y+.1,v-half*.55-k*half*.11],.06,.06,0xe4e8ea)}}beam([u-w/2,y+8.6,v-half*.55],[u+w/2,y+8.6,v-half*.55],.6,.7,pale)}
   else for(const k of [-1,1])for(const s of [-1,1]){beam([u+s*(w/2+.1),bed,v+k*half*.42],[u+s*(w/2+.1),y+5.4,v+k*half*.42],1.3,1.6,brick);beam([u+s*(w/2+.1),y+5.4,v+k*half*.42],[u+s*(w/2+.1),y+6.6,v+k*half*.42],.5,.6,steel);if(s>0)beam([u-w/2,y+4.6,v+k*half*.42],[u+w/2,y+4.6,v+k*half*.42],.9,.8,steel);let was=null;for(let q=0;q<=8;q++){const t=q/8*2-1,at=[u+s*(w/2),y+1.2+3.9*t*t,v+t*half*.42];if(was)beam(was,at,.12,.12,steel);beam(at,[at[0],y,at[2]],.05,.05,steel);was=at}}
 }
 // Harbour cranes along the north side of the basin, and piers out into it.
 const [bu,bv,hw,hd]=channel.basin
 for(let i=0;i<4;i++){
   const u=bu-20+i*15,v=bv-hd-3.4,y=level(u);for(const a of [-1.6,1.6])for(const b of [0,3.2])beam([u+a,y,v+b],[u+a*.8,y+7.4,v+b],.32,.32,0xb8862f)
   for(const a of [-1.3,1.3]){beam([u+a,y+7.4,v-5],[u+a,y+7.4,v+12],.3,.42,0xb8862f);beam([u+a*.8,y+7.4,v+2],[u+a*.4,y+11.4,v+2],.26,.26,0xb8862f);beam([u+a*.4,y+11.4,v+2],[u+a,y+7.6,v+11.4],.08,.08,steel);beam([u+a*.4,y+11.4,v+2],[u+a,y+7.6,v-4.6],.08,.08,steel)}
   beam([u-1.4,y+3.9,v+1.6],[u+1.4,y+3.9,v+1.6],.3,.36,0xb8862f);beam([u-.9,y+6.8,v+4+i%3*2.4],[u+.9,y+6.8,v+4+i%3*2.4],1.1,.7,pale)
 }
 for(let i=0;i<4;i++){const v=bv+hd-8-i*11;beam([bu+hw+.5,-3.6,v],[bu+hw-24+i%2*6,-3.6,v],1.5,.34,0x9a958a);for(let k=0;k<7;k++)for(const s of [-1,1])beam([bu+hw-2-k*3.2,bed,v+s*.6],[bu+hw-2-k*3.2,-3.4,v+s*.6],.18,.18,0x6b655a)}
 return mesh(parent)
}
// Trees stand on their own cards, from the picture the woods use.
function avenue(parent,trees){
 const card=[[-1,0],[1,0],[1,1],[-1,1]],pos=[],uv=[],side=[],nor=[],index=[]
 for(let k=0;k<3;k++){for(const [x,y] of card){pos.push(x,y,0);uv.push(x*.5+.5,y);nor.push(0,1,0);side.push(k)}index.push(...[0,1,2,0,2,3].map(i=>i+k*4))}
 const g=new T.InstancedBufferGeometry(),n=trees.length,where=new Float32Array(n*4),own=new Float32Array(n*2);g.setIndex(index);for(const [k,v,w] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['side',side,1]])g.setAttribute(k,new T.Float32BufferAttribute(v,w))
 trees.forEach(([u,v,s,r],i)=>{const [x,z]=toWorld(u,v);where.set([x,level(u)-.05,z,s],i*4);own.set([r,r<.06?2:s>1.1&&r>.7?3:floor(r*16)%2],i*2)})
 g.setAttribute('where',new T.InstancedBufferAttribute(where,4));g.setAttribute('sort',new T.InstancedBufferAttribute(own,2));g.instanceCount=n
 const leaves=photo('assets/woods.webp',{color:true,cut:true,anisotropy:4})
 const m=new T.MeshStandardMaterial({roughness:.9,metalness:0,side:T.DoubleSide,alphaToCoverage:true});m.customProgramCacheKey=()=>'city-trees'
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared,{leaves:{value:leaves}})
   s.vertexShader='uniform sampler2D soot;attribute vec4 where;attribute vec2 sort;attribute float side;varying vec2 vLeaf;varying float vTone;varying vec3 vLand;\n'+townOf+s.vertexShader
    .replace('#include <begin_vertex>',`float turn0=sort.x*6.28+side*1.5708,form=sort.y;vec2 way=vec2(cos(turn0),sin(turn0));vec2 grown=(form>2.5?vec2(.36,.95)*1.5:form>1.5?vec2(.66,1.27):form>.5?vec2(.8,1.36):vec2(1.,1.3))*where.w;
      vec4 marks=texture2D(soot,cityAt(where.xz));float gone=max(marks.r,marks.b);grown*=1.-smoothstep(.45,.7,gone);
      vec3 transformed=side<1.5?vec3(way.x*position.x*grown.x,position.y*grown.y,way.y*position.x*grown.x):vec3(position.x*grown.x*way.x-(position.y*2.-1.)*grown.x*way.y,grown.y*(form>2.5?.25:.7),position.x*grown.x*way.y+(position.y*2.-1.)*grown.x*way.x);
      transformed+=where.xyz;vLand=transformed;vLeaf=vec2((form+uv.x)*.25,side<1.5?.5+uv.y*.5:uv.y*.5);vTone=(.7+.5*fract(sort.x*7.))*(1.-.8*smoothstep(.1,.45,gone));`)
    .replace('#include <beginnormal_vertex>','float spin0=sort.x*6.28+side*1.5708;vec3 objectNormal=normalize(side<1.5?vec3(cos(spin0)*position.x*.55,.7+.5*position.y,sin(spin0)*position.x*.55):vec3(position.x*.4,1.,(position.y*2.-1.)*.4));')
   s.fragmentShader='uniform sampler2D leaves;varying vec2 vLeaf;varying float vTone;varying vec3 vLand;vec2 day=vec2(1.);\n'+lightOf+s.fragmentShader
    .replace('#include <map_fragment>',`vec4 leaf=texture2D(leaves,vLeaf);vec2 px=fwidth(vLeaf)*vec2(1024.,512.);float mip=clamp(log2(max(px.x,px.y)),0.,6.);leaf.a*=1.+mip*.32;day=daylight(vLand+vec3(0.,.6,0.));
      diffuseColor.rgb=mix(leaf.rgb*vTone*(vLeaf.x<.75?vec3(.68,.72,.53):vec3(.9)),cover.rgb*.8,cover.w*.6);diffuseColor.a=clamp((leaf.a-.45)/max(fwidth(leaf.a),.08)+.5,0.,1.);`)
    .replace('#include <alphatest_fragment>','if(diffuseColor.a<.06)discard;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.25;material.specularF90=.15;').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=UNROLLED_LOOP_INDEX==0?day.x:.16;'))
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=1.15*mix(.6,1.,day.y);')
    .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
 }
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.userData.keep=true;parent.add(o);return {mesh:o,thin(share){g.instanceCount=ceil(n*share)}}
}

// In steps, like everything of its size.
export function* downtown(parent){
 const root=group(parent),{lots,trees}=plan(),near=walls(),hurt=broken(),pierced=carved(),shapesDrawn=[];yield;for(const d of drafts){shapesDrawn.push(drawn(d));yield}
 // The state of every building in one small picture: how high its top now stands.
 const heights=new Float32Array(64*32*4),states={value:new T.DataTexture(heights,64,32,T.RGBAFormat,T.FloatType)};for(const o of lots)heights.set([o.y+o.h,0,0,1],o.id*4);states.value.needsUpdate=true
 const ash=new Uint8Array(marks.w*marks.h*4),soot=new T.DataTexture(ash,marks.w,marks.h,T.RGBAFormat,T.UnsignedByteType);soot.minFilter=soot.magFilter=T.LinearFilter;soot.needsUpdate=true;shared.soot.value=soot
 const sets=[];for(const i of shapesOf.keys()){
   yield;const mine=lots.filter(o=>o.form===i),g=solid(shapesDrawn[i]),room=max(1,mine.length),harm={look:4,harm:4,woundA:4,woundB:4,woundC:4}
   const set={sound:crowd(root,g,near,room,{look:4}),broken:crowd(root,g,hurt,room,harm),loose:crowd(root,g,hurt,min(30,room),harm),carved:crowd(root,g,pierced,min(24,room),harm)};for(const o of mine)set.sound.put(o.id,matrixOf(o),{look:lookOf(o)});sets.push(set)
 }
 yield;const ground=streets(root);yield;const steel=structures(root);yield;const plants=rooftops(root,states,shapesDrawn);yield;const green=avenue(root,trees);yield;const moving=traffic(root);yield;const street=lamps(root);yield
 // Near things first, so that what they hide is not worked out twice.
 const leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));leaf.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));leaf.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));leaf.setIndex([0,1,2,0,2,3])
 const open=crowd(root,leaf,sliced(),64,{look:4,harm:4,woundA:4,woundB:4,woundC:4});open.mesh.renderOrder=-2.3          // the cut faces of blocks that have lost a side
 for(const s of sets)for(const k of ['sound','broken','loose','carved'])s[k].mesh.renderOrder=-2.3;steel.renderOrder=-2.25;ground.renderOrder=-2.2
 const materials=[near,hurt,pierced,open.mesh.material,ground.material,steel.material,...plants.materials,green.mesh.material];for(const m of materials){bend(m);m.transparent=m.forceSinglePass=true}
 materials.push(...moving.materials);const share=materials.map(m=>m.opacity),sheer=new Set([green.mesh.material,moving.craft.wake.material,...plants.materials.slice(1)])
 let shot=null,stale=true,taken=-9
 // `fine` is what is too small to show in a reflection.
 return {root,sets,ground,green,heights,ash,soot,moving,fine:[moving.root,green.mesh,...plants.meshes,steel,...street.meshes],
   // Once it is all there nothing is mixed with what lies behind it any more, and the graphics chip of a phone
   // or tablet can leave out every wall that another one hides. Leaves, wakes and shadows stay sheer.
   fade(value){root.visible=value>.002;materials.forEach((m,i)=>{m.opacity=value*share[i];m.blending=value>.998&&!sheer.has(m)?T.NoBlending:T.NormalBlending})},
   // What a building looks like now: `harm` null means sound.
   show(o,harm){const s=sets[o.form],m=matrixOf(o),cut=harm?.woundC[3]===-1;if(cut)open.put(o.id,m,{look:lookOf(o),...harm});else open.drop(o.id);
     // Those with a cut in them are drawn with depth, as long as there is room for more of that kind.
     const slotted=harm&&[harm.woundA,harm.woundB,harm.woundC].some(w=>w[3]>50)&&(s.carved.where.has(o.id)||s.carved.mesh.count<s.carved.room),to=!harm?'sound':slotted?'carved':'broken'
     for(const k of ['sound','broken','carved'])if(k!==to)s[k].drop(o.id);s[to].put(o.id,m,{look:lookOf(o),...harm});heights[o.id*4]=o.y+(cut?0:standing(o));states.value.needsUpdate=true;stale=true},
   stale(){stale=true},
   // The same plan stands on every world; what differs is who, if anyone, still lives in it.
   settle({life=0,bare=false}={}){flow.value=life;shared.power.value=life?1:0;green.mesh.visible=!bare;for(const o of lots)this.show(o,null)},
   // Once a frame: where the eye is in the land, and new pictures from above if something has changed.
   see(camera,land,renderer,size){
     if(!root.visible)return;const light=size<1000;shared.finery.value=light?.4:1;land.updateWorldMatrix(true,false);moving.update(shared.clock.value,camera,land,light);green.thin(light?.5:1);land.worldToLocal(shared.eyeLand.value.setFromMatrixPosition(camera.matrixWorld));street.update(shared.eyeLand.value.y,shared.dusk.value,light)
     if(shot&&shot.size!==size){shot.tall.dispose();shot.out.dispose();shot=null;stale=true}if(!shot){shot=picture(renderer,sets.flatMap(s=>[{mesh:s.sound.mesh},{mesh:s.broken.mesh,broken:true},{mesh:s.carved.mesh,broken:true}]),green.mesh.geometry,size);shot.size=size}const now=shared.clock.value;if(stale&&!(now-taken<.4&&now>=taken)){stale=false;taken=now;shot.take()}}}
}
