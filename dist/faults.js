import {T,V,PI,tau,group,box,pipe,cyl,halo,paint,sign,ice,silver,ink,rim,trim,gold,red,bake,rng} from './art.js'
import {sites,systems,clamp,room} from './ship.js'
import {openings,opening,torn} from './rooms.js'
import {cut,wear,wound,wreckage,closure,flame,film,LIMIT} from './rupture.js'

// Damage as the crew sees it. A system fault blows out the wall behind its service panel; a
// hole in the hull opens the outer wall of a compartment to space. The hull itself, seen from
// outside, is drawn by wounds.js. Both read the same state, so inside and outside agree.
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

const ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}

// Loose air, dust and anything that was not tied down, drawn toward a hole. The path of each
// piece is a function of time, so nothing has to be simulated while nobody is watching.
function draught(parent,rand,r){
 const n=170,m=34,start=[],lines=new Float32Array(n*6),tone=new Float32Array(n*6),geo=new T.BufferGeometry()
 for(let i=0;i<n;i++)start.push([(rand()-.5)*9,(rand()-.42)*4,.5+rand()*7,rand(),.7+rand()*.8])
 geo.setAttribute('position',new T.BufferAttribute(lines,3));geo.setAttribute('color',new T.BufferAttribute(tone,3))
 const dust=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));dust.frustumCulled=false;parent.add(dust)
 const litter=new T.InstancedMesh(new T.PlaneGeometry(.13,.18),new T.MeshStandardMaterial({color:0xb9c0c6,roughness:.8,side:T.DoubleSide}),m);litter.frustumCulled=false;litter.userData.whole=true;parent.add(litter)
 const kinds=[0xe6e9ec,0xc9d3dc,0x2b3138,0x9aa4ad,0x5c4632],c=new T.Color(),o=new T.Object3D()
 for(let i=0;i<m;i++)litter.setColorAt(i,c.set(kinds[i%5]))
 // In across the room, faster and faster, through the throat and out.
 const along=([x,y,z],u,out)=>{const k=1-u**2.4,q=k*k*(3-2*k),throat=Math.min(1,k*3);out[0]=x*q*(.35+.65*throat);out[1]=y*q;out[2]=u<.86?z*k:z*(1-.86**2.4)*(1-(u-.86)/.05)-(u>.91?(u-.91)*55:0);return out}
 const a=[0,0,0],b=[0,0,0]
 return {update(t,power){
   dust.visible=litter.visible=power>.02;if(!dust.visible)return
   for(let i=0;i<n;i++){
     const s=start[i],u=(t*.62*s[4]+s[3])%1;along(s,u,a);along(s,Math.max(0,u-.012-.045*u*u),b)
     lines.set([...a,...b],i*6);const v=power*Math.min(1,u*6)*(.12+.5*u*u)*Math.min(1,(1-u)*9);tone.set([v*.75,v*.9,v,v*.1,v*.14,v*.18],i*6)
   }
   geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
   for(let i=0;i<m;i++){
     const s=start[i*3],u=(t*.34*s[4]+s[3])%1;along(s,u,a);o.position.set(...a);o.rotation.set(t*5*s[4]+i,t*3.4+i*2,t*2.2*s[3]);o.scale.setScalar(power*(.4+(i%5)*.25)*Math.min(1,u*9))
     o.updateMatrix();litter.setMatrixAt(i,o.matrix)
   }
   litter.instanceMatrix.needsUpdate=true
 }}
}
// Falling sparks from a broken conductor. Each follows its own arc and dies on the deck.
function shower(parent,rand,x,y,z,floor){
 const n=34,at=new Float32Array(n*6),geo=new T.BufferGeometry(),kick=Array.from({length:n},()=>[(rand()-.5)*2.6,rand()*1.5,.5+rand()*1.9,rand()])
 geo.setAttribute('position',new T.BufferAttribute(at,3))
 const o=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffd28c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));o.frustumCulled=false;parent.add(o)
 return {o,update(t,on,blue){
   o.visible=on;if(!on)return
   o.material.color.set(blue?0x9feaff:0xffb765).multiplyScalar(2.6)
   for(let i=0;i<n;i++){
     const [u,v,w,phase]=kick[i],life=(t*1.35+phase)%1,far=V=>[x+u*V,Math.max(floor,y+v*V-3.6*V*V),z+w*V]
     at.set([...far(life),...far(life+.035)],i*6)
   }
   geo.attributes.position.needsUpdate=true
 }}
}

// One hole, from the moment it is torn until it is welded over.
function rupture(level,at,{r,open,depth,floor,front=.62,back=.35},smoke){
 const seed=(Math.abs(at.x*3.7+at.z*1.3+at.deck)%5)+.3,rand=rng(Math.floor(seed*9001)+5)
 const root=group(level,at.x,at.y,at.z);root.rotation.y=at.yaw
 const shift=at.glazed?.1:0,pit=wound(root,{r,seed,depth,open});pit.position.z=shift
 const waste=wreckage(group(root,0,-at.y,0),{r,seed,front:.3+shift})
 // The windows on either side slam shut when the pressure drops.
 const blinds=group(root,0,0,.03);if(at.glazed)for(let k=0;k<13;k++){box(blinds,rim,0,3.86-at.y-k*.26,0,at.glazed,.25,.05);box(blinds,ink,0,3.735-at.y-k*.26,.012,at.glazed,.014,.05)}
 bake(blinds)
 const seal=closure(root,{r,seed}),shield=open?film(root,r,seed):null
 const fires=[[-.55,-.72,.24,1.15,1.5],[.35,-.86,.2,.95,1.25],[.05,-.3,-.35,1.3,1.8]].map(([x,y,z,w,h],i)=>flame(root,x*r,y*r,z+shift,w*(.55+r*.5),h*(.5+r*.55),seed+i*1.7))
 const embers=halo(root,0,-.2*r,.3,4.2*r,4*r,0xff7a22,0)
 const gas=Array.from({length:10},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,transparent:true,color:0x15161a,opacity:0}));root.add(o);return o})
 const sparks=[shower(root,rand,-.4*r,.75*r,.15,floor-at.y),shower(root,rand,.6*r,at.y>2?1.9:2.4,1.1,floor-at.y)]
 const flow=open?draught(root,rand,r):null
 const world=root.localToWorld(V(0,0,.5)),hole={x:at.x,y:at.y-6*at.deck,z:at.z,r,yaw:at.yaw,front,back:back,seed,heat:1,soot:1}
 let restore=null,close=0,field=0,blind=0
 return {at,hole,world,r,root,
   show(on){root.visible=on;if(on&&!restore)restore=wear(level,hole);if(!on&&restore){restore();restore=null}},
   // state: fire 0..1, wind 0..1, sealed '', 'field', 'bulkhead' or 'plate', heat 0..1, weld
   update(s,dt,{fire,wind,sealed,heat,welding=false}){
     const t=s.t;hole.heat=heat
     blind=ease(blind,1,6,dt);blinds.scale.y=Math.max(.02,blind);blinds.position.y=(1-blind)*(3.98-at.y)
     field=ease(field,sealed==='field'?1:0,2.2,dt);close=clamp(close+(sealed==='bulkhead'?dt*.8:sealed==='field'||!sealed?-dt:0),0,1)
     seal.shutter.visible=close>.01&&sealed!=='plate';if(seal.shutter.visible)seal.close(smooth(close))
     seal.cover.visible=sealed==='plate'
     if(shield){shield.o.visible=field>.01;shield.uniforms.time.value=t;shield.uniforms.grown.value=field}
     fires.forEach(({o,uniforms:u},i)=>{
       const k=fire*(i===2?.9:1)*(.8+.2*Math.sin(t*3.1+i*2));o.visible=k>.02&&sealed!=='plate'
       u.power.value=k;u.time.value=t;u.draw.value.set(-Math.sin(at.yaw),-.15,-Math.cos(at.yaw)).multiplyScalar(wind*2.2)
     })
     const flicker=.72+.2*Math.sin(t*19)+.1*Math.sin(t*43)
     embers.material.opacity=fire*.3*flicker+(welding?.5*Math.abs(Math.sin(t*37)):0);embers.material.color.set(welding?0x8fdcff:0xff7a22)
     gas.forEach((o,j)=>{
       const u=(t*(.16+wind*.5)+j/10)%1,k=(fire*.8+heat*.35)*Math.sin(u*PI)
       o.visible=k>.01;if(!o.visible)return
       // Smoke climbs to the overhead and spreads, or is dragged out if there is a way out.
       if(wind>.1)o.position.set(Math.sin(j*2.4)*2.4*(1-u),Math.cos(j*1.7)*1.3*(1-u),(3.4)*(1-u*1.25))
       else o.position.set(Math.sin(t*.4+j*1.9)*(.2+u*1.4),-.3+Math.min(u*3.4,4.1-at.y)+.1*Math.sin(j),.35+u*(1.3+.5*Math.sin(j*3)))
       o.material.opacity=k*(wind>.1?.13:.5);o.material.rotation=t*.13+j;o.scale.setScalar(.6+u*2.5);o.material.color.set(wind>.1?0xaeb9c4:0x191a1e)
     })
     const burst=(t*1.17+at.x*.31)%2.6<.85
     sparks[0].update(t,(burst&&(fire>.05||heat>.35)||welding)&&sealed!=='plate',welding);sparks[1].update(t+.4,(t*.9+at.z)%3.4<.6&&(fire>.05||heat>.3)&&sealed!=='plate',false)
     flow?.update(t,wind)
     return {fire,welding,flicker}
   }}
}

export function damageArt(inside){
 const rand=rng(66142),smoke=plumeMap(rand),holes=new Map()
 // Service panels: what stands at each site while the system is well.
 const panels=Object.entries(sites).map(([k,[,x,z,ax,az,yaw,d]])=>{
   const root=group(inside.levels[d],x,0,z);root.rotation.y=yaw
   const body=group(root)
   box(body,ink,0,1.58,0,1.48,1.91,.171);box(body,silver,0,1.61,.09,1.36,1.74,.045);box(body,rim,0,1.56,.135,1.22,1.22,.048)
   for(let i=0;i<10;i++){const u=i*.107-.48;box(body,i%4?ink:trim,u,1.57,.177,.072,1.03,.039);box(body,silver,u,1.89,.22,.065,.089,.06)}
   for(const side of [-1,1]){
     pipe(body,silver,[.64*side,.78,.167],[.64*side,2.1,.167],.036)
     for(let j=0;j<4;j++)box(body,j%2?ink:gold,.34*side+j*.069,.842,.142,.05,.056,.07)
   }
   sign(body,systems[k].toUpperCase(),0,2.34,.16,1.27,.24);bake(body)
   const lamp=box(root,ice,0,2.195,.17,.92,.047,.076)
   // Afterward the blown door lies on the deck in front of it, still in one piece.
   const door=group(root,.95,.06,1.5);door.rotation.set(-1.5,.12,.7);box(door,silver,0,0,0,1.2,1.5,.05);box(door,rim,0,0,.04,1.02,1.16,.03);for(let i=0;i<8;i++)box(door,i%3?ink:trim,i*.11-.39,0,.066,.07,.95,.03);bake(door)
   // Wall centre and how far back there is room to go: the air plant backs on to another room.
   const at={deck:d,x:x-Math.sin(yaw)*.33,z:z-Math.cos(yaw)*.33,y:1.62,yaw}
   return {k,x,z,d,lamp,body,door,at,depth:k==='air'?.3:.9}
 })
 const rent=(key,at,shape)=>{if(!holes.has(key))holes.set(key,rupture(inside.levels[at.deck],at,{floor:0,...shape},smoke));return holes.get(key)}
 let lastEvent=0,draw={x:0,z:0,force:0}
 return {
   // Air on its way out drags at anyone in the room.
   get pull(){return draw},
   update(s,p){
     const now=s.t,dt=clamp(now-(this.t??now),0,.1);this.t=now
     const here=!p.out&&!p.ground?room(p.x,p.z,p.deck):-1,live=[],report={level:0,pan:0,key:undefined,at:null,hue:0xff8a3a}
     draw={x:0,z:0,force:0}
     const heard=(at,value,key,hue)=>{
       const dx=at.x-p.x,dz=at.z-p.z,dist=Math.hypot(dx,dz);value*=clamp(1-dist/16,0,1)
       if(value>report.level)Object.assign(report,{level:value,key,hue,at:[at.x+Math.sin(at.yaw)*.9,at.y-6*at.deck+.1,at.z+Math.cos(at.yaw)*.9],pan:clamp((dx*Math.cos(p.look)-dz*Math.sin(p.look))/Math.max(dist,1),-1,1)})
     }
     for(const o of panels){
       const k=o.k,loss=1-s.hp[k]/100,isolated=s.isolated[k],hot=k in s.scars&&loss>.004,working=s.repair===k,seen=hot&&!p.out&&!p.ground&&p.deck===o.d
       o.lamp.material=working?gold:loss>.01?red:ice;o.body.visible=!hot;o.lamp.visible=!hot;o.door.visible=hot
       if(!seen){holes.get(k)?.show(false);continue}
       const h=rent(k,o.at,{r:.84,open:false,depth:o.depth,back:o.depth+.05}),danger=isolated?0:clamp(loss*1.28,0,1)*(working?.33:1)
       h.show(true);live.push(h);h.update(s,dt,{fire:danger,wind:0,sealed:'',heat:Math.exp(-(now-s.scars[k])/14)*(isolated?.3:1),welding:working})
       heard(o.at,Math.max(danger,working?.5:0),k,working?0x8fdcff:0xff8a3a)
     }
     const worst=torn(s.frame);let strain=0
     for(const list of Object.values(openings))for(const at of list){
       const w=worst.get(at),key=at.deck+'/'+at.x+'/'+at.z,seen=w&&!p.out&&!p.ground&&p.deck===at.deck
       if(!seen){holes.get(key)?.show(false);continue}
       const h=rent(key,at,{r:clamp(.85+w.r*.62,1,1.55),open:true,depth:.95}),age=now-w.born,sealed=w.sealed==='gone'?'bulkhead':w.sealed
       const wind=sealed?0:clamp(.35+w.r*.6,.4,1)*clamp(s.pressure/70,.15,1)
       h.show(true);live.push(h)
       h.update(s,dt,{fire:sealed==='plate'?0:sealed==='bulkhead'?.25*Math.exp(-age/30):Math.exp(-age/(wind?6:45))*.9,wind,sealed,heat:w.heat,welding:s.weld?.w===w})
       heard(at,Math.max(wind,.35*w.heat),undefined,wind?0xbfd8ff:sealed==='field'?0x5aa8ff:0xff8a3a)
       if(here===at.room){
         strain=Math.max(strain,wind?1:sealed==='plate'?0:.45)
         const ex=at.x+Math.sin(at.yaw)*.6,ez=at.z+Math.cos(at.yaw)*.6,dx=ex-p.x,dz=ez-p.z,far=Math.max(1.2,Math.hypot(dx,dz)),force=wind*Math.min(2.5,9/far)*(far>1.7?1:0)
         if(force>draw.force)draw={x:dx/far*force,z:dz/far*force,force}
       }
     }
     // Anyone near a fresh hole goes with the air.
     for(const e of s.frame.events)if(e.id>lastEvent){
       lastEvent=e.id
       if(e.kind==='lost'&&e.wound){const at=opening(e.wound);if(at)inside.people.sweep(at,e.n,here===at.room,s)}
     }
     if(!s.frame.missing)inside.people.muster()
     live.sort((a,b)=>Math.hypot(a.at.x-p.x,a.at.z-p.z)-Math.hypot(b.at.x-p.x,b.at.z-p.z));cut(live.slice(0,LIMIT).map(h=>h.hole))
     p.faultSound=report;p.strain=strain;p.gale=Math.min(1,draw.force)
   }
 }
}
