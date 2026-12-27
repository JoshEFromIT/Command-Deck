import {dress,furnish,furnished,hasten,burn} from './dress.js'
import {serviceDeck,mapped,doorM,wash,glimmer} from './materials.js'
import {leaf,portal,comm,crawlway,locker,doorset,flush,slim} from './fittings.js'
import {homes} from './homes.js'
import {populate} from './crew.js'
import {annex} from './annex.js'
import {bridge} from './bridge.js'
import {T,PI,tau,group,rng,lit,finish,box,cyl,ring,pipe,halo,red,gold,ice,white,ivory,ink,rim,trim,silver,bake,baking,rounded,sign,panel,dot} from './art.js'
import {clamp,places,room,decks,levels as floors,number} from './ship.js'
import {FIRST,free,ashore} from './floors.js'
import {windowless} from './rooms.js'
import {tint,shine,upholstery,deckSurface,walnut,lightStrip,glowLine,runner,plant,seat,sofa,bottle,arch,desk,ground,wall,instrument,shadow,shadowMat,pearl,alloy,ash,blanket,sheet,rugs} from './joinery.js'
import {proceed} from './jobs.js'
import {share} from './pace.js'
const rand=rng(135)
const emergency=new T.Color(1.15,.07,.03)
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
 const root=group(scene),cab=group(root,0,0,41.5);root.userData.indoors=true
 const levels=floors.map((_,i)=>group(root,0,-i*6,0))
 const rooms=[],obstacles=[],doors=[]
 const block=(d,x,z,w,h)=>obstacles.push([d,x,z,w/2+.28,h/2+.28])
 // `home` makes it the front door of somebody's cabin, which opens only to those who walk up to it.
 function gate(d,p,x,z,rot,str,lift=false,home){
   const turned=Math.abs(Math.sin(rot))>.5,own=homes[home],g=group(p,x,0,z);g.rotation.y=own&&x>0?-rot:rot
   if(own){
     doorset(g,glowLine,{number:'10-0'+(home+1),name:own.who,work:own.work});const o=group(group(levels[d],x,0,z));o.parent.rotation.y=g.rotation.y;flush(o);bake(o)
     doors.push({d,x,z,turned,home,leaves:[o],open:0,progress:0,reach:1.75});return
   }
   portal(g,glowLine)
   for(let s of [-1,1]){
     box(g,pearl,0,4.1,s*.12,3.84,.98,.12);sign(g,str,0,3.98,.196*s,2.3,.24,s===1?0:PI)
     rounded(g,rim,0,3.98,.176*s,2.42,.33,.03,.04)
   }
   const q=group(levels[d],x,0,z);q.rotation.y=rot;q.userData.loose=true
   const leaves=[-1,1].map(s=>{const o=group(q,s*.805,0,0);leaf(o,s,glowLine);bake(o);return o})
   doors.push({d,x,z,turned,lift,leaves,open:0,progress:0,reach:x===0||d===0?3.9:2.05})
 }
 function end(p,d,z,w,title){
   for(let s of [-1,1])wall(p,s*(w/4+.89),z,(w-3.56)/2,PI)
   gate(d,p,0,z,0,title)
 }
 const people=populate(levels),pier=group(levels[0]),sprayGeo=new T.BufferGeometry()
 let seals=[],indicators=[],mist=null,command=null
 const purge=[]
 for(const side of [-1,1])for(let i=0;i<9;i++)purge.push(halo(levels[2],side*6.55,3.78,13.4+i*1.75,2.8,3,0xb9fff4,0))

 // ---- The smaller decks, each in steps that leave room for a picture in between.
 // The corridor from the lift to the rooms.
 function* passage(d){
  let p=group(levels[d]),start=[31,7][d]??29,length=39-start
  ground(p,0,start+length/2,5.5,length,0,d===2?serviceDeck:deckSurface)
  if(d!==2)box(p,runner,0,.006,start+length/2,2.9,.012,length)
  for(let s of [-1,1]){
    yield;box(p,glowLine,1.52*s,.004,start+length/2,.02,.01,length)
    const port=d===0&&s===1
    if(port){
      wall(p,2.75,32.08,2.16,-PI/2);wall(p,2.75,37.92,2.16,-PI/2)
      gate(0,p,2.75,35,PI/2,'STARBOARD    /    AIRLOCK')
      doors.at(-1).berth=true;doors.at(-1).leaves[0].parent.userData.loose=false      // shut but in port, and then nobody minds the light
    }else if(d!==1)wall(p,2.75*s,start+length/2,length,-s*PI/2)
    for(let z=38.4;z>start;z-=4){
      if(port&&Math.abs(z-35)<2)continue
      if(d===1&&Math.abs(z-15)<2||d===1&&Math.abs(z-31)<2)continue
      arch(p,ivory,s,{z,half:2.72,wide:.3,deep:.46})
    }
    // Service points between the frames: what a real passage carries along its walls.
    for(let z=36.4,k=0;z>start+1;z-=4,k++){
      if(port||d===1&&(Math.abs(z-15)<2.6||Math.abs(z-31)<2.6))continue
      const yaw=-s*PI/2,x=s*2.62,kind=(k+(s>0?1:0)+d)%3
      if(kind===0)crawlway(p,x-s*.03,z,yaw,'0'+(d+1)+'-'+(20+k*2+(s>0?1:0)))
      else if(kind===1){comm(p,x-s*.02,1.62,z+.7,yaw);if(k%2)locker(p,x-s*.02,z-.5,yaw,k%4===1?'EMERGENCY SUIT':'MEDICAL KIT')}
      else locker(p,x-s*.02,z,yaw,'FIRE CONTROL')
    }
    if(d!==1&&!port)instrument(p,2.55*s,start+length/2,-s*PI/2,2.66,d===2?screens.engine:screen)
    if(d===1){
      for(let z of [15,31]){
        const name=s<0?z===15?'QUARTERS':'MEDICAL':z===15?'LOUNGE':'GARDEN'
        box(p,rim,s*1.93,3.73,z+1.84,1.52,.43,.072);for(const face of [1,-1])sign(p,name,s*1.93,3.72,z+1.84+face*.04,1.43,.32,face>0?0:PI)
      }
    }
  }
  if(d===1){
    wall(p,0,7,5.5,0,true)
    sign(p,'02    •    HABITATION',0,3.69,7.25,4.2,.55)
  }
  for(let s of [-1,1])wall(p,2.27*s,39,1.04,PI)
  gate(d,p,0,39,0,'LIFT    /    0'+(d+1),true)
  tint(p,d);yield*baking(p)
 }
 function* car(){
  ground(cab,0,0,5.5,5)
  for(let s of [-1,1]){wall(cab,s*2.75,0,5,-s*PI/2);control(cab,screens.lift,s*2.51,1.92,0,3.2,-s*PI/2,'lift')}
  wall(cab,0,2.5,5.5,PI);control(cab,screens.lift,0,1.95,2.26,3.87,PI,'lift')
  box(cab,rim,0,.72,2.25,4.76,.09,.12)
  for(let s of [-1,1])wall(cab,s*2.27,-2.5,1.04)
  yield*baking(cab)
  yield;seals=[-1,1].map(side=>{
    const panel=group(cab,side*2.56,0,-2.305);panel.userData.loose=true
    box(panel,cover,0,1.61,0,1.73,3.24,.103)
    mapped(panel,doorM,0,1.56,.058,1.63,3.11,1,1)
    box(panel,ink,side*-.79,1.6,.066,.13,3.17,.02)
    box(panel,trim,side*-.79,1.6,.082,.035,2.94,.01)
    bake(panel);return panel
  })
  box(cab,cover,0,3.89,-2.31,3.6,1.42,.14)
  indicators=decks.map((title,i)=>{
    const x=(i-(decks.length-1)/2)*.232
    sign(cab,number(i),x,3.6,-2.225,.21,.17)
    return box(cab,ice,x,3.44,-2.223,.17,.045,.03)
  })
 }
 function* bow(){
  // Forward command gallery
  const b=group(levels[0]);command=yield*bridge(b,{end,block,screens});yield*baking(b)
 }
 function* wings(){
  // Residential and service wings
  for(let j=2;j<6;j++){
    yield
    const s=j%2?1:-1,z=j<4?15:31,x=s*8.875
    // The room is left out while its door is shut. Its wall to the corridor, with the door in it, is always there.
    const p=rooms[j]=group(levels[1]),front=group(levels[1]);p.userData.whole=true
    ground(p,x,z,12.25,16)
    wall(p,15*s,z,16,-s*PI/2,true)
    for(let dir of [-1,1]){
      wall(p,x,z+dir*7.99,12.25,dir===1?PI:0)
      wall(front,s*2.75,z+dir*4.9,6.2,-s*PI/2)
    }
    gate(1,front,s*2.75,z,PI/2,places[j].toUpperCase())
    instrument(p,s*3.05,z+4.5,s*PI/2,3.6,screens.habitat)
    box(p,rugs[j-2],x,.013,z,9.1,.018,12.5)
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
      rounded(p,sheet,-10,.79,10.7,3.65,.4,4.3,.14)
      for(let i=0;i<4;i++)rounded(p,upholstery,-11.44+i*.96,1.2,8.53,.94,1.5,.22,.09)
      rounded(p,blanket,-10,1,11.48,3.68,.26,2.86,.12)
      rounded(p,rugs[0],-10,1.13,12.24,3.72,.1,.8,.045)
      block(1,-10,10.64,3.85,4.85)
      for(let dir of [-1,1]){
        rounded(p,sheet,-10+dir*.86,1.18,9.31,1.42,.3,.82,.15).rotation.x=.32
        furnish(p,'side',-10+dir*2.35,9.34,0,1.3)
        cyl(p,white,-10+dir*2.35,.98,9.34,.11,.13,.3,28);cyl(p,silver,-10+dir*2.35,.79,9.34,.08,.13,.1,28)
        block(1,-10+dir*2.35,9.34,.8,1)
      }
      sign(p,'CAPTAIN   /   PRIVATE',-10,2.88,7.16,4.65,.52)
      sofa(p,-10,20.5,0);block(1,-10,20.5,3.68,1.23)
      furnish(p,'lowtable',-10,18.58,PI/2,1.25);furnish(p,'vase',-10.4,18.5,0,.8,.51);furnish(p,'books',-9.5,18.6,.3,.7,.51);block(1,-10,18.58,2.51,1.04)
      // Motorized slats follow the privacy switch at the writing desk.
      for(let k=0;k<4;k++){
        let blind=group(levels[1],-14.65,3.72,9+k*4);blind.userData.loose=true
        for(let j=0;j<16;j++){
          box(blind,walnut,0,-.093-j*.18,0,.068,.155,3.8)
          box(blind,cover,-.045,-.106-j*.18,0,.045,.186,3.8)
        }
        bake(blind);blind.scale.y=.03;shutters.push(blind)
      }
      furnish(p,'shelf',-5.2,12,PI/2,1.35);block(1,-5.18,12,.9,3.3)
      for(const [z,y] of [[11.1,1.16],[12.7,1.66],[12.9,.93]])furnish(p,'books',-5.2,z,PI/2,1,y)
      furnish(p,'tallvase',-5.2,11.4,0,1.1,1.9);furnish(p,'herb',-5.2,13.3,1,1.3,3.12)
      furnish(p,'lounger',-12.6,13.2,-2.2);furnish(p,'ottoman',-13.3,14.6,-2.2,.9);block(1,-12.7,13.6,1.5,2)
      desk(p,-5.8,21.67,PI,screens.habitat);
      sign(p,'OBSERVATION  /  SHUTTERS',-5.8,2.57,22.83,3.43,.42,PI);seat(p,-5.8,20.36,PI);block(1,-5.8,21,2.53,2.1)
    }else if(j===3){
      for(let dir of [-1,1]){
        sofa(p,11,z+dir*5,dir===1?0:PI);block(1,11,z+dir*5,3.66,1.21)
        shadow(p,11,z+dir*3.29,3,3,shadowMat);furnish(p,'coffee',11,z+dir*3.29,.5*dir,1.42)
        furnish(p,'herb',11.12,z+dir*3.5,dir,1.1,.72)
        for(let off of [-1,1]){cyl(p,pearl,11+off*.5,.78,z+dir*3.15,.045,.034,.1,20);cyl(p,ink,11+off*.5,.825,z+dir*3.15,.041,.041,.006,20)}
        for(let off of [-1,1])furnish(p,'pendant',11+off*2.4,z+dir*3.29,0,1.5,3.1)
        block(1,11,z+dir*3.29,2.45,2.45)
      }
      rounded(p,ash,6,.58,10,4.71,1.1,1.22,.06);for(let i=0;i<44;i++)box(p,walnut,3.72+i*.106,.6,10.62,.062,1,.03)
      rounded(p,walnut,6,1.17,10,4.98,.14,1.39,.061)
      for(let i=0;i<4;i++)furnish(p,'stool',4.24+i*1.13,11.43,(i-1.5)*.12)
      block(1,6,10.7,5.19,2.47)
      for(let i=0;i<4;i++){
        box(p,walnut,6,.78+i*.49,7.44,5.4,.05,.62)
        for(let k=0;k<12;k++)bottle(p,3.78+k*.39,.805+i*.49,7.46+(k%3)*.05,(k*5+i*3)%4,.86+((k*7+i)%5)*.06)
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
    for(const g of [front,p]){tint(g,1);yield*baking(g)}
  }
  const sprayPoints=[]
  for(let x of [6.71,11.85])for(let z of [26.49,35.51])for(let j=0;j<100;j++)sprayPoints.push(x+(j%2?.47:-.47)+rand()*.34-.17,1.14+rand()*1.44,z+j%5-2+rand()*.18-.09)
  sprayGeo.setAttribute('position',new T.Float32BufferAttribute(sprayPoints,3))
  mist=new T.Points(sprayGeo,new T.PointsMaterial({color:0xc1e6ed,size:.045,map:dot,transparent:true,opacity:.64,depthWrite:false}))
  levels[1].add(mist)
 }
 function* drives(){
  // Central power plant
  const e=group(levels[2])
  ground(e,0,20.5,20,17,0,serviceDeck);end(e,2,29,20,'03   /   ENGINEERING')
  wall(e,0,12,20,0)
  for(let s of [-1,1]){
    yield;wall(e,10*s,20.5,17,-s*PI/2)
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
  yield;shadow(e,0,19.58,10,10,shadowMat)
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
  tint(e,2);yield*baking(e)
 }
 function* lock(){
  // The lock is part of the command corridor. Its second leaf is the station side.
  ground(pier,10.375,35,15.25,4)
  for(let s of [-1,1]){
    yield;wall(pier,10.375,35+s*2,15.25,s===1?Math.PI:0,true)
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
  yield;ground(pier,26,35,16,18)
  wall(pier,34,35,18,-PI/2,true)
  gate(0,pier,18,35,PI/2,'BERTH    /    07')
  doors.at(-1).berth=true;doors.at(-1).station=true
  for(let i=0;i<3;i++){
    ring(pier,[silver,ink,ice][i],26,4.29,35,6.63-i*.27,.194-i*.067)
    ring(pier,[ink,trim,lightStrip][i],26,.047,35,4.24-i*.12,.038)
  }
  rounded(pier,rim,31.25,.62,35,1.5,1.15,4.5,.23)
  rounded(pier,walnut,31.25,1.21,35,1.66,.16,4.64,.07)
  instrument(pier,31.38,35,-PI/2,2.55,screen)
  sign(pier,'HARBOUR     /     SHIP SERVICES',31.43,3.37,35,4.53,.53,-PI/2)
  block(0,31.25,35,1.7,4.66)
  instrument(pier,18.29,39.44,PI/2,3.17,screen)
  // The transit stop: a closed pair of doors in the west wall, with the car behind them.
  const stop=group(pier,18.2,0,30.56);stop.rotation.y=PI/2;portal(stop,glowLine);for(const s of [-1,1])leaf(group(stop,s*.805,0,.1),s,glowLine)
  box(stop,pearl,0,4.02,.16,3.84,.82,.16);rounded(stop,rim,0,3.98,.25,2.9,.4,.04,.04);sign(stop,'TRANSIT    /    CONCORD',0,3.98,.28,2.7,.28);ring(stop,glowLine,0,.02,1.5,1.05,.02);ring(stop,trim,0,.018,1.5,1.18,.03)
  for(let i=0;i<4;i++)box(pier,ice,5.6+3*i,.045,35,.39,.023,.105)
  yield*baking(pier)
 }
 const special=annex({levels,ground,end,wall,seat,desk,plant,instrument,screen,block,sofa,shadow,shadowMat})
 function* early(d){
   if(d===0)yield*car()
   yield*passage(d)
   if(d===0){yield*bow();yield*lock()}else if(d===1)yield*wings();else if(d===2)yield*drives();else yield*special.build(d)
   dress(d,levels[d],rooms,block);return {update(){}}
 }
 // No deck is there from the start. The smaller ones go up in quiet frames, the bridge first, and
 // the larger ones, whose drawings are fetched later, when they are first wanted: while the lift is
 // on its way, a little in every frame.
 const built=new Map(),jobs=new Map(),fresh=[];let yard=null,crewed=null,bound=null
 const yardReady=()=>yard??=import('./outfit.js').then(m=>{crewed=m;return m})
 function* construct(d){
   let made;if(d<FIRST)made=yield*early(d);else{made=yield*crewed.outfit(d,levels[d],{gate,screens});yield*people.staff(d)}
   built.set(d,made);fresh.push(levels[d])
 }
 // What can be seen from a room: the room itself, and every one that open doors lead to from there.
 const sides=g=>g.sides??=[-.7,.7].map(k=>g.turned?room(g.x+k,g.z,g.d):room(g.x,g.z+k,g.d))
 function inSight(id,deck){
   const seen=new Set([id])
   for(const at of seen)for(const g of doors)if(g.d===deck&&g.progress>0){const [a,b]=sides(g);if(a===at)seen.add(b);else if(b===at)seen.add(a)}
   return seen
 }
 let outlook=true
 // Goes on with a deck for about `ms`, or until it stands. Gives the deck once it does.
 function prepare(d,ms=Infinity){
   if(built.has(d)||d>=FIRST&&!crewed)return built.get(d)
   if(!jobs.has(d))jobs.set(d,construct(d))
   if(proceed(jobs.get(d),ms).done)jobs.delete(d);return built.get(d)
 }
 // Goes on with the smaller decks, up to the deck `last`. True while there is more to do.
 const work=(ms,last=FIRST-1)=>{for(let d=0;d<=last;d++)if(!built.has(d)){prepare(d,ms);return true}return false}
 return {root,levels,cab,people,
   // Whether any window is in sight. Without one, nothing of the world outside needs drawing.
   get outlook(){return outlook},
   special,furnished:d=>furnished(levels[d]),doors,buttons,blockers:obstacles,built,prepare,work,fetch:yardReady,
   // Decks finished since the last time somebody asked.
   finished:()=>fresh.splice(0),
   canMove(x,z,d,docked=false,physical=false){
     if(physical)for(const door of doors){
       if(door.d!==d)continue
       let along=Math.abs(z-door.z),across=Math.abs(x-door.x)
       if(door.turned)[across,along]=[along,across]
       if(along<.26&&(door.home===undefined?across<1.83&&across+.24>door.open*1.64:across<.85&&door.open<.75))return false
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
     if(d>=FIRST)return free(x,z,d)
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
     // The deck ahead goes up while the lift moves. Whatever is left is done when she stands on it.
     if(lift&&!built.has(lift.to)){yardReady();prepare(lift.to,share(dt))}
     const next=lift?lift.to:deck;if(next!==bound&&built.has(next)){bound=next;hasten(levels[next])}
     if(!p.out&&!p.ground&&!built.has(deck)&&!(lift&&(lift.car||lift.seal>.5))){yardReady();prepare(deck)}
     const seen=inSight(room(x,z,deck),deck);outlook=!!lift||[...seen].some(id=>!windowless.has(id))
     built.get(deck)?.update(s,p,dt,seen)
     // The ship's alarms do not colour the city's lights.
     const alert=s.alert&&!ashore(deck)
     lightStrip.color.set(alert?0xff6f4b:0xf9fbfb).multiplyScalar((alert?1.3:1.7)*(1-s.blackout*(.64+.27*Math.cos(s.t*23)))*(1-.94*(p.dark||0)))
     // With the main lights out the same strips carry a low red emergency light.
     if(p.dark>0)lightStrip.color.lerp(emergency,p.dark*.96)
     shine(lightStrip.color,alert?0:1-(p.dark||0),id=>id===2&&p.dim?.05:1);const lamps=(1-s.blackout*(.7+.3*Math.cos(s.t*19)))*(1-(p.dark||0))*(alert?.5:1);burn(lamps);glimmer(lamps)
     glowLine.color.set(alert?0xff5726:0x62b6ff).multiplyScalar((alert?.71+.27*Math.cos(s.t*4.8):1)*(1-.8*(p.dark||0)));if(p.dark>0)glowLine.color.lerp(emergency,p.dark*.9)
     wash.cove.value.copy(lightStrip.color);wash.foot.value.copy(glowLine.color)
     for(let d=0;d<levels.length;d++)levels[d].visible=d===deck
     rooms.forEach((room,j)=>room.visible=deck===1&&seen.has(j))
     cab.visible=z>32;cab.position.y=p.levelY;const seal=lift?.seal??0
     seals.forEach((leaf,i)=>{leaf.visible=seal>0;leaf.position.x=(i?1:-1)*(.864+1.75*(1-seal))})
     indicators.forEach((o,i)=>o.material=Math.round(-p.levelY/6)===i?gold:rim)
     if(deck===1&&mist){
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
       coil.color.set(s.heat>=85?0xff6c35:s.hp.drive<50?0xffb254:0x7fe3f2).multiplyScalar(.69+.15*Math.sin(s.t*4)+s.speedNow*.003+(p.pulse||0)*4.5)
       coolant.color.set(s.cooling?0x9ff2ff:0x4f93b4)
       rotors.forEach((g,j)=>g.rotation.y+=dt*(j===1?-1:1)*(.16+s.speedNow*.009)*s.hp.drive/100)
     }
     pier.visible=!!p.docked
     command?.update(s,p,dt)
     people.update(deck,s,dt,p,seen);special.update(s,p)
     for(let g of doors){
       if(g.d!==deck)continue
       if(g.station)g.leaves[0].parent.visible=!!p.docked
       let near=(a,b)=>Math.hypot(a-g.x,b-g.z)<g.reach
       const open=!this.sealed&&(!g.berth||p.docked)&&(!lift||lift.seal<.99&&lift.to===deck)&&(near(x,z)||people.walkers.some(o=>o.d===deck&&near(o.g.position.x,o.g.position.z)))
       g.progress=clamp(g.progress+(open?2.15:-1.84)*dt,0,1)
       g.open=g.progress*g.progress*(3-2*g.progress)
       g.leaves.forEach((leaf,i)=>leaf.position.x=g.home===undefined?(i?1:-1)*(.805+1.64*g.open):slim.travel*g.open)
     }
   }
 }
}
