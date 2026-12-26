import {T,V,PI,tau,group,box,pipe,cyl,halo,lit,paint,finish,mesh,sign,panel,ring,oval,ice,silver,ink,rim,trim,gold,red,bake,rng} from './art.js'
import {sites,systems,clamp} from './ship.js'

// The impact sites follow the segmented armor and starboard engine housing.
import {hardpoints} from './hullform.js'
import {decalGeometry} from './skin.js'
function scarMap(rand){
 return paint(512,512,(c,w,h)=>{
   let f=c.createRadialGradient(256,256,10,256,256,245)
   f.addColorStop(0,'#140b09');f.addColorStop(.38,'#211815fe');f.addColorStop(.76,'#422e2277');f.addColorStop(1,'#29150900')
   c.fillStyle=f;c.fillRect(0,0,w,h);c.translate(256,256)
   for(let j=0;j<2600;j++){
     const a=rand()*tau,r=rand()**1.3*223
     c.fillStyle=rand()>.68?'#100f11b0':'#1a121121'
     c.fillRect(Math.sin(a)*r,Math.cos(a)*r,1+rand()*4,2+rand()*4)
   }
   for(let j=0;j<290;j++){
     c.rotate(rand()*.12)
     const intensity=rand()**3
     const l=rand()*147
     c.fillStyle='rgba(22,15,9,'+(.037+intensity*.12)+')'
     c.fillRect(-4,l,rand()*13,rand()*(201-l))
   }
 })
}
function plumeMap(rand){
 return paint(128,128,(c)=>{
   for(let j=0;j<95;j++){
     let x=31+rand()*66,y=31+rand()*66,r=13+rand()*18
     let f=c.createRadialGradient(x,y,0,x,y,r)
     f.addColorStop(0,'#e5e7e938');f.addColorStop(1,'#fafbff00')
     c.fillStyle=f;c.fillRect(0,0,128,128)
   }
 })
}
export function damageArt(inside,hull){
 const rand=rng(66142)
 const ash=lit(0xffffff,{map:scarMap(rand),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})
 const smoke=plumeMap(rand),nodes=[]
 for(const [k,[room,x,z,ax,az,yaw,d]] of Object.entries(sites)){
   const root=group(inside.levels[d],x,0,z)
   root.rotation.y=yaw
   const body=group(root)
   box(body,ink,0,1.58,0,1.48,1.91,.171)
   box(body,silver,0,1.61,.09,1.36,1.74,.045)
   box(body,rim,0,1.56,.135,1.22,1.22,.048)
   for(let i=0;i<10;i++){
     const x=i*.107-.48
     box(body,i%4?ink:trim,x,1.57,.177,.072,1.03,.039)
     box(body,silver,x,1.89,.22,.065,.089,.06)
   }
   for(let side of [-1,1]){
     pipe(body,silver,[.64*side,.78,.167],[.64*side,2.1,.167],.036)
     for(let j=0;j<4;j++)box(body,j%2?ink:gold,.34*side+j*.069,.842,.142,.05,.056,.07)
   }
   sign(body,systems[k].toUpperCase(),0,2.34,.16,1.27,.24)
   bake(body)
   const lamp=box(root,ice,0,2.195,.17,.92,.047,.076)
   const burn=group(root,0,1.55,.245)
   const blackened=finish(0x201a17,.47,.66),buckled=finish(0x65544b,.74,.44)
   const bits=group(burn)
   panel(burn,ash,0,0,.006,1.99,2.14)
   // Bent fascia, ceramic switch housings and separated copper conductors.
   box(bits,blackened,0,-.008,.018,.84,.76,.036)
   for(let v of [-1,1]){
     box(bits,buckled,v*.382,-.061,.112,.119,.77,.061,-.19,v*.48,v*.077)
     for(let n=0;n<5;n++){
       const x=(n-2)*.12
       const end=V(x+rand()*.067,v*(.048+rand()*.135),.22+rand()*.11)
       let curve=new T.CatmullRomCurve3([V(x,v*.48,.047),V(x+.034,v*.37,.09),V(x-.021,v*.32,.164),end])
       mesh(bits,new T.TubeGeometry(curve,9,.011+rand()*.008,7,false),n%2?ink:buckled)
       pipe(bits,trim,end.toArray(),[end.x-.01,end.y-v*.037,end.z+.03],.007)
     }
     const blade=box(bits,buckled,v*.18,v*.403,.11,.49,.185,.016,-v*.767,v*.2,-.14)
     box(bits,blackened,-v*.211,-v*.375,.088,.359,.128,.085,.31,v*.11,.03)
   }
   for(let i=0;i<21;i++){
     box(bits,i%3?blackened:silver,rand()*1.53-.77,-1.488,.173+rand()*1.13,.026+rand()*.12,.014+rand()*.045,.035+rand()*.067,rand(),rand()*PI,rand())
   }
   bake(bits)
   const repair=group(burn,0,0,.42)
   box(repair,rim,0,0,0,1.1,.83,.06)
   box(repair,silver,0,0,.052,.91,.66,.032)
   for(let j=0;j<7;j++)box(repair,ink,0,-.15+j*.055,.08,.58,.025,.018)
   for(let i of [-1,1])box(repair,gold,i*.478,0,.055,.05,.64,.031)
   bake(repair)
   const floor=panel(root,ash,0,.059,.91,2.19,1.78,-PI/2)
   const flare=halo(burn,0,.094,.22,2.9,2.9,0xff9236)
   // Scorching wraps the plating; the debris stands along the surface normal.
   const {s:surface,u,v,p:at,n:normal}=hardpoints.plates[k]
   const outer=group(hull,...at)
   mesh(outer,decalGeometry(surface,{u,v,w:k==='drive'?2.1:2.7,h:k==='drive'?.95:1.7,nu:18,nv:10,gap:.05},at),ash)
   const flecks=group(outer)
   flecks.quaternion.setFromUnitVectors(V(0,1,0),V(...normal))
   const vent=halo(outer,...normal.map(q=>q*.12),1.7,1.7,0xff772e)
   for(let j=0;j<12;j++){
     const t=j*tau/12
     box(flecks,j%4?rim:trim,Math.sin(t)*.36,.083+rand()*.09,Math.cos(t)*.35,.068+rand()*.16,.08,.23,rand(),t,.37)
   }
   bake(flecks)
   const gas=[]
   for(let j=0;j<7;j++){
     const sprite=new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,transparent:true,color:k==='air'?0xe4fdff:0x3d3938,opacity:.33}))
     burn.add(sprite);gas.push(sprite)
   }
   const traces=new Float32Array(28*6)
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(traces,3))
   const sparks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffd28c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
   sparks.frustumCulled=false;burn.add(sparks)
   nodes.push({k,repair,root,x,z,d,lamp,burn,floor,outer,flare,vent,gas,sparks,traces})
 }
 const fl=group(inside.levels[0])
 const fractures=paint(768,512,(c,w,h)=>{
   c.translate(390,254)
   for(let i=0;i<26;i++){
     c.rotate(tau/26);c.beginPath();c.moveTo(0,0)
     let n=2+rand()*8,x=0
     for(let j=0;j<n;j++){
       x+=rand()*33-16
       c.lineTo(x,-j*22)
       if(rand()>.71){c.lineTo(x+rand()*43,-j*22-36);c.moveTo(x,-j*22)}
     }
     c.strokeStyle='#c3f0ffa1';c.lineWidth=i%3?1:2.4;c.stroke()
   }
 })
 const crack=panel(fl,lit(0xffffff,{map:fractures,transparent:true,depthWrite:false}),-3.69,2.42,15.34,4.63,3.19)
 const burst=halo(fl,-3.2,2.5,15.78,8,8,0xffbb84)
 return {update(s,p){
   let near=0,pan=0,local
   const now=s.t
   for(let o of nodes){
     const key=o.k,loss=1-s.hp[key]/100,isolated=s.isolated[key]
     const hot=key in s.scars&&loss>.004,working=s.repair===key
     o.lamp.material=working?gold:loss>.01?red:ice
     o.burn.visible=o.floor.visible=o.outer.visible=hot
     if(!hot)continue
     o.repair.visible=!!isolated
     const elapsed=now-s.scars[key]
     const danger=isolated?0:clamp(loss*1.28,0,1)*(working?.33:1)
     const flash=.62+.26*Math.sin(now*21)+.12*Math.sin(now*53)
     o.vent.material.color.set(key==='air'||key==='drive'?0xbadfdd:0xff772e)
     o.vent.material.opacity=flash*danger*Math.exp(-elapsed*.039)+s.hit*.54
     o.outer.scale.setScalar(.38+.78*Math.sqrt(loss))
     if(p.out||p.ground||p.deck!==o.d)continue
     const dx=o.x-p.x,dz=o.z-p.z,dist=Math.hypot(dx,dz)
     const value=danger*clamp(1-dist/16,0,1)
     if(near<value){near=value;local=key;pan=clamp((dx*Math.cos(p.look)-dz*Math.sin(p.look))/Math.max(dist,1),-1,1)}
     const spurt=(now*1.39+o.x*.45)%2.3<.72||elapsed<.92||working
     o.flare.material.color.set(working?0x68deff:0xff8312)
     o.flare.material.opacity=flash*(working?.76:danger*(spurt?1.03:.14))
     for(let j=0;j<o.gas.length;j++){
       const v=o.gas[j],u=(now*.33+j/7)%1
       v.material.opacity=Math.sin(u*PI)*danger*.49
       v.position.set(Math.sin(now*.93+j)*u*.51,u*2.77,.61+u*.73)
       v.material.rotation=now*.11+j;v.scale.setScalar(.44+u*2.04)
     }
     const arcs=o.sparks
     arcs.visible=spurt&&(danger>0||working)
     if(arcs.visible){
       arcs.material.color.set(working?0x9feaff:0xffc471)
       for(let i=0;i<28;i++){
         const t=(now*1.43+i*.1729)%.99
         for(let a=0;a<2;a++){
           const v=t+a*.041,j=i*6+a*3
           o.traces[j]=Math.sin(i*61.2)*v*1.27
           o.traces[j+1]=Math.max(-1.47,(.26+Math.sin(i*5.87))*v-2.7*v*v)
           o.traces[j+2]=.41+v*(.42+(i%5)*.35)
         }
       }
       arcs.geometry.attributes.position.needsUpdate=true
     }
   }
   p.faultSound={level:near,pan,key:local}
   crack.visible=s.hp.hull<67;burst.visible=s.hit>.01;burst.material.opacity=s.hit*.91
 }}
}
