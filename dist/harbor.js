import {T,group,mesh,paint,lit,finish,box,oval,pipe,cyl,ring,halo,ivory,ice,trim,ink,gold,silver,red,white,rim,PI,tau,bake,rng} from './art.js'
import {clamp} from './ship.js'
import {hardpoints} from './hullform.js'
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export const portTrip=t=>t==='dock'||t==='undock'
export const entryTrip=t=>['land','launch','cruise','return','climb'].includes(t)
export function dockingState(p){
 const f=p.trip?.fraction||0
 const stage=p.trip?.type==='dock'?f:p.trip?.type==='undock'?1-f:p.docked?1:0
 const close=smooth(stage/.72)
 const extend=smooth((stage-.69)/.22)
 const dx=67*(1-close),dz=108*(1-smooth(stage/.61)),dy=9*(1-close)
 return {stage,close,extend,dx,dz,dy,gap:Math.hypot(3.8*(1-extend)+dx,dz,dy)}
}
// Distance from the airlock collar to the centre of the station's rotor.
const reach=34.73,[lockX,lockY,lockZ]=hardpoints.dock
export function harbor(scene,hull){
 const port=group(scene),rotor=group(port),core=group(port),coupling=group(port),socket=group(hull,lockX-.16,lockY,lockZ),rand=rng(7934)
 socket.rotation.z=-PI/2
 cyl(socket,ink,0,.03,0,.66,.95,.35)
 cyl(socket,ivory,0,.2,0,.62,.62,.16)
 ring(socket,gold,0,.29,0,.49,.04)
 cyl(socket,rim,0,.298,0,.41,.41,.026)
 bake(socket)
 const windows=paint(2048,256,(c,w,h)=>{
   c.fillStyle='#1c2a41';c.fillRect(0,0,w,h)
   for(let i=0;i<152;i++)for(let j=0;j<9;j++){
     c.fillStyle=rand()>.43?(rand()>.35?'#bddef4':'#ffdfa5'):'#3e5773'
     c.fillRect(i*13.5+1,j*28+6,rand()*4+7,16)
   }
   for(let i=0;i<24;i++){
     c.fillStyle='#243048';c.fillRect(i*85.3,0,6,h)
   }
 })
 const glass=lit(0xffffff,{map:windows})
 const cells=paint(512,512,(a,w,h)=>{
   a.fillStyle='#152e57';a.fillRect(0,0,w,h)
   for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      a.fillStyle=rand()>.5?'#2c4b74':'#30588a';a.fillRect(i*43,j*43,41,41)
      a.fillStyle='#6a8cac';a.fillRect(i*43+20,j*43,1,41)
   }
 })
 const solar=finish(0xccccff,.4,.32,{map:cells})
 // Local Y is the spindle. The ship approaches axially from the left.
 core.rotation.z=-PI/2
 rotor.rotation.order='ZYX';rotor.rotation.z=-PI/2
 for(let side of [-1,1]){
   cyl(core,silver,0,side*2,0,6.3,6.3,3.2,64)
   cyl(core,glass,0,side*4,0,5.4,5.4,1.2,64)
   cyl(core,ivory,0,side*6,0,4.7,4.7,3.1,64)
   ring(core,ice,0,side*6.6,0,4.76,.134)
   cyl(core,ink,0,side*11,0,3.2,3.2,7.4,48)
   for(let j=0;j<5;j++)ring(core,j===4?gold:ivory,0,side*(8+j*1.37),0,3.23,.34)
 }
 cyl(core,silver,0,-20.6,0,2.42,1.67,13.4,48)
 cyl(core,ink,0,-27.5,0,2.64,2.64,2.53,48)
 cyl(core,ivory,0,-29.6,0,2.43,1.76,2.12,48)
 for(let j=0;j<12;j++)ring(core,j%3?rim:ice,0,-15.12-j*1.06,0,2.43-j*.058,.118)
 for(let j=0;j<4;j++){
   const a=tau*j/4
   const rail=group(core);rail.rotation.y=a
   pipe(rail,ivory,[0,-6,4.1],[0,-27,2.4],.47,.26)
   pipe(rail,trim,[0,-7,4.56],[0,-27,2.77],.106,.083)
   box(rail,ink,0,-30.3,1.69,.48,3.2,.5)
   box(rail,ice,0,-31.91,1.69,.37,.1,.33)
 }
 for(let j=0;j<3;j++){
   let radius=[13.8,18.11,20.48][j]
   ring(rotor,j===1?ivory:rim,0,0,0,radius,j===1?1.23:.48,PI/2,tau,124)
   for(let side of [-1,1])ring(rotor,j===2?gold:ice,0,side*(j===1?1.23:.49),0,radius,.085,PI/2,tau,128)
 }
 for(let j=0;j<16;j++){
   const q=group(rotor);q.rotation.y=j*tau/16
   if(!(j%2)){
     for(let k of [-1,1])pipe(q,ivory,[0,k*3,4.22],[0,k*.6,18.8],.77,.34)
     box(q,ink,0,0,10.9,1.3,1.42,12)
     box(q,ice,0,-1.51,11.7,.18,.1,8.2)
     cyl(q,silver,0,0,18,1.8,1.8,4,24)
     cyl(q,glass,0,-2.15,18,1.68,1.68,.73,24)
     cyl(q,ivory,0,-2.79,18,1.56,1.69,.65,24)
   }
   box(q,silver,0,0,17.26,.6,1,6.89)
   box(q,trim,0,0,20.54,1.51,1.62,1.03)
   if(j%2){
     box(q,ink,0,0,22.5,.27,.36,4.66)
     for(let k of [-1,1]){
       box(q,rim,1.58*k,.08,25.17,3.04,.22,8.65)
       box(q,solar,1.58*k,0,25.17,2.81,.22,8.39)
     }
     box(q,red,0,0,29.47,.23,.26,.29)
   }
 }
 // Two continuous bands of lit habitat windows, with an open center.
 for(let r of [17.8,20.48]){
   const g=new T.CylinderGeometry(r,r,1.44,160,1,true)
   mesh(rotor,g,glass,0,0,0)
 }
 const lamps=[]
 for(let j=0;j<8;j++){
   const angle=j*PI/4
   lamps.push(halo(port,-30,2.2*Math.cos(angle),2.2*Math.sin(angle),1.82,1.82,0xf9ae54))
 }
 coupling.rotation.z=-PI/2
 cyl(coupling,rim,0,-.5,0,.95,.95,1,32)
 for(let i=0;i<10;i++)ring(coupling,i%3?ivory:ice,0,-.1*i,0,1.01,.044)
 bake(rotor);bake(core);bake(coupling)
 return {port,update(s,p){
   socket.visible=!s.frame.shed.starboard
   const active=(p.docked||portTrip(p.trip?.type))&&!p.sail&&!p.trip?.sail
   port.visible=active
   if(!active)return
   let {stage,extend,dx,dy,dz}=dockingState(p)
   port.position.set(lockX+reach+dx,dy+lockY,lockZ-dz)
   // Seen from indoors, Haven stands off the atrium windows on deck 01.
   if(!p.out)port.position.set(90.85+dx,dy+.62+p.levelY,20.88-dz)
   rotor.rotation.y=s.t*.042
   coupling.position.x=-30.45
   coupling.scale.y=.8+3.18*extend
   for(let [i,l] of lamps.entries()){
     l.material.color.set(stage>.89?0x56ffe0:0xffb148)
     l.material.opacity=.5+.46*Math.sin(s.t*6-i*PI/4)
   }
 }}
}
