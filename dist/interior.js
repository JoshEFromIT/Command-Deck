import {dress,potted} from './dress.js'
import {veneer,upholsteryM,serviceDeck,mapped,bulkhead,headliner,floorM,doorM,cloth,pile} from './materials.js'
import {tailoring} from './crew.js'
import {portrait,identity,boots,sleeve,roster} from './faces.js'
import {annex} from './annex.js'
import {T,PI,tau,V,group,rng,paint,lit,finish,mesh,oval,box,cyl,ring,pipe,halo,red,blue,gold,ice,white,ivory,ink,rim,trim,black,silver,bake,rounded,creased,sign,panel} from './art.js'
import {clamp,places,room,decks} from './ship.js'
const rand=rng(135)
const upholstery=upholsteryM,pearl=finish(0xc6d0da,.03,.32),alloy=silver,ash=finish(0x93a3b1,.05,.6),blanket=cloth(0x3f5a70,true),oak=finish(0xc69163,.2,.65)

const deckSurface=floorM
const walnut=veneer
const lightStrip=lit(0xf4faff)
const glowLine=lit(0x62b6ff)
const gloss=finish(0x0a1118,.25,.12)
const runner=pile(0x4c6690)
function plant(p,x,z,size=1){
 shadow(p,x,z,1.77*size,1.77*size,shadowMat)
 potted(p,x,z,size)
}
// Contoured seat: a side profile swept across its width, narrowed toward the headrest and
// wrapped around the sitter. The shell and its cushion share the same sweep.
function sweepSeat(points,width,wrap){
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
const shellShape=sweepSeat([[-.46,.5],[-.2,.41],[.2,.44],[.4,.66],[.47,1.1],[.6,1.72],[.53,1.76],[.39,1.12],[.26,.66],[.1,.55],[-.44,.57]],.92,.62)
const cushionShape=sweepSeat([[-.42,.57],[.1,.555],[.25,.67],[.37,1.12],[.5,1.68],[.41,1.67],[.26,1.13],[.17,.77],[.05,.67],[-.4,.665]],.72,.6)
function seat(p,x,z,turn=0,mat=upholstery){
 shadow(p,x,z,1.7,1.7,shadowMat)
 const g=group(p,x,0,z);g.rotation.y=turn
 cyl(g,rim,0,.035,0,.3,.36,.07,40);cyl(g,silver,0,.25,0,.05,.075,.4,24)
 mesh(g,shellShape,pearl);mesh(g,cushionShape,mat)
 // Spine light on the back of the shell, and slim armrests on swept brackets.
 pipe(g,trim,[0,.78,.452],[0,1.2,.522],.02);pipe(g,glowLine,[0,1.26,.532],[0,1.46,.572],.011)
 for(let s of [-1,1]){rounded(g,ink,.47*s,.9,-.06,.085,.055,.5,.026);pipe(g,trim,[.45*s,.6,.2],[.47*s,.88,.08],.024)}
}
function sofa(p,x,z,yaw){
 shadow(p,x,z,6,2.96,shadowMat)
 const q=group(p,x,0,z);q.rotation.y=yaw
 rounded(q,alloy,0,.31,0,3.6,.48,1.12,.13)
 for(let i=-1;i<=1;i++){
   rounded(q,upholstery,i*1.05,.57,0,1.036,.28,1,.105)
   rounded(q,blanket,i*1.05,.99,.44,1.04,1.13,.37,.16).rotation.x=.17
 }
 for(let s of [-1,1]){rounded(q,ash,s*1.69,.71,0,.32,.73,1.18,.125);rounded(q,pearl,s*1.13,1.0,.08,.65,.56,.22,.1).rotation.z=s*.25}
}
// Structural frame against one side of a passage: an upright that sweeps into the ceiling
// through a continuous fillet, with a light line following the same curve.
function arch(p,mat,side,{x=0,z=0,half,wide=.24,deep=.4,top=4.6,drop=.34,radius=1.1,glow=lightStrip,yaw=0}){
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
const consoleShape=new T.Shape()
consoleShape.moveTo(.1,0);consoleShape.lineTo(-.34,0);consoleShape.quadraticCurveTo(-.46,.5,-.5,1.02);consoleShape.quadraticCurveTo(-.5,1.2,-.36,1.2)
consoleShape.lineTo(.46,.98);consoleShape.quadraticCurveTo(.6,.93,.56,.84);consoleShape.quadraticCurveTo(.2,.74,.1,0)
function consoleBody(p,width,mat){
 const geo=new T.ExtrudeGeometry(consoleShape,{depth:width-.12,bevelThickness:.06,bevelSize:.045,bevelSegments:4,curveSegments:18})
 geo.translate(0,0,-(width-.12)/2);geo.rotateY(-PI/2);creased(geo)
 return mesh(p,geo,mat)
}
function desk(p,x,z,yaw,screen){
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
function ground(p,x,z,w,d,y=0,surface=deckSurface){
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
   box(p,pearl,x+s*w*.36,4.51,z,.6,.12,d)
   box(p,lightStrip,x+s*w*.36,4.446,z,.2,.02,d)
   box(p,ink,x+s*(w*.5-.13),.009,z,.135,.012,d)
 }
}
function wall(p,x,z,w,yaw=0,window=false){
 const q=group(p,x,0,z);q.rotation.y=yaw
 if(!window){
   box(q,pearl,0,2.31,0,w,4.62,.18)
   const times=Math.max(1,Math.round(w/3.5))
   mapped(q,bulkhead,0,2.14,.103,w,4.28,times,1)
   mapped(q,bulkhead,0,2.14,-.103,w,4.28,times,1).rotation.y=PI
   // Handrail on stand-offs.
   for(let side of [-1,1]){
     box(q,trim,0,1.19,.165*side,w,.06,.03);box(q,silver,0,1.145,.158*side,w,.012,.02)
     for(let k=0;k<times*2;k++)box(q,silver,w*((k+.5)/times/2-.5),1.19,.125*side,.05,.035,.06)
   }
 }
 else{
   box(q,ivory,0,.38,0,w,.76,.2);box(q,ivory,0,4.19,0,w,.9,.2)
   for(let y of [.78,3.76])box(q,ink,0,y,0,w,.15,.23)
 }
 box(q,rim,0,.075,0,w,.15,.24);box(q,glowLine,0,.162,0,w,.012,.236)
 // Ceiling cove: a shallow shelf with the light concealed above its edge.
 box(q,pearl,0,4.32,0,w,.36,.46);box(q,lightStrip,0,4.128,0,w,.02,.4)
 const n=Math.max(1,Math.round(w/3.7))
 for(let j=0;j<=n;j++){
   let xx=w*(j/n-.5)
   if(window)oval(q,pearl,xx,2.2,.1,.085,2.3,.17)
 }
}
function instrument(p,x,z,turn,w,screen){
 let g=group(p,x,0,z);g.rotation.y=turn
 rounded(g,gloss,0,2.11,0,w+.12,w*.5+.12,.1,.045)
 panel(g,screen,0,2.11,.09,w,w*.5)
}
function shadow(p,x,z,w,h,mat){
 const o=panel(p,mat,x,.044,z,w,h,-PI/2);o.renderOrder=1
}
const shadowMat=lit(0x000e22,{map:paint(128,128,a=>{
 let grad=a.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.53)');grad.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=grad;a.fillRect(0,0,128,128)
}),transparent:true,depthWrite:false})
export function interior(scene,screens){
 const screen=screens.damage
 const rotors=[],shutters=[],buttons=[]
 const coil=lit(0x70d7ff),coolant=lit(0x8de7de),grow=lit(0xe7fcde)
 const cover=finish(0x263443,.58,.34)
 const control=(p,mat,x,y,z,w,turn,act)=>{
   let g=group(p,x,y,z);g.rotation.y=turn
   rounded(g,cover,0,0,0,w+.23,w/2+.23,.19,.075)
   const face=panel(g,mat,0,0,.101,w,w/2)
   face.userData.keep=true;face.userData.action=act;buttons.push(face)
   return face
 }
 const root=group(scene),cab=group(root,0,0,41.5)
 const levels=decks.map((_,i)=>group(root,0,-i*6,0))
 const rooms=[],obstacles=[],doors=[]
 const block=(d,x,z,w,h)=>obstacles.push([d,x,z,w/2+.28,h/2+.28])
 function gate(d,p,x,z,rot,str,lift=false){
   const g=group(p,x,0,z);g.rotation.y=rot
   for(let s of [-1,1]){
     arch(g,ivory,s,{half:1.92,wide:.26,deep:.42,top:4.6,drop:1.36,radius:.42,glow:glowLine})
     sign(g,str,0,3.66,.226*s,2.5,.3,s===1?0:PI)
   }
   const q=group(levels[d],x,0,z);q.rotation.y=rot
   let leaves=[-1,1].map(s=>{
     let o=group(q,s*.805,0,0)
     box(o,silver,0,1.6,0,1.605,3.22,.116)
     for(let face of [-1,1]){
       mapped(o,doorM,0,1.6,.062*face,1.58,3.18,1,1).rotation.y=face>0?0:PI
       box(o,glowLine,-s*.755,1.6,.064*face,.014,2.6,.01)
     }
     bake(o);return o
   })
   doors.push({d,x,z,lift,leaves,open:0,progress:0})
 }
 function end(p,d,z,w,title){
   for(let s of [-1,1])wall(p,s*(w/4+.89),z,(w-3.56)/2,PI)
   gate(d,p,0,z,0,title)
 }
 for(let d=0;d<decks.length;d++){
   let p=group(levels[d]),start=[31,7][d]??29,length=39-start
   ground(p,0,start+length/2,5.5,length,0,d===2?serviceDeck:deckSurface)
   if(d!==2)box(p,runner,0,.006,start+length/2,2.9,.012,length)
   for(let s of [-1,1]){
     box(p,glowLine,1.52*s,.004,start+length/2,.02,.01,length)
     const port=d===0&&s===1
     if(port){
       wall(p,2.75,32.08,2.16,-PI/2);wall(p,2.75,37.92,2.16,-PI/2)
       gate(0,p,2.75,35,PI/2,'STARBOARD    /    AIRLOCK')
       doors.at(-1).berth=true
     }else if(d!==1)wall(p,2.75*s,start+length/2,length,-s*PI/2)
     for(let z=38.4;z>start;z-=4){
       if(port&&Math.abs(z-35)<2)continue
       if(d===1&&Math.abs(z-15)<2||d===1&&Math.abs(z-31)<2)continue
       arch(p,ivory,s,{z,half:2.72,wide:.3,deep:.46})
     }
     if(d!==1&&!port)instrument(p,2.55*s,start+length/2,-s*PI/2,2.66,d===2?screens.engine:screen)
     if(d===1){
       for(let z of [15,31]){
         sign(p,(s<0?(z===15?'QUARTERS':'MEDICAL'):(z===15?'LOUNGE':'GARDEN')),s*1.93,3.72,z+1.88,1.43,.32,PI)
         sign(p,(s<0?(z===15?'QUARTERS':'MEDICAL'):(z===15?'LOUNGE':'GARDEN')),s*1.93,3.72,z-1.88,1.43,.32,0)
         box(p,rim,s*1.93,3.73,z+1.84,1.52,.43,.072)
         box(p,rim,s*1.93,3.73,z-1.84,1.52,.43,.072)
       }
     }
   }
   if(d===1){
     wall(p,0,7,5.5,0,true)
     sign(p,'02    •    HABITATION',0,3.69,7.25,4.2,.55)
   }
   for(let s of [-1,1])wall(p,2.27*s,39,1.04,PI)
   gate(d,p,0,39,0,'LIFT    /    0'+(d+1),true)
   bake(p)
 }
 ground(cab,0,0,5.5,5)
 for(let s of [-1,1]){wall(cab,s*2.75,0,5,-s*PI/2);control(cab,screens.lift,s*2.51,1.92,0,3.2,-s*PI/2,'lift')}
 wall(cab,0,2.5,5.5,PI);control(cab,screens.lift,0,1.95,2.26,3.87,PI,'lift')
 box(cab,rim,0,.72,2.25,4.76,.09,.12)
 for(let s of [-1,1])wall(cab,s*2.27,-2.5,1.04)
 bake(cab)
 const seals=[-1,1].map(side=>{
   const panel=group(cab,side*2.56,0,-2.305)
   box(panel,cover,0,1.61,0,1.73,3.24,.103)
   mapped(panel,doorM,0,1.56,.058,1.63,3.11,1,1)
   box(panel,ink,side*-.79,1.6,.066,.13,3.17,.02)
   box(panel,trim,side*-.79,1.6,.082,.035,2.94,.01)
   bake(panel);return panel
 })
 box(cab,cover,0,3.89,-2.31,3.6,1.42,.14)
 const indicators=decks.map((title,i)=>{
   const x=(i-2.5)*.52
   sign(cab,'0'+(i+1),x,3.63,-2.225,.47,.24)
   return box(cab,ice,x,3.43,-2.223,.39,.055,.03)
 })
 const purge=[]
 for(const side of [-1,1])for(let i=0;i<9;i++)purge.push(halo(levels[2],side*6.55,3.78,13.4+i*1.75,2.8,3,0xb9fff4,0))

 // Forward command gallery
 const b=group(levels[0])
 for(let s of [-1,1]){
   const arch=new T.CubicBezierCurve3(V(s*8.48,.45,15.47),V(s*8.44,4.16,15.09),V(s*6.24,3.92,15.18),V(0,3.95,15.37))
   mesh(b,new T.TubeGeometry(arch,52,.246,14,false),silver)
   const lip=new T.CubicBezierCurve3(V(s*8.22,.45,15.7),V(s*8.16,4.07,15.43),V(s*6.24,3.78,15.46),V(0,3.78,15.54))
   mesh(b,new T.TubeGeometry(lip,52,.043,8,false),lightStrip)
   const rail=new T.CubicBezierCurve3(V(s*7.87,.96,19.27),V(s*7.94,.96,15.74),V(s*5.24,.98,15.65),V(0,.96,15.65))
   mesh(b,new T.TubeGeometry(rail,50,.036,10,false),trim)
   for(let k=0;k<8;k++){
     const v=rail.getPoint(k*.125)
     cyl(b,silver,v.x,.47,v.z,.024,.041,.95,12)
   }
   box(b,trim,s*5.62,.022,23,.028,.028,15.73)
   box(b,rim,s*5.8,4.41,23,.047,.06,15.55)
 }
 const helmPanel=group(b,0,.946,25.23)
 rounded(helmPanel,ivory,0,-.51,0,.936,.96,.44,.155)
 rounded(helmPanel,ivory,0,.026,.021,1.77,.28,.22,.09).rotation.x=-.63
 rounded(helmPanel,gloss,0,.155,.056,1.684,.623,.09,.04).rotation.x=-.64
 panel(helmPanel,screens.flight,0,.173,.136,1.107,.546,-.64)
 for(let s of [-1,1])for(let j=0;j<5;j++){
   box(helmPanel,j===4?ice:glowLine,s*.7,.05+j*.062,.075+j*.044,.075,.008,.02,-.68)
 }
 block(0,0,25.23,1.76,.62)
 shadow(b,0,25.23,2.42,1.8,shadowMat)
 ground(b,0,23,18,16)
 box(b,runner,0,.005,23,8.6,.01,15.6)
 for(let s of [-1,1]){
   wall(b,s*9,23,16,-s*PI/2,true)
   box(b,pearl,5.96*s,2.24,15.21,.38,5,.52,0,0,-.33*s)
   box(b,lightStrip,5.96*s,2.24,15.48,.055,5,.06,0,0,-.33*s)
   for(let i=0;i<2;i++){
     const x=s*(i?6.5:2.66),z=i?23.6:19.81,rot=-s*(i?.93:.12)
     desk(b,x,z,rot,i?screens.engine:s<0?screens.flight:screens.tactical)
     seat(b,x+Math.sin(rot)*1.14,z+Math.cos(rot)*1.14,rot)
     block(0,x,z,2.58,1);block(0,x+Math.sin(rot)*1.14,z+Math.cos(rot)*1.14,1.15,1.17)
     shadow(b,x,z+.3,4.06,2.54,shadowMat)
   }
   instrument(b,s*5.77,30.72,PI,3.76,screen)
   plant(b,s*7.9,29.45,1.4);block(0,s*7.9,29.45,1.4,1.4)
   for(let j=0;j<3;j++)box(b,lightStrip,s*(4.32+j*.12),.026,24,.052,.032,11.2)
 }
 for(let [y,h] of [[.38,.76],[4.22,.84]])box(b,pearl,0,y,15,18,h,.36)
 for(let y of [.78,3.82])box(b,ink,0,y,15,18,.14,.42)
 end(b,0,31,18,'01    /    COMMAND')
 for(let i=0;i<3;i++){
   ring(b,[ink,ivory,lightStrip][i],0,4.52-i*.128,23,5.47-i*.32,[.36,.25,.117][i])
   ring(b,[rim,ivory,ice][i],0,.008,26,2.24-i*.087,.038)
 }
 cyl(b,upholstery,0,.014,26,2,2,.023,72)
 seat(b,0,26.5);block(0,0,26.5,1.1,1.14)
 for(let s of [-1,1]){
   rounded(b,ivory,.74*s,.67,26.31,.45,.9,1.23,.11)
   panel(b,s<0?screens.engine:screens.tactical,.74*s,1.13,26.31,.37,.69,-PI/2)
 }
 bake(b)
 // Residential and service wings
 for(let j=2;j<6;j++){
   const s=j%2?1:-1,z=j<4?15:31,x=s*8.875
   let p=rooms[j]=group(levels[1])
   ground(p,x,z,12.25,16)
   wall(p,15*s,z,16,-s*PI/2,true)
   for(let dir of [-1,1]){
     wall(p,x,z+dir*7.99,12.25,dir===1?PI:0)
     wall(p,s*2.75,z+dir*4.9,6.2,-s*PI/2)
   }
   gate(1,p,s*2.75,z,PI/2,places[j].toUpperCase())
   instrument(p,s*3.05,z+4.5,s*PI/2,3.6,screens.habitat)
   let rug=box(p,j===2?upholstery:cloth(0x8296aa,true),x,.013,z,9.1,.018,12.5)
   for(let side of [-1,1]){
      box(p,ash,x+side*4.38,.027,z,.063,.007,12.22)
      box(p,ash,x,.027,z+side*6.08,8.79,.007,.056)
      box(p,trim,x+side*4.25,.025,z,.026,.004,12.1)
   }
   for(let dir of [-1,1]){plant(p,s*13.79,z+6.7*dir,1.53);block(1,s*13.79,z+6.7*dir,1.3,1.3)}
   if(j===2){
     for(let i=0;i<4;i++){
       rounded(p,alloy,-4.11-i*1.37,1.61,7.55,1.32,3.11,.88,.08)
       box(p,silver,-4.37-i*1.37,1.5,8.02,.034,.53,.07)
     }
     block(1,-6.2,7.63,6.54,1.23)
     shadow(p,-10,10.7,7.8,8.33,shadowMat)
     rounded(p,rim,-10,.35,10.7,3.7,.62,4.36,.14)
     rounded(p,pearl,-10,.79,10.7,3.65,.4,4.3,.18)
     rounded(p,upholstery,-10,1.04,8.53,3.88,2.03,.24,.11)
     rounded(p,blanket,-10,1,11.48,3.66,.24,2.86,.115)
     rounded(p,ash,-10,1.12,12.24,3.69,.13,.8,.062)
     block(1,-10,10.64,3.85,4.85)
     for(let dir of [-1,1]){
       rounded(p,pearl,-10+dir*.82,1.16,9.31,1.51,.32,.94,.153).rotation.x=.19
       rounded(p,walnut,-10+dir*2.35,.47,9.34,.81,.91,1.08,.085)
       cyl(p,white,-10+dir*2.35,1.29,9.34,.22,.25,.46)
       block(1,-10+dir*2.35,9.34,.8,1)
     }
     sign(p,'CAPTAIN   /   PRIVATE',-10,2.88,7.16,4.65,.52)
     sofa(p,-10,20.5,0);block(1,-10,20.5,3.68,1.23)
     rounded(p,walnut,-10,.5,18.58,2.5,.23,1,.094);block(1,-10,18.58,2.51,1.04)
     // Motorized slats follow the privacy switch at the writing desk.
     for(let k=0;k<4;k++){
       let blind=group(levels[1],-14.65,3.72,9+k*4)
       for(let j=0;j<16;j++){
         box(blind,walnut,0,-.093-j*.18,0,.068,.155,3.8)
         box(blind,cover,-.045,-.106-j*.18,0,.045,.186,3.8)
       }
       bake(blind);blind.scale.y=.03;shutters.push(blind)
     }
     for(let i=0;i<3;i++){
       box(p,walnut,-5.18,1+i*.54,12,3.7,.075,.4,0,PI/2)
       for(let j=0;j<11;j++)box(p,[cover,trim,blanket,ash][j%4],-5.18,1.23+i*.54,10.6+.25*j,.3,.32+.08*rand(),.2)
     }
     box(p,cover,-5.18,1.38,12,.36,2.76,3.7);block(1,-5.18,12,.58,3.7)
     desk(p,-5.8,21.67,PI,screens.habitat);
     sign(p,'OBSERVATION  /  SHUTTERS',-5.8,2.57,22.83,3.43,.42,PI);seat(p,-5.8,20.36,PI);block(1,-5.8,21,2.53,2.1)
   }else if(j===3){
     for(let dir of [-1,1]){
       sofa(p,11,z+dir*5,dir===1?0:PI);block(1,11,z+dir*5,3.66,1.21)
       shadow(p,11,z+dir*3.29,4.56,4.32,shadowMat);shadow(p,11,z+dir*3.29,1.93,1.93,shadowMat)
       cyl(p,walnut,11,.79,z+dir*3.29,1.2,1.14,.135)
       cyl(p,ivory,11,.42,z+dir*3.29,.22,.51,.77)
       for(let off of [-1,1]){cyl(p,pearl,11+off*.59,.96,z+dir*3.29,.091,.081,.21,12);cyl(p,ink,11+off*.59,1.07,z+dir*3.29,.08,.08,.01,12)}
       block(1,11,z+dir*3.29,2.45,2.45)
     }
     rounded(p,upholstery,6,.58,10,4.71,1.1,1.22,.095)
     rounded(p,walnut,6,1.17,10,4.98,.14,1.39,.061)
     for(let i=0;i<4;i++){let xx=4.24+i*1.13;cyl(p,silver,xx,.41,11.43,.065,.24,.78);cyl(p,blanket,xx,.83,11.43,.34,.31,.12)}
     block(1,6,10.7,5.19,2.47)
     for(let i=0;i<4;i++){
       box(p,oak,6,.78+i*.49,7.44,5.4,.064,.62)
       for(let k=0;k<12;k++)cyl(p,[pearl,trim,ink,blanket][(k+i)%4],3.78+k*.39,.99+i*.49,7.46,.065,.099,.33,9)
     }
     sign(p,'ORBIT     /     MESS',6,3.12,7.17,4.32,.6)
     plant(p,5,21,1.8);block(1,5,21,1.56,1.56)
   }else if(j===4){
     for(let x of [-6.59,-11.88])for(let dir of [-1,1]){
       const zz=z+dir*4.4
       shadow(p,x,zz,4.42,6.6,shadowMat)
       rounded(p,silver,x,.55,zz,1.21,.93,3.31,.27);rounded(p,pearl,x,1.04,zz,1.97,.42,3.96,.19)
       rounded(p,blanket,x,1.31,zz,1.66,.17,3.61,.08)
       rounded(p,pearl,x,1.51,zz+dir*1.21,1.25,.28,.67,.127)
       ring(p,ivory,x,1.33,zz+dir*.31,1.23,.19,0,PI)
       ring(p,glowLine,x,1.33,zz+dir*.31,1.035,.037,0,PI)
       block(1,x,zz,2.6,4.08)
     }
     control(p,screens.habitat,-9.2,1.92,23.26,3.45,0,'medical')
     sign(p,'EMERGENCY OXYGEN',-9.2,3.28,23.22,3.45,.38)
     for(let x of [-11.8,-6.6]){
       cyl(p,pearl,x,1.3,23.77,.36,.36,2.6)
       cyl(p,coolant,x,1.96,23.77,.37,.37,.49)
       cyl(p,alloy,x,2.72,23.77,.14,.33,.26)
       pipe(p,rim,[x,2.85,23.77],[x,2.85,23.16],.065)
       block(1,x,23.77,.82,.89)
     }
   }else{
     for(let dir of [-1,1])for(let xx of [6.71,11.85]){
       const zz=z+dir*4.51
       shadow(p,xx,zz,5,8.1,shadowMat)
       rounded(p,pearl,xx,.41,zz,2.6,.84,5.23,.18)
       box(p,ink,xx,.85,zz,2.31,.07,4.89)
       for(let i=0;i<6;i++){
         let s=group(p,xx+(i%2?.54:-.54),.88,zz-1.64+Math.floor(i/2)*1.63)
         plant(s,0,0,.66+rand()*.4)
       }
       box(p,grow,xx,3.7,zz,2,.1,4.45)
       block(1,xx,zz,2.65,5.25)
     }
     sign(p,'AIR  /  BIOFILTRATION',9.22,3.28,23.16,3.41,.41)
     instrument(p,12.21,23.26,0,2.89,screens.habitat)
     for(let dir of [-1,1])for(let x of [6.71,11.85]){
       const zz=z+dir*4.51
       for(let side of [-1,1]){
         for(let dz of [-2.32,2.32])pipe(p,alloy,[x+side*1.15,.6,zz+dz],[x+side*1.15,4.5,zz+dz],.041)
         box(p,cover,x+side*1.12,3.74,zz,.16,.24,4.9)
         box(p,coolant,x+side*1.32,.72,zz,.05,.055,4.82)
         pipe(p,alloy,[x+side*.47,2.7,zz-2.23],[x+side*.47,2.7,zz+2.23],.034)
         for(let k=-2;k<=2;k++)cyl(p,trim,x+side*.47,2.62,zz+k,.05,.08,.12,9)
       }
     }
   }
   bake(p)
 }
 const sprayGeo=new T.BufferGeometry(),sprayPoints=[]
 for(let x of [6.71,11.85])for(let z of [26.49,35.51])for(let j=0;j<100;j++)sprayPoints.push(x+(j%2?.47:-.47)+rand()*.34-.17,1.14+rand()*1.44,z+j%5-2+rand()*.18-.09)
 sprayGeo.setAttribute('position',new T.Float32BufferAttribute(sprayPoints,3))
 const mist=new T.Points(sprayGeo,new T.PointsMaterial({color:0xc1e6ed,size:.029,transparent:true,opacity:.64,depthWrite:false}))
 levels[1].add(mist)
 // Central power plant
 const e=group(levels[2])
 ground(e,0,20.5,20,17,0,serviceDeck);end(e,2,29,20,'03   /   ENGINEERING')
 wall(e,0,12,20,0)
 for(let s of [-1,1]){
   wall(e,10*s,20.5,17,-s*PI/2)
   // Twin horizontal injector banks, service rails and coolant manifolds.
   const x=8.44*s
   cyl(e,cover,x,2.14,20.42,1.11,1.11,15.76,48,PI/2)
   for(let i=0;i<9;i++){
     const z=13.4+1.75*i
     cyl(e,i%3===0?alloy:rim,x,2.14,z,1.32,1.32,.57,36,PI/2)
     ring(e,i%2?coil:coolant,x,2.14,z+.35,1.17,.048,0)
     ring(e,ash,x,2.14,z-.34,1.19,.036,0)
     box(e,cover,x,.56,z,2.33,1.07,.76)
     box(e,silver,x,3.93,z,.64,1.29,.28)
     for(let j=0;j<12;j++){
       let a=j*PI/6
       box(e,alloy,x+1.29*Math.cos(a),2.14+1.29*Math.sin(a),z,.18,.23,.42,0,0,a)
     }
   }
   block(2,x,20.5,2.96,16.71)
   for(let k=0;k<5;k++){
     const a=6.05+.29*k
     pipe(e,k%2?trim:alloy,[s*a,4.13,12.3],[s*a,4.13,28.68],.11)
     pipe(e,k%2?trim:alloy,[s*a,4.13,12.3],[s*a,.17,12.3],.11)
   }
   for(let k=0;k<3;k++){
     box(e,cover,s*6.67,.74+k*.15,20.5,.12,.113,15.1)
     box(e,k===2?coolant:silver,s*6.58,.74+k*.15,20.5,.06,.053,15.1)
   }
   for(let j=0;j<9;j++)cyl(e,alloy,s*6.63,.55,13.1+1.85*j,.048,.084,1.15,8)
   for(let j=0;j<41;j++)box(e,j%5?cover:trim,s*6.48,.036,12.68+j*.39,.21,.015,.143,0,.57*s)
   const yaw=-s*.31
   desk(e,4.99*s,23.54,yaw,screens.engine);block(2,4.99*s,23.54,2.6,1.53)
   sign(e,s<0?'PORT   /   COOLANT':'STBD   /   PURGE',4.99*s,2.31,23.26,2.85,.36,yaw)
   instrument(e,4.3*s,12.25,0,4.6,s<0?screen:screens.engine)
   for(let z of [15,20,26])pipe(e,cover,[s*6.5,4.11,z],[s*2,4.11,19.58],.134)
 }
 shadow(e,0,19.58,10,10,shadowMat)
 for(let y of [.34,4.17]){
   cyl(e,ivory,0,y,19.58,2.68,2.68,.71,64)
   ring(e,ink,0,y,19.58,2.67,.088)
 }
 cyl(e,coil,0,2.23,19.58,1.52,1.52,3.7,56)
 for(let i=0;i<3;i++){
   const rot=group(levels[2],0,1.2+i*1.05,19.58)
   rotors.push(rot)
   for(let j=0;j<28;j++){
     let a=j*tau/28
     box(rot,j%7===0?trim:cover,1.61*Math.sin(a),0,1.61*Math.cos(a),.29,.72,.19,0,a,.18)
   }
   for(let k of [-1,1])ring(rot,alloy,0,k*.398,0,1.65,.095)
   bake(rot)
 }
 for(let j=0;j<10;j++){
   let a=tau*j/10
   const x=2.24*Math.sin(a),z=19.58+2.24*Math.cos(a)
   cyl(e,rim,x,2.1,z,.137,.158,4.13,16)
   for(let y of [.79,1.7,2.83,3.68])cyl(e,alloy,x,y,z,.203,.203,.17,12)
 }
 control(e,screens.engine,0,1.69,22.24,2.7,0,'patch')
 sign(e,'INJECTOR   /   FIELD REPAIR',0,2.74,22.28,3.27,.37)
 for(let y of [.26,4.15])ring(e,coil,0,y,19.58,2.72,.05)
 block(2,0,19.58,5.51,5.51)
 bake(e)
 dress(levels,rooms,block)
 // The lock is part of the command corridor. Its second leaf is the station side.
 const pier=group(levels[0])
 ground(pier,10.375,35,15.25,4)
 for(let s of [-1,1]){
   wall(pier,10.375,35+s*2,15.25,s===1?Math.PI:0,true)
   box(pier,rim,10.375,1,35+s*1.8,15.25,.105,.109)
   box(pier,gold,10.375,.026,35+s*1.35,15.25,.025,.076)
   for(let k=0;k<7;k++){
     const x=3.7+k*2.2
     box(pier,alloy,x,2.11,35+s*1.85,.23,4.34,.27)
     box(pier,pearl,x,3.82,35+s*1.43,.22,1.41,.32,s*.84)
     box(pier,lightStrip,x,4.22,35,.18,.08,2.64)
     box(pier,glowLine,x,.75,35+s*1.69,.071,1.23,.05)
   }
   wall(pier,18,35+s*5.42,7.16,PI/2)
   wall(pier,26,35+s*9,16,s===1?PI:0,true)
   box(pier,walnut,26,.019,35+s*7.36,15.84,.028,.88)
   sofa(pier,27,35+s*6.94,s===1?0:PI);block(0,27,35+s*6.94,3.72,1.28)
   cyl(pier,walnut,27,.72,35+s*5.29,1.04,.99,.13)
   cyl(pier,rim,27,.38,35+s*5.29,.18,.52,.68)
   shadow(pier,27,35+s*5.29,3.3,3.3,shadowMat)
   block(0,27,35+s*5.29,2.1,2.1)
   for(let x of [20.11,32.33]){
     plant(pier,x,35+s*7.3,1.41)
     block(0,x,35+s*7.3,1.38,1.38)
   }
   for(let i=0;i<4;i++){
     let angle=i*Math.PI/2+Math.PI/4
     let x=26+6.4*Math.sin(angle),z=35+6.4*Math.cos(angle)
     if(s===1){
       cyl(pier,ivory,x,2.27,z,.52,.37,4.54)
       ring(pier,trim,x,1.27,z,.429,.049)
       cyl(pier,ink,x,.32,z,.48,.61,.64)
       block(0,x,z,1,1)
     }
   }
 }
 ground(pier,26,35,16,18)
 wall(pier,34,35,18,-PI/2,true)
 gate(0,pier,18,35,PI/2,'HAVEN    /    07')
 doors.at(-1).berth=true;doors.at(-1).station=true
 for(let i=0;i<3;i++){
   ring(pier,[silver,ink,ice][i],26,4.29,35,6.63-i*.27,.194-i*.067)
   ring(pier,[ink,trim,lightStrip][i],26,.047,35,4.24-i*.12,.038)
 }
 rounded(pier,rim,31.25,.62,35,1.5,1.15,4.5,.23)
 rounded(pier,walnut,31.25,1.21,35,1.66,.16,4.64,.07)
 instrument(pier,31.38,35,-PI/2,2.55,screen)
 sign(pier,'HAVEN     /     SHIP SERVICES',31.43,3.37,35,4.53,.53,-PI/2)
 block(0,31.25,35,1.7,4.66)
 for(let z of [30.56,39.44])instrument(pier,18.29,z,PI/2,3.17,screen)
 for(let i=0;i<4;i++)box(pier,ice,5.6+3*i,.045,35,.39,.023,.105)
 bake(pier)

 const special=annex({levels,ground,end,wall,seat,desk,plant,instrument,screen,block,sofa,shadow,shadowMat})
 const people=populate(levels)
 const cabinLight=new T.PointLight(0xffe8cb,9.6,9)
 root.add(cabinLight)
 return {root,levels,cab,people,special,doors,buttons,blockers:obstacles,
   canMove(x,z,d,docked=false,physical=false){
     if(physical)for(const door of doors){
       if(door.d!==d)continue
       let along=Math.abs(z-door.z),across=Math.abs(x-door.x)
       if(door.x!==0)[across,along]=[along,across]
       if(along<.26&&across<1.83&&across+.24>door.open*1.64)return false
     }
     if(d===0&&docked&&x>1.8&&(z>32.8||x>=17.6)){
       if(x>33.44||z<26.48||z>43.52)return false
       if(x<18.4){
         const narrow=x<3.35||x>17.48
         if(Math.abs(z-35)>(narrow?1.26:1.38))return false
       }
       return !obstacles.some(([floor,cx,cz,w,h])=>d===floor&&Math.abs(cx-x)<w&&Math.abs(cz-z)<h)
     }
     if(z>43.08)return false
     if(z>=38.62){
       if(z<39.38&&Math.abs(x)>1.34)return false
       return Math.abs(x)<2.18
     }
     if(d===1){
       if(z<7.48||Math.abs(x)>14.36)return false
       if(Math.abs(Math.abs(x)-2.75)<.39&&Math.min(Math.abs(z-15),Math.abs(z-31))>1.31)return false
       if(Math.abs(x)>2.36&&Math.abs(z-23)<.43)return false
     }else{
       let end=d===0?31:29
       if(z<(d===0?15.53:12.47)||Math.abs(x)>(z>end?1.83:d===0?8.43:9.42))return false
       if(Math.abs(z-end)<.45&&Math.abs(x)>1.27)return false
     }
     return !obstacles.some(([floor,cx,cz,w,h])=>d===floor&&Math.abs(cx-x)<w&&Math.abs(cz-z)<h)
   },
   update(s,p,dt){
     const {deck,x,z,lift}=p
     const visible=room(x,z,deck)
     cabinLight.color.set(deck===2?0xc9f0c3:deck===1?0xffdec0:0xffebd6)
     cabinLight.intensity=(visible===2&&s.shade?2.8:deck===2?7.4:9.6)*(1-s.blackout*.8)
     cabinLight.position.set(x,p.levelY+3.5,z-1.65)
     lightStrip.color.set(s.alert?0xff8b66:0xeef7ff).multiplyScalar(1.7*(1-s.blackout*(.64+.27*Math.cos(s.t*23))))
     glowLine.color.set(s.alert?0xff5726:0x62b6ff).multiplyScalar(s.alert?.71+.27*Math.cos(s.t*4.8):1)
     for(let d=0;d<decks.length;d++)levels[d].visible=d===deck
     for(let j=2;j<=5;j++)rooms[j].visible=deck===1&&(visible===j||visible===1||visible===9||Math.abs(x)<6)
     cab.visible=z>32;cab.position.y=p.levelY;const seal=lift?.seal??0
     seals.forEach((leaf,i)=>{leaf.visible=seal>0;leaf.position.x=(i?1:-1)*(.864+1.75*(1-seal))})
     indicators.forEach((o,i)=>o.material=Math.round(-p.levelY/6)===i?gold:rim)
     if(deck===1){
       for(const blind of shutters)blind.scale.y+=(Number(s.shade)*.97+.03-blind.scale.y)*Math.min(1,dt*3)
       mist.visible=s.farm>0
       grow.color.set(s.farm?0xb1ffa8:0xfff3e0)
       if(mist.visible){
         const pos=sprayGeo.attributes.position
         for(let j=0;j<pos.count;j++){const y=pos.getY(j)-dt*1.62;pos.setY(j,y<1.14?2.58:y)}
         pos.needsUpdate=true
       }
     }
     if(deck===2){
       purge.forEach((o,j)=>{
         const t=s.t-(s.purged??-99)-(j%9)*.075
         o.visible=t>=0&&t<2.1
         if(o.visible){o.position.y=3.78-t*.98;o.scale.set(2+t,3+t,1);o.material.opacity=Math.sin(t*PI/2.1)*.69}
       })
       coil.color.set(s.heat>=85?0xff6c35:s.hp.drive<50?0xffb254:0x7fe3f2).multiplyScalar(.69+.15*Math.sin(s.t*4)+s.speedNow*.003)
       coolant.color.set(s.cooling?0x9ff2ff:0x4f93b4)
       rotors.forEach((g,j)=>g.rotation.y+=dt*(j===1?-1:1)*(.16+s.speedNow*.009)*s.hp.drive/100)
     }
     pier.visible=!!p.docked
     people.update(deck,s,dt,p);special.update(s,p)
     for(let g of doors){
       if(g.d!==deck)continue
       if(g.station)g.leaves[0].parent.visible=!!p.docked
       let near=(a,b)=>Math.hypot(a-g.x,b-g.z)<3.9
       const open=(!g.berth||p.docked)&&(!lift||lift.seal<.99&&lift.to===deck)&&(near(x,z)||people.walkers.some(o=>o.d===deck&&near(o.g.position.x,o.g.position.z)))
       g.progress=clamp(g.progress+(open?2.15:-1.84)*dt,0,1)
       g.open=g.progress*g.progress*(3-2*g.progress)
       g.leaves.forEach((leaf,i)=>leaf.position.x=(i?1:-1)*(.805+1.64*g.open))
     }
   }
 }
}

function populate(levels){
 const uniforms=[0x1c2c44,0x3f5f84,0x9fadbb,0x2c3641,0x2b4a6c].map(c=>cloth(c))
 const assignment=[1,3,7,4,2,5,6,2,7,4,1,0,5,6,3,1,5,4,1,6,0,3,5]
 let walkers=[],all=[]
 function member(d,x,z,i,path=null,rot=0){
   const g=group(levels[d],x,0,z);g.rotation.y=rot
   const id=assignment[all.length]??(i%8),woman=[1,2,4,6].includes(id)
   const body=group(g),skin=identity(id),jacket=uniforms[i%5]
   const legs=[],arms=[],shins=[],elbows=[]
   const scale=(woman?.926:.982)+rand()*.061;g.scale.set(scale*(woman?.934:1),scale,scale)
   shadow(g,0,0,1.22,.91,shadowMat)
   shadow(g,0,0,.68,.49,shadowMat)
   let chest=group(body,0,.91,0)
   function form(parent,material,xy,ratio){
     let m=mesh(parent,new T.LatheGeometry(xy.map(p=>new T.Vector2(...p)),18),material)
     m.scale.z=ratio;return m
   }
   form(chest,jacket,[[0,-.104],[.17,-.10],[.173,.02],[.146,.15],[.194,.34],[.206,.44],[.174,.491],[.078,.536],[0,.55]],.67)
   cyl(chest,ink,0,.04,0,.169,.175,.057,18).scale.z=.77
   cyl(chest,skin,0,.581,0,.065,.069,.169,18)
   for(let dir of [-1,1]){
     const s=dir
     oval(chest,jacket,s*.142,.429,0,.116,.077,.104).rotation.z=-s*.17
     pipe(chest,ink,[s*.153,.129,.026],[s*.178,.372,.055],.008)
     pipe(chest,rim,[s*.059,.437,-.113],[s*.151,.437,-.081],.009)
     for(let j=0;j<3;j++)pipe(chest,rim,[s*.082,.082+j*.023,.109],[s*.159,.068+j*.026,.029],.004)
     box(chest,ink,s*.153,.039,0,.062,.081,.078)
   }
   cyl(chest,ink,0,.521,0,.097,.105,.059,18)
   pipe(chest,silver,[-.16,.46,.083],[.16,.46,.083],.009)
   pipe(chest,gold,[.07,.36,.12],[.142,.36,.095],.009)
   const head=group(body,0,1.54,.01)
   portrait(head,id)
   const division=[white,ice,trim,ice,white][i%5]
   tailoring(chest,arms,division,i)
   for(let side of [-1,1]){
     let leg=group(body,side*.089,.89,0),shin=group(leg,0,-.426,0)
     boots(leg,shin,side,jacket)
     const arm=group(body,side*.211,1.341,0),elbow=group(arm,side*.015,-.267,0)
     sleeve(arm,elbow,side,jacket,skin,division)
     legs.push(leg);shins.push(shin);arms.push(arm);elbows.push(elbow)
     bake(elbow)
   }
   bake(head);bake(chest)
   let actor={id,d,g,legs,arms,shins,elbows,chest,head,body,path,step:rand()*6,i:0,wait:0,pace:0,phase:rand()*6.3}
   if(path)walkers.push(actor);all.push(actor)
 }
 // Off-center lanes leave the captain a clear walking route.
 member(0,-3.65,21,1,null,PI-.39);member(0,3.62,21,3,null,PI+.38)
 member(0,5.4,25.21,0,null,PI-.6);member(0,-5.49,25.25,4,null,PI+.65)
 member(0,-1,27,2,[[-2,28],[-4.6,28.86],[-2,28.26],[-1,27],[-1,22.5],[.99,22.5],[1.4,28],[.58,31.5],[.58,35],[-.6,35],[-.6,31.4],[-1,28]])
 member(0,4.55,18,4,[[1.35,18],[-5.9,18],[-7,19],[-5.9,18],[4.55,18]])
 member(1,1,11,0,[[.82,15],[6,15],[8.75,15],[5,15],[.81,15],[.81,31],[6.4,31],[10.8,31],[.8,31],[.81,11]])
 member(1,-.71,33,2,[[-.7,31],[-9,31],[-4.5,31],[-.71,31],[-.71,9],[-.71,36]])
 member(1,11,15,3,[[13,15],[10,15],[8,14],[8,16],[10,15]])
 member(1,8.8,27,1,[[9.22,27],[9.22,35],[9.22,31],[12,31],[9.22,31]])
 member(1,-9,29,4,[[-9,25],[-9,34],[-9,31],[-13,31],[-9,31]])
 member(2,1,27,3,[[4.71,25],[6.47,21],[4,15],[0,14.53],[-4,15],[-6.49,21],[-4.9,25],[1,27],[.71,35],[.72,27]])
 member(2,-3.56,24.45,1,null,PI-.35);member(2,3.92,24.92,0,null,PI+.42)
 member(0,30.4,37.77,4,null,-1.68)
 member(0,24,32,1,[[23,35],[25,38],[29,38],[29,32],[24,32]])
 member(0,23.5,36,2,[[23.6,39],[23.6,32],[28,32],[23.5,32]])
 for(const d of [3,4,5]){
   member(d,1,34,d,[[.7,28],[1.94,24.4],[2.24,14.5],[-2.24,14.5],[-2.24,25],[-.7,28],[-.7,37],[.7,37]])
   member(d,8.23,16.3,d+1,[[8.23,25],[8.23,14],[8.23,20]])
 }
 return {walkers,all,closest(p,camera){
   if(!p.walk||p.ground||p.out||p.route||p.seat||p.lift)return null
   let best=null,score=99
   for(let a of all){
     if(!a.g.visible||a.d!==p.deck)continue
     let {x,z}=a.g.position
     let dist=Math.hypot(x-p.x,z-p.z)
     if(dist>3.85||room(x,z,p.deck)!==room(p.x,p.z,p.deck))continue
     let at=V(x,p.levelY+1.52*a.g.scale.y,z).project(camera)
     if(at.z<0||at.z>=1||Math.abs(at.x)>.55||Math.abs(at.y)>.72)continue
     let rank=dist+Math.abs(at.x)*2
     if(rank<score){score=rank;best={action:'officer',id:room(x,z,p.deck),officer:a.id,name:'Talk to '+roster[a.id][0].split(' ')[0],active:true,u:(at.x+1)*.5,v:(1-at.y)*.5}}
   }
   return best
 },update(deck,s,dt,p){
   for(const a of all){
     if(a.d!==deck)continue
     if(a.d===0&&a.g.position.x>17&&!p.docked){a.g.visible=false;continue}
     const prox=Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z)
     a.g.visible=prox>.42
     const interest=prox<3.5&&p.walk&&room(p.x,p.z,deck)===room(a.g.position.x,a.g.position.z,deck)
     const bearing=Math.atan2(p.x-a.g.position.x,p.z-a.g.position.z)-a.g.rotation.y
     const turn=Math.atan2(Math.sin(bearing),Math.cos(bearing))
     let speed=0
     if(a.path){
       let point=a.path[a.i],dx=point[0]-a.g.position.x,dz=point[1]-a.g.position.z,r=Math.hypot(dx,dz)
       if(interest&&prox<1.66&&Math.abs(turn)<1.6&&!s.alert){a.wait=.23}
       else if(a.wait>0)a.wait-=dt
       else if(r<.08){a.i=(a.i+1)%a.path.length;if(a.i%3===0)a.wait=.75+rand()*2}
       else{
         speed=(s.alert?1.98:1.22)*(1-.49*s.hit*s.energy)
         if(interest&&prox<1.22&&Math.abs(turn)<1.38)speed*=.18
         a.step+=Math.min(dt*speed,r)*4.62
         let angle=Math.atan2(dx,dz)-a.g.rotation.y
         a.g.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*8))
         a.g.position.x+=dx/r*Math.min(speed*dt,r);a.g.position.z+=dz/r*Math.min(speed*dt,r)
       }
     }
     let blend=1-Math.exp(-dt*6.1)
     a.pace+=((speed>0?1:0)-a.pace)*blend
     let stride=a.pace,brace=s.hit*s.energy,idle=s.t*1.32+a.phase
     const watch=interest&&Math.abs(turn)<2.44
     const target=watch?clamp(turn,-1.12,1.12):.24*Math.sin(idle*.59)+.082*Math.sin(idle*1.02)
     a.head.rotation.y+=(target-a.head.rotation.y)*blend
     a.head.rotation.x+=( (watch?-.055:(!a.path?.125:.003)+.056*Math.cos(idle))+.195*brace-a.head.rotation.x)*blend
     a.head.rotation.z=.031*Math.sin(idle)+brace*.1
     a.body.position.y=-stride*(.012+.012*Math.cos(a.step*2))+.003*Math.sin(idle*1.8)-brace*.053
     a.body.position.x=.022*Math.cos(a.step)*stride
     a.body.rotation.z=.019*Math.sin(a.step)*stride+.011*Math.sin(idle)
     a.chest.rotation.y=.119*Math.sin(a.step)*stride+a.head.rotation.y*.21
     a.chest.rotation.x=.041*stride+.009*Math.cos(idle)+brace*.188
     for(let j=0;j<2;j++){
       const phase=a.step+j*PI,k=Math.sin(phase)*stride*(s.alert?.492:.359)
       const limb=j?1:-1,bent=Math.max(0,-Math.cos(phase))
       a.legs[j].rotation.x=k-(.084+.26*bent*bent)*stride-brace*.18
       a.shins[j].rotation.x=brace*.31+stride*(.13+.69*bent*bent)
       a.arms[j].rotation.x=-k*.83+(a.path?.029:-.27+.08*Math.sin(idle+j))-.38*brace
       a.arms[j].rotation.z=limb*(.066+.029*Math.cos(idle)+brace*.14)
       a.elbows[j].rotation.x=(a.path?-.19-.12*stride-.21*Math.max(0,k):-.89+.08*Math.sin(idle*1.7+j))-.43*brace
     }
   }
 }}
}
