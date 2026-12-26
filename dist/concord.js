// Concord: the plan of the city-station. Pure data and arithmetic, so the renderer, the
// docking computer and the tests all read the same drawing. Units are the ship's: one is
// about six metres. The origin is the centre of the sphere and the gate opens toward +Z.
export const R=520                        // the glass
export const hoop={r:452,half:32,thick:5} // three great hoops, city on both faces
export const gate={z:508,bore:37,outer:70,front:556,back:438}
export const core={r:56}
export const metres=u=>u*6
const {sin,cos,PI,hypot,sqrt,abs,min,max,floor}=Math,tau=2*PI
export function dice(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}

// ---- Where the ship goes. The berth is on the port side of pier one, starboard side to.
export const berth=[-20.4,-14,176]
export const pier={x:0,y:-14,from:46,to:262,half:8.6,tall:5}
// The approach lane: straight down the middle of the gate, then a slow slide across to the berth.
export const lane=z=>{const k=smooth((404-z)/150),q=smooth((430-z)/190);return [berth[0]*k,berth[1]*q,z]}

// ---- Gravity. Each hoop is a plane of its own, with streets inside and out; each disc is a
// suspended town with its own down.
export const hoops=[
 {name:'Meridian Row',axis:[1,0,0],a:[0,0,1],b:[0,1,0]},
 {name:'Lantern Row',axis:[0,1,0],a:[0,0,1],b:[1,0,0]},
 {name:'Harbour Row',axis:[0,0,1],a:[1,0,0],b:[0,1,0]}
]
export const discs=[
 {name:'Fleet Command',at:[176,120,96],up:[-.55,.72,.42],r:62,kind:'civic'},
 {name:'Lumen Park',at:[-196,-128,60],up:[.35,.9,.25],r:86,kind:'park'},
 {name:'Asclepia Medical',at:[-150,176,150],up:[.5,-.8,.32],r:56,kind:'civic'},
 {name:'Observatory Heights',at:[204,-150,-40],up:[-.75,.3,.58],r:60,kind:'science'},
 {name:'The Terraces',at:[-214,60,-150],up:[.86,.3,.4],r:72,kind:'homes'},
 {name:'Foundry Ring',at:[120,-196,170],up:[-.2,.95,.24],r:54,kind:'works'}
].map(d=>({...d,up:unit(d.up)}))
// Any right-handed frame with the given up.
export function frameOf(up,hint=[0,0,1]){
 if(abs(dot(up,hint))>.96)hint=[1,0,0]
 const right=unit(cross(up,hint));return {right,up,fwd:cross(right,up)}
}

// ---- Buildings. A plot is [form, style, origin, right, up, forward, width, height, depth, seed].
const forms=9
const steps=188,pitch=tau/steps,arcs=[-24.6,-12.4,12.4,24.6]
export const gardens=(i,lane)=>(i*4+lane*7)%23===5||(i%31>27&&lane!==0)
// Tall where districts meet, low between them.
const skyline=(phi,k)=>.24+.76*max(0,.5+.5*cos(phi*6+k))**2.2
export function plots(){
 const list=[],rand=dice(4177)
 const put=(o,right,up,fwd,w,h,d,style,form=floor(rand()*7))=>{
   if(dot(cross(right,up),fwd)<0)right=right.map(v=>-v)   // a mirrored frame would turn the walls inside out
   list.push({form,style,o,right,up,fwd,w,h,d,seed:rand()})
 }
 hoops.forEach((q,k)=>{
   for(let i=0;i<steps;i++){
     const phi=i*pitch,out=add(q.a.map(v=>v*cos(phi)),q.b,sin(phi)),along=add(q.b.map(v=>v*cos(phi)),q.a,-sin(phi))
     // Leave the gate, its opposite number and the crossings clear for their own landmarks.
     const node=min(...[0,1,2,3,4].map(n=>abs(phi-n*PI/2)))*hoop.r
     if(node<(k<2&&min(phi,tau-phi,abs(phi-PI))*hoop.r<78?78:46))continue
     arcs.forEach((t,j)=>{
       if(gardens(i,j))return
       const peak=skyline(phi,k*1.7+j*.4),h=5+rand()*7+peak*(8+rand()*26),w=7+rand()*3.6,style=rand()<.44?1:rand()<.55?0:2
       if(rand()<.93)put(add(out.map(v=>v*(hoop.r-hoop.thick)),q.axis,t+(rand()-.5)*1.2),q.axis,out.map(v=>-v),along,w,h,w*(.85+rand()*.3),style,h>30&&rand()<.5?7:undefined)
       // The outer face carries lower streets, under the glass.
       if(j%3===0&&i%2===0&&rand()<.86)put(add(out.map(v=>v*(hoop.r+hoop.thick)),q.axis,t*.86),q.axis.map(v=>-v),out,along,8+rand()*4,4+rand()*9+peak*18,9+rand()*3,rand()<.5?1:0)
     })
   }
 })
 for(const d of discs){
   const {right,up,fwd}=frameOf(d.up),rings=floor(d.r/11)
   for(let q=1;q<rings;q++){
     const rad=q*11+2,n=floor(tau*rad/13.5)
     for(let i=0;i<n;i++){
       const a=(i+.5*(q%2))/n*tau;if(!built(d,rad,a)||rand()<.08)continue
       const near=1-rad/d.r,h=d.kind==='homes'?4+rand()*7+near*9:d.kind==='works'?4+rand()*8:6+rand()*8+near**1.6*(30+rand()*22)
       const x=cos(a)*rad,z=sin(a)*rad,r2=add(right.map(v=>v*cos(a)),fwd,sin(a)),f2=add(fwd.map(v=>v*cos(a)),right,-sin(a)),w=6.4+rand()*3
       put(add(add(add(d.at,right,x),fwd,z),up,1.2),r2,up,f2,w,h,w*(.85+rand()*.35),{civic:rand()<.6?1:2,science:2,homes:0,park:0,works:3}[d.kind],d.kind==='works'?floor(rand()*2)*4+2:undefined)
     }
   }
 }
 // The heart: towers stand out from the core in every direction but the docks'.
 for(const up of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,-1]]){
   const {right,fwd}=frameOf(up,up[2]?[1,0,0]:[0,0,1])
   put(up.map(v=>v*core.r*.93),right,up,fwd,17,176,17,3,8)
   for(let q=1;q<4;q++)for(let i=0,n=[0,6,11,17][q];i<n;i++){
     const a=(i+q*.37)/n*tau,rad=[0,15,26,37][q],x=cos(a)*rad,z=sin(a)*rad,h=[0,96,58,30][q]*(.62+rand()*.6),w=8+rand()*2.4
     put(add(add(up.map(v=>v*sqrt(core.r**2-rad**2)*.95),right,x),fwd,z),right,up,fwd,w,h,w,rand()<.6?1:2)
   }
 }
 return list
}
// How much sunlight reaches a point: the same sums as the city's shader, for the ship and its crew.
export const sunward=unit([.46,.6,.66])
const past=(edge,soft,x)=>smooth((x-edge)/soft)
export function daylight(p,l=sunward){
 let s=1
 for(const {axis,a,b} of hoops){
   const u=dot(p,a),v=dot(p,b),h=dot(p,axis),lu=dot(l,a),lv=dot(l,b),m=dot(l,axis),A=lu*lu+lv*lv,B=u*lu+v*lv,D=B*B-A*(u*u+v*v-hoop.r**2)
   if(A<1e-4||D<0)continue
   for(const k of [-1,1]){const t=(-B+k*sqrt(D))/A;if(t>1.5)s*=past(hoop.half-1,2.5+t*.014,abs(h+m*t))}
 }
 for(const d of discs){const k=dot(l,d.up);if(abs(k)<.02)continue;const t=dot(add(d.at,p,-1),d.up)/k;if(t>1.5)s*=past(d.r-1,2+t*.014,hypot(...add(add(p,l,t),d.at,-1)))}
 const t=-dot(p,l);if(t>0&&hypot(...p)>core.r+2)s*=past(core.r-1,5+t*.014,hypot(...add(p,l,t)))
 return s
}
// Which parts of a disc are streets, water or park.
export function built(d,rad,a){
 if(rad>d.r-7)return false
 if(d.kind==='park')return rad>d.r*.66&&cos(a*3)>-.2
 return abs(((a/tau*6)%1)-.5)<.42&&!(d.kind==='homes'&&rad<14)
}
export {forms}
