// Deck 1 forward: the bridge. The captain sits at the centre with helm and operations ahead,
// a curved viewer fills the bow, and duty stations line both sides behind lit rails.
// Dark, polished structure carries white ribs; the light is drawn as lines.
import {T,V,PI,group,mesh,box,rounded,creased,cyl,ring,pipe,panel,lit,finish,molded,trim,silver} from './art.js'
import {hide,floorM,headliner} from './materials.js'
import {coat} from './livery.js'
import {viewer,wireShip} from './viewer.js'
import {wetGlass} from './tempest.js'

const graphite=molded(0x1a2129,.36,.35),shell=molded(0x2d3640,.4,.25),bone=coat(molded(0xffffff,.3),0xb9c2cb,0xdde3e8),black=molded(0x0c1015,.3,.4)
const leather=hide(0x15191e,2.2),seatCloth=hide(0x1f3a5c,2.2),glass=finish(0x05090d,.2,.07)
export const deckGloss=floorM.clone();deckGloss.color.set(0x4d545c);deckGloss.roughness=.7;deckGloss.normalScale.setScalar(.3)
const soffit=headliner.clone();soffit.color.set(0x5a6470)
export const beam=lit(0xffffff),amber=lit(0xf2ba65),ice=lit(0x7fd0ff)
// The bow wall is an arc: its ends come aft toward the crew.
const bow=x=>.0128*x*x
function curved(p,mat,{w,h,d=.1,x=0,y,z,n=36,flare=0}){
 const g=new T.BoxGeometry(w,h,d,n,1,1),v=g.attributes.position
 for(let i=0;i<v.count;i++){const px=v.getX(i)+x;v.setXYZ(i,px,v.getY(i)+y,v.getZ(i)+z+bow(px)+flare*v.getY(i))}
 g.computeVertexNormals();return mesh(p,g,mat)
}
// A moulding swept round the viewer opening. `profile` is [outward, toward the crew] in metres.
function moulding(p,mat,{w,h,y,r,z},profile){
 const path=[],a=w/2,b=h/2,edge=(x0,y0,x1,y1,nx,ny)=>{const n=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/.45));for(let i=0;i<n;i++)path.push([x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,nx,ny])}
 const corner=(cx,cy,t)=>{for(let i=0;i<10;i++){const k=t+PI/2*i/10;path.push([cx+Math.cos(k)*r,cy+Math.sin(k)*r,Math.cos(k),Math.sin(k)])}}
 edge(a,r-b,a,b-r,1,0);corner(a-r,b-r,0);edge(a-r,b,r-a,b,0,1);corner(r-a,b-r,PI/2);edge(-a,b-r,-a,r-b,-1,0);corner(r-a,r-b,PI);edge(r-a,-b,a-r,-b,0,-1);corner(a-r,r-b,PI*1.5)
 const pos=[],at=(i,j)=>{const [x,py,nx,ny]=path[i%path.length],[out,near]=profile[j],px=x+nx*out;return [px,y+py+ny*out,z+near+bow(px)]}
 for(let i=0;i<path.length;i++)for(let j=0;j<profile.length-1;j++){const A=at(i,j),B=at(i+1,j),C=at(i+1,j+1),D=at(i,j+1);pos.push(...A,...B,...C,...A,...C,...D)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(pos.length/3*2,2));return mesh(p,creased(g,.6),mat)
}
// Plate with an outline drawn in plan (x, z) and a thickness.
function slab(p,mat,points,y,h,bevel=.03,smooth=false){
 const s=new T.Shape();s.moveTo(points[0][0],-points[0][1])
 if(smooth)s.splineThru(points.slice(1).concat([points[0]]).map(q=>new T.Vector2(q[0],-q[1])));else points.slice(1).forEach(q=>s.lineTo(q[0],-q[1]))
 const g=new T.ExtrudeGeometry(s,{depth:h-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:14})
 g.translate(0,0,bevel-h);g.rotateX(-PI/2);creased(g);return mesh(p,g,mat,0,y,0)
}
const mirror=points=>points.concat(points.slice().reverse().map(([x,z])=>[-x,z]))
const bow3=(points,r,p,mat,n=40)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),n,r,8,false),mat)
// Upholstered pad: a rounded solid that can be bowed across its width and leaned back.
function pad(p,mat,w,h,d,x,y,z,{bow=0,lean=0,round=5}={}){
 const g=new T.SphereGeometry(1,40,28),v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const q=[v.getX(i),v.getY(i),v.getZ(i)],k=q.reduce((a,b)=>a+Math.abs(b)**round,0)**(-1/round),u=q[0]*k*w/2,t=q[1]*k*h/2
   v.setXYZ(i,u,t,q[2]*k*d/2-bow*u*u+lean*(t+h/2))
 }
 g.computeVertexNormals();return mesh(p,g,mat,x,y,z)
}
// Duty chair: a leather shell on a star base, low enough to see the viewer over.
function chair(p,x,z,yaw,mat,s=1){
 const g=group(p,x,0,z);g.rotation.y=yaw;g.scale.setScalar(s)
 for(let i=0;i<5;i++){const t=i*PI*.4;pipe(g,trim,[0,.075,0],[Math.sin(t)*.31,.045,Math.cos(t)*.31],.022)}
 cyl(g,trim,0,.24,0,.034,.05,.4,20);cyl(g,black,0,.43,0,.16,.09,.05,28)
 pad(g,black,.6,.1,.58,0,.475,0);pad(g,mat,.54,.13,.54,0,.52,-.01,{round:4})
 pad(g,bone,.6,.72,.075,0,.93,.3,{bow:.36,lean:.16});pad(g,mat,.545,.665,.09,0,.935,.268,{bow:.36,lean:.16,round:4})
 for(const k of [-1,1]){pad(g,mat,.035,.56,.1,k*.1,.94,.262,{lean:.16,round:3});pad(g,black,.07,.045,.36,k*.35,.75,.03);pipe(g,trim,[k*.3,.47,.06],[k*.35,.73,.08],.018)}
 box(g,ice,0,1.17,.387,.16,.012,.008)
}
// Touch tablet in a white bezel, tilted toward its operator.
function tablet(p,screen,x,y,z,w,h,tilt,yaw=0){
 const g=group(p,x,y,z);g.rotation.set(tilt,yaw,0,'YXZ')
 rounded(g,bone,0,0,0,w+.13,h+.13,.045,.02);rounded(g,glass,0,0,.008,w+.06,h+.06,.045,.018);panel(g,screen,0,0,.034,w,h)
 return g
}
// Upright white light bar on a splayed bracket.
function baton(p,x,y,z,lean){const g=group(p,x,y,z);g.rotation.set(-.12,0,lean);rounded(g,bone,0,.17,-.02,.1,.44,.05,.02);box(g,beam,0,.18,.012,.055,.36,.012)}

const emergency=new T.Color(1.15,.07,.03)
export function* bridge(b,{end,block,screens}){
 const opening={w:14.3,h:3.02,y:2.5,r:.72,z:15.3}
 // ---- Deck, ceiling and skylight.
 const floor=new T.PlaneGeometry(18,16),uv=floor.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*9,uv.getY(i)*8)
 mesh(b,floor,deckGloss,0,0,23).rotation.x=-PI/2
 const lid=new T.Shape();lid.moveTo(-9,-8);lid.lineTo(9,-8);lid.lineTo(9,7.4);lid.lineTo(-9,7.4);lid.closePath();const sky=new T.Path();sky.absarc(0,0,2.5,0,PI*2,true);lid.holes.push(sky)
 const ceiling=new T.ShapeGeometry(lid,48),cuv=ceiling.attributes.uv;for(let i=0;i<cuv.count;i++)cuv.setXY(i,cuv.getX(i)/3.6,cuv.getY(i)/3.6)
 mesh(b,ceiling,soffit,0,4.56,23.6).rotation.x=PI/2
 const cornice=(points,mat)=>mesh(b,creased(new T.LatheGeometry(points.map(q=>new T.Vector2(...q)),96).toNonIndexed(),.7),mat,0,0,23.6)
 cornice([[6.55,4.56],[6.5,4.4],[5.7,4.02],[5.35,3.98],[5.28,4.05],[5.24,4.24],[5.3,4.56]],shell)
 cornice([[5.24,4.2],[5.1,4.22],[5.1,4.3],[5.24,4.32]],beam)
 cornice([[4.7,4.56],[4.6,4.36],[3.5,4.24],[3.3,4.28],[3.3,4.56]],graphite);cornice([[2.9,4.56],[2.86,4.34],[2.56,4.3],[2.5,4.36],[2.5,4.75]],bone)
 ring(b,ice,0,4.315,23.6,2.7,.012)
 // Paired warm slots in the sloping face of the outer ring.
 for(let i=0;i<22;i++)for(const k of [-1,1]){
   const t=(i+.5)/22*PI*2+k*.02,slot=box(b,amber,Math.sin(t)*6.13,4.195,23.6+Math.cos(t)*6.13,.05,.012,.46);slot.rotation.set(.43,t,0,'YXZ')
 }
 for(let i=0;i<6;i++){const t=i*PI/3;pipe(b,bone,[0,4.72,23.6],[Math.sin(t)*2.6,4.5,23.6+Math.cos(t)*2.6],.035)}
 cyl(b,bone,0,4.7,23.6,.26,.2,.12,40);ring(b,ice,0,4.64,23.6,.21,.012)

 // ---- Bow wall and viewer.
 yield
 curved(b,graphite,{w:18,h:.56,d:.3,y:4.34,z:15.24});curved(b,graphite,{w:18,h:.98,d:.42,y:.47,z:15.36})
 for(const s of [-1,1]){
   curved(b,shell,{w:1.58,h:3.2,d:.3,x:s*8.29,y:2.5,z:15.3,n:4})
   rounded(b,bone,s*8.02,2.55,16.33,.42,2.5,.2,.07).rotation.y=-s*.24
   box(b,ice,s*8.0,2.7,16.45,.075,.86,.02,0,-s*.24);box(b,beam,s*8.0,1.94,16.45,.075,.09,.02,0,-s*.24);box(b,amber,s*8.0,3.4,16.45,.075,.09,.02,0,-s*.24)
 }
 moulding(b,bone,opening,[[0,-.3],[0,.02],[.05,.09],[.3,.17],[.44,.15],[.5,.06],[.5,-.2]])
 moulding(b,black,opening,[[-.08,-.32],[-.08,-.1],[-.03,-.04],[.03,-.02],[.03,-.32]])
 moulding(b,beam,opening,[[.145,.11],[.15,.15],[.195,.165],[.2,.12]]);moulding(b,ice,opening,[[-.075,-.12],[-.085,-.09],[-.06,-.06],[-.05,-.09]])
 // Lit sill: two bars that follow the arc, as a hand rail and a kick light.
 for(const [y,z,h] of [[.74,15.66,.05],[.5,15.72,.035]]){curved(b,trim,{w:15.6,h:h+.05,d:.06,y,z});curved(b,beam,{w:15.4,h,d:.02,y,z:z+.04})}
 const screen=viewer(),glassPane=(()=>{const w=13.5,h=w/screen.aspect,g=new T.PlaneGeometry(w,h,40,1),v=g.attributes.position
   for(let i=0;i<v.count;i++)v.setZ(i,bow(v.getX(i)));const m=mesh(b,g,screen.material,0,2.53,15.42);m.userData.keep=true;m.renderOrder=6.4;return m})()     // over the city's dome, under smoke in the room
 const drops=wetGlass(glassPane.geometry,13.5,13.5/screen.aspect);drops.mesh.position.copy(glassPane.position).z-=.05;drops.mesh.renderOrder=6.35;b.add(drops.mesh)
 const wire=wireShip(b);wire.g.position.set(5.33,2.36,16.05);wire.g.scale.setScalar(.072);wire.g.traverse(o=>o.renderOrder=6.5)
 block(0,0,15.95,18,1.5);for(const s of [-1,1])block(0,s*7.9,16.7,2,1.3)

 // ---- Helm and operations share one wing-shaped console with a central pedestal.
 yield
 slab(b,bone,mirror([[0,19.72],[1.3,19.82],[2.4,20.12],[3.05,20.55],[3.02,21.0],[2.6,21.22],[1.1,20.98],[.46,21.1],[.4,22.0],[0,22.08]]),.9,.12,.035)
 slab(b,glass,mirror([[0,19.92],[1.25,20.02],[2.3,20.3],[2.86,20.62],[2.84,20.9],[2.55,21.06],[1.08,20.82],[.34,20.94],[.3,21.88],[0,21.95]]),.915,.03,.008)
 slab(b,shell,mirror([[0,19.98],[1.5,20.1],[1.44,20.6],[.34,20.72],[.27,21.8],[0,21.86]]),.8,.78,.05)
 for(const s of [-1,1]){
   slab(b,shell,[[s*2.2,20.3],[s*2.75,20.5],[s*2.6,20.92],[s*2.1,20.84]],.8,.78,.04)
   tablet(b,s<0?screens.engine:screens.flight,s*1.62,1.03,20.52,1.02,.52,-.62,-s*.1)
   baton(b,s*.62,.9,20.42,-s*.22);baton(b,s*2.86,.88,20.62,-s*.3)
   // Hand controller: a white grip on a gaiter.
   cyl(b,black,s*.17,.95,20.62,.045,.075,.09,20);const grip=rounded(b,bone,s*.17,1.07,20.61,.07,.2,.075,.03);grip.rotation.x=-.16;box(b,amber,s*.17,1.16,20.65,.02,.02,.012)
   for(let i=0;i<6;i++)box(b,i%3?ice:amber,s*(.86+i*.02)+s*i*.28,.932,20.92+i*.014,.17,.004,.02)
   chair(b,s*1.62,21.98,0,seatCloth)
   block(0,s*1.62,22.05,1.1,1.1)
   bow3([V(s*.5,.09,21.05),V(s*1.5,.09,20.72),V(s*2.6,.09,20.98)],.014,b,ice,16)
 }
 tablet(b,screens.tactical,0,1.02,21.3,.44,.5,-.5);block(0,0,20.55,6.1,1.5);block(0,0,21.6,.9,.9)

 // ---- Captain. A low horseshoe carries the arms and wraps round behind the chair.
 yield
 slab(b,bone,captainPlan(),.6,.56,.06,true)
 for(const s of [-1,1]){
   slab(b,black,[[s*.72,25.7],[s*1.14,25.66],[s*1.27,25.82],[s*1.3,26.45],[s*.84,26.5]],.63,.05,.015)
   tablet(b,s<0?screens.engine:screens.tactical,s*1.0,.69,26.08,.4,.52,-1.32,-s*.12)
   for(let i=0;i<3;i++)box(b,[ice,beam,amber][i],s*1.05,.637,26.42+i*.055,.22,.006,.022)
 }
 chair(b,0,26.5,0,leather,1.16);block(0,0,26.35,2.5,1.9)
 slab(b,graphite,Array.from({length:48},(_,i)=>[Math.sin(i/48*PI*2)*2.5,26.5+Math.cos(i/48*PI*2)*2.1]),.03,.05,.012)
 const oval=(rx,rz,y,r,mat,z=26.5)=>bow3(Array.from({length:49},(_,i)=>V(Math.sin(i/48*PI*2)*rx,y,z+Math.cos(i/48*PI*2)*rz)),r,b,mat,120)
 oval(2.52,2.12,.022,.016,amber);oval(1.45,1.32,.02,.012,beam,26.55)

 // ---- Rails between the well and the duty stations: curb, warm step light, lit hand rail.
 for(const s of [-1,1]){
   yield;const at=(t,r,y)=>V(s*Math.sin(t)*r,y,23.7-Math.cos(t)*r),t0=.93,t1=2.02,line=(r,y)=>Array.from({length:14},(_,i)=>at(t0+(t1-t0)*i/13,r,y))
   const curb=[];for(let i=0;i<=20;i++){const q=at(t0+(t1-t0)*i/20,4.86,0);curb.push([q.x,q.z])}for(let i=20;i>=0;i--){const q=at(t0+(t1-t0)*i/20,5.3,0);curb.push([q.x,q.z])}
   slab(b,graphite,curb,.17,.17,.03)
   bow3(line(4.83,.085),.013,b,amber);bow3(line(5.33,.085),.013,b,amber);bow3(line(5.08,.98),.034,b,bone);bow3(line(5.055,1.012),.016,b,beam);bow3(line(5.08,.56),.012,b,silver)
   for(let i=0;i<=7;i++){const t=t0+.02+(t1-t0-.04)*i/7,q=at(t,5.08,0);pipe(b,black,[q.x,.15,q.z],[q.x,.97,q.z],.02)}
   for(let i=0;i<5;i++){const q=at(t0+(t1-t0)*(i+.5)/5,5.08,0);block(0,q.x,q.z,.62,.86)}
   // Arcs of light in the deck that lead the eye to the viewer.
   for(const [r,mat] of [[6.15,amber],[3.7,beam]])bow3(Array.from({length:14},(_,i)=>at(.72+1.0*i/13,r,.006)),.014,b,mat)
 }

 // ---- Duty stations along each side, three bays between white ribs.
 // A rib leaves the wall and leans in under the ceiling as an arch, with the dark corner open behind it.
 const ribShape=new T.Shape();ribShape.moveTo(9,0);ribShape.lineTo(9,2.2);ribShape.bezierCurveTo(9,3.62,8.36,4.6,6.9,4.6);ribShape.lineTo(5.9,4.6);ribShape.lineTo(5.95,4.46);ribShape.quadraticCurveTo(7.9,4.36,8.3,3.3);ribShape.lineTo(8.56,1.3);ribShape.quadraticCurveTo(8.5,.4,8.12,0);ribShape.closePath()
 const ribs=creased(new T.ExtrudeGeometry(ribShape,{depth:.34,bevelThickness:.05,bevelSize:.05,bevelSegments:4,curveSegments:16}).translate(0,0,-.17))
 for(const s of [-1,1]){
   box(b,graphite,s*9,2.3,23.3,.2,4.6,15.6)
   for(const z of [17.55,21.9,26.25,30.5]){
     mesh(b,ribs,bone,0,0,z).rotation.y=s>0?0:PI
     for(const k of [-1,1]){const edge=[V(s*8.13,.12,z+k*.235),V(s*8.5,1.2,z+k*.235),V(s*8.25,3.25,z+k*.235),V(s*7.6,4.15,z+k*.235),V(s*6.1,4.42,z+k*.235)];bow3(edge,.012,b,k*s>0?beam:ice,40)}
   }
   for(const [i,z] of [19.72,24.08,28.38].entries()){
     yield;const g=group(b,s*8.9,0,z);g.rotation.y=-s*PI/2
     // Local frame: x along the wall, z into the room.
     rounded(g,black,0,2.32,.06,3.6,1.9,.14,.09);const big=[screens.engine,screens.damage,screens.tactical][i],w=i===1?2.5:2.2
     tablet(g,big,i===1?0:-.52,2.42,.2,w,w/2,-.06)
     if(i!==1)for(let k=0;k<2;k++)tablet(g,k?screens.flight:screens.engine,1.16,2.71-k*.56,.19,.9,.45,-.06)
     // Hood with paired warm slots.
     const hood=slab(g,shell,[[-1.9,-.05],[1.9,-.05],[1.72,.86],[-1.72,.86]],3.62,.2,.05);hood.rotation.x=.12
     for(let k=-2;k<=2;k++)for(const j of [-1,1])box(g,amber,k*.66+j*.06,3.395,.62,.035,.012,.22,.12)
     // Console: white lip, glass top, dark knee panels outlined in light.
     slab(g,bone,[[-1.86,.02],[1.86,.02],[1.8,1.02],[1.1,1.22],[-1.1,1.22],[-1.8,1.02]],.92,.13,.035);slab(g,glass,[[-1.74,.12],[1.74,.12],[1.66,.94],[1.04,1.1],[-1.04,1.1],[-1.66,.94]],.936,.03,.008)
     rounded(g,shell,0,.4,.42,3.5,.76,.78,.05)
     for(const k of [-1,1]){rounded(g,glass,k*.86,.44,.82,1.5,.5,.03,.05);const f=[[-.7,.2],[.7,.2],[.7,-.2],[-.7,-.2],[-.7,.2]].map(([u,v])=>V(k*.86+u,.44+v,.842));for(let q=0;q<4;q++)pipe(g,amber,f[q].toArray(),f[q+1].toArray(),.006)}
     tablet(g,i===1?screens.engine:screens.flight,-.72,1.03,.52,.86,.43,-.92);tablet(g,screens.tactical,.72,1.03,.52,.86,.43,-.92)
     for(let k=0;k<9;k++)box(g,k%4?ice:amber,-1.0+k*.25,.945,.98,.13,.004,.022)
     baton(g,1.62,.92,.5,-.2);baton(g,-1.62,.92,.5,.2)
     block(0,s*8.35,z,2.0,3.9)
     if(i<2){chair(b,s*6.86,z,-s*PI/2,seatCloth);block(0,s*6.86,z,1,1)}
   }
 }

 // ---- After bulkhead: the way out, between two system plots.
 yield
 end(b,0,31,18,'01    /    COMMAND')
 for(const s of [-1,1]){
   const g=group(b,s*5.75,0,30.84);g.rotation.y=PI
   rounded(g,black,0,2.35,0,4.2,2.3,.14,.1);tablet(g,screens.damage,0,2.35,.12,3.5,1.75,0)
   for(const y of [1.12,3.58])box(g,beam,0,y,.075,3.9,.028,.02);rounded(g,shell,0,.5,.12,4.2,.9,.4,.06);box(g,amber,0,.92,.325,3.9,.014,.01)
 }
 return {update(s,p,dt){
   const dark=p.dark||0,power=(1-s.blackout*(.64+.27*Math.cos(s.t*23)))*(1-.8*dark),pulse=s.alert?.75+.25*Math.cos(s.t*4.8):1
   beam.color.set(s.alert?0xffb9a4:0xeaf5ff).multiplyScalar(2.1*power);amber.color.set(s.alert?0xff3a22:0xff9a4c).multiplyScalar(1.7*power*pulse);ice.color.set(s.alert?0xff6a50:0x6cc6ff).multiplyScalar(1.5*power)
   if(dark>0){beam.color.lerp(emergency,dark*.95);ice.color.lerp(emergency,dark*.9);amber.color.lerp(emergency,dark*.6)}
   const live=p.deck===0&&p.z<33&&!p.out
   glassPane.visible=live&&s.blackout<.5&&!(p.dark>.5);if(live)drops.update(dt,p.drops||0,p.air.v);else drops.mesh.visible=false
   if(live)screen.update(s,p)
   wire.g.visible=glassPane.visible&&screen.ship>.02;if(wire.g.visible)wire.update(s,dt,screen.ship)
 }}
}
// The horseshoe in plan: outer edge round the back, inner edge round the chair.
function captainPlan(){
 const out=[[.62,25.4],[1.1,25.36],[1.36,25.6],[1.44,26.25],[1.3,26.9],[.86,27.28],[0,27.42]],inner=[[.52,26.98],[.74,26.62],[.68,26]]
 return [...out,...out.slice(0,-1).reverse().map(([x,z])=>[-x,z]),...inner.slice().reverse().map(([x,z])=>[-x,z]),[0,27.08],...inner]
}
