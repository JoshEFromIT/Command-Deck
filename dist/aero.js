// Flight inside an atmosphere and under water. Pure state and arithmetic, stepped at a fixed
// rate, so a landing plays out the same at 20 or 120 frames per second and runs in the tests.
//
// One idea drives it: the ship always has weight, and something must carry it. At orbital
// speed the curve of the planet does. Lower down the wings of air do, then the hover field,
// then the sea or the ground. When nothing carries it, the ship falls.
import {clamp} from './ship.js'

export const top=900            // height of the atmospheric interface
export const sea=-4.43          // water surface in the frame of the landing pad
export const keel=4.71          // hull centre above its landing feet
export const orbital=130        // speed at which the planet falls away as fast as the ship does
export const entrySpeed=118
const gravity=9,push=22,step=1/120
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)

export const density=h=>Math.exp(-Math.max(0,h)/140)
export const airState=()=>({
 x:0,z:0,h:0,yaw:0,bank:0,roll:0,pitch:0,turn:0,v:0,vh:0,slip:0,hover:false,
 plasma:0,heat:0,g:0,guard:100,shieldUp:false,shield:0,       // heat shield: charge left, command, position
 gearDown:false,gear:0,squat:0,squatRate:0,          // landing gear: command, position, strut travel
 ballast:0,sub:0,depth:0,dipped:false,agl:0,stall:0,rest:0,
 push:{x:0,z:0},twist:0,lifting:0,spool:0,           // thrusters: push to starboard and ahead, turn, share of her weight, power built up
 spin:0,nod:0,lie:null,will:0,                      // turning set off by a blow, how she lies on a slope, how much the pilot insists
 manual:{},bound:false,trim:false,escape:false,contact:'',events:[]
})

// What the air can hold up at this height and speed, in the same units as gravity.
export const wing=(h,v)=>Math.min(42,26*density(h)*(v/30)**2)
export const weight=v=>gravity*(1-Math.min(1,(v/orbital)**2))
export const stallSpeed=h=>30*Math.sqrt(gravity/(26*density(h)))
// Hull heating in a level glide: 1 is as much as bare plating can take. The shield cuts it to
// `shielded` of that. Root of density times speed cubed, as for a real blunt body.
export const shielded=.3
export const heating=(h,v)=>6.6*smooth(50,78,v)*Math.sqrt(density(h))*(v/entrySpeed)**3
// The least speed at which air, jets and the curve of the planet hold her up together.
export const slowest=h=>Math.sqrt(6.9/(26/900*density(h)+gravity/orbital**2))

// Two ways to fly. Under way, the stick banks and pitches and she turns like a great aircraft.
// In `hover` the lift field holds her: the stick slides her over the ground, `lift` sets the
// rate of climb and `rudder` turns her on the spot. Jets make the speed, so she can back up.
export const fieldTop=130       // height above ground at which the lift field lets go
// It has cells of its own, so that even with her engines shot to pieces she can always lift off again.
export const reserve=.45
const held=(agl,drive)=>15*Math.max(drive,reserve)*smooth(170,110,agl)
function tick(a,{x=0,y=0,thrust=0,sens=1,ahead=0,rudder=0,lift:lever=0,brake=0,bold=0},{ground,over=ground,drive=1,assist=true,edge=1350,solid,dead=false,wind=null},dt){
 // With nobody left to fly her she rolls over on one side, drops her nose and goes down.
 a.adrift=dead?(a.adrift||0)+dt:0;const limp=smooth(0,3.4,a.adrift)
 if(dead){a.hover=assist=false;x=(a.bank<0?.62:-.62)*limp;y=.8*limp;thrust=lever=rudder=0;brake=0}
 const rho=density(a.h),floor=ground(a.x,a.z),wetFloor=floor<sea-.5
 a.agl=a.h-(wetFloor&&a.h>sea-keel+.6?sea-keel+.6:floor)
 // Fraction of the hull under water; the centre sits on the surface at one half.
 a.sub=wetFloor?clamp((sea-(a.h+keel-2.6))/5.2,0,1):0
 a.depth=a.sub>=1?sea-a.h-keel:0
 const wet=a.sub,before=a.v

 // Crew handle the shield and the gear unless the pilot has taken them over.
 if(assist){
   if(!a.manual.shield)a.shieldUp=a.shieldUp?a.heat>.06:a.heat>.5
   if(!a.manual.gear){
     if(!wet&&a.agl<46&&a.v<26&&a.vh<1&&!wetFloor)a.gearDown=true
     else if(a.agl>26&&a.vh>3||wet>.2||a.v>34)a.gearDown=false
   }
 }
 a.shield=clamp(a.shield+(a.shieldUp&&a.guard>0?1:-1)*dt/1.1,0,1)
 a.gear=clamp(a.gear+(a.gearDown?1:-1)*dt/2.1,0,1)

 // Attitude. Releasing the stick brings the nose back to the horizon.
 const out=Math.hypot(a.x,a.z),buffer=smooth(edge,edge+190,out)
 const home=clamp(wrap(Math.atan2(a.x,a.z)-a.yaw)*2.1,-1.1,1.1)
 a.bound=buffer>.3
 if(a.hover&&wet>.2&&lever<=0)a.hover=false
 let force=0
 // On her belly she lies as the ground does.
 const lies=a.contact==='ground'&&a.gear<.6?a.lie:null
 // Turning that a blow has set off dies away; she is heavy, so it takes a while.
 if(a.spin||a.nod){a.yaw+=a.spin*dt;a.pitch=clamp(a.pitch+a.nod*dt,-.62,.62);a.spin*=1-1.2*dt;a.nod*=1-2.4*dt;if(Math.abs(a.spin)+Math.abs(a.nod)<1e-4)a.spin=a.nod=0}
 if(a.hover){
   // Thrusters move her, and she is heavy: the push has to build, she gathers way slowly, leans
   // against it, and needs the opposite jets to stop. Control is finer the closer the ground is.
   const near=clamp(a.agl/26,.34,1)
   a.push.z=ease(a.push.z,clamp((ahead*13*near-a.v)*1.3,-5-brake*3,4),3.2,dt)
   a.push.x=ease(a.push.x,clamp((x*10*near-a.slip)*1.3,-4.2,4.2),3.2,dt)
   a.v+=a.push.z*dt;a.slip+=a.push.x*dt
   a.pitch=ease(a.pitch,lies?lies[0]:-a.push.z*.026,2,dt)
   const lean=lies?lies[1]:-a.push.x*.032-a.slip*.006
   a.roll+=((lean-a.bank)*7-a.roll*4.6)*dt;a.bank+=a.roll*dt
   a.twist=ease(a.twist,(-rudder*.5*sens-a.turn)*2.1,5,dt);a.turn+=a.twist*dt;a.yaw+=a.turn*dt
 }else{
   a.push.x=ease(a.push.x,0,3,dt);a.push.z=ease(a.push.z,0,3,dt);a.twist=0
   a.pitch=ease(a.pitch,lies?lies[0]:-y*.62,1.8,dt)
   // The turn comes from the bank: she rolls first, and the nose follows her round.
   const rate=(-x*.74-rudder*.3)*sens*(1-.45*smooth(40,110,a.v))*(1-buffer)+buffer*home,steep=.8+.6*smooth(18,80,a.v)
   a.roll+=(((lies?lies[1]:clamp(rate*steep,-.95,.95)*(1-wet))-a.bank)*11.5-a.roll*6)*dt;a.bank+=a.roll*dt
   a.turn=ease(a.turn,a.bank/steep*(1-wet)+rate*wet,4.5,dt);a.yaw+=a.turn*dt
   a.slip=ease(a.slip,0,1.5+3*wet,dt)

   // Along the flight path: thrust against drag, plus the pull of a climb or a dive.
   force=push*thrust*drive*(1-.25*wet)*clamp((orbital+4-a.v)/44,0,1)
   const drag=(.0057*rho*(1+.8*a.shield+.35*a.gear+.5*Math.abs(a.pitch))+.066*wet)*a.v*a.v+(.9*wet+(a.gear>.5&&a.agl<40?.5:0))*a.v*.4+brake*(5+.06*a.v)
   a.v=Math.max(0,a.v+(force*Math.cos(a.pitch)-drag-weight(a.v)*Math.sin(Math.atan2(a.vh,Math.max(8,a.v)))*.8)*dt)
 }

 // Gusts push her about, less the higher she is; on the ground her weight holds her.
 if(wind&&a.rest<=0&&!wet){
   const c=Math.cos(a.yaw),q=Math.sin(a.yaw),k=smooth(560,300,a.h)*dt;a.slip+=(c*wind[0]-q*wind[1])*k;a.vh+=wind[2]*k*smooth(1,14,a.agl);a.roll+=wind[2]*(a.hover?.1:.45)*k
   if(a.hover)a.v-=(q*wind[0]+c*wind[1])*k
 }

 // The lift jets take a moment to build. Until they carry her weight she stays on her legs.
 const footed=a.contact==='ground',raise=a.hover&&lever>.02
 a.spool=clamp(a.spool+(footed&&!raise?-.4:footed?.3:1.3)*dt,.1,1)
 // Across it: whatever can carry the ship works toward the path the nose asks for.
 const hover=dead?0:held(a.agl,drive)*(a.hover?a.spool:Math.max(a.gear,smooth(44,18,a.agl)))
 const swim=a.hover?wet*.5:smooth(0,.12,wet)         // from held up by the field to held up by the sea
 const carry=wing(a.h,a.v)*(1-wet)*(1-.66*limp)+hover*(1-swim)+force*Math.max(0,Math.sin(a.pitch))
 if(dead)a.ballast=limp                                      // the sea gets in
 const buoyancy=2*gravity*wet*(1-.5*a.ballast)*(1-.2*limp)
 const load=weight(a.v)
 let want=a.v*Math.sin(a.pitch)
 if(a.hover)want=lever>0?lever*8:lever*Math.min(9,.42+.4*Math.max(0,a.agl))
 else if(hover>6&&a.v<24)want=want*.4-y*9*(1-a.v/40)-(thrust<.03&&Math.abs(y)<.1&&a.gear>.5&&!wetFloor?1.5:0)   // engines idle: let her down
 if(wet>.15&&!a.hover){
   a.ballast=clamp(a.ballast+(y>.2?.55:y<-.2?-.55:0)*dt,0,1)
   want-=y*(y>0?4.2:6)
   if(assist)want=Math.max(want,-.5-Math.max(0,a.agl-3)*.3)   // sonar slows the ship above the bed
 }
 // The crew climb over whatever is in the way, unless the pilot holds the dive and means it.
 a.will=clamp(a.will+(bold>1?9:bold&&y>.8&&a.agl<120?dt/.9:-dt*1.5),0,1)
 if(assist&&!wet){
   // Look along the curve she is flying for rising ground, and never let her meet the sea too fast.
   if(a.v>14&&a.gear<.5&&!a.hover&&a.will<1){
     let clear=-1e9,px=a.x,pz=a.z,way=a.yaw
     for(let t=0;t<=3.2;t+=.4){
       const g=over(px,pz)                             // roofs count as well as rock
       clear=Math.max(clear,g>sea?g+15-t*2:a.v>34?sea+9:-1e9)
       way+=a.turn*.4;px-=Math.sin(way)*a.v*.4;pz-=Math.cos(way)*a.v*.4
     }
     const lift=(clear-a.h)*1.9
     a.trim=lift>want
     want=Math.max(want,lift)
   }else a.trim=false
   if(a.gear>.5)want=Math.max(want,-1.7-Math.max(0,a.agl)*.42)
 }else a.trim=false
 const thrusters=(6*(1-wet)+14*wet)*(a.hover&&footed?a.spool:1)*(1-limp)   // small jets work anywhere, even in vacuum
 const need=(want-a.vh)*(a.hover?2.3:3)+(load-buoyancy)*(1-swim)
 const lift=clamp(need,-Math.max(thrusters,wing(a.h,a.v)*.6),carry+thrusters*(carry+thrusters>load?1:.35))
 a.stall=ease(a.stall,wet||a.agl<1?0:clamp((load-carry-thrusters)/gravity*2,0,1),3,dt)
 a.vh+=(lift+buoyancy-load-(.006*rho+.07*wet)*a.vh*Math.abs(a.vh))*dt
 // What the jets under her carry. Resting on her legs they only idle.
 a.lifting=ease(a.lifting,a.hover?footed?raise?a.spool*1.5:.16:clamp(lift/gravity,.3,1.6)*(1-wet):a.gear>.5&&a.agl<40?.45*clamp(1.5-a.v/20,0,1):0,a.hover?5:2,dt)
 a.g=ease(a.g,Math.hypot(before-a.v,(lift+buoyancy-load)*dt)/dt/gravity,5,dt)

 // Convective heating: root of density times speed cubed. Presenting the belly spreads it.
 const flux=heating(a.h,a.v)/6.6*(1+.9*smooth(.12,.5,-a.vh/Math.max(20,a.v)))*(1-.3*smooth(.05,.35,a.pitch))
 a.guard=clamp(a.guard-a.shield*flux*15*dt+(flux<.02?1.6*dt:0))
 // What burns outside the hull, and what of it the hull feels.
 a.plasma=ease(a.plasma,wet?0:flux*6.6,wet?6:1.4,dt)
 a.heat=ease(a.heat,wet?0:flux*6.6*(1-(1-shielded)*a.shield*(a.guard>0?1:0)),wet?6:.9,dt)

 // Position. Speed over the ground is compressed at orbital speeds to keep the coast in reach.
 const run=Math.min(a.v,42+Math.max(0,a.v-42)*.14)
 a.x+=(Math.cos(a.yaw)*a.slip-Math.sin(a.yaw)*run)*dt;a.z-=(Math.cos(a.yaw)*run+Math.sin(a.yaw)*a.slip)*dt;a.h+=a.vh*dt
 // `dipped` holds from the moment she touches the water until she is clear of it, so she goes in once.
 const under=sea-(a.h+keel-2.6),nowWet=wetFloor&&under>0,wasWet=a.dipped;a.dipped=nowWet||wasWet&&wetFloor&&under>-.35
 if(nowWet&&!wasWet&&a.vh<-1){
   // Fast and flat she skips like a stone, a little slower each time. Otherwise she goes in.
   const skips=a.v>24&&-a.vh<a.v*.26&&a.gear<.5&&a.bank*a.bank<.2,power=Math.max(0,-a.vh-9)*.1+Math.max(0,a.v-34)*.04
   a.events.push({kind:'splash',skips,v:a.v,sink:-a.vh,power:clamp(.25+(-a.vh+a.v*.3)*.045,.2,1.5),damage:power*(skips?14:30)})
   if(skips){a.v*=.86;a.vh=clamp(a.v*.12,3,5.5)}else{a.v*=.7;a.vh*=.4}
 }else if(!a.dipped&&wasWet&&a.vh>2.5&&wet>.02)a.events.push({kind:'surface',power:clamp(a.vh*.09,.2,1)})

 // Ground, pad or sea bed.
 const here=ground(a.x,a.z),belly=(1-a.gear)*1.7,rest=here-belly
 a.contact=''
 if(a.h<=rest){
   // How fast she meets it: straight down on level ground, straight on against a hillside.
   const e=2.2,gx=(ground(a.x+e,a.z)-ground(a.x-e,a.z))/(2*e),gz=(ground(a.x,a.z+e)-ground(a.x,a.z-e))/(2*e),k=1/Math.hypot(gx,1,gz),sy=Math.sin(a.yaw),cy=Math.cos(a.yaw)
   const ahead0=-gx*sy-gz*cy,beam=gx*cy-gz*sy,climb=ahead0*run+beam*a.slip,sink=(climb-a.vh)*k,drift=Math.hypot(a.v,a.slip)
   a.h=rest;a.contact=here<sea-.5?'bed':'ground';a.lie=[Math.atan(ahead0)/.8,Math.atan(beam)].map(v=>clamp(v,-.5,.5))
   if(sink>1.2||!a.rest){
     const damage=Math.max(0,sink-6.5)*4.5+Math.max(0,a.v-22)*1.1+(a.gear<.6&&here>sea&&sink+a.v>1?7:0)
     if(a.rest<=0&&here>sea-.5)a.events.push({kind:damage>16?'crash':'touch',power:clamp(sink/9,.1,1.4),damage,sink,drift})
     a.squatRate-=Math.min(sink,8)*.5
   }
   // She keeps only what runs along the ground, so a slope throws her upward and takes her speed.
   if(climb>.5&&sink>0){a.v=Math.max(0,a.v-sink*k*ahead0);a.slip-=sink*k*beam;a.vh+=sink*k}
   a.vh=Math.max(0,a.vh)
   const grip=(a.gear>.6?9:a.v>6?5.6:15)*dt;for(const k of ['v','slip'])a[k]=Math.abs(a[k])<=grip?0:a[k]-Math.sign(a[k])*grip
   a.rest=raise?Math.min(a.rest+dt,.3):a.rest+dt          // about to leave, so not settled
 }else a.rest=a.h-rest<.4?a.rest:0
 // Struts: a damped spring that takes the weight of the touchdown.
 a.squatRate+=(-a.squat*46-a.squatRate*7)*dt;a.squat=clamp(a.squat+a.squatRate*dt,-.5,.25)

 solid?.(a,dt)                                        // buildings, hillsides, and whatever comes down on her
 if(a.h>=top){
   if(a.vh>1)a.escape=true
   a.h=top;a.vh=Math.min(0,a.vh)
 }
}
// Advance by any frame time in fixed steps. The remainder is carried to the next frame.
export function fly(a,input,world,dt){
 a.debt=(a.debt||0)+Math.min(dt,.65)
 while(a.debt>=step-1e-9){tick(a,input,world,step);a.debt-=step}
 return a.events.splice(0)
}
export const settled=a=>a.contact==='ground'&&Math.hypot(a.v,a.slip)<1.5&&a.rest>.5
export const afloat=a=>a.sub>.25&&a.sub<1&&a.v<5&&Math.abs(a.vh)<2
export const crushDepth=128
// Heat past the hull's rating is carried by the shields first, then the hull; deep water
// presses on the hull directly. Returns the cause while damage is being done.
export function toll(a,s,dt){
 const over=Math.max(0,a.heat-1),crush=Math.max(0,a.depth-crushDepth)
 if(over){if(s.shield>0)s.shield=Math.max(0,s.shield-over*24*dt);else s.hp.hull=Math.max(6,s.hp.hull-over*6*dt)}
 if(crush)s.hp.hull=Math.max(6,s.hp.hull-(1.2+crush*.16)*dt)
 return over?'heat':crush?'depth':''
}

// Hand the ship back to a pilot from the ground or the water: gear down, hover field up.
export function liftOff(a,hover=false){
 Object.assign(a,{gearDown:true,gear:1,manual:{},v:Math.max(a.v,0),slip:0,hover,...hover?{rest:.1,contact:'ground',spool:.1}:{rest:0,contact:'',vh:Math.max(a.vh,2.5)}})
}
// The field takes hold only low and slow; it lets go when the captain wants to fly again.
export const canHover=a=>a.agl<fieldTop-10&&a.v<34&&a.sub<1
export function toggle(a,part){
 const key=part==='gear'?'gearDown':'shieldUp'
 a.manual[part]=true;a[key]=!a[key];return a[key]
}

// ---- Readouts
export const altitude=h=>{const m=Math.max(0,h-Math.min(0,sea))*6*(1+20*(h/top)**4);return m<9500?Math.round(m).toLocaleString('en-US')+' m':Math.round(m/1000)+' km'}
export const speedLabel=v=>{const u=7800*(Math.abs(v)/orbital)**2.2;return u>=2000?(u/1000).toFixed(1)+' km/s':Math.round(u)+' m/s'}
export const metres=d=>Math.round(Math.max(0,d)*6).toLocaleString('en-US')+' m'
// One line on what the ship is doing, most urgent first.
export function advice(a){
 if(a.heat>1)return ['Hull overheating · '+(a.shieldUp?a.guard>0?'Raise the nose':'Shield spent · Pull up':'Heat shield out'),true]
 if(a.depth>crushDepth*.82)return ['Crush depth · Pull up',true]
 if(a.stall>.35)return ['Falling · Nose down and add thrust',true]
 if(a.trim&&a.agl<34)return ['Climbing clear · Hold the dive to go in',true]
 if(a.bound)return ['Edge of the survey area · Turning back',false]
 if(a.sub>=1)return ['Submerged · '+metres(a.depth)+' · Pull back to surface',false]
 if(a.sub>.25)return ['Afloat · Push to dive, press Hover to take off',false]
 if(a.h>470&&a.vh<0)return [a.pitch<-.3?'Steep entry · Ease the nose up':'Entry · Keep the glide shallow',false]
 if(a.hover)return [a.agl<4&&a.vh<-1?'Easy · Slow the descent':a.agl<30?'Stick slides her · Lower the lever to land':'In the lift field · Lower the lever to come down',a.agl<4&&a.vh<-1.1]
 if(a.gear>.5&&a.agl<60&&a.v>14)return ['Gear down · Slow to 10% to hover',false]
 return ['',false]
}
// Which part of the flight this is. The instruments follow it.
export function phaseOf(p){
 const a=p.air
 if(p.landed)return 'down'
 if(!p.airborne)return ''
 if(a.sub>.25)return 'sea'
 if(a.hover||a.gear>.5&&a.agl<40)return 'hover'
 return a.h>470||a.plasma>.45?'entry':'air'
}
