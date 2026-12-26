import {group,T,halo,mesh,paint,rng,lit,PI,tau} from './art.js'
import {clamp} from './ship.js'
import {smooth,entryTrip,portTrip,dockingState} from './harbor.js'
import {smooth5,orbitHeight,skyState} from './motion.js'
import {hardpoints} from './hullform.js'
import {berth,gate} from './concord.js'
import {room,limit} from './docking.js'
import {distance} from './harbourmaster.js'
import {planetOf,lightYears} from './stars.js'
import {aimAt,steerTo} from './helm.js'
import {entrySpeed,altitude,sea} from './aero.js'
import {ground} from './world.js'
export function startApproach(p,type){
  // Descents from orbit open with a burn toward the planet, in proportion to its range.
  const range=p.nav?.range??1,lead=type==='land'||type==='cruise'?2.5+6*range:0
  const duration=lead+{jump:5.6+.2*(p.dest?lightYears(p.sector,p.dest):6.5),land:34,cruise:0,launch:22,climb:16,return:18,dock:13,undock:9}[type]
  p.trip={type,duration,lead,range,t:0,fraction:0,start:{...p.air},label:'',phase:-1}
  if(entryTrip(type)&&!lead)p.airborne=true
}
// Entry begins this far out, so a shallow glide arrives near the pad.
const entryDistance=1150
export function meetAir(p,far=entryDistance){
  Object.assign(p.air,skyState(),{h:orbitHeight,z:far,v:entrySpeed,vh:-8})
  p.airborne=true
}
// Leaving the air: the range opens with the climb's momentum and the horizon stays under the bow.
export const clearance=nav=>aimAt(nav.dir,-.95)
export function leaveAir(p){
  p.airborne=false;p.air=skyState()
  if(p.nav)Object.assign(p.nav,{range:.012,rate:.3,clear:clearance(p.nav)})
}
// Smooth in time, but already moving at the interface so entry and exit never pause there.
const s0=smooth5(.2),glide=u=>(smooth5(.2+.8*clamp(u,0,1))-s0)/(1-s0)
export function advance(p,s,dt,sound){
 const t=p.trip
 if(!t)return
 t.t+=dt
 let f=t.fraction=clamp(t.t/t.duration,0,1)
 const height=p.air.h
 const step=(phase,label,cue)=>{
   t.label=label
   if(t.phase!==phase){t.phase=phase;if(cue)sound(cue)}
 }
 if(t.lead){
   if(p.nav){
     const x=clamp(t.t/t.lead,0,1)
     steerTo(s,aimAt(p.nav.dir),dt,1.9)
     p.nav.range=t.range*(1-x*x*(1.6-.6*x));p.nav.rate=0
   }
   if(t.t<t.lead){
     if(t.t<t.lead*.35)step(-2,'Coming about · '+p.planet,'ok')
     else step(0,'Deorbit burn · '+p.planet,'thrust')
     return
   }
   if(!p.airborne)meetAir(p,t.then?1480:undefined)
   f=t.type==='cruise'?1:clamp((t.t-t.lead)/(t.duration-t.lead),0,1)
 }
 let a=p.air
 if(t.type==='jump'){
   if(f>=.5&&!t.switched){
     t.switched=true
     t.from=p.sector;p.sector=p.dest;p.planet=planetOf(p.sector)
   }
   if(f<.05)step(0,'Drive field stable')
   else if(f<.78)step(1,'Hyperspace   /   '+p.dest,'jumpIn')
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
   a.h=t.start.h+(orbitHeight-t.start.h)*r;a.z=t.start.z-160*r*Math.cos(t.start.yaw);a.x=t.start.x-160*r*Math.sin(t.start.yaw)
   a.bank=t.start.bank*(1-r)
   step(0,'Climbing to orbit','thrust')
 }else if(t.type!=='cruise'){
   let u=t.type==='launch'?1-f:f
   // A continuous approach from the thermosphere through the cloud deck,
   // a shallow glide over the valley and a final vertical flare.
   a.h=orbitHeight*(1-glide(u))
   a.z=entryDistance*(1-smooth5(u/.835))
   a.x=0;a.yaw=0
   a.bank=.071*Math.sin(u*PI*4)*Math.sin(u*PI)
   if(t.type==='launch'){
      if(f<.21)step(0,'Lift off · Gear retracting','thrust')
      else if(f<.7)step(1,'Climbing through cloud cover','wind')
      else step(2,'Exiting atmosphere','thrust')
   }else if(u<.36)step(1,'Atmospheric entry','entry')
   else if(u<.6)step(2,'Descending through clouds','wind')
   else if(u<.83)step(3,'Glide path · Pad 07','radio')
   else step(4,'Landing gear down','lift')
 }
 if(p.airborne&&f<1){
   a.vh=dt?(a.h-height)/dt:0
   if(t.lead&&t.t-dt<t.lead)a.vh=-10
   // Autopilot follows a script, so derive what the instruments and effects read from it.
   const high=clamp(a.h/orbitHeight,0,1)
   a.v=12+(entrySpeed-12)*high**.6;a.pitch=clamp(a.vh*.008,-.3,.3);a.agl=a.h
   a.heat=3.1*Math.sqrt(Math.exp(-a.h/140))*high**1.8*(t.type==='land'?1:.45);a.shield=clamp(a.heat*3,0,1)
   a.gearDown=a.h<46;a.gear=clamp((52-a.h)/34,0,1)
 }
 if(f<1)return
 const type=t.type
 p.trip=null
 if(type==='dock'||type==='undock'){
   p.docked=type==='dock'
   s.say(p.docked?'Docked · Select Board to visit Haven':'Clear of Haven · Free flight',4)
 }else if(type==='jump')s.say('Arrived  /  '+p.sector)
 else if(type==='cruise')s.say('Pilot control · Push to dive, pull to climb',4)
 else{
   leaveAir(p);p.landed=type==='land'||type==='return'
   if(p.landed)Object.assign(p.air,{gear:1,gearDown:true});p.onPad=true
   if(p.landed&&p.nav){p.nav.rate=0;p.nav.clear=null}
   s.say(p.landed?'Touchdown · Select Explore':'Orbit reached')
 }
 sound(p.landed?'couple':'ok')
}
function sailInfo(p){
 const d=p.sail,name='Concord · Berth 07';if(!d)return [name,(distance(p.nav.city.range)*.006).toFixed(1)+' km','Running in']
 const left=d.z-berth[2],to=d.way==='in'?left:gate.front+190-d.z,mooring=d.stage>2&&d.way==='in',step=Math.max(0,d.stage-4)
 if(mooring)return [name,['Clamps','Bridge','Pressure'][step],Math.round([d.clamp,d.bridge,d.seal][step]*100)+'%']
 const word=d.manual&&d.v>limit(d.z)*1.1?'Slow down':d.manual&&d.off>room(d.z)*.6&&d.z<900?'Off centre':''
 return [name,to*6>1500?(to*.006).toFixed(1)+' km':Math.round(Math.max(0,to)*6)+' m',Math.round(Math.abs(d.v)*6)+' m/s'+(word?' · '+word:'')]
}
// The passage under way, as [name, distance, speed or time left].
export function flightInfo(p){
 const t=p.trip,left=()=>Math.ceil(t.duration-t.t)+' s'
 if(!t)return []
 if(portTrip(t.type)){
    if(t.sail)return sailInfo(p)
    const {gap}=dockingState(p)
    return ['Haven · Berth 07',gap<.01?'Sealed':(gap*6).toFixed(1)+' m',left()]
 }
 if(t.type==='jump')return ['Hyperdrive',t.fraction<.05?'Field stable':t.fraction<.78?'In transit':'Braking',Math.max(0,t.duration-t.t).toFixed(1)+' s']
 return [p.planet,altitude(p.air.h),left()]
}
export function atmosphericFX(scene,land,hull){
 const root=group(land.land),rand=rng(3429)
 // One soft, noisy puff. Clouds are clusters of these, bright on top and grey-blue below.
 const puff=paint(256,256,(c,w,h)=>{
   const field=new Float32Array(w*h)
   for(let step=64;step>=2;step/=2){
     const nx=w/step+1,n=Float32Array.from({length:nx*nx},()=>rand()-.5),gain=(step/64)**.62
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const a=y/step,b=x/step,i=Math.floor(a)*nx+Math.floor(b),fy=smooth(a%1),fx=smooth(b%1)
       field[y*w+x]+=((n[i]*(1-fx)+n[i+1]*fx)*(1-fy)+(n[i+nx]*(1-fx)+n[i+1+nx]*fx)*fy)*gain
     }
   }
   const arr=c.createImageData(w,h)
   for(let i=0;i<field.length;i++){
     const x=i%w/w,y=Math.floor(i/w)/h,d=Math.hypot(2*x-1,2*y-1),k=clamp((1-d)*1.25+field[i]*.62,0,1)*smooth((1-d)/.34)
     const shade=clamp(1.06-.3*y+field[i]*.1,.6,1)
     arr.data.set([255*shade**1.15,255*shade**1.06,255*shade,235*k*k*(3-2*k)],i*4)
   }
   c.putImageData(arr,0,0)
 })
 // Three decks: broken cumulus, a middle layer and high cirrus. Each cluster wraps around
 // the ship, so the sky stays full however far it flies.
 const clouds=[],span=1500,decks=[
   {count:30,y:190,spread:52,size:62,puffs:7,flat:.52,gain:1.32,strong:.62},
   {count:12,y:300,spread:50,size:92,puffs:5,flat:.3,gain:1.2,strong:.42},
   {count:10,y:455,spread:40,size:210,puffs:3,flat:.1,gain:1.05,strong:.26}]
 for(const {count,y,spread,size,puffs,flat,gain,strong} of decks)for(let i=0;i<count;i++){
   const x=rand()*span,z=rand()*span,base=y+rand()*spread,w=size*(.6+rand()*.8)
   for(let k=0;k<puffs;k++){
     const up=rand(),out=(1-up*.55)*w*.85,a=rand()*tau,scale=w*(1.05-.35*up)*(.7+rand()*.5)
     const o=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false,toneMapped:false,rotation:(rand()-.5)*.5}))
     o.material.color.setRGB(.62+.38*up,.7+.3*up,.82+.18*up).multiplyScalar(gain*(.72+.34*up))
     o.scale.set(scale*(1.25+rand()*.4),scale*(flat+.18*rand()),1)
     o.userData={x:x+Math.sin(a)*out,z:z+Math.cos(a)*out*.7,y:base+up*w*flat*.62,strong:strong*(.8+rand()*.4),own:o.material.color.clone()}
     root.add(o);clouds.push(o)
   }
 }
 // Vapour trails stay attached to the hull.
 const trails=group(hull)
 for(const [x,y,z] of hardpoints.jets){
   for(let k=0;k<4;k++){
      const g=halo(trails,x,y,z+.1+k*1.92,2.9-k*.25,2.8-k*.23,0x6acaff,.66-k*.13)
   }
 }
 const guide=group(land.near)
 // A column of light over the landing place: soft at the edges, bright at the foot and gone at the top.
 const beam=mesh(guide,new T.CylinderGeometry(.75,1.1,90,24,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,uniforms:{power:{value:0}},
  vertexShader:'varying float v,soft;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z));soft=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying float v,soft;uniform float power;void main(){float a=pow(soft,2.4)*pow(1.-v,1.7)*power;gl_FragColor=vec4(vec3(.22,.8,1.)*a,1.);}'}),0,45,0)
 // A ring of light on the ground where she is being set down, away from the pad.
 const ringMark=mesh(guide,new T.RingGeometry(9.3,10,96).rotateX(-PI/2),lit(0x7fe8ff,{transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));let draped=null
 // It lies on the ground, whatever shape the ground is.
 const drape=site=>{if(draped===site)return;draped=site;const v=ringMark.geometry.attributes.position;for(let i=0;i<v.count;i++)v.setY(i,Math.max(sea,ground(site.x+v.getX(i),site.z+v.getZ(i)))-site.h+.12);v.needsUpdate=true}
 // `shine` is how bright the day is, `grey` how overcast.
 return {update(p,s,dt,puffs=true,shine=1,grey=0){
   let a=p.air,h=a.h
   root.visible=p.airborne||p.landed
   const veil=smooth((620-h)/160)
   for(const o of clouds){
     const c=o.userData,wrap=(v,at)=>at+((v-at)%span+span*1.5)%span-span/2
     o.position.set(wrap(c.x+s.t*2.2,a.x),c.y,wrap(c.z,a.z))
     const range=Math.hypot(o.position.x-a.x,o.position.z-a.z,h-c.y)
     o.visible=puffs&&(p.graphics!=='Performance'||o.id%2===0)&&a.sub<.5
     if(o.visible)o.material.color.copy(c.own).multiplyScalar(shine*(1-.35*grey));
     o.material.opacity=veil*Math.min(1,c.strong*(1+.7*grey))*smooth((range-20)/75)*(1-smooth((range-520)/230))
   }
   trails.visible=p.airborne&&p.out
   const site=p.landing?.site,free=!!site?.free;guide.position.set(site?.x||0,free?site.h:0,site?.z||0)
   // Straight over it the column would stand inside the ship, so it goes as she arrives.
   const clear=smooth((Math.hypot(a.x-guide.position.x,a.z-guide.position.z)-11)/14);guide.visible=p.airborne&&(h>12||free);ringMark.visible=free;if(free)drape(site);ringMark.material.opacity=.5+.2*Math.sin(s.t*4)
   beam.visible=clear>.01;beam.material.uniforms.power.value=clear*(.55+.12*Math.sin(s.t*2.2))
   for(let [j,v] of trails.children.entries())v.material.opacity=(.76-.14*(j%4))*(p.trip?1:s.speedNow*.01)
 }}
}
