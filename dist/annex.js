import {T,PI,tau,group,lit,finish,oval,box,cyl,ring,pipe,halo,gold,ice,white,ivory,ink,rim,silver,bake,baking,rounded,sign,rng} from './art.js'
import {clamp,decks} from './ship.js'
const glass=finish(0x0c2f4b,.59,.13)
const violet=lit(0xc5aeff)
const sand=finish(0xe7af6c,.44,.47)
const colors=[ice,gold,violet]
function shuttle(p){
 const g=group(p)
 oval(g,ivory,0,1.22,.14,1.27,.82,3.45)
 oval(g,glass,0,1.57,-1.09,1.13,.74,2.25)
 oval(g,silver,0,.973,.32,1.19,.69,3.22)
 oval(g,ivory,0,1.77,.57,1.18,.68,2.41)
 for(const s of [-1,1]){
   oval(g,rim,1.52*s,1,.76,.41,.51,2.55)
   oval(g,ivory,1.56*s,1.12,.58,.42,.46,2.39)
   oval(g,ink,1.54*s,1.02,3.12,.36,.36,.31)
   ring(g,ice,1.54*s,1.02,3.26,.283,.043,0)
   box(g,ice,1.94*s,1.02,.54,.031,.041,1.71)
   for(let j=0;j<6;j++){
     box(g,ink,1.133*s,1.62,-.29+j*.32,.018,.18,.235)
     box(g,ice,1.15*s,1.62,-.29+j*.32,.018,.093,.16)
   }
   for(let z of [-1.83,1.94]){
     pipe(g,rim,[s*.64,.77,z],[s*.98,.11,z+.1],.083)
     rounded(g,silver,s*.98,.1,z,.47,.14,.66)
   }
 }
 rounded(g,rim,0,1.23,3.32,1.17,1.22,.32,.14)
 rounded(g,ivory,0,1.25,3.47,.95,1.02,.083)
 box(g,ink,0,1.26,3.52,.029,1.016,.022)
 box(g,gold,0,1.97,3.11,1,.064,.15)
 bake(g);return g
}
function starTable(l){
 const g=group(l,0,2.31,19.35)
 const ocean=lit(0x0b3953,{transparent:true,opacity:.87})
 oval(g,ocean,0,0,0,1.5,1.5,1.5)
 const grid=new T.PolarGridHelper(3.15,18,7,80,0x82e7ff,0x397697)
 grid.position.y=-1.19;g.add(grid)
 const cloud=group(g)
 const rand=rng(1202),pos=[],col=[]
 // Plot ocean currents, highlands and beacons across the globe.
 for(let i=0;i<17000;i++){
   let f=tau*i*.61803399,y=(i/17000)*2-1,k=Math.sqrt(1-y*y),x=k*Math.sin(f),z=k*Math.cos(f)
   const h=Math.sin(x*5.4+y*6+Math.cos(z*8))+Math.sin(y*5-x*6.4)+Math.sin(z*6.5+x*5)+rand()*.54
   if(h<.37&&i%7)continue
   const a=h>2.02?1.53:1.51
   pos.push(x*a,y*a,z*a)
   col.push(...(h<.37?[.057,.246,.42]:h>2.02?[.94,.91,.55]:[.28,.8,1]))
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 cloud.add(new T.Points(geo,new T.PointsMaterial({size:.033,vertexColors:true,toneMapped:false})))
 for(let j=0;j<4;j++)ring(cloud,j?ice:gold,0,0,0,1.55+j*.145,.009,1.1+j*.18).rotation.y=j*.4
 const object=group(cloud)
 oval(object,gold,2.08,0,0,.081,.081,.081)
 halo(object,2.08,0,0,1,1,0xff923f)
 const scan=ring(g,white,0,0,0,1.52,.027)
 return {cloud,object,scan}
}
export function annex({levels,ground,end,wall,seat,desk,plant,instrument,screen,block,sofa,shadow,shadowMat}){
 const rings=[],gates=[],fixtures=[],craft=[]
 let globe
 // One of the three working decks, in steps.
 function* build(d){
   const l=levels[d],p=group(l),tone=colors[d-3],index=d+1
   ground(p,0,20.5,20,17)
   end(p,d,29,20,'0'+index+'   /   '+decks[d].toUpperCase())
   wall(p,0,12,20,0,d!==5)
   for(let signX of [-1,1]){
     yield;wall(p,signX*10,20.5,17,-signX*PI/2,d===3)
     box(p,tone,signX*2.15,.025,20.43,.048,.022,16.6)
     for(let i=0;i<6;i++){
       const z=13.21+i*2.82
       box(p,ink,signX*9.7,2.27,z,.29,4.52,.34)
       box(p,ivory,signX*9.15,3.63,z,.37,2.12,.37,0,0,signX*.81)
       box(p,tone,signX*9.52,2.013,z,.08,2.6,.076)
       box(p,ivory,signX*8.28,4.38,z,2.34,.14,.25)
       box(p,tone,signX*8.28,4.299,z,1.49,.038,.15)
       if(d!==3)for(let j=0;j<5;j++)box(p,rim,signX*9.821,.65+j*.086,z+1.3,.098,.034,1.77)
     }
     sign(p,'0'+index+'    /    '+(d===4?'SHUTTLES':d===3?'STAR LAB':'DEFENSE'),signX*6.25,3.56,28.77,5,.56,PI)
   }
   yield
   if(d===3){
     // Cartography gallery with an animated orrery.
     globe=starTable(l)
     cyl(p,rim,0,.39,19.35,2.34,1.99,.77,80)
     cyl(p,glass,0,.82,19.35,2.42,2.39,.16,80)
     for(let j=0;j<3;j++)ring(p,j===1?gold:ice,0,.91,19.35,2.39-.18*j,.025)
     ring(p,white,0,4.33,19.35,3.7,.13)
     shadow(p,0,19.35,9,9,shadowMat);block(d,0,19.35,5.1,5.1)
     sign(p,'SURVEY    /    SPECTRUM',0,.61,21.69,1.85,.23)
     for(let i of [-1,1]){
       sofa(p,i*5.98,26.01,0);block(d,i*5.98,26.01,3.71,1.41)
       plant(p,8.49*i,27.22,1.58);block(d,8.49*i,27.22,1.45,1.45)
       desk(p,i*5.45,17.06,-i*.42,screen);block(d,5.45*i,17.06,2.92,1.86)
     }
     sign(p,'04     /     CARTOGRAPHY',0,3.92,12.18,5.92,.58)
   }
   if(d===4){
     sign(p,'05    /    LAUNCH CONTROL',0,3.94,12.19,5.24,.52)
     for(let j of [-1,1]){
       yield;const x=j*5.15
       shadow(p,x,19.56,7.64,12.4,shadowMat)
       block(d,x,19.56,4.08,7.12)
       rounded(p,rim,x,.038,19.56,5.45,.061,9.41)
       for(let r of [-1,1]){
         box(p,gold,x+r*2.55,.083,19.56,.045,.021,9.22)
         for(let k=0;k<17;k++)box(p,k%2?gold:ivory,x+r*2.29,.079,15.24+k*.539,.27,.016,.18,0,.39)
       }
       for(let k=0;k<12;k++)box(p,silver,x,.076,15.39+k*.76,4.1,.011,.021)
       const base=group(l,x,.075,19.56);craft.push(shuttle(base))
       const shutter=group(l,x,0,12.3)
       for(let k=0;k<13;k++){
         box(shutter,silver,0,.16+k*.316,0,7.6,.302,.22)
         box(shutter,rim,0,.306+k*.316,.13,7.52,.024,.046)
       }
       sign(shutter,j===1?'02     /     SABLE':'01     /     KITE',0,2.4,.153,3.55,.5)
       bake(shutter);gates.push(shutter)
       for(let r of [-1,1])box(p,ink,x+r*3.91,2.32,12.47,.43,4.6,.49)
       for(let k=0;k<3;k++){
         const u=x+(k-1)*1.21
         rounded(p,k===1?sand:rim,u,.65,27.78,1.13,1.26,1.41)
         for(let s of [-1,1])box(p,ink,u+s*.36,.65,27.78,.09,1.32,1.43)
         box(p,white,u,.85,27.059,.41,.152,.021)
       }
       block(d,x,27.78,3.7,1.45)
     }
     desk(p,0,21.74,0,screen);block(d,0,21.74,2.56,1.22)
   }
   if(d===5){
     sign(p,'06    /    TACTICAL',0,3.61,12.23,5.04,.63)
     instrument(p,0,12.3,0,4.68,screen)
     desk(p,0,21.41,0,screen);block(d,0,21.41,2.63,1.26)
     for(let side of [-1,1]){
       const x=5.32*side
       sign(p,side<0?'SHIELD  ARRAY':'BEAM  CONTROL',x,3.21,15.48,3.6,.48)
       for(let z of [17.63,23.93]){
         yield
         cyl(p,rim,x,.26,z,1.68,1.92,.52,44)
         cyl(p,rim,x,4.22,z,1.92,1.68,.52,44)
         cyl(p,glass,x,2.25,z,1.06,1.06,4.24,32)
         for(let i=0;i<6;i++){
           let f=i*PI/3
           const u=x+Math.sin(f)*1.47,v=z+Math.cos(f)*1.47
           cyl(p,silver,u,2.24,v,.149,.184,3.93,14)
           for(let y of [.66,3.73])cyl(p,ink,u,y,v,.235,.235,.354,14)
         }
         for(let h=0;h<8;h++)ring(p,side===1?gold:violet,x,.84+h*.396,z,1.1,.061,PI/2,tau,38)
         const g=group(l,x,2.2,z)
         for(let i=0;i<3;i++)ring(g,white,0,0,0,1.73+i*.04,.029,PI/2+i*.144,PI*1.54,52)
         rings.push({g,key:side===1?'guns':'field'})
         block(d,x,z,3.82,3.82);shadow(p,x,z,6.41,6.41,shadowMat)
       }
     }
   }
   yield*baking(p)
 }
 return {build,update(s,p){
   if(p.deck===3&&globe){
     const time=s.t-p.survey
     globe.cloud.rotation.y=s.t*.075
     globe.object.rotation.y=-s.t*.62
     globe.scan.visible=time<5;globe.scan.position.y=Math.sin(time*2)*1.43
     globe.scan.scale.setScalar(Math.sqrt(2.31-Math.pow(globe.scan.position.y,2))/1.52)
   }
   if(p.deck===4&&gates[1]){
     const u=clamp((s.t-p.bay)/2,0,1)
     for(let i=0;i<2;i++){
       gates[i].scale.y=1-(p.openBay?u:1-u)*.985
       gates[i].position.y=(1-gates[i].scale.y)*4.11
       craft[i].position.y=(p.openBay?u:1-u)*(.47+.037*Math.sin(s.t*2+i))
     }
   }
   if(p.deck===5)for(let {g,key} of rings){
     g.rotation.y=s.t*.92*s.hp[key]/100
     g.position.y=2.25+Math.sin(s.t*1.36+g.position.z)*1.12
     g.visible=s.hp[key]>25||Math.sin(s.t*9)>0
   }
 }}
}
