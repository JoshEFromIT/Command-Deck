// Concord as built: the glass, the great hoops, the gate, the docks and everything that moves.
// The plan is in concord.js and the surfaces are in facade.js; this file only makes shapes.
// It is loaded the first time a voyage comes near the station.
import {T,V,PI,tau,rng,lit} from './art.js'
import {R,hoop,gate,core,discs,hoops,pier,berth,frameOf,add,unit,built,sunward} from './concord.js'
import {hall} from './districts.js'
import {city,civic,canopy,curtain,tube,lamps} from './facade.js'
import {skyline} from './skyline.js'
import {hardpoints} from './hullform.js'
const {sin,cos,abs,max,min,floor,hypot,sqrt}=Math
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}

// ---- Shape builders. Each returns geometry whose uv is in the station's own units.
function geometry(pos,nor,uv,idx){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
// A strip swept through an arc about `axis`: `at(t)` gives [radius, offset along the axis, normal radius, normal axis, v].
function sweep({axis,a,b},from,to,at,rows,n,scale){
 const pos=[],nor=[],uv=[],idx=[],m=rows.length
 for(let i=0;i<=n;i++){const f=from+(to-from)*i/n,out=add(a.map(v=>v*cos(f)),b,sin(f));for(const t of rows){const [r,h,nr,nh,v]=at(t);pos.push(...add(out.map(k=>k*r),axis,h));nor.push(...add(out.map(k=>k*nr),axis,nh));uv.push(f*scale,v)}}
 for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const k=i*m+j;idx.push(k,k+1,k+m,k+1,k+m+1,k+m)}
 // Turn the winding if it disagrees with the normal, so that culling keeps the right side.
 const g=geometry(pos,nor,uv,idx),A=V(...pos.slice(0,3)),B=V(...pos.slice(3,6)),C=V(...pos.slice(m*3,m*3+3)),N=V(...nor.slice(0,3));if(B.sub(A).cross(C.sub(A)).dot(N)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx)}
 return g
}
// A profile turned about an axis; every straight piece is flat-shaded along the profile.
const about=(axis,at=[0,0,0])=>{const {right,up,fwd}=frameOf(axis);return {axis:up,a:fwd,b:right,at}}
function turned(frame,profile,n=96,around){
 const parts=profile.slice(1).map((q,i)=>{const p=profile[i],l=hypot(q[0]-p[0],q[1]-p[1]),nr=(q[1]-p[1])/l,nh=-(q[0]-p[0])/l,v0=profile.slice(1,i+1).reduce((s,b,k)=>s+hypot(b[0]-profile[k][0],b[1]-profile[k][1]),0)
  return sweep(frame,0,tau,t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,nr,nh,v0+l*t],[0,1],n,around||max(p[0],q[0]))})
 return merge(parts,frame.at)
}
function merge(list,at=[0,0,0]){
 const pos=[],nor=[],uv=[],idx=[];for(const g of list){const k=pos.length/3,p=g.attributes.position.array;if(!Number.isFinite(p[0]+p[p.length-1]))console.warn("bad part",g.attributes.position.count);for(let i=0;i<p.length;i+=3)pos.push(p[i]+at[0],p[i+1]+at[1],p[i+2]+at[2]);nor.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);if(g.index)idx.push(...Array.from(g.index.array,i=>i+k));else for(let i=0;i<p.length/3;i++)idx.push(i+k)}
 return geometry(pos,nor,uv,idx)
}
// A box between two points, with uv in units on every face.
function beam(a,b,w,h,up=[0,1,0]){
 const d=V(...b).sub(V(...a)),l=d.length(),z=d.clone().normalize(),x=V(...up).cross(z);if(x.lengthSq()<1e-4)x.set(1,0,0).cross(z);x.normalize();const y=z.clone().cross(x),pos=[],nor=[],uv=[],idx=[],o=V(...a)
 for(const [n,u,s,t] of [[x,y,w/2,h],[x.clone().negate(),y,w/2,h],[y,x,h/2,w],[y.clone().negate(),x,h/2,w]]){const k=pos.length/3;for(const [i,j] of [[0,-.5],[1,-.5],[1,.5],[0,.5]]){const p=o.clone().addScaledVector(z,l*i).addScaledVector(n,s).addScaledVector(u,t*j);pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(l*i,t*(j+.5))}const flip=z.clone().cross(u).dot(n)>0;idx.push(...flip?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2])}
 for(const s of [0,1]){const k=pos.length/3,n=z.clone().multiplyScalar(s*2-1);for(const [i,j] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const p=o.clone().addScaledVector(z,l*s).addScaledVector(x,w*i).addScaledVector(y,h*j);pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(w*i,h*(j+.5))}idx.push(...s?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2])}
 return geometry(pos,nor,uv,idx)
}

// ---- Materials. Pale metal carries the station; darker plate marks what works for a living.
const pale=(o,c=0xcfd6dd,m=.32,r=.42)=>civic(new T.MeshStandardMaterial({color:c,metalness:m,roughness:r}),'works',o)
const kits=()=>({
 pearl:pale({panel:4}),arch:pale({panel:6,line:[2.5,.22]},0xd6dce2),
 side:pale({panel:2.4,rows:[1.15,.7,.52,.85,9.3,.3],line:[5,.14]}),
 // What there is many of has its own: a surface serves either single things or crowds.
 train:pale({panel:2.4,rows:[1.15,.7,.52,.85,9.3,.3],line:[5,.14]}),skiff:pale({panel:4}),
 hull:pale({panel:5,rows:[1.6,3,.7,1.2,1e6,.45]}),gatehouse:pale({panel:4,rows:[1.5,30,.7,1.1,90,.35],line:[24,.3]},0xc8d0d8),
 heart:pale({panel:5,rows:[1.7,8,.8,1.2,166,.32],line:[88,.4]},0xc2ccd6),
 dock:pale({panel:2.2,rows:[1.25,1.2,.55,1,4.2,.4],line:[.5,.1,[1,.72,.36]]},0xaab4be,.45,.45),
 frame:pale({panel:1.6},0x5b6875,.6,.4),dark:pale({panel:1.8},0x2a333d,.5,.5),
 bore:pale({panel:3.2,line:[2,.12]},0x8794a1,.5,.42),
 avenue:civic(new T.MeshStandardMaterial({color:0xffffff}),'avenue'),amber:lit(0xffb35c),blue:lit(0x7cc9ff,{side:T.DoubleSide}),white:lit(0xeaf5ff),red:lit(0xff4a3a),
 leaf:civic(new T.MeshStandardMaterial({color:0xffffff,roughness:1}),'street')
})
const hallGlass=new T.MeshStandardMaterial({color:0x2c4762,metalness:.35,roughness:.14,emissive:0xb9d8f5,emissiveIntensity:.42})
// The ships that share the harbour: a liner with a ring of cabins, and a bulk carrier.
function liner(k){
 const f=about([0,0,1]),body=turned(f,[[.01,-30],[1.6,-28],[3.4,-22],[4.2,-12],[4.2,12],[3.4,18],[2.6,20],[2.6,24],[.01,24]],40)
 const ringPart=turned(f,[[9.4,-3],[11,-3],[11,3],[9.4,3],[9.4,-3]],72),fins=[0,1,2,3].map(i=>{const a=i*PI/2;return beam([cos(a)*3.8,sin(a)*3.8,0],[cos(a)*9.8,sin(a)*9.8,0],1.2,2.4,[0,0,1])}),pods=[-1,1].map(s=>merge([turned(about([0,0,1],[s*7.4,3.4,16]),[[.01,-9],[1.1,-8],[1.4,-4],[1.4,8],[.9,9.4],[.01,9.4]],24),beam([s*3,1.6,18],[s*6.6,3,18],.7,3.4,[0,1,0])]))
 return [[merge([body,ringPart]),k.side],[merge([...fins,...pods]),k.pearl]]
}
function carrier(k,seed){
 const r=rng(seed),load=[];for(let i=0;i<9;i++)for(const [x,y] of [[-3,1.7],[0,1.7],[3,1.7],[-3,-1.7],[0,-1.7],[3,-1.7]])if(r()>.12)load.push(beam([x,y,-17+i*4],[x,y,-17+i*4+3.6],2.8,3,[0,1,0]))
 return [[merge(load.filter((_,i)=>i%3)),k.frame],[merge([...load.filter((_,i)=>i%3===0)]),k.dark],[merge([beam([0,0,-22],[0,0,26],2.2,1,[0,1,0]),beam([0,2.6,20],[0,2.6,27],8,6.4),beam([0,.4,-27],[0,.4,-20],6.4,4.4)]),k.dock]]
}

// Built in steps and apart from the scene. Whoever asked for it puts it there when it is finished.
export function* metropolis({lite=false}={}){
 const root=new T.Group(),k=kits(),lampList=[],r=rng(77);root.visible=false
 // Fixed parts are gathered by material and drawn as one; `put` is for things that move or turn.
 // The pier at the berth is kept apart: from the arrivals hall inside it, it is not drawn.
 const heap=new Map(),pierHeap=new Map(),quay=new T.Group();root.add(quay);let bin=heap
 const fix=(g,m)=>{bin.has(m)?bin.get(m).push(g):bin.set(m,[g])}
 const put=(g,m,parent=root)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.userData.keep=true;parent.add(o);return o}
 const lamp=(p,c,size=.5,phase=0,rate=0)=>lampList.push([...p,c,size,phase,rate])

 // The three hoops: a street inside, a street outside, and a lit edge on either hand.
 const inner=hoop.r-hoop.thick,outer=hoop.r+hoop.thick,across=[-1,-.5,0,.5,1].map(t=>t*hoop.half)
 for(const [i,q] of hoops.entries()){
   yield;const cut=68/hoop.r,arcs=i<2?[[cut,PI-cut],[PI+cut,tau-cut]]:[[0,tau]]
   for(const [f0,f1] of arcs){const n=Math.round((f1-f0)/tau*220)
     fix(merge([sweep(q,f0,f1,t=>[inner,t,-1,0,t],across,n,hoop.r),sweep(q,f0,f1,t=>[outer,t,1,0,t],across,n,hoop.r)]),k.avenue)
     fix(merge([-1,1].map(s=>sweep(q,f0,f1,t=>[inner+t,s*hoop.half,0,s,t],[0,2*hoop.thick],n,hoop.r))),k.side)
     for(let j=0;j<=n;j++){const f=f0+(f1-f0)*j/n,o=add(q.a.map(v=>v*cos(f)),q.b,sin(f));for(const s of [-1,1])lamp(add(o.map(v=>v*(inner-.6)),q.axis,s*hoop.half),j%6?0xffd9a0:0x7fd0ff,j%6?.34:.7)}
   }
 }
 yield
 // Where two hoops cross: a drum, a square under a dome, and a mast.
 const hub=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]
 for(const d of hub){
   const f=about(d);fix(turned(f,[[44,438],[47,440],[47,466],[40,474],[16,480],[.01,480]],80),k.side);put(new T.CircleGeometry(44.2,72),plazaOf(44,0)).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...d).negate())).position.set(...d.map(v=>v*440))
   fix(turned(f,[[4.4,440],[3.4,400],[1.7,372],[.4,330],[.01,330]],20),k.side);lamp(d.map(v=>v*328),0xff5a48,1.6,r(),2)
   const bowl=put(new T.SphereGeometry(33,48,20,0,tau,0,PI/2),domeM);bowl.quaternion.setFromUnitVectors(V(0,1,0),V(...d).negate());bowl.position.set(...d.map(v=>v*440))
   for(let i=0;i<40;i++){const a=i/40*tau,o=add(add(d.map(v=>v*438.5),f.a,cos(a)*45.6),f.b,sin(a)*45.6);lamp(o,i%5?0xffe0b0:0x7fd0ff,.5)}
 }

 // The gate and its twin on the far side: a throat of lit ribs that a city's ships pass through.
 for(const s of [1,-1]){
   yield;const f=about([0,0,s]);fix(turned(f,[[44,gate.back],[62,446],[70,472],[70,540],[62,553],[44,556],[gate.bore,552]],120),k.gatehouse)
   fix(turned(f,[[gate.bore,552],[gate.bore,gate.back+2],[44,gate.back]],96),k.bore)
   for(let i=0;i<14;i++){const z=442+i*8;fix(turned(f,[[gate.bore,z+1],[gate.bore-1.7,z+.6],[gate.bore-1.7,z-.6],[gate.bore,z-1]],96),i%2?k.pearl:k.dark);for(let j=0;j<24;j++){const a=(j+.5)/24*tau;lamp([cos(a)*(gate.bore-1.9),sin(a)*(gate.bore-1.9),s*z],i%2?0x8fd4ff:0xeef6ff,i%2?.5:.8,i/14,s>0?1.6:0)}}
   for(let j=0;j<8;j++){const a=(j+.5)/8*tau,c=cos(a),v=sin(a);fix(beam([c*66,v*66,s*536],[c*88,v*88,s*560],7,5,[c,v,0]),k.pearl);fix(beam([c*88,v*88,s*560],[c*83,v*83,s*600],4.4,3.4,[c,v,0]),k.dock);lamp([c*83,v*83,s*601],j%2?0xff5a48:0x62ffd2,2.6,j/8,1.4)}
   fix(turned(f,[[41,556.2],[43,556.6]],120),k.blue)
 }
 // Buoys mark the lane from the outer mark to the gate.
 for(let i=0;i<14;i++)for(const s of [-1,1])for(const h of [-1,1]){const z=600+i*42;lamp([s*30,h*17,z],s<0?0xff6a55:0x5effc8,1.5,i/14,2.4);lamp([s*30,h*17,z],0xffffff,.35)}

 // Eight ribs hold the glass, and a ring of yards stands off its equator.
 for(let i=0;i<8;i++){if(i%2===0)yield;const a=(i+.5)/8*tau,q={axis:[-sin(a),cos(a),0],a:[0,0,1],b:[cos(a),sin(a),0]},span=[.135,PI-.135],n=90,wide=t=>t*3.4,deep=5
   fix(merge([sweep(q,...span,t=>[R+1+deep,wide(t),1,0,2.5+wide(t)],[-1,1],n,R),...[-1,1].map(s=>sweep(q,...span,t=>[R+1+t,s*3.4,0,s,t],[0,deep],n,R)),sweep(q,...span,t=>[R+1,wide(t),-1,0,2.5+wide(t)],[-1,1],n,R)]),k.arch)
   for(let j=0;j<44;j++){const f=.16+(PI-.32)*j/43,o=add(q.a.map(v=>v*cos(f)*(R+7)),q.b,sin(f)*(R+7));lamp(o,j%4?0xbfe2ff:0xffffff,j%4?.5:1.1,f/PI,j%4?0:.9)}
   const c=cos(a),v=sin(a);fix(beam([c*(R+5),v*(R+5),0],[c*626,v*626,0],6,9,[0,0,1]),k.dock);fix(turned(about([c,v,0],[0,0,0]),[[.01,644],[7,644],[9,650],[9,664],[5,672],[.01,672]],28),k.side);lamp([c*674,v*674,0],0xff5a48,2.6,i/8,1.8)}
 fix(turned(about([0,0,1]),[[622,-9],[640,-9],[644,-5],[644,5],[640,9],[622,9],[618,5],[618,-5],[622,-9]],220),k.hull)
 for(let i=0;i<240;i++){const a=i/240*tau;lamp([cos(a)*645,sin(a)*645,i%2?7:-7],i%8?0xffe2b4:0x7fd0ff,i%8?.6:1.3)}

 // The heart, and the docks that open from it.
 yield
 const ball=new T.SphereGeometry(core.r,96,64),bu=ball.attributes.uv;for(let i=0;i<bu.count;i++)bu.setXY(i,bu.getX(i)*tau*core.r,(1-bu.getY(i))*PI*core.r);fix(ball,k.heart)
 const mouth=about([0,0,1]);fix(turned(mouth,[[52,20],[57.5,24],[57.5,34],[48,42],[34,48],[30,52],[30,46],[.01,46]],96),k.dock);fix(turned(mouth,[[30.2,49.4],[30.2,51]],96),k.blue)
 for(let i=0;i<48;i++){const a=i/48*tau;lamp([cos(a)*58,sin(a)*58,29],i%4?0xffd9a0:0x7fd0ff,.5)}
 const docks=[{x:pier.x,y:pier.y,to:pier.to,tall:pier.tall},{x:-62,y:22,to:226},{x:62,y:20,to:238}]
 docks.forEach((d,j)=>{
   bin=j?heap:pierHeap;const h=pier.half,t=5,z0=j?-4:pier.from,at=(x,y,z)=>[d.x+x,d.y+y,z]
   fix(beam(at(0,0,z0),at(0,0,d.to),h*2,t),k.dock);fix(beam(at(0,t/2+.5,z0+.3),at(0,t/2+.5,d.to-7),h*1.35,1.1),k.pearl);fix(beam(at(0,-t/2-1,z0+6),at(0,-t/2-1,d.to-16),h,2),k.frame)
   fix(merge([beam(at(0,t/2+1,d.to-24),at(0,t/2+1,d.to-10),7,5),beam(at(0,t/2+3.6,d.to-21),at(0,t/2+3.6,d.to-12),10,1.8)]),k.side)
   if(j)fix(merge([beam([Math.sign(d.x)*40,d.y,6],at(0,0,6),12,9,[0,0,1]),beam([Math.sign(d.x)*30,d.y-6,44],at(0,-2,64),4,4)]),k.dock)
   for(let z=z0+12;z<d.to-4;z+=9){for(const s of [-1,1]){fix(beam(at(s*(h+.4),-t/2-1.2,z),at(s*(h+.4),t/2+1,z),1.1,.8,[0,0,1]),k.frame);lamp(at(s*(h+1),t/2+1.3,z),z%2?0xfff0cf:0xffd9a0,.55);lamp(at(s*(h+1),-t/2-1.4,z),0x7fd0ff,.35)}}
   lamp(at(0,t/2+6,d.to-17),0xff5a48,1.6,j/3,2)
 })
 bin=pierHeap;yield
 // The berth: two arms that close on the hull, floodlights and the boarding bridge.
 const [dx,dy,dz]=hardpoints.dock,face=pier.x-pier.half,port=berth[0]+dx,arms=[-14.5,8.5].map(z=>{const g=new T.Group();quay.add(g);g.position.set(face,berth[1],berth[2]+z);put(merge([beam([0,3.6,0],[-7,5.8,0],1.5,1.5,[0,0,1]),beam([-6.6,5.9,0],[-10.4,2.6,0],1.3,1.3,[0,0,1])]),k.pearl,g);put(beam([-10.7,2.9,-1.5],[-10.7,2.9,1.5],1.2,1),k.dark,g);put(beam([-.4,3.6,-1.5],[-.4,3.6,1.5],2,2.4),k.frame,g);put(beam([-10.7,2.36,-1.3],[-10.7,2.36,1.3],.7,.1),k.amber,g);return g})
 const bridge=new T.Group();quay.add(bridge);bridge.position.set(face,berth[1]+dy,berth[2]+dz);put(beam([0,0,0],[-.97,0,0],2.1,2.1,[0,1,0]),k.dock,bridge);put(beam([-.94,0,0],[-1,0,0],2.5,2.5,[0,1,0]),k.dark,bridge);fix(turned(about([-1,0,0],[face,berth[1]+dy,berth[2]+dz]),[[1.9,-1],[1.9,.6],[1.5,.6],[1.5,-1]],36),k.pearl)
 yield
 // The harbour concourse on the pier: a glazed vault, lit from within. It stands on its own
 // because from inside it only the city beyond is drawn.
 const house=new T.Group(),houseHeap=new Map();root.add(house);bin=houseHeap;{
   const [hx,hy,hz]=hall.at,half=3.74,low=1.86,crown=.98,z0=hz-3.86,z1=hz+3.86,on=a=>[hx-half*cos(a),hy+low+crown*sin(a)],bays=8
   fix(beam([hx,hy-.2,z0-.3],[hx,hy-.2,z1+2.1],half*2+.5,.42),k.dock);fix(beam([hx,hy+.5,z1],[hx,hy+.5,z1+1.9],5.2,1.1),k.side)
   const skin=[];for(let i=0;i<14;i++){const [x0,y0]=on(PI*i/14),[x1,y1]=on(PI*(i+1)/14),m=[(x0+x1)/2,(y0+y1)/2];skin.push(beam([...m,z0],[...m,z1],hypot(x1-x0,y1-y0),.05,unit([y0-y1,x1-x0,0])))}
   for(const s of [-1,1])skin.push(beam([hx+s*half,hy+low/2,z0],[hx+s*half,hy+low/2,z1],.05,low))
   for(const z of [z0,z1])for(let i=0;i<8;i++){const x=hx-half+half*2*(i+.5)/8,t=low+crown*sqrt(max(0,1-((x-hx)/half)**2));skin.push(beam([x,hy+t/2,z-.02],[x,hy+t/2,z+.02],half/4*.93,t))}
   fix(merge(skin),hallGlass)
   for(let j=0;j<=bays;j++){const z=z0+(z1-z0)*j/bays,rib=[];for(let i=0;i<16;i++){const [x0,y0]=on(PI*i/16),[x1,y1]=on(PI*(i+1)/16);rib.push(beam([x0,y0,z],[x1,y1,z],.16,.16,[0,0,1]))}for(const s of [-1,1])rib.push(beam([hx+s*half,hy,z],[hx+s*half,hy+low,z],.16,.16,[0,0,1]));fix(merge(rib),k.pearl)}
   for(const s of [-1,1])for(let j=0;j<9;j++)lamp([hx+s*(half+.25),hy+.1,z0+(z1-z0)*j/8],0x9fd4ff,.4)
 }
 bin=heap
 for(const z of [-22,-14.5,-6,2,8.5,16])for(const y of [3.4,-3.6]){lamp([face-.5,berth[1]+y,berth[2]+z],0xffffff,1.2)}
 // Other people's ships.
 yield
 const fleet=[[liner(k),[-81,22,150],0],[carrier(k,3),[40.5,20,170],0],[liner(k),[83,20,120],PI],[carrier(k,9),[-81,22,70],PI],[carrier(k,5),[20.6,-14,196],PI],[liner(k),[0,628,60],PI/2],[carrier(k,7),[-628,60,40],PI/2]]
 for(const [parts,at,yaw] of fleet){const g=new T.Group();g.position.set(...at);g.rotation.y=yaw;root.add(g);for(const [geo,m] of parts)put(geo,m,g);lamp(add(at,[0,6,0]),0xff5a48,1,r(),1.6);lamp(add(at,[0,-4,0]),0x62ffd2,.8,r(),1.6)}

 // Districts hung in the open: a floor, a rim with windows, and a keel of works beneath.
 yield;discs.forEach((d,i)=>{
   const f=about(d.up,d.at),{right,up,fwd}=frameOf(d.up),g=new T.Mesh(new T.CircleGeometry(d.r,96),plazaOf(d.r,d.kind==='park'?1:0));g.frustumCulled=false
   const m=new T.Matrix4().makeBasis(V(...right),V(...fwd).negate(),V(...up)).setPosition(...add(d.at,up,1.2));g.applyMatrix4(m);const uv=g.geometry.attributes.uv,p=g.geometry.attributes.position;for(let j=0;j<uv.count;j++)uv.setXY(j,p.getX(j),-p.getY(j));root.add(g)
   fix(turned(f,[[d.r*.1,-d.r*.42],[d.r*.24,-d.r*.36],[d.r*.55,-d.r*.2],[d.r*.92,-7],[d.r,-5],[d.r,1.6],[d.r-1.4,1.9],[d.r-1.6,1.2]].map(([a,b])=>[a,b]),96),k.side);fix(turned(f,[[.01,-d.r*.52],[d.r*.07,-d.r*.5],[d.r*.1,-d.r*.42]],24),k.frame)
   for(let j=0;j<60;j++){const a=j/60*tau;lamp(add(add(add(d.at,right,cos(a)*(d.r-.8)),fwd,sin(a)*(d.r-.8)),up,2.4),j%6?0xffdcae:0x7fd0ff,j%6?.42:.9)}
   lamp(add(d.at,up,-d.r*.54),0xff5a48,1.8,i/6,1.7)
   if(d.kind==='park'){const cover=put(new T.SphereGeometry(d.r*.97,64,24,0,tau,0,PI/2.4),domeM);cover.quaternion.setFromUnitVectors(V(0,1,0),V(...up));cover.position.set(...add(d.at,up,-d.r*.24))}
 })
 function plazaOf(radius,park){return civic(new T.MeshStandardMaterial({color:0xffffff}),'plaza',{disc:[radius,park]})}

 // Transit: clear tubes from the heart to every district and on to the hoops, with trains in them.
 const lines=[],glassTube=tube()
 const run=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)));c.arcLengthDivisions=120;const l=c.getLength(),g=new T.TubeGeometry(c,Math.ceil(l/7),1.5,10);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*l);fix(g,glassTube);fix(new T.TubeGeometry(c,Math.ceil(l/9),.2,5),k.frame);const n=Math.ceil(l/3),at=c.getSpacedPoints(n);lines.push({l,n,at,way:at.map((_,i)=>c.getTangentAt(i/n))})}
 for(const d of discs){
   yield;const {right,up,fwd}=frameOf(d.up),u=unit(d.at),near=hoops.map(q=>{const h=d.at[0]*q.axis[0]+d.at[1]*q.axis[1]+d.at[2]*q.axis[2],flat=unit(add(d.at,q.axis,-h));return flat.map(v=>v*(inner-1))}).sort((a,b)=>hypot(...add(a,d.at,-1))-hypot(...add(b,d.at,-1)))
   run([u.map(v=>v*core.r*.98),add(u.map(v=>v*core.r*1.7),up,8),add(add(d.at,u,-d.r*.9),up,-d.r*.18),add(d.at,up,-d.r*.26)])
   for(const [j,q] of near.slice(0,2).entries())run([add(d.at,up,-d.r*.26),add(add(d.at,unit(add(q,d.at,-1)),d.r*.8),up,-d.r*.3),add(q.map(v=>v*.9),j?right:fwd,22),q])
   for(let j=0;j<3;j++){const a=j/3*tau+.4,foot=add(add(add(d.at,right,cos(a)*d.r*.86),fwd,sin(a)*d.r*.86),up,-6);fix(beam(foot,near[j%2].map((v,i)=>v+(i===j?16:-8)),.9,.9),k.pearl)}
 }
 for(const d of hub)for(const s of [-1,1]){const f=about(d);run([d.map(v=>v*core.r),add(d.map(v=>v*150),f.a,s*30),add(d.map(v=>v*320),f.a,s*38),add(d.map(v=>v*437),f.a,s*26)])}
 yield;const carG=merge([beam([0,0,-3.4],[0,0,3.4],1.5,1.5),beam([0,0,-3.9],[0,0,3.9],1,1.1)]),cars=new T.InstancedMesh(carG,k.train,lines.length*2),noses=new T.InstancedMesh(new T.SphereGeometry(.55,10,8),k.white,lines.length*2);for(const o of [cars,noses]){o.frustumCulled=false;o.userData.keep=true;root.add(o)}

 // Planting: the banks of the canals, and the parks.
 yield
 const seeds=[],count=lite?900:2600;for(let i=0;i<count;i++){
   if(i%5<4){const q=hoops[i%3],f=r()*tau,near=min(...[0,1,2,3,4].map(n=>abs(f-n*PI/2)))*hoop.r;if(near<(i%3<2&&min(f,tau-f,abs(f-PI))*hoop.r<80?80:48))continue;const o=add(q.a.map(v=>v*cos(f)),q.b,sin(f)),t=(r()<.5?-1:1)*(r()<.6?3.2+r()*.9:30.6+r()*1);seeds.push([add(o.map(v=>v*(inner)),q.axis,t),o.map(v=>-v),.9+r()*1.1])}
   else{const d=discs[r()<.6?1:floor(r()*6)],{right,up,fwd}=frameOf(d.up),a=r()*tau,q=sqrt(r())*(d.r-6);if(d.kind==='park'?q<d.r*.5||built(d,q,a):q<12||built(d,q,a)&&r()<.6)continue;seeds.push([add(add(add(d.at,right,cos(a)*q),fwd,sin(a)*q),up,1.2),up,1+r()*1.6])}
 }
 const crown=new T.IcosahedronGeometry(1,1),cp=crown.attributes.position;for(let i=0;i<cp.count;i++){const v=V().fromBufferAttribute(cp,i),n=1+.22*sin(v.x*7+v.y*5)*cos(v.z*6);cp.setXYZ(i,v.x*n,(v.y*n+1.25)*.8,v.z*n)}crown.computeVertexNormals()
 const wood=new T.InstancedMesh(crown,k.leaf,seeds.length),mm=new T.Matrix4(),tint=new T.Color();seeds.forEach(([at,up,size],i)=>{const f=frameOf(up);mm.makeBasis(V(...f.right).multiplyScalar(size*.72),V(...up).multiplyScalar(size),V(...f.fwd).multiplyScalar(size*.72)).setPosition(...at);wood.setMatrixAt(i,mm);wood.setColorAt(i,tint.setHSL(.25+.09*r(),.35+.2*r(),.1+.12*r()))});wood.frustumCulled=false;wood.userData.keep=true;root.add(wood)

 yield;const towers=skyline(root);if(lite)towers.thin(.55)
 for(const [m,list] of heap){yield;put(merge(list),m)}
 for(const [m,list] of pierHeap){yield;put(merge(list),m,quay)}
 for(const [m,list] of houseHeap){yield;put(merge(list),m,house)}
 yield
 // Aircraft and tugs: lights on long loops, each a point that never quite vanishes.
 const flights=Array.from({length:lite?90:240},(_,i)=>{const n=V().randomDirection(),q=frameOf(n.toArray()),rad=90+r()*330,k=i%6===0?640+r()*110:rad;return {...q,rad:k,h:(r()-.5)*(k>500?120:sqrt(max(0,410**2-k*k))),v:(i%2?1:-1)*(5+r()*11)/k*2,a:r()*tau,warm:r()<.5}}),fp=new Float32Array(flights.length*3)
 const lights=lamps(lampList),swarm=lamps(flights.map(f=>[0,0,0,f.warm?0xffe0b0:0xa8dcff,1.1]));root.add(lights,swarm);swarm.geometry.setAttribute('position',new T.BufferAttribute(fp,3))
 const skiffG=merge([beam([0,0,-2.2],[0,0,2.2],1.5,.9),beam([-1.9,-.1,.8],[1.9,-.1,.8],1.6,.24,[0,1,0])]),skiffs=new T.InstancedMesh(skiffG,k.skiff,flights.length);skiffs.frustumCulled=false;skiffs.userData.keep=true;root.add(skiffs)

 // Glass last: it is drawn over everything, far side first.
 const back=put(new T.SphereGeometry(R,96,64),canopy(T.BackSide)),front=put(new T.SphereGeometry(R,96,64),canopy(T.FrontSide));back.renderOrder=-1;front.renderOrder=6
 const field=put(new T.CircleGeometry(gate.bore,72),curtain());field.position.z=gate.z;field.renderOrder=5;const rear=put(new T.CircleGeometry(gate.bore,72),field.material);rear.position.z=-gate.z;rear.renderOrder=5
 let ripple=99,round=0
 const inverse=new T.Matrix4(),eye=V(),at=V(),way=V(),one=V(1,1,1),bow=V(0,0,1),turn=new T.Quaternion()
 // Each skiff keeps to its circle, bow along it. Written straight into the list that is drawn.
 function soar(t){
   const m=skiffs.instanceMatrix.array;for(let i=0;i<flights.length;i++){
     const {right:a,up:b,fwd:c,rad,h,v,a:from}=flights[i],q=from+t*v*.5,x=cos(q),y=sin(q),s=v<0?1:-1,j=i*16,k=i*3
     for(let n=0;n<3;n++){m[j+n]=(a[n]*x+c[n]*y)*s;m[j+4+n]=b[n];m[j+8+n]=(c[n]*x-a[n]*y)*s;m[j+12+n]=fp[k+n]=(a[n]*x+c[n]*y)*rad+b[n]*h}
     m[j+15]=1
   }
   swarm.geometry.attributes.position.needsUpdate=skiffs.instanceMatrix.needsUpdate=true
 }
 function ride(t){
   for(let i=0;i<lines.length;i++)for(let j=0;j<2;j++){
     const {l,n,at:stops,way:ways}=lines[i],go=((t*17/l+j*.5+i*.137)%2+2)%2,u=(smooth(go>1?2-go:go)*.985+.0075)*n,a=floor(u),f=u-a
     at.copy(stops[a]).lerp(stops[a+1],f);way.copy(ways[a]).lerp(ways[a+1],f).normalize();turn.setFromUnitVectors(bow,way)
     cars.setMatrixAt(i*2+j,mm.compose(at,turn,one));noses.setMatrixAt(i*2+j,mm.setPosition(at.addScaledVector(way,go>1?-3.9:3.9)))
   }
   cars.instanceMatrix.needsUpdate=noses.instanceMatrix.needsUpdate=true
 }
 return {root,quay,hall:house,towers,sun:V(...sunward),
  // `d` is the docking computer's state, or null in open space. `scale` is how large the city is drawn.
  update(s,camera,d,{alert=0,tall=720,near=1}={}){
   if(!root.visible)return
   root.updateWorldMatrix(true,false);city.toCity.value.copy(inverse.copy(root.matrixWorld).invert());city.eyeCity.value.copy(eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse));city.clock.value=s.t;city.alarm.value+=(alert-city.alarm.value)*.04
   for(const o of [lights,swarm])o.material.uniforms.tall.value=tall
   // From far off nobody can tell whether her traffic moves with every picture or every sixth.
   if(near>0||round++%6===0){soar(s.t);ride(s.t)}
   // Nor whether she has trees: what is far less than a pixel is not drawn at all.
   const far=near<=0;towers.away(far);for(const o of [wood,skiffs,cars,noses])o.visible=!far
   const hold=d?.clamp||0;arms.forEach((g,i)=>g.rotation.z=(1-smooth(hold))*1.05*(i?1:1));bridge.scale.x=.4+(abs(port-face)-.4)*smooth(d?.bridge||0)
   k.amber.color.set(hold>.98?0x62ffd2:0xffb35c)
   if(d){const near=abs(d.z-gate.z);field.material.uniforms.hull.value=max(0,1-near/30);field.material.uniforms.where.value.set(d.x,d.y);if(near<6&&ripple>4)ripple=0;ripple+=1/60;front.material.uniforms.ripple.value=back.material.uniforms.ripple.value=ripple>8?0:ripple}
  },
  lit(sun,cabin){city.sunOut.value.copy(sun);city.cabin.value=cabin?1:0},
  dispose(){root.removeFromParent()}
 }
}
// Thin domes over the squares and the park.
const domeM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:city,
 vertexShader:'varying vec3 n,e;varying vec2 st;void main(){st=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 n,e;varying vec2 st;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(e))),2.4);vec2 q=st*vec2(24.,7.),px=fwidth(q);vec2 d=min(fract(q),1.-fract(q));float bar=max((1.-smoothstep(.02,.02+px.x,d.x))*clamp(.04/px.x,0.,1.),(1.-smoothstep(.02,.02+px.y,d.y))*clamp(.04/px.y,0.,1.));gl_FragColor=vec4(vec3(.3,.55,.9)*rim*.7+vec3(.6,.72,.85)*bar*.16,rim*.24+bar*.2);
 #include <colorspace_fragment>
 }`})
