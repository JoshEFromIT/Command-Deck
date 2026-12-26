import {clamp} from './ship.js'
// Each transfer is committed at the named berth, landing site or rendezvous.
// A reload resumes the last completed transfer. No flight inputs are replayed.
const port='Haven',west='Vesper',east='Lyra'
const transfer=(sector,at,action,cargo,people=0,dist=0,heading=0)=>({sector,at,action,cargo,people,dist,heading})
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
   transfer(west,port,'Disembark survivors',0,-7)]}
]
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
   this.assist=false;this.progress=0;this.working=false;this.arrived=false
   const {dist=0,heading=0}=this.leg||{}
   this.east=dist*Math.sin(heading*radians);this.north=dist*Math.cos(heading*radians)
   this.cargo=this.manifest
 }
 begin(s){
   if(this.done||this.active)return
   this.active=true;this.resetLeg();this.save()
   s.say('Route plotted · '+this.leg.at,2);s.sound('radio')
 }
 restart(){this.index=this.stage=0;this.active=false;this.resetLeg();this.save()}
 get distance(){return Math.hypot(this.east,this.north)}
 get bearing(){return Math.atan2(this.east,this.north)}
 get course(){return hdg(this.bearing)+'°'}
 get ratio(){return Math.min(1,this.progress/(this.leg?.dist?4:2.6))}
 get guided(){return this.assist||this.working}
 tracking(p,s){return this.active&&this.leg.dist>0&&p.sector===this.leg.sector&&!p.landed&&!p.walk&&!p.docked&&!p.trip&&!p.airborne&&!s.running&&!s.failed}
 order(p,s){
   const l=this.leg
   if(!this.active)return {id:'missions',label:this.done?'Debrief':'Missions'}
   const step=(id,label,detail=l.at)=>({id,label,detail})
   if(p.trip||p.lift||p.stand)return step('wait','In transit')
   if(s.running)return step('drill','End combat')
   if(p.walk)return step('wait','Return to helm','Deck 01')
   if(this.working)return step('wait',l.dist?'Retrieving':'Transferring',Math.floor(100*this.ratio)+'%')
   if(p.docked&&(p.sector!==l.sector||l.at!==port))return step('undock','Undock','Haven')
   if(p.landed&&(p.sector!==l.sector||l.at!==p.planet))return step('launch','Launch',p.planet)
   if(p.airborne)return p.sector===l.sector&&l.at===p.planet?step('return','Land'):step('climb','Climb to orbit',p.planet)
   if(p.sector!==l.sector)return step('jump','Jump to '+l.sector,l.at)
   if(l.at===port&&!p.docked)return step('dock','Dock at Haven','Berth 07')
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
    case 'wait':break
    case 'drill':s.stop();break
    case 'guide':
     this.assist=!this.assist
     if(this.assist){p.orbit=0;p.elev=.21;p.look=p.tilt=0;p.page='flight'}
     else p.motion.target=0
     s.sound('ok');break
    case 'brake':p.motion.target=0;s.sound('shift');break
    case 'transfer':
     this.progress=0;this.working=true;this.assist=false;p.motion.target=0
     s.sound(this.leg.dist?'scan':'couple');s.until=0;break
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
   if(!this.working)return
   const valid=!(s.running||p.trip||p.walk||s.failed)&&p.sector===l.sector&&
     (l.dist?tracking&&this.distance<=55&&s.speedNow<=8&&s.o2>=25&&s.hp.air>=30:l.at===port?p.docked:p.landed&&p.planet===l.at)
   if(!valid){this.progress=0;this.working=false;s.say('Transfer interrupted · Re-establish contact');return}
   this.progress+=dt
   if(this.ratio<1)return
   const title=this.current.title
   const finished=++this.stage===this.current.legs.length
   if(finished){this.index++;this.stage=0;this.active=false}
   this.resetLeg();this.save();s.sound('ok')
   s.say(finished?title+' complete · '+(this.done?'All crews safe':'Next mission available'):'Transfer complete · Next stop '+this.leg.at,3)
 }
}
export function dispatch(p,s,row,para){
 const m=p.missions,c=m.current,a=m.cargo
 const score='<div class="tally"><span>'+a.delivered+' delivered</span><span>'+a.saved+' rescued</span><span>'+a.aboard+' aboard</span></div>'
 const route=contracts.map((c,j)=>'<div class="journey '+(j<m.index?'done':j===m.index?'open':'')+'"><i>0'+(j+1)+'</i><div><b>'+c.title+'</b><small>'+c.legs.map((l,k)=>j===m.index&&m.active&&k===m.stage?'<strong>'+l.at+'</strong>':l.at).join(' → ')+'</small></div><em>'+(j<m.index?'✓':c.type)+'</em></div>').join('')
 if(m.done)return score+para('All four contracts complete. Both outposts have supplies and ten survivors are safe at Haven.')+route+row('close','Return to flight','','primary')+row('replay','Replay campaign')
 const order=m.order(p,s)
 return score+'<h3>0'+(m.index+1)+'   /   '+c.title+'</h3>'+para(c.brief)+
  (m.active?para('Manifest · '+a.cargo+' cargo units · '+a.aboard+' passengers'):'')+
  (m.active&&m.leg.dist?para('Steer with A / D or the stick. Follow the bearing, slow to 8% or less within 55 m, then recover the crew. Guide can handle the approach.'):'')+
  (m.active?order.id==='wait'?row('close',order.label,'Resume','primary'):row('next-leg',order.label,order.detail,'primary'):row('begin','Accept mission',c.type,'primary'))+route
}
