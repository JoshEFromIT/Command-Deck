import {group,T,V,oval,halo,mesh,paint,rng,lit,PI,tau} from './art.js'
import {clamp} from './ship.js'
import {smooth,entryTrip,portTrip,dockingState} from './harbor.js'
import {smooth5,orbitHeight,skyState} from './motion.js'
import {hardpoints} from './hullform.js'
export function startApproach(p,type){
  const duration={jump:6.9,land:24,cruise:15,launch:19,climb:14,return:14,dock:13,undock:9}[type]
  p.trip={type,duration,t:0,fraction:0,start:{...p.air},label:'',phase:-1}
  if(entryTrip(type)){
    if(type==='land'||type==='cruise')Object.assign(p.air,skyState(),{h:orbitHeight,x:0,z:182,entry:type==='cruise'})
    if(type==='cruise')p.trip=null
    p.airborne=true
  }
}
export function advance(p,s,dt,sound){
 const t=p.trip
 if(!t)return
 t.t+=dt
 let f=t.fraction=clamp(t.t/t.duration,0,1)
 const step=(phase,label,cue)=>{
   t.label=label
   if(t.phase!==phase){t.phase=phase;if(cue)sound(cue)}
 }
 let a=p.air
 if(t.type==='jump'){
   if(f>=.5&&!t.switched){
     t.switched=true
     p.sector=p.sector==='Vesper'?'Lyra':'Vesper';p.planet=p.sector==='Vesper'?'Caldera':'Selene'
   }
   if(f<.19)step(0,'Synchronizing drives')
   else if(f<.69)step(1,'Hyperspace   /   '+(t.switched?p.sector:p.sector==='Lyra'?'Vesper':'Lyra'),'jumpIn')
   else step(2,'Decelerating   /   '+p.sector,'jumpOut')
 }else if(portTrip(t.type)){
   const near=t.type==='dock'?f:1-f
   if(t.type==='dock'){
     if(near<.33)step(0,'Haven · Approach authorized','radio')
     else if(near<.69)step(1,'Aligning starboard port','ok')
     else if(near<.91)step(2,'Extending transfer collar','door')
     else step(3,'Hard lock · Equalizing pressure','couple')
   }else if(near>.68)step(0,'Sealing airlock · Releasing clamps','couple')
   else step(1,'Clearing station','thrust')
 }else if(t.type==='return'){
   let r=smooth5(f/.82)
   a.x=t.start.x*(1-r);a.z=t.start.z*(1-r)
   a.yaw=t.start.yaw-Math.atan2(Math.sin(t.start.yaw),Math.cos(t.start.yaw))*r
   a.h=t.start.h*(1-smooth5((f-.16)/.84))
   a.bank=t.start.bank*(1-r)
   if(f<.54)step(0,'Returning to pad 07','radio')
   else if(f<.87)step(1,'Landing gear down','lift')
   else step(2,'Final hover','thrust')
 }else if(t.type==='climb'){
   let r=smooth(f)
   a.h=t.start.h+(orbitHeight-t.start.h)*r;a.z=t.start.z-72*r*Math.cos(t.start.yaw);a.x=t.start.x-72*r*Math.sin(t.start.yaw)
   a.bank=t.start.bank*(1-r)
   step(0,'Climbing to orbit','thrust')
 }else{
   let u=t.type==='launch'?1-f:t.type==='cruise'?f*.60:f
   // A continuous approach from the thermosphere through the cloud deck,
   // a shallow glide over the valley and a final vertical flare.
   a.h=orbitHeight*(1-smooth5(u))
   a.z=182*(1-smooth5(u/.835))
   a.x=0;a.yaw=0
   a.bank=.071*Math.sin(u*PI*4)*Math.sin(u*PI)
   if(t.type==='launch'){
      if(f<.21)step(0,'Lift off · Gear retracting','thrust')
      else if(f<.7)step(1,'Climbing through cloud cover','wind')
      else step(2,'Exiting atmosphere','thrust')
   }else if(u<.18)step(0,'Deorbit burn · '+p.planet,'thrust')
   else if(u<.4)step(1,'Atmospheric entry','entry')
   else if(u<.6)step(2,'Descending through clouds','wind')
   else if(u<.83)step(3,'Glide path · Pad 07','radio')
   else step(4,'Landing gear down','lift')
 }
 if(f<1)return
 const type=t.type
 p.trip=null
 if(type==='dock'||type==='undock'){
   p.docked=type==='dock'
   s.say(p.docked?'Docked · Select Board to visit Haven':'Clear of Haven · Free flight',4)
 }else if(type==='jump')s.say('Arrived  /  '+p.sector)
 else{
   p.landed=type==='land'||type==='return';p.airborne=false;p.air=skyState()
   s.say(p.landed?'Touchdown · Select Explore':'Orbit reached')
 }
 sound(p.landed?'couple':'ok')
}
export function flightInfo(p,s){
 let t=p.trip
 if(t&&portTrip(t.type)){
    const {gap}=dockingState(p)
    return ['HAVEN   /   BERTH 07',gap<.01?'SEALED':(gap*6).toFixed(1)+' m',Math.ceil(t.duration-t.t)+' s']
 }
 if(t?.type==='jump')return ['HYPERDRIVE',t.fraction<.19?'Charging':t.fraction<.69?'In transit':'Braking',Math.max(0,t.duration-t.t).toFixed(1)+' s']
 if(p.airborne)return [p.planet.toUpperCase()+'   /   '+(p.air.h>247?'ENTRY':p.air.h>115?'CLOUDS':'FLIGHT'),Math.round(p.air.h*6)+' m',t?Math.ceil(t.duration-t.t)+' s':Math.round(s.speedNow*1.92)+' m/s  ·  '+Math.round(6*Math.hypot(p.air.x,p.air.z))+' m to pad']
 return []
}
export function atmosphericFX(scene,land,hull){
 const root=group(land.land),rand=rng(3429)
 // Fractal cloud density with a soft edge, reused across the two cloud layers.
 const atlas=paint(512,256,(c,w,h)=>{
   const field=new Float32Array(w*h)
   for(let step=64;step>=1;step/=2){
     let nx=w/step+1,ny=h/step+1
     const n=Float32Array.from({length:nx*ny},()=>rand()-.5)
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       let a=y/step,b=x/step,i=Math.floor(a)*nx+Math.floor(b),fy=smooth(a%1),fx=smooth(b%1)
       field[y*w+x]+=((n[i]*(1-fx)+n[i+1]*fx)*(1-fy)+(n[i+nx]*(1-fx)+n[i+1+nx]*fx)*fy)*Math.pow(step/64,.52)
     }
   }
   let arr=c.createImageData(w,h)
   for(let i=0;i<field.length;i++){
     let x=i%w/w,y=Math.floor(i/w)/h,d=Math.hypot(2*x-1,2*y-1)
     let k=smooth(1.34-d*1.5+field[i]*.95)*(1-smooth((d-.68)/.32))
     const shade=clamp(1.16-.57*y+field[i]*.23,.43,1)
     arr.data.set([255*shade,252*shade,255*shade,255*k],i*4)
   }
   c.putImageData(arr,0,0)
 })
 const clouds=[]
 for(let i=0;i<114;i++){
   const m=new T.SpriteMaterial({map:atlas,transparent:true,opacity:.86,depthWrite:false,toneMapped:false,color:i%3?0xe2edff:0xffebd1})
   const o=new T.Sprite(m);root.add(o)
   let w=35+rand()*109
   o.scale.set(w,w*(.18+rand()*.29),1)
   o.position.set((rand()-.5)*538,76+rand()*84,(rand()-.5)*515)
   if(i<16)o.position.set((i%2?-1:1)*(24+rand()*58),101+rand()*39,108+rand()*77)
   clouds.push(o)
 }
 // Vapor trails and a warm re-entry rim stay attached to the hull.
 const trails=group(hull)
 for(const [x,y,z] of hardpoints.jets){
   for(let k=0;k<4;k++){
      const g=halo(trails,x,y,z+.1+k*1.92,2.9-k*.25,2.8-k*.23,0x6acaff,.66-k*.13)
   }
   halo(trails,Math.sign(x)*2.92,.3,-13.4,6,3.3,0xff822d,.49)
 }
 const guide=group(land.land)
 const beam=mesh(guide,new T.CylinderGeometry(.25,1.4,58,20),lit(0x3ef5ff,{transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}),0,29,0)
 halo(guide,0,35,0,12,70,0x7ffaff,.61)
 return {update(p,s,dt){
   let a=p.air,h=a.h
   root.visible=p.airborne||p.landed
   let density=smooth((237-h)/99)
   for(let o of clouds){
     o.position.x+=dt*1.5;if(o.position.x>281)o.position.x-=562
     o.visible=(p.graphics!=='Performance'||o.id%3===0)&&Math.abs(h-o.position.y)<205
     o.material.opacity=density*.77*(1-smooth((h-146)/92))
   }
   trails.visible=p.airborne&&p.out
   guide.visible=p.airborne&&h>26
   beam.material.opacity=.21+.13*Math.sin(s.t*4)
   for(let [j,v] of trails.children.entries())v.material.opacity=j%5===4?smooth((h-80)/110)*.75:(.76-.14*(j%5))*(p.trip?1:s.speedNow*.01)
 }}
}
