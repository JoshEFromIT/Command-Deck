import {clamp} from './ship.js'
import {sites,ground} from './world.js'
import {keel} from './aero.js'
import {nextHop} from './stars.js'
// Each transfer is committed at the named berth, landing site or rendezvous.
// A reload resumes the last completed transfer. No flight inputs are replayed.
const port='Haven',west='Vesper',east='Lyra'
const transfer=(sector,at,action,cargo,people=0,dist=0,heading=0)=>({sector,at,action,cargo,people,dist,heading})
// A leg flown inside an atmosphere. `goal` names the rule in `goals` that says it is done.
const flight=(sector,at,goal,action,cargo=0,people=0,limit=0)=>({sector,at,goal,action,cargo,people,limit,dist:0,heading:0})
const away=(p,site)=>Math.hypot(p.air.x-site.x,p.air.z-site.z)
// One rule per kind of arrival: is the ship in place, and what should the pilot do next?
export const goals={
 land:{done:(p,l)=>p.landed&&away(p,l.site)<l.site.r+14,
   hint:(p,l)=>away(p,l.site)>140?'Fly to the marker':p.air.v>16?'Slow down · Gear follows':'Hover over the marker, then lower the lever'},
 float:{done:(p,l)=>p.airborne&&p.air.sub>.25&&p.air.sub<1&&p.air.v<7&&away(p,l.site)<95,
   hint:(p,l)=>away(p,l.site)>260?'Fly to the platform':p.air.sub>.25?'Drift in and cut thrust':'Hover beside it and ease onto the water'},
 dive:{done:(p,l)=>p.airborne&&p.air.sub>=1&&away(p,l.site)<l.site.r+16&&p.air.h<l.site.h+30&&p.air.v<9,
   hint:(p,l)=>p.air.sub<.25?'Set down on the sea':p.air.sub<1?'Push to flood ballast and dive':away(p,l.site)>l.site.r+16?'Follow the bearing under water':'Push down to the habitat'},
 catch:{done:(p,l,m)=>p.airborne&&!!m.craft&&m.gap(p)<42,hint:(p,l,m)=>m.craft?'Match its glide · Close to 40 m':'Descend through the cloud'},
 orbit:{done:p=>!p.airborne&&!p.landed,hint:()=>'Pull up gently'}
}
export const contracts=[
 {title:'Cold chain',type:'SUPPLY',brief:'Caldera’s clinic has lost refrigeration. Carry six sealed vaccine cases from Haven to Pad 07.',legs:[
   transfer(west,port,'Load vaccine cases',6),
   transfer(west,'Caldera','Deliver vaccines',-6)]},
 {title:'Silent beacon',type:'RESCUE',brief:'The survey launch Oriole has lost power. Follow its distress beacon and recover three crew. Hold position while the rescue cradle locks.',legs:[
   transfer(west,'Oriole','Recover crew',0,3,640,32),
   transfer(west,port,'Disembark crew',0,-3)]},
 {title:'Long crossing',type:'SUPPLY',brief:'Selene’s ice station needs four oxygen scrubbers. Collect the pallets at Haven, jump to Lyra, and deliver them on the surface.',legs:[
   transfer(west,port,'Load scrubbers',4),
   transfer(east,'Selene','Deliver scrubbers',-4)]},
 {title:'Last light',type:'EVACUATION',brief:'Evacuate five miners from Selene. Rendezvous with the lifeboat Ibis in Lyra and bring all seven survivors home to Haven.',legs:[
   transfer(east,'Selene','Board miners',0,5),
   transfer(east,'Ibis','Recover lifeboat',0,2,880,306),
   transfer(west,port,'Disembark survivors',0,-7)]},
 // Deep descent: flown by hand, from vacuum to the sea bed.
 {title:'First footing',type:'SURVEY',brief:'Caldera needs a weather mast above the cloud line. Bring two mast sections down through the atmosphere and land them by hand on Kestrel Ridge. Keep the entry shallow; the crew will raise the heat shield, but it wears down.',legs:[
   transfer(west,port,'Load mast sections',2),
   flight(west,'ridge','land','Raise the mast',-2)]},
 {title:'Low water',type:'MEDEVAC',brief:'A crane has come down on Brine Platform. Put the ship on the sea beside it and take three injured people aboard. Their pressure cots cannot take more than 1.6 g on the climb to orbit.',legs:[
   flight(west,'brine','float','Take casualties aboard',0,3),
   flight(west,'pad','orbit','Stabilize patients',0,0,1.6),
   transfer(west,port,'Hand over to surgeons',0,-3)]},
 {title:'Falling star',type:'RESCUE',brief:'The shuttle Wren lost her engines on entry over Selene and is gliding toward the ice with two aboard. Drop through the cloud, match her glide and hold within 40 m while the cradle locks.',legs:[
   flight(east,'wren','catch','Lock the cradle',0,2),
   transfer(east,'Selene','Disembark crew',0,-2)]},
 {title:'Thetis',type:'DEEP DIVE',brief:'Thetis Habitat sits on the sea bed at 600 m with failing air. Load five cells at Haven, land on the water, flood the ballast tanks and take them down. The hull is rated to 770 m. Bring the night shift home.',legs:[
   transfer(west,port,'Load air cells',5),
   flight(west,'thetis','dive','Transfer air cells',-5,4),
   transfer(west,port,'Disembark night shift',0,-4)]},
 // Out along the chart: each of these needs a course plotted through other systems.
 {title:'Reef clinic',type:'SUPPLY',brief:'The reef settlements on Thalassa are out of antivirals. Load four cold cases at Haven, jump to Halcyon and set down on the water beside the platform.',legs:[
   transfer(west,port,'Load cold cases',4),
   flight('Halcyon','brine','float','Hand over the cases',-4)]},
 {title:'Ember watch',type:'SURVEY',brief:'Brannoc is splitting along its eastern ridge. Carry three seismographs to Cinder and land them on the ridge. The star there flares: raise the shields when the warning comes.',legs:[
   transfer(west,port,'Load seismographs',3),
   flight('Cinder','ridge','land','Set the seismographs',-3)]},
 {title:'Long silence',type:'RESCUE',brief:'The freighter Lantern stopped answering nine days ago in the veil at Morrow. Find her, take off six crew and bring them home. The gas slows your shields.',legs:[
   transfer('Morrow','Lantern','Take off the crew',0,6,820,118),
   transfer(west,port,'Disembark crew',0,-6)]},
 {title:'Safe conduct',type:'EVACUATION',brief:'Eight families of salvage workers want to leave Teth, and the raiders at Harrow would rather they stayed. Take them off the pad and carry them to Thalassa.',legs:[
   transfer('Harrow','Teth','Board the families',0,8),
   transfer('Halcyon','Thalassa','Disembark families',0,-8)]}
]
for(const c of contracts)for(const l of c.legs)if(l.goal){l.site=sites[l.at];l.name=l.site?.name||'Wren'}else l.name=l.at
const key='meridian.relief.v1'
const radians=Math.PI/180
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const hdg=x=>String((Math.round(x/radians)%360+360)%360).padStart(3,'0')
export class Missions{
 constructor(storage){
   this.storage=storage;this.persistent=!!storage
   this.index=0;this.stage=0;this.active=false
   try{
     const v=JSON.parse(storage?.getItem(key)||'null')
     if(v&&Number.isInteger(v.index)&&v.index>=0&&v.index<=contracts.length&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<(contracts[v.index]?.legs.length||1)){
       this.index=v.index;this.stage=v.stage;this.active=!this.done&&(v.active===true||v.stage>0)
     }
   }catch{this.persistent=false}
   this.resetLeg()
 }
 get current(){return contracts[this.index]}
 get done(){return this.index>=contracts.length}
 get leg(){return this.current?.legs[this.stage]}
 get manifest(){
   const list=contracts.flatMap((c,j)=>j<this.index?c.legs:j===this.index?c.legs.slice(0,this.stage):[])
   return list.reduce((a,l)=>({cargo:a.cargo+l.cargo,aboard:a.aboard+l.people,saved:a.saved+Math.max(0,-l.people),delivered:a.delivered+Math.max(0,-l.cargo)}),{cargo:0,aboard:0,saved:0,delivered:0})
 }
 save(){
   try{this.storage?.setItem(key,JSON.stringify({index:this.index,stage:this.stage,active:this.active}))}catch{this.persistent=false}
 }
 resetLeg(){
   this.assist=false;this.progress=0;this.working=false;this.arrived=false;this.care=100;this.craft=null
   const {dist=0,heading=0}=this.leg||{}
   this.east=dist*Math.sin(heading*radians);this.north=dist*Math.cos(heading*radians)
   this.cargo=this.manifest
 }
 begin(s){
   if(this.done||this.active)return
   this.active=true;this.resetLeg();this.save()
   s.say('Route plotted · '+this.leg.name,2);s.sound('radio')
 }
 restart(){this.index=this.stage=0;this.active=false;this.resetLeg();this.save()}
 get distance(){return Math.hypot(this.east,this.north)}
 get bearing(){return Math.atan2(this.east,this.north)}
 get course(){return hdg(this.bearing)+'°'}
 get ratio(){return Math.min(1,this.progress/(this.leg?.dist||this.leg?.goal==='catch'?4:2.6))}
 // Range and height of the ship over the drifting shuttle.
 gap(p){const c=this.craft;return c?Math.hypot(p.air.x-c.x,p.air.h-c.h-8,p.air.z-c.z):1e9}
 // Where the marker should point while flying, in the frame of the landing pad.
 target(p){
   const l=this.leg;if(!this.active||!l.goal||!p.airborne||p.sector!==l.sector||l.goal==='orbit')return null
   const c=l.site||this.craft;return c&&{x:c.x,z:c.z,h:l.goal==='float'?6:l.goal==='catch'?c.h+4:c.h+9,name:l.name}
 }
 get guided(){return this.assist||this.working}
 tracking(p,s){return this.active&&this.leg.dist>0&&p.sector===this.leg.sector&&!p.landed&&!p.walk&&!p.docked&&!p.trip&&!p.airborne&&!s.running&&!s.failed}
 order(p,s){
   const l=this.leg
   if(!this.active)return {id:'missions',label:this.done?'Debrief':'Missions'}
   const step=(id,label,detail=l.name)=>({id,label,detail})
   if(p.trip||p.lift||p.stand)return step('wait','In transit')
   if(s.running)return step('drill','End combat')
   if(p.walk)return step('wait','Return to helm','Deck 01')
   if(this.working)return step('wait',l.dist?'Retrieving':'Transferring',Math.floor(100*this.ratio)+'%')
   if(p.docked&&(p.sector!==l.sector||l.at!==port))return step('undock','Undock',s.port||'Haven')
   if(l.goal&&p.sector===l.sector){
     const goal=goals[l.goal],there=goal.done(p,l,this)
     if(there)return step('transfer',l.action)
     if(p.landed)return step('liftoff','Lift off','Raise the lever')
     if(!p.airborne)return step('cruise','Descend to '+p.planet,l.name)
     const c=l.site||this.craft
     return step('fly',goal.hint(p,l,this),l.limit?'Under '+l.limit+' g · Patients '+Math.round(this.care)+'%':c?Math.round(Math.hypot(p.air.x-c.x,p.air.z-c.z)*6).toLocaleString('en-US')+' m':l.name)
   }
   if(p.landed&&p.onPad===false)return step('liftoff','Lift off','Raise the lever')
   if(p.landed&&(p.sector!==l.sector||l.at!==p.planet))return step('launch','Launch',p.planet)
   if(p.airborne)return p.sector===l.sector&&l.at===p.planet?step('return','Land'):step('climb','Climb to orbit',p.planet)
   if(p.sector!==l.sector)return step('jump','Jump to '+(nextHop(p.sector,l.sector)||l.sector),l.sector===nextHop(p.sector,l.sector)?l.at:'For '+l.sector)
   if(l.at===port&&!p.docked)return step('dock','Dock at '+(s.port||'Haven'),'Berth 07')
   if(l.at===p.planet&&!p.landed)return step('land','Land on '+l.at,'Pad 07')
   if(l.dist){
     const range=Math.ceil(this.distance)+' m'
     if(this.distance>55)return step('guide',this.assist?'Manual control':'Guide to beacon',this.course+' · '+range)
     if(s.speedNow>8||p.motion.target>8)return step('brake','Cut thrust',range)
     if(s.hp.air<30||s.o2<25)return step('systems','Repair life support',range)
   }
   return step('transfer',l.action,l.at)
 }
 act(p,s,travel,menu){
   const order=this.order(p,s)
   switch(order.id){
    case 'missions':case 'systems':menu(order.id);break
    case 'wait':case 'fly':break
    case 'liftoff':p.motion.target=Math.max(p.motion.target,40);s.sound('thrust');break
    case 'drill':s.stop();break
    case 'guide':
     this.assist=!this.assist
     if(this.assist){p.orbit=0;p.elev=.21;p.look=p.tilt=0;p.page='flight'}
     else p.motion.target=0
     s.sound('ok');break
    case 'brake':p.motion.target=0;s.sound('shift');break
    case 'transfer':
     this.progress=0;this.working=true;this.assist=false;p.motion.target=0
     s.sound(this.leg.dist||this.leg.goal==='catch'?'scan':'couple');s.until=0;break
    default:travel(order.id)
   }
 }
 update(p,s,dt,ctrl={}){
   if(!this.active)return
   const l=this.leg,tracking=this.tracking(p,s)
   if(!tracking||Math.abs(ctrl.x||0)>.06||Math.abs(ctrl.y||0)>.06)this.assist=false
   if(tracking){
     if(this.assist){
       const turn=wrap(this.bearing-s.bearing)
       s.bearing+=clamp(turn,-dt*.86,dt*.86);s.angle*=Math.exp(-dt*4)
       p.motion.target=Math.abs(turn)>.31||this.distance<53?0:clamp((this.distance-38)*1.04,10,82)
       if(this.distance<=55&&s.speedNow<6){this.assist=false;p.motion.target=0}
     }
     const moved=s.speedNow*dt*1.14*Math.cos(s.angle)
     this.east-=Math.sin(s.bearing)*moved;this.north-=Math.cos(s.bearing)*moved
     if(this.distance>55)this.arrived=false
     if(!this.arrived&&this.distance<=55){this.arrived=true;s.sound('radio')}
   }
   if(l.goal)this.airwork(p,s,dt)
   if(!this.working)return
   const valid=!(s.running||p.trip||p.walk||s.failed)&&p.sector===l.sector&&
     (l.goal?goals[l.goal].done(p,l,this):l.dist?tracking&&this.distance<=55&&s.speedNow<=8&&s.o2>=25&&s.hp.air>=30:l.at===port?p.docked:p.landed&&p.planet===l.at)
   if(!valid){this.progress=0;this.working=false;s.say('Transfer interrupted · Re-establish contact');return}
   this.progress+=dt
   if(this.ratio<1)return
   const title=this.current.title
   const finished=++this.stage===this.current.legs.length
   if(finished){this.index++;this.stage=0;this.active=false}
   this.resetLeg();this.save();s.sound('ok')
   s.say(finished?title+' complete · '+(this.done?'All crews safe':'Next mission available'):'Transfer complete · Next stop '+this.leg.name,3)
 }
 // Things that happen only on a flight leg: the gliding shuttle and patients feeling the climb.
 airwork(p,s,dt){
   const l=this.leg,here=p.sector===l.sector
   if(l.goal==='catch'){
     if(!here||!p.airborne||p.trip){this.craft=null;return}
     if(!this.craft&&p.air.h<620){
       const yaw=p.air.yaw+.35
       this.craft={x:p.air.x-Math.sin(yaw)*260,z:p.air.z-Math.cos(yaw)*260,h:Math.max(300,p.air.h-90),yaw,roll:0}
       s.say('Wren in sight · No power, gliding',3);s.sound('radio')
     }
     const c=this.craft
     if(c){
       c.yaw+=.045*dt;c.roll=.12+.05*Math.sin(s.t*.7)
       const held=this.working?this.ratio:0
       c.x-=Math.sin(c.yaw)*25*dt;c.z-=Math.cos(c.yaw)*25*dt;c.h-=2.9*(1-held)*dt
       if(c.h<Math.max(0,ground(c.x,c.z))+keel+16){this.craft=null;s.say('Wren found a thermal · Try again',3)}
       else if(!this.working&&goals.catch.done(p,l,this)){this.working=true;this.progress=0;s.sound('scan')}
     }
   }
   if(l.limit&&here&&p.airborne){
     this.care=clamp(this.care-Math.max(0,p.air.g-l.limit)*34*dt)
     if(!this.care){this.stage=Math.max(0,this.stage-1);this.resetLeg();this.save();s.say('Patients cannot take it · Set down beside the platform again',5);s.sound('impact')}
   }
   if(l.goal==='orbit'&&!this.working&&here&&!p.trip&&goals.orbit.done(p,l,this)){this.working=true;this.progress=0}
 }
}
export function dispatch(p,s,row,para){
 const m=p.missions,c=m.current,a=m.cargo
 const score='<div class="tally"><span>'+a.delivered+' delivered</span><span>'+a.saved+' rescued</span><span>'+a.aboard+' aboard</span></div>'
 const route=contracts.map((c,j)=>'<div class="journey '+(j<m.index?'done':j===m.index?'open':'')+'"><i>0'+(j+1)+'</i><div><b>'+c.title+'</b><small>'+c.legs.map((l,k)=>j===m.index&&m.active&&k===m.stage?'<strong>'+l.name+'</strong>':l.name).join(' → ')+'</small></div><em>'+(j<m.index?'✓':c.type)+'</em></div>').join('')
 if(m.done)return score+para('Every contract is complete. '+a.saved+' people are safe and '+a.delivered+' loads reached the outposts that needed them.')+route+row('close','Return to flight','','primary')+row('replay','Replay campaign')
 const order=m.order(p,s)
 return score+'<h3>0'+(m.index+1)+'   /   '+c.title+'</h3>'+para(c.brief)+
  (m.active?para('Manifest · '+a.cargo+' cargo units · '+a.aboard+' passengers'):'')+
  (m.active&&m.leg.goal?para('This leg is flown by hand. Follow the marker. G lowers the gear, K raises the heat shield.'):'')+
  (m.active&&m.leg.dist?para('Steer with A / D or the stick. Follow the bearing, slow to 8% or less within 55 m, then recover the crew. Guide can handle the approach.'):'')+
  (m.active?['wait','fly'].includes(order.id)?row('close',order.label,'Resume','primary'):row('next-leg',order.label,order.detail,'primary'):row('begin','Accept mission',c.type,'primary'))+route
}
