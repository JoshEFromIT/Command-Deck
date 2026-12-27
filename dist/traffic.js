// Everything that moves in the city. Nothing is stored or stepped: where a car, a flyer or a boat
// is follows from the time alone, so the graphics card works out thousands of them by itself.
// Cars drive on the right, wait at the lights in a line and set off one after another.
// The same rule tells the processor which lines of cars are in view, and only those are drawn:
// near ones in full, far ones as two boxes.
import {T,group} from './art.js'
import {long,cross,lane,dry,channel,dice,origin,turn,bounds,toWorld,level} from './capital.js'
import {surface,shared,view} from './masonry.js'
import {bend} from './air.js'
import {sea} from './aero.js'
const {min,max,floor,ceil,abs,hypot,sqrt,sin,cos,PI}=Math
export const beat=15                     // seconds for the lights to go round once

// Where the crossings are along each kind of street, for the shader.
function crossings(){
 const n=32,data=new Float32Array(n*2*4);for(let i=0;i<n;i++){const a=cross[min(i,cross.length-1)],b=long[min(i,long.length-1)];data.set([a[0],a[1]/2,0,0],i*4);data.set([b[0],b[1]/2,0,0],(n+i)*4)}
 const map=new T.DataTexture(data,n,2,T.RGBAFormat,T.FloatType);map.needsUpdate=true;return {value:map}
}
// Runs of blocks along a street with firm ground all the way.
export function runs(axis,street){
 const other=axis?long:cross,at=axis?cross[street][0]:long[street][0],ok=[];let from=-1
 const firm=k=>{const a=other[k][0],b=other[k+1][0];for(let i=0;i<=6;i++){const s=a+(b-a)*i/6;if((axis?dry(s,at):dry(at,s))>-2.2)return false}return true}
 for(let k=0;k<=other.length-1;k++){const good=k<other.length-1&&firm(k);if(good&&from<0)from=k;if(!good&&from>=0){if(k-from>1)ok.push([from,k-from]);from=-1}}
 return ok
}
const paint=[0xd9dbdc,0xb4b9bd,0x1b1d20,0x4a4f55,0x24354f,0x6d1f1c,0xe8e8e4,0x7d8288,0x2d3b36,0xc99a22]
const carried='varying vec3 vBody,vLand;flat varying vec4 vCar;varying float vStop;\n'
const drive=`uniform highp sampler2D fleet;uniform sampler2D stops,soot;uniform float flow;attribute float id;vec4 way,slot,hue;vec3 kind;vec2 run;
vec4 told(int k){int i=int(id);return texelFetch(fleet,ivec2((i%64)*4+k,i/64),0);}
float levelAt(float u){return -3.3+6.*smoothstep(-130.,210.,u);}
vec2 stopAt(float k){return texelFetch(stops,ivec2(int(k),int(way.x)),0).xy;}
// The place a car waits in block b: behind the line, with \`slot.y\` cars in front of it.
float waits(float b){vec2 s=way.z>0.?stopAt(b+1.):stopAt(b);return s.x-way.z*(s.y+1.15+slot.y*1.02);}
`
const steer=`
 way=told(0);slot=told(1);hue=told(3);{vec4 q=told(2);run=q.xy;kind=vec3(q.zw,slot.w);}
 float along,grow=1.;vStop=0.;
 if(run.y<.5)along=slot.x;                                  // parked
 else{
  float k=clock/${beat.toFixed(1)}+way.x*.5,go=smoothstep(0.,1.,clamp((fract(k)-.02-slot.y*.022)/.38,0.,1.)),b=run.x+mod(slot.x+way.z*floor(k),run.y),next=b+way.z;
  along=mix(waits(b),waits(next),go);bool out0=next<run.x||next>run.x+run.y-1.;if(out0)grow=1.-smoothstep(.5,.95,go);float was=b-way.z;if(was<run.x||was>run.x+run.y-1.)grow*=smoothstep(0.,.03,fract(k));vStop=1.-step(.01,go)*step(go,.93);
 }
 vec2 t=way.x<.5?vec2(way.w,along):vec2(along,way.w),d=way.x<.5?vec2(0.,way.z):vec2(way.z,0.);float ct=${cos(turn).toFixed(6)},st=${sin(turn).toFixed(6)};
 vec3 here=vec3(${origin.x.toFixed(1)}+t.x*ct-t.y*st,levelAt(t.x)+.02,${origin.z.toFixed(1)}+t.x*st+t.y*ct);vec2 face=vec2(d.x*ct-d.y*st,d.x*st+d.y*ct);
 vec2 m=(t-vec2(${view.u.toFixed(1)},${view.v.toFixed(1)}))/vec2(${view.w.toFixed(1)},${view.d.toFixed(1)});grow*=step(slot.z,flow)*(1.-step(.3,max(texture2D(soot,m).r,texture2D(soot,m).b)));
 vec3 objectNormal=vec3(-normal.x*face.y-normal.z*face.x,normal.y,normal.x*face.x-normal.z*face.y);
`
// A car seen from above and the side: a body, a cabin with raked glass, and wheels.
function car(full){
 const p=[],n=[],index=[],quad=v=>{const a=p.length/3,e=v[1].map((q,i)=>q-v[0][i]),f=v[2].map((q,i)=>q-v[0][i]),m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...m)||1;for(const q of v){p.push(...q);n.push(...m.map(w=>w/l))}index.push(a,a+1,a+2,a,a+2,a+3)}
 // A box whose top may be smaller than its bottom.
 const hull=(x,z0,z1,y0,y1,k=1,a=0,b=0,o=0)=>{const lo=[[o-x,y0,z0],[o+x,y0,z0],[o+x,y0,z1],[o-x,y0,z1]],hi=[[o-x*k,y1,z0+a],[o+x*k,y1,z0+a],[o+x*k,y1,z1-b],[o-x*k,y1,z1-b]];quad([hi[3],hi[2],hi[1],hi[0]]);for(let i=0;i<4;i++){const j=(i+1)%4;quad([lo[j],lo[i],hi[i],hi[j]])}}
 hull(.15,-.375,.375,.045,.15,.97,.015,.01);hull(.135,-.17,.3,.15,.245,.84,.11,.07);if(full)for(const s of [-1,1])for(const z of [-.24,.24])hull(.02,z-.055,z+.055,0,.09,1,0,0,s*.13)
 const g=new T.InstancedBufferGeometry();g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g
}
const carBody=`{day=daylight(vLand+vec3(0.,.1,0.));float seed=vCar.x;vec3 c=vec3(vCar.yzw);vec3 q=vBody;
 if(q.y<.05&&abs(q.x)<.4)c=vec3(.012);
 else if(q.y>.155){float roof=step(.236,q.y);c=mix(vec3(.012,.018,.024),c,roof);rough=mix(.06,.3,roof);metal=mix(.5,.35,roof);}
 else{rough=.28;metal=.35;float front=step(q.z,-.362),back=step(.366,q.z),side0=step(.075,abs(q.x))*step(abs(q.x),.14)*step(.095,q.y)*step(q.y,.135);
  glow+=vec3(1.,.95,.85)*front*side0*1.6*power+vec3(1.,.05,.02)*back*side0*(.5+1.6*vStop)*power;}
 diffuseColor.rgb=c*(.9+.1*n2(vLand.xz*3.));}`
function cars(parent){
 const rand=dice(611),rows=[],lines=[],color=new T.Color()
 const add=(w,s,r,k=0)=>{color.set(k===2?0xc99a22:paint[floor(rand()**1.4*paint.length)]);const kind=k===1?[1.22,1.9,1.9+rand()*.7]:rand()<.2?[1.08,1.4,1.12]:[1,1,1];rows.push([...w,...s,kind[2],...r,kind[0],kind[1],rand(),color.r,color.g,color.b])}
 for(const axis of [0,1])(axis?cross:long).forEach(([at,w],street)=>{
   const half=w/2,lanes=max(1,floor((half-.42)/lane)),other=axis?long:cross
   for(const [from,count] of runs(axis,street)){
     // Crossings along this run, in the frame of the land. A line of cars is always near one of them.
     const nodes=other.map(([c])=>{const [u,v]=axis?[c,at]:[at,c],[x,z]=toWorld(u,v);return [x,level(u),z]})
     for(const dir of [-1,1])for(let l=0;l<lanes;l++)for(let b=0;b<count;b++){
       const n=min(8,floor(rand()**1.3*(lanes>1?9:5.5)));if(!n)continue
       lines.push({axis,dir,from,count,b,nodes,first:rows.length,n,r:36});for(let q=0;q<n;q++)add([axis,street,dir,at+(axis?dir:-dir)*(.33+l*lane)],[b,q,rand()],[from,count],rand()<.05?1:rand()<.07?2:0)}
     // Parked along the kerb, between the crossings.
     for(let b=from;b<from+count;b++)for(const side of [-1,1]){
       const a=other[b][0]+other[b][1]/2+1.6,e=other[b+1][0]-other[b+1][1]/2-1.6,first=rows.length,m=(a+e)/2,[u,v]=axis?[m,at]:[at,m],[x,z]=toWorld(u,v)
       for(let s=a;s<e;s+=1.02)if(rand()<.5)add([axis,street,axis?side:-side,at+side*(half-.2)],[s,0,rand()*.98],[0,0]);if(rows.length>first)lines.push({still:[x,level(u),z],first,n:rows.length-first,r:18})}
   }
 })
 const n=rows.length,high=ceil(n/64),data=new Float32Array(64*high*16);rows.forEach((r,i)=>data.set(r,i*16));const fleet=new T.DataTexture(data,256,high,T.RGBAFormat,T.FloatType);fleet.needsUpdate=true
 const m=bend(surface('cars',{uniforms:{stops:crossings(),fleet:{value:fleet},flow},varyings:carried,tools:drive,normal:steer,
  vertex:`{vec3 v=position*kind*grow;vBody=position;vCar=hue;transformed=here+vec3(-v.x*face.y-v.z*face.x,v.y,v.x*face.x-v.z*face.y);vLand=transformed;}`,body:carBody}));m.transparent=true
 const [near,far]=[[true,2600],[false,7000]].map(([full,room])=>{const g=car(full),id=new T.InstancedBufferAttribute(new Float32Array(room),1),o=new T.Mesh(g,m);id.setUsage(T.DynamicDrawUsage);g.setAttribute('id',id);g.instanceCount=0;o.frustumCulled=false;o.renderOrder=-2.24;o.userData.keep=true;parent.add(o);return {g,id,room}})
 const at=new T.Vector3(),toEye=new T.Matrix4()
 return {material:m,count:n,near,far,
   // Which lines of cars can be seen from here, and how closely.
   choose(camera,land,t,share,fine,reach){
     toEye.multiplyMatrices(camera.matrixWorldInverse,land.matrixWorld);const e=camera.projectionMatrix.elements,kx=1/e[0],ky=1/e[5],lx=hypot(1,kx),ly=hypot(1,ky),out=[near,far],used=[0,0]
     for(const c of lines){
       let p=c.still;if(!p){const k=floor(t/beat+c.axis*.5),b=c.from+(((c.b+c.dir*k)%c.count)+c.count)%c.count;p=c.nodes[c.dir>0?b+1:b]}
       at.set(p[0],p[1],p[2]).applyMatrix4(toEye);const d=-at.z,away=sqrt(at.x*at.x+at.y*at.y+d*d)-c.r
       if(d<-c.r||away>reach||abs(at.x)>d*kx+c.r*lx||abs(at.y)>d*ky+c.r*ly)continue
       const l=away<fine?0:1,o=out[l],m=min(ceil(c.n*share*(away>reach*.6?.6:1)),o.room-used[l]);for(let i=0;i<m;i++)o.id.array[used[l]++]=c.first+i
     }
     out.forEach((o,l)=>{o.g.instanceCount=used[l];o.id.clearUpdateRanges();o.id.addUpdateRange(0,used[l]);o.id.needsUpdate=used[l]>0});return used
   }}
}
export const flow={value:1}

// Flyers keep to the lines of the streets, in layers, and part round the ship.
const soar='uniform vec4 shipAt;uniform float flow;attribute vec4 way,slot,hue;\n'
const glide=`
 float len=${(bounds.south-bounds.north+140).toFixed(1)},s=mod(slot.x+clock*slot.y,len),k=s/len,along=way.z>0.?${(bounds.north-70).toFixed(1)}+s:${(bounds.south+70).toFixed(1)}-s,grow=smoothstep(0.,.05,k)*smoothstep(1.,.95,k)*step(slot.z,flow);
 vec2 t=way.x<.5?vec2(way.w,along):vec2(along,way.w),d=way.x<.5?vec2(0.,way.z):vec2(way.z,0.);float ct=${cos(turn).toFixed(6)},st=${sin(turn).toFixed(6)};
 t+=d.yx*sin(clock*.3+slot.z*40.)*.25;vec3 here=vec3(${origin.x.toFixed(1)}+t.x*ct-t.y*st,way.y+.2*sin(clock*.7+slot.z*50.),${origin.z.toFixed(1)}+t.x*st+t.y*ct);vec2 face=vec2(d.x*ct-d.y*st,d.x*st+d.y*ct);
 {vec3 o=here-shipAt.xyz;float near=1.-smoothstep(14.,34.,length(o.xz)),lies=1.-smoothstep(6.,22.,abs(o.y));here.y+=near*lies*(o.y<0.?-1.:1.)*14.;here.xz+=normalize(o.xz+.01)*near*lies*9.;}
 vStop=0.;vec3 objectNormal=vec3(-normal.x*face.y-normal.z*face.x,normal.y,normal.x*face.x-normal.z*face.y);
`
function flyers(parent){
 const rand=dice(1213),way=[],slot=[],hue=[],color=new T.Color(),n=520
 for(let i=0;i<n;i++){
   const axis=rand()<.55?0:1,list=axis?cross:long,wide=list.filter(l=>l[1]>3),[at,w]=rand()<.7?wide[floor(rand()*wide.length)]:list[floor(rand()*list.length)],dir=rand()<.5?-1:1,tier=floor(rand()**1.5*4)
   way.push(axis,9+tier*7.5+(axis?3.4:0)+rand()*.8,dir,at+(axis?dir:-dir)*(.7+rand()*.9));slot.push(rand()*900,3.6+tier*1.1+rand()*.4,rand(),0);color.set(paint[floor(rand()*6)]);hue.push(rand(),color.r,color.g,color.b)
 }
 const g=new T.InstancedBufferGeometry(),b=new T.SphereGeometry(.5,9,6);b.scale(.42,.3,1);g.setIndex(b.index);g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal)
 for(const [k,v] of [['way',way],['slot',slot],['hue',hue]])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(v),4));g.instanceCount=n
 const m=surface('flyers',{uniforms:{flow},varyings:carried,tools:soar,normal:glide,vertex:`{vec3 v=position*grow*1.05;vBody=position;vCar=hue;transformed=here+vec3(-v.x*face.y-v.z*face.x,v.y,v.x*face.x-v.z*face.y);vLand=transformed;}`,
  body:`{day=daylight(vLand);vec3 q=vBody,c=vCar.yzw;float glass=step(.02,q.y)*step(q.z,.05)*step(-.36,q.z);c=mix(c,vec3(.012,.02,.028),glass);rough=mix(.3,.05,glass);metal=.4;glow+=(vec3(1.,.95,.85)*step(q.z,-.43)*2.4+vec3(1.,.06,.02)*step(.42,q.z)*1.8+vec3(.2,.6,1.)*step(q.y,-.115)*1.2+vec3(1.)*step(.14,q.y)*step(.93,fract(clock*.8+vCar.x))*4.)*power;diffuseColor.rgb=c;}`})
 const o=new T.Mesh(g,bend(m));m.transparent=true;o.frustumCulled=false;o.renderOrder=-2.24;o.userData.keep=true;parent.add(o);return {mesh:o,material:m,count:n}
}

// Boats on the canal and in the roads, each with the wake it draws.
export const courses=[...Array.from({length:22},(_,i)=>({kind:0,from:-222,to:146,side:i%2?1:-1,speed:1.5+i%5*.5,phase:i/22})),...Array.from({length:9},(_,i)=>({kind:1,from:-560,to:560,side:i%2?1:-1,speed:1.6+i%3*.5,phase:i/9,out:-296-i%3*46-(i%2)*18}))]
export function boatAt(c,t){
 const len=c.to-c.from,s=((c.phase*len+c.speed*t)%len+len)%len,u=c.side>0?c.from+s:c.to-s,edge=min(s,len-s)
 if(c.kind)return {u:c.out,v:u,du:0,dv:c.side,size:3.4,edge}
 const v=channel.at(u)+c.side*4.2,d=channel.at(u+.5)-channel.at(u-.5),l=Math.hypot(1,d);return {u,v,du:c.side/l,dv:c.side*d/l,size:1,edge}
}
function boats(parent){
 const hullG=new T.BufferGeometry(),p=[],n=[],kindOf=[],tri=(a,b,c,k)=>{const e=b.map((q,i)=>q-a[i]),f=c.map((q,i)=>q-a[i]),m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...m)||1;for(const q of [a,b,c]){p.push(...q);n.push(...m.map(w=>w/l));kindOf.push(k)}},quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)}
 // Rows across the hull from stem to stern: half beam at deck and at the waterline.
 const rows=[[-1.5,.02,.01,.42],[-1.1,.26,.13,.36],[-.5,.42,.3,.3],[.6,.46,.36,.27],[1.4,.4,.33,.27]]
 for(let i=0;i<rows.length-1;i++){const [z0,a0,b0,y0]=rows[i],[z1,a1,b1,y1]=rows[i+1];for(const s of [-1,1]){const q=[[s*a0,y0,z0],[s*a1,y1,z1],[s*b1,-.12,z1],[s*b0,-.12,z0]];s>0?quad(q[0],q[1],q[2],q[3],0):quad(q[3],q[2],q[1],q[0],0)}quad([-a0,y0-.03,z0],[-a1,y1-.03,z1],[a1,y1-.03,z1],[a0,y0-.03,z0],1)}
 quad([-.4,.27,1.4],[-.33,-.12,1.4],[.33,-.12,1.4],[.4,.27,1.4],0)
 const cabin=(x,z0,z1,y0,y1,k)=>{const lo=[[-x,y0,z0],[x,y0,z0],[x,y0,z1],[-x,y0,z1]],hi=lo.map(([a,,c],i)=>[a*.9,y1,c+(i<2?.12:-.03)]);quad(hi[3],hi[2],hi[1],hi[0],2);for(let i=0;i<4;i++){const j=(i+1)%4;quad(lo[j],lo[i],hi[i],hi[j],k)}}
 cabin(.32,-.45,.75,.27,.56,3);cabin(.22,-.2,.45,.56,.78,3)
 hullG.setAttribute('position',new T.Float32BufferAttribute(p,3));hullG.setAttribute('normal',new T.Float32BufferAttribute(n,3));hullG.setAttribute('part',new T.Float32BufferAttribute(kindOf,1))
 const m=surface('boats',{varyings:'attribute float part;varying float vPart;varying vec3 vLand,vBody;\n',vertex:'vPart=part;vBody=position;vLand=(instanceMatrix*vec4(position,1.)).xyz;',body:`{day=daylight(vLand);float g=vPart;diffuseColor.rgb=g<.5?mix(vec3(.05,.1,.17),vec3(.62),step(.16,vBody.y)):g<1.5?vec3(.3,.2,.11)*(.8+.3*step(.5,fract(vBody.x*9.))):g<2.5?vec3(.62):mix(vec3(.6),vec3(.014,.02,.026),step(.32,vBody.y)*step(fract(vBody.z*3.2),.8));rough=.35;}`})
 const o=new T.InstancedMesh(hullG,bend(m),courses.length);m.transparent=true;o.frustumCulled=false;o.renderOrder=-.6;o.userData.keep=true;parent.add(o)
 const w=new T.PlaneGeometry(1,1,1,6);w.rotateX(-PI/2);w.translate(0,0,.5)
 const wake=new T.InstancedMesh(w,bend(new T.MeshBasicMaterial({color:0xe6f2f6,transparent:true,depthWrite:false,opacity:.5})),courses.length),wm=wake.material,was=wm.onBeforeCompile
 wm.onBeforeCompile=(s,r)=>{was.call(wm,s,r);s.vertexShader='varying vec2 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=vec2(position.x*2.,position.z);transformed.x*=.35+1.5*position.z;');s.uniforms.clock=shared.clock;s.fragmentShader='varying vec2 vW;uniform float clock;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n'+s.fragmentShader.replace('#include <map_fragment>','{float a=abs(vW.x),arm=smoothstep(.5,.9,a)*smoothstep(1.,.92,a),mid=smoothstep(.45,0.,a)*(1.-vW.y),g=hh(floor(vec2(vW.x*14.,vW.y*46.-clock*2.)));diffuseColor.a*=(arm*.7+mid)*(1.-vW.y)*(.5+.6*g);}')}
 wm.customProgramCacheKey=()=>'city-wake';wake.frustumCulled=false;wake.renderOrder=-.5;wake.userData.keep=true;parent.add(wake)
 const q=new T.Matrix4(),at=new T.Vector3(),r=new T.Quaternion(),up=new T.Vector3(0,1,0),z=new T.Vector3()
 return {mesh:o,wake,materials:[m,wm],update(t){
   courses.forEach((c,i)=>{const b=boatAt(c,t),k=b.size*min(1,b.edge/6)*(flow.value>.05?1:0),x=origin.x+b.u*cos(turn)-b.v*sin(turn),zz=origin.z+b.u*sin(turn)+b.v*cos(turn),dx=b.du*cos(turn)-b.dv*sin(turn),dz=b.du*sin(turn)+b.dv*cos(turn),a=Math.atan2(-dx,-dz)
     r.setFromAxisAngle(up,a);q.compose(at.set(x,sea+.02+.05*sin(t*1.3+i),zz),r,z.set(k,k,k));o.setMatrixAt(i,q);q.compose(at.set(x+dx*k*-.9,sea+.07,zz+dz*k*-.9),r,z.set(k*1.5,1,k*8));wake.setMatrixAt(i,q)})
   o.instanceMatrix.needsUpdate=wake.instanceMatrix.needsUpdate=true}}
}
export function traffic(parent){
 const root=group(parent),road=cars(root),sky=flyers(root),craft=boats(root)
 return {root,road,sky,craft,materials:[road.material,sky.material,...craft.materials],
   update(t,camera,land,light){craft.update(t);road.choose(camera,land,t,light?.55:1,light?34:58,light?210:430);sky.mesh.geometry.instanceCount=floor(sky.count*(light?.4:1))}}
}
