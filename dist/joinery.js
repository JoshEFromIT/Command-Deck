// The ship's joinery: seats, consoles, floors, walls and frames that every deck is built from.
import {potted,furnish} from './dress.js'
import {veneer,upholsteryM,mapped,bulkhead,headliner,floorM,cloth,pile,bulb} from './materials.js'
import {viewport} from './fittings.js'
import {coat} from './livery.js'
import {zones} from './rooms.js'
import {T,PI,V,group,paint,lit,finish,molded,mesh,box,cyl,pipe,ice,ink,rim,trim,silver,rounded,creased,panel} from './art.js'
export const upholstery=upholsteryM,pearl=coat(molded(0xffffff,.36),0xc7cbcf,0xe3e6e9),alloy=silver,ash=coat(molded(0xffffff,.55),0x90979e,0xb8bfc6),blanket=pile(0x51677d,3),sheet=cloth(0xc9d3dc,2.5)

export const deckSurface=floorM
export const walnut=veneer
// What the main lights and the marker lines look like; `gain` is how much more light they give than that.
export const lightStrip=lit(0xf4faff),glowLine=lit(0x62b6ff)
lightStrip.userData.gain=7;glowLine.userData.gain=1.6
export const lampshade=bulb(0xffd3a0,12)
// Every room has its own white, from candle to daylight, and what stands in it colours the light
// further, so it is kept near to white. `tint` gives the strips in what has just
// been built the white of the room they hang in, `shine` switches all of them.
const whites=new Map(),plain=new T.Color(0xfff8f0)
export function tint(root,deck){
 const list=zones(deck,true),at=V();root.updateWorldMatrix(true,true)
 root.traverse(o=>{
   if(o.material!==lightStrip)return
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
   at.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
   const r=list.find(({low,high})=>at.x>=low[0]&&at.x<=high[0]&&at.z>=low[2]&&at.z<=high[2]);if(!r)return
   const key=r.dims?r.id:r.tone;if(!whites.has(key)){const m=lit(0xffffff);m.userData={gain:lightStrip.userData.gain,white:new T.Color(r.tone).lerp(plain,.4),id:r.id};whites.set(key,m)}
   o.material=whites.get(key)
 })
}
export function shine(colour,own,level=()=>1){for(const m of whites.values()){const {white:w,id}=m.userData,k=level(id);m.color.setRGB(colour.r*(1+(w.r-1)*own)*k,colour.g*(1+(w.g-1)*own)*k,colour.b*(1+(w.b-1)*own)*k)}}
export const gloss=finish(0x070c12,.2,.09)
export const runner=pile(0x4a525f,1.6),rugs=[[0x3a4b60,0x71859c],[0x465362,0x8d9aa8],[0x4d5863,0xa3aeb9],[0x434f58,0x7d8b93]].map(([dark,light])=>coat(pile(dark,1.6),dark,light))
export function plant(p,x,z,size=1){
 shadow(p,x,z,1.77*size,1.77*size,shadowMat)
 potted(p,x,z,size)
}
// Contoured seat: a side profile swept across its width, narrowed toward the headrest and
// wrapped around the sitter. The shell and its cushion share the same sweep.
export function sweepSeat(points,width,wrap){
 const side=new T.Shape();side.moveTo(...points[0]);side.splineThru(points.slice(1).map(q=>new T.Vector2(...q)));side.closePath()
 const g=new T.ExtrudeGeometry(side,{depth:width-.08,steps:12,bevelThickness:.04,bevelSize:.028,bevelSegments:3,curveSegments:26})
 g.translate(0,0,.04-width/2);g.rotateY(-PI/2)
 const v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const y=v.getY(i),rise=Math.min(1,Math.max(0,(y-.62)/1.05)),x=v.getX(i)*(1+.1*Math.sin(rise*PI)-.36*rise**3)
   v.setXYZ(i,x,y+(1-rise)*wrap*.45*x*x,v.getZ(i)-wrap*rise**.5*x*x)
 }
 return creased(g)
}
export const shellShape=sweepSeat([[-.46,.5],[-.2,.41],[.2,.44],[.4,.66],[.47,1.1],[.6,1.72],[.53,1.76],[.39,1.12],[.26,.66],[.1,.55],[-.44,.57]],.92,.62)
export const cushionShape=sweepSeat([[-.42,.57],[.1,.555],[.25,.67],[.37,1.12],[.5,1.68],[.41,1.67],[.26,1.13],[.17,.77],[.05,.67],[-.4,.665]],.72,.6)
export function seat(p,x,z,turn=0,mat=upholstery){
 shadow(p,x,z,1.7,1.7,shadowMat)
 const g=group(p,x,0,z);g.rotation.y=turn
 cyl(g,rim,0,.035,0,.3,.36,.07,40);cyl(g,silver,0,.25,0,.05,.075,.4,24)
 mesh(g,shellShape,pearl);mesh(g,cushionShape,mat)
 // Spine light on the back of the shell, and slim armrests on swept brackets.
 pipe(g,trim,[0,.78,.452],[0,1.2,.522],.02);pipe(g,glowLine,[0,1.26,.532],[0,1.46,.572],.011)
 for(let s of [-1,1]){rounded(g,ink,.47*s,.9,-.06,.085,.055,.5,.026);pipe(g,trim,[.45*s,.6,.2],[.47*s,.88,.08],.024)}
}
// Two scanned leather couches side by side, on the same footprint everywhere.
export function sofa(p,x,z,yaw){
 shadow(p,x,z,4.9,2.3,shadowMat)
 for(const k of [-1,1])furnish(p,'couch',x+Math.cos(yaw)*k*.92,z-Math.sin(yaw)*k*.92,yaw)
}
// Galley stock: one turned profile in four glazes.
export const flask=new T.LatheGeometry([[0,0],[.058,0],[.064,.02],[.064,.2],[.05,.245],[.022,.285],[.02,.36],[.027,.365],[.027,.385],[0,.385]].map(q=>new T.Vector2(...q)),20)
export const glazes=[molded(0xd5dce2,.2),finish(0x16324a,.1,.12),finish(0x2f4a3d,.1,.14),finish(0x5b3a1f,.1,.14)]
export function bottle(p,x,y,z,kind,size){mesh(p,flask,glazes[kind],x,y,z).scale.setScalar(size)}
// Structural frame against one side of a passage: an upright that sweeps into the ceiling
// through a continuous fillet, with a light line following the same curve.
export function arch(p,mat,side,{x=0,z=0,half,wide=.24,deep=.4,top=4.6,drop=.34,radius=1.1,glow=lightStrip,yaw=0}){
 const g=group(p,x,0,z);g.rotation.y=yaw
 const inner=half-wide,low=top-drop,sh=new T.Shape()
 sh.moveTo(0,top);sh.lineTo(half,top);sh.lineTo(half,0);sh.lineTo(inner,0);sh.lineTo(inner,low-radius)
 sh.absarc(inner-radius,low-radius,radius,0,PI/2,false);sh.lineTo(0,low);sh.closePath()
 const geo=new T.ExtrudeGeometry(sh,{depth:deep-.05,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:14})
 geo.translate(0,0,-(deep-.05)/2);creased(geo)
 // Mirror by turning the frame around; its section is symmetric front to back.
 mesh(g,geo,mat).rotation.y=side>0?0:PI
 if(!glow)return
 const line=new T.CurvePath(),at=(a,b)=>V(side*a,b,0),e=inner-.03
 line.add(new T.LineCurve3(at(e,.12),at(e,low-radius)))
 line.add(new T.QuadraticBezierCurve3(at(e,low-radius),at(e-.02,low-.05),at(inner-radius,low-.03)))
 line.add(new T.LineCurve3(at(inner-radius,low-.03),at(.02,low-.03)))
 mesh(g,new T.TubeGeometry(line,40,.018,6,false),glow)
}
// Console body: one side profile, extruded across its width with softened ends.
export const consoleShape=new T.Shape()
consoleShape.moveTo(.1,0);consoleShape.lineTo(-.34,0);consoleShape.quadraticCurveTo(-.46,.5,-.5,1.02);consoleShape.quadraticCurveTo(-.5,1.2,-.36,1.2)
consoleShape.lineTo(.46,.98);consoleShape.quadraticCurveTo(.6,.93,.56,.84);consoleShape.quadraticCurveTo(.2,.74,.1,0)
export function consoleBody(p,width,mat){
 const geo=new T.ExtrudeGeometry(consoleShape,{depth:width-.12,bevelThickness:.06,bevelSize:.045,bevelSegments:4,curveSegments:18})
 geo.translate(0,0,-(width-.12)/2);geo.rotateY(-PI/2);creased(geo)
 return mesh(p,geo,mat)
}
export function desk(p,x,z,yaw,screen){
 const g=group(p,x,0,z);g.rotation.y=yaw
 consoleBody(g,2.36,pearl);consoleBody(g,.1,trim).scale.set(1,.999,1.004)
 // Touch surface: a sheet of dark glass over the live display, following the slope.
 const slope=-.262
 rounded(g,gloss,0,1.135,.02,2.12,.035,.8,.016).rotation.x=-slope
 const keys=panel(g,screen,0,1.158,.035,1.5,.62);keys.rotation.set(-PI/2-slope,0,0)
 for(let s of [-1,1])for(let i=0;i<5;i++){const k=box(g,i===4?ice:glowLine,s*.92,1.2-i*.032,-.21+i*.12,.1,.004,.018);k.rotation.x=-slope}
 for(let s of [-1,1])pipe(g,silver,[s*.7,1.1,-.42],[s*.7,1.34,-.45],.028)
 rounded(g,gloss,0,1.76,-.44,2.14,1.08,.05,.024).rotation.x=-.12
 panel(g,screen,0,1.76,-.409,2.04,1.0,-.12)
}
// `dark` leaves the lamps out of the ceiling, for rooms that bring their own.
export function ground(p,x,z,w,d,y=0,surface=deckSurface,dark=false){
 // A perimeter contact shadow anchors the room trims and floor panels.
 const corners=paint(256,256,(a,w,h)=>{
   for(let j=0;j<4;j++){
     let grad=a.createLinearGradient(0,0,0,26)
     grad.addColorStop(0,'rgba(0,0,0,.58)');grad.addColorStop(.28,'rgba(0,0,0,.17)');grad.addColorStop(1,'rgba(0,0,0,0)')
     a.fillStyle=grad;a.fillRect(0,0,256,26);a.translate(256,0);a.rotate(PI/2)
   }
 })
 const contact=lit(0x0a1523,{transparent:true,map:corners,depthWrite:false})
 panel(p,contact,x,.039,z,w,d,-PI/2)

 const g=new T.PlaneGeometry(w,d);let uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2,uv.getY(i)*d/2)
 mesh(p,g,surface,x,y,z).rotation.x=-PI/2
 box(p,pearl,x,4.7,z,w,.25,d)
 mapped(p,headliner,x,4.56,z,w,d,Math.max(1,Math.round(w/3.6)),Math.max(1,Math.round(d/3.6)),PI/2)
 for(let sign of [-1,1])box(p,trim,x+sign*(w*.5-.36),.012,z,.018,.028,d)
 for(let s of [-1,1]){
   if(!dark){box(p,pearl,x+s*w*.36,4.51,z,.6,.12,d);box(p,lightStrip,x+s*w*.36,4.446,z,.2,.02,d)}
   box(p,ink,x+s*(w*.5-.13),.009,z,.135,.012,d)
 }
}
// `bare` names the face that a room lines itself: 1, -1, or 2 for both.
export function wall(p,x,z,w,yaw=0,window=false,bare=0){
 const q=group(p,x,0,z);q.rotation.y=yaw
 if(!window){
   box(q,pearl,0,2.31,0,w,4.62,.18)
   const times=Math.max(1,Math.round(w/3.5))
   for(let side of [-1,1]){
     if(bare===2||bare===side)continue
     mapped(q,bulkhead,0,2.14,.103*side,w,4.28,times,1).rotation.y=side>0?0:PI
     // Handrail on stand-offs.
     box(q,trim,0,1.19,.165*side,w,.06,.03);box(q,silver,0,1.145,.158*side,w,.012,.02)
     for(let k=0;k<times*2;k++)box(q,silver,w*((k+.5)/times/2-.5),1.19,.125*side,.05,.035,.06)
   }
 }
 else{
   const bays=Math.max(1,Math.round(w/3.9))
   for(let k=0;k<bays;k++)viewport(q,w*((k+.5)/bays-.5),w/bays)
   for(const side of [-1,1]){box(q,trim,0,.62,.235*side,w,.05,.035);for(let k=0;k<=bays*2;k++)box(q,silver,w*(k/bays/2-.5)*.996,.62,.21*side,.05,.03,.04)}
 }
 box(q,rim,0,.075,0,w,.15,.24);box(q,glowLine,0,.162,0,w,.012,.236)
 // Ceiling cove: a shallow shelf with the light concealed above its edge.
 box(q,pearl,0,4.32,0,w,.36,.46);for(const s of [-1,1])box(q,lightStrip,0,4.128,.108*s,w,.02,.2)      // clear of the window frames, whose face is at .2
}
export function instrument(p,x,z,turn,w,screen){
 let g=group(p,x,0,z);g.rotation.y=turn
 rounded(g,gloss,0,2.11,0,w+.12,w*.5+.12,.1,.045)
 panel(g,screen,0,2.11,.09,w,w*.5)
}
export function shadow(p,x,z,w,h,mat){
 const o=panel(p,mat,x,.044,z,w,h,-PI/2);o.renderOrder=1
}
export const shadowMat=lit(0x000e22,{map:paint(128,128,a=>{
 let grad=a.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.53)');grad.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=grad;a.fillRect(0,0,128,128)
}),transparent:true,depthWrite:false})
