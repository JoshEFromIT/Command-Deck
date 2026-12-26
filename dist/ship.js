import {Structure,sections,severities} from './structure.js'
import {Battle,scenarios,dodge} from './battle.js'
import {Habitat,quarters,orders} from './habitat.js'
import {FIRST,ASHORE,ashore,names,plan,rooms as larger,roomAt,entry} from './floors.js'
export const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(n,b))
export const systems={air:'Life support',drive:'Engines',guns:'Weapons',field:'Shield grid',hull:'Hull'}
export const places=['Bridge','Habitation corridor','Captain’s quarters','Crew lounge','Medical bay','Hydroponics','Engineering','Command corridor','Engineering corridor','Lift','Surface','Boarding bridge','Arrivals hall','Airlock','Stellar cartography','Shuttle hangar','Tactical operations','Science corridor','Hangar corridor','Tactical corridor',...larger.map(r=>r.name)]
export const decks=['Command','Habitation','Engineering','Science','Flight bay','Tactical',...names]
export const lastDeck=decks.length-1
// Every level a person can stand on: the ship's decks, then the districts of the city.
export const levels=[...decks,...plan.slice(ASHORE-FIRST).map(d=>d.name)]
export const where=deck=>ashore(deck)?levels[deck]:'Deck '+number(deck)+' · '+levels[deck]
export const number=deck=>String(deck+1).padStart(2,'0')
export const entries=[[0,28.8,0,0],[0,37,0,1],[-4.4,15,Math.PI/2,1],[4.4,15,-Math.PI/2,1],[-4.4,31,Math.PI/2,1],[4.4,31,-Math.PI/2,1],[0,27.55,0,2],[0,32,Math.PI,0],[0,30.8,Math.PI,2],[0,41.5,0,0],[0,0,0,2],[8,35,-Math.PI/2,0],[28.6,35,-Math.PI/2,0],[.54,35,-Math.PI/2,0],[0,23.95,0,3],[0,24.7,0,4],[0,24.48,0,5],[0,33,0,3],[0,33,0,4],[0,33,0,5],...larger.map(entry)]
export function room(x,z,deck){
  if(deck===0&&x>=18)return 12
  if(deck===0&&x>2.75&&z>32.82&&z<37.18)return 11
  if(z>=39)return 9
  if(deck>=FIRST)return roomAt(x,z,deck)
  if(deck===0)return z<31?0:7
  if(deck===2)return z<29?6:8
  if(deck>=3)return deck+(z<29?11:14)
  if(Math.abs(x)<2.75)return 1
  return (z<23?2:4)+(x>0?1:0)
}
// Location on the ship, service panel centre and accessible approach.
export const sites={
  air:[5,9.28,23.32,9.28,25.13,0,1],
  hull:[0,-3.24,30.67,-3.24,28.7,Math.PI,0],
  drive:[6,0,12.35,0,14.02,0,2],
  field:[16,-6.4,12.35,-6.4,14.45,0,5],
  guns:[16,6.4,12.35,6.4,14.45,0,5]
}
export const limit={air:91,drive:86,guns:88,field:90,hull:84}
export const weldTime=6
export const stores={parts:8,reserve:2,cells:120,missiles:24,tubes:4,berth:2,pod:1}
const cycle=['field','drive','air','guns','hull']
export class Ship {
  constructor(sound=()=>{}){
    this.sound=sound;this.sliding=[0,0];this.slid=0
    this.volleyId=0;this.duelStart=0;this.auto=false;this.boost=false;this.assist=false;this.kills=0
    this.sequence=0;this.shots=0;this.t=0;this.speed=0;this.bearing=0;this.angle=0
    this.level='Standard';this.message='';this.log=[];this.hab=new Habitat();this.until=0;this.restored()
  }
  restored(){
    const told=this.frame?.sequence||0;this.frame=new Structure();this.frame.sequence=told;this.frame.level=this.level;this.core=null;this.ejected=false;this.castoff=0;this.heel={x:0,z:0,vx:0,vz:0};this.heard=told;this.perish=0;this.hab.restore();this.impacts=[];this.hazards={};this.records=[];this.blackout=0;this.tubes=4;this.reload=0;this.kick=0
    this.purged=-100;this.history=[];this.nextSample=this.t;this.heat=32;this.cooling=false;this.flushes=2;this.spares=2
    this.filters=2;this.farm=0;this.coffee=3;this.cup=false;this.caffeine=0;this.shade=false
    this.hp={air:100,drive:100,field:100,guns:100,hull:100}
    this.o2=100;this.shield=100;this.repair=null;this.reserve=1;this.failed=''
    this.hit=0;this.beam=0;this.cool=0;this.warning=0;this.explosion=0;this.flash=0;this.lastHit=''
    this.job=null;this.weld=null;this.shotMissile=false;this.salvo=0
    Object.assign(this,stores)
    this.isolated={};this.scars={};this.patch='';this.thermal=0;this.pressure=100;this.lastImpact=-20;this.energy=0;this.flare=0
    this.stop(false)
  }
  stop(report=true){
    this.battle=null;this.setback=0;this.escaping=false
    this.drill='';this.target='';this.incoming='';this.eta=0;this.wave=0;this.n=0;this.delay=0
    this.torpedo=null;this.enemyDrive=100;this.enemyGuns=100;this.enemyShield=0;this.enemyFlare=0;this.enemyBlock=false;this.rounds=[];this.salvo=0;this.shotMissile=false
    this.dodged=false;this.enemyGun='Lance';this.evade=0
    this.enemy=0;this.locked=false;this.distance=134;this.beam=0;this.explosion=0
    if(report)this.say('Drill ended · Damage retained')
  }
  get running(){return this.drill!==''}
  // How fast the thrusters carry her across her course, and the distance they have covered.
  get slide(){return Math.hypot(...this.sliding)}
  get duel(){return this.drill==='duel'}
  get combat(){return this.duel||this.drill==='ambush'||!!this.battle}
  get derate(){return clamp((this.heat-85)*.019,0,.4)}
  get speedNow(){return this.speed*this.frame.thrust*this.hp.drive/100*(1-this.derate)*(this.thermal>=85?.56:1)*(this.ejected?.4:1)*(this.dark(2)||this.dark(13)?.35:1)*(1+.3*this.hab.spare)}
  // Whether a deck the ship depends on has been shut down.
  dark(i){const d=this.hab.list[i];return !d.power||d.vent}
  // Over a planet the compass turns with the ground; in space it keeps to the stars.
  get heading(){return (Math.round((this.compass??this.bearing)*180/Math.PI)%360+360)%360}
  get pitch(){return Math.round(-this.angle*180/Math.PI)}
  get breach(){return this.leak>0}
  get leak(){return (this.isolated.hull?0:Math.max(0,67-this.hp.hull)*.18)+this.frame.leak}
  get criticalFault(){return Object.keys(systems).filter(k=>this.hp[k]<limit[k]||k==='hull'&&this.leak>0).sort((a,b)=>this.hp[a]-this.hp[b])[0]}

  get critical(){return Object.keys(this.hazards).length>0||this.hp.air<50&&!this.isolated.air||this.hp.hull<40||this.o2<60||this.pressure<75||this.thermal>=85}
  get alert(){return this.running||this.critical}
  say(s,sec=3){
    this.message=s;this.until=this.t+sec
    // Anything worth more than a glance also goes in the ship's log.
    if(sec>=3&&this.log[0]?.text!==s){this.log.unshift({h:this.hab.hour,text:s});this.log.length=Math.min(this.log.length,60)}
  }
  drillStart(type){
    this.stop(false);this.drill=type;this.sound('alarm')
    if(type==='duel'){
      this.enemy=100;this.enemyShield=100;this.distance=68;this.locked=true;this.wave=1
      this.duelStart=this.t;this.next=this.t+1.1
      this.say('Kestrel locked · Hold Fire, then launch a torpedo',3)
    }else if(type==='ambush'){
      this.wave=1;this.enemy=100;this.distance=112;this.n=0;this.locked=true
      this.say('Red alert · Hold the Fire button')
      this.launch('field')
    }else{
      this.launch(type)
      this.say('Incoming strike · '+systems[type])
    }
  }
  // A running battle. Unlike the drills it has several attackers, and it can be left.
  engage(kind){
    this.stop(false);this.drill='battle';this.report=null;this.reported=false;this.debriefAt=undefined;this.battle=new Battle(kind,this);this.locked=true
    this.say(scenarios[kind].name+' · Red alert',3);this.sound('alarm')
  }
  // The instruments and the guns read one target; in a battle that is the one selected.
  follow(){
    const h=this.battle?.current
    if(!h){this.enemy=this.enemyShield=0;return}
    const at=this.battle.local(h,this)
    this.enemy=Math.ceil(100*h.hull/h.most.hull);this.enemyShield=h.most.shield?Math.ceil(100*h.shield/h.most.shield):0
    this.distance=Math.hypot(...at);this.enemyDrive=h.parts.drive;this.enemyGuns=h.parts.guns;this.aside=at[0]/this.distance
  }
  launch(key){
    this.incoming=key;this.warning=1;this.volleyId++
    this.enemyGun=this.duel&&this.n%4===2?'Torpedo':this.n%2===0?'Missile':'Lance'
    this.eta=this.duel?(this.enemyGun==='Torpedo'?3.15:this.enemyGun==='Missile'?2.62:1.5):2.85
    this.flightTime=this.enemyGun==='Torpedo'?2.2:clamp((this.distance-21)/43,.83,1.59)
    this.trackedSpeed=this.speedNow;this.trackedSlide=this.slid;this.evade=0
    this.trackedHeading=this.bearing;this.trackedPitch=this.angle;this.fired=false
  }
  // Each event has a unique id and a time. The renderer can miss frames
  // without skipping a detonation or applying damage twice.
  impact(who,kind,zone,absorbed=false,at=null,scale=1){
    this.impacts.push({id:++this.sequence,t:this.t,who,kind,zone,absorbed,at,scale})
    if(this.impacts.length>24)this.impacts.shift()
  }
  // `force` is what reaches the plating once the shields have had their share.
  // `point` places the hit; without one it lands on that system's own plating.
  strike(key,penetration,force=penetration*1.15,point=null){
    this.impact('ship',this.enemyGun,key,!penetration,point?.p)
    this.records.unshift({time:this.t,zone:key,kind:!penetration?'Shields':this.enemyGun,damage:Math.round(penetration)})
    if(this.records.length>4)this.records.pop()
    this.lastImpact=this.t
    this.energy=penetration?clamp(.29+penetration/79+(key==='hull'?.31:.11),.28,1):.25
    if(!penetration)return
    if(point)this.frame.hit({...point,force:clamp(force,8,96)});else this.frame.strike(key,clamp(force,12,96))
    this.scars[key]=this.t
    if(this.hp.hull<67)this.scars.hull=this.t
    this.isolated[key]=false
    if(penetration>12)this.isolated.hull=false
    if(this.patch===key)this.patch=''
    this.blackout=Math.max(this.blackout,this.enemyGun==='Torpedo'?1:.52)
    if(key!=='hull'&&this.hp[key]<50)this.hazards[key]=key==='air'?'Air leak':key==='drive'?'Coolant leak':'Electrical fire'
    if(this.hp.hull<67)this.hazards.hull='Breach'
    if(this.hazards[key]||this.breach)this.sound('rupture')
  }
  // How much damage a hit does, how many it hurts and what it sets off: see `severities`.
  grade(level){if(severities[level])this.level=this.frame.level=level;return this.level}
  // A blow turns the whole ship. She rolls away from it and slowly comes level again.
  knock([x,y,z],power){const h=this.heel;h.vz+=(x>0?1:-1)*power*Math.min(1,.35+Math.abs(x)/9);h.vx+=(z>0?1:-1)*power*.35*(y>0?1:-1)}
  // The reactor is failing: save it, throw it clear, or lose the ship.
  meltdown(dt){
    const c=this.core;if(!c)return
    c.left-=dt;c.armed=Math.max(0,c.armed-dt)
    if(this.hp.drive>=50){this.core=null;this.frame.hp.engineering=Math.max(this.frame.hp.engineering,25);this.say('Reactor stable · Well done',4);this.sound('ok');return}
    if(Math.ceil(c.left)!==Math.ceil(c.left+dt)&&(c.left<10||Math.ceil(c.left)%5===0))this.sound('alarm')
    if(c.left<=0){this.core=null;this.hp.hull=0;this.blackout=1;this.hit=1;this.frame.emit('blast',null,{section:'engineering',p:[0,-1,5],n:[0,-1,0],scale:4})}
  }
  // Two presses: the first arms it, because there is no getting it back.
  ejectCore(){
    const c=this.core;if(!c)return false
    if(!c.armed){c.armed=5;this.sound('warn');this.say('Press again to eject the reactor · Main engines will be lost',4);return false}
    this.core=null;this.ejected=true;this.castoff=6;this.hp.drive=Math.min(this.hp.drive,20);this.boost=false;this.blackout=1
    this.frame.emit('ejected',null,{section:'engineering'});this.sound('couple');this.sound('launch')
    this.say('Reactor away · Auxiliary power only',4);return true
  }
  // Turns what happened to the structure into flashes, sound and words.
  relay(){
    for(const e of this.frame.events)if(e.id>this.heard){
      this.heard=e.id
      if(e.kind==='blast'){this.impact('ship','Missile',sections[e.section].zone,false,e.p,e.scale);this.hit=Math.max(this.hit,.35*e.scale);this.sound(e.scale>2?'boom':'impact')}
      if(e.kind==='blast')this.knock(e.p,.09*e.scale)
      if(e.kind==='breach'&&e.wound.r>1.35){const {p,r}=e.wound;this.knock(p,.17*r);this.impact('ship','Torpedo',sections[e.section].zone,false,p,.62*r);this.sound('boom')}
      if(e.kind==='torn')this.knock([e.section==='port'||e.section==='portPod'?-9:9,1,0],.4)
      if(e.kind==='lifeboat')this.sound('launch')
      if(e.kind==='critical'&&!this.core&&!this.ejected&&!this.perish){this.core={left:45,armed:0};this.hp.drive=Math.min(this.hp.drive,24);this.sound('alarm');this.say('Reactor containment failing · Repair the engines or eject the core',5)}
      if(e.kind==='hurt'&&e.n>2)this.say(sections[e.section].name+' · '+(e.killed?e.killed+' killed, ':'')+(e.n-e.killed)+' wounded',4)
      if(e.kind==='failing'&&!this.perish){this.say(sections[e.section].name+' is failing · Repair '+systems[sections[e.section].zone].toLowerCase()+' to save it',4);this.sound('alarm')}
      if((e.kind==='hurt'||e.kind==='lost')&&e.wound&&!this.perish){const n=this.hab.struck(e.section,Math.ceil(e.n*.12));if(n)this.say(n+(n>1?' residents':' resident')+' killed in the '+sections[e.section].name.toLowerCase(),3)}
      if(e.kind==='torn'){
        this.hab.cut(e.section)
        const {name,zone}=sections[e.section]
        if(!this.perish){this.hp[zone]=Math.min(this.hp[zone],30);this.pressure=clamp(this.pressure-9);if(zone==='hull'||zone==='air')this.isolated[zone]=true;   // the doors round the break have shut
          this.say(name+' has broken away',4)}
        this.blackout=Math.max(this.blackout,.8);this.hit=1;this.sound('rupture');this.sound('boom')
      }
    }
  }
  // Life on the decks, and what becomes of the people there.
  dwell(dt){
    const f=this.frame,h=this.hab;h.update(dt,{alert:this.running||!!this.core||this.hp.hull<40,crew:k=>f.shed[k]?0:f.aboard[k]/sections[k].crew,docked:this.moored})
    for(const e of h.news)if(e.id>(this.told||0)){
      this.told=e.id;if(e.text){this.say(e.text);continue}
      if(e.lost)f.lose(quarters[e.deck].part,e.lost)
      if(e.lost+e.civil)this.say('Deck '+number(e.deck)+' · '+[e.lost&&e.lost+' crew',e.civil&&e.civil+(e.civil>1?' residents':' resident')].filter(Boolean).join(' and ')+' lost',4)
    }
    // Airless decks cannot burn.
    for(const [k,at] of Object.entries(sites))if(this.hazards[k]&&/fire/i.test(this.hazards[k])&&h.list[at[6]].air<8){delete this.hazards[k];this.say('No air, no fire · Deck '+number(at[6])+' is out',3)}
  }
  // Orders to a deck. Those that can kill ask twice.
  command(i,key){
    const o=orders[key],d=this.hab.list[i],on=key==='power'?d.power:key==='air'?d.supply:false,risky=o.grave&&(key==='vent'?!d.vent:on)&&this.hab.people(i)>0
    if(risky&&!(this.sure?.key===i+key&&this.t<this.sure.until)){this.sure={key:i+key,until:this.t+6};this.sound('warn');this.say(o.grave+' '+this.hab.people(i)+' people · Press again to confirm',5);return false}
    this.sure=null;this.sound(key==='vent'&&!d.vent?'rupture':'couple');this.say('Deck '+number(i)+' · '+this.hab.order(i,key),3);return true
  }
  // Cut a section loose. Whoever has been told to leave it is safe; the rest go with it.
  jettison(k){
    const f=this.frame,mine=quarters.map((q,i)=>[q,this.hab.list[i]]).filter(([q])=>q.part===k),stay=mine.length?Math.min(1,mine.reduce((n,[,d])=>n+d.people,0)/mine.reduce((n,[q])=>n+q.crew,0)):0,left=Math.round(f.aboard[k]*stay),souls=left+Math.round(mine.reduce((n,[,d])=>n+d.civil,0))
    if(f.shed[k])return false
    if(!(this.sure?.key===k&&this.t<this.sure.until)){this.sure={key:k,until:this.t+6};this.sound('warn');this.say((souls?souls+' people are still in there':'Nobody is left in there')+' · Press again to let it go',5);return false}
    this.sure=null;for(let i=f.aboard[k]-left;i>0;i--){f.aboard[k]--;const o=Object.keys(sections).filter(j=>j!==k&&sections[j].crew&&!f.shed[j]).sort((a,b)=>f.aboard[a]/sections[a].crew-f.aboard[b]/sections[b].crew)[0]||'engineering';f.aboard[o]++}
    this.sound('couple');f.tear(k);return true
  }
  // Damage dealt at a chosen point on the hull. Shields are ignored: this is a trial of the
  // structure, and its consequences for the ship and her crew are the real ones.
  // `quiet` leaves the words and the sound to the caller; the rest goes on to `hit`.
  // `cost` is how much of the blow reaches her frame; the rest only tears plating.
  wreck(point,normal,force,level=this.level,{quiet=false,cost=1,...more}={}){
    const w=this.frame.hit({p:point,n:normal,force,level,cost,...more});if(!w)return null
    const {section}=w
    const {zone,name}=sections[section]
    this.hp.hull=clamp(this.hp.hull-force*.13*cost);if(zone!=='hull')this.hp[zone]=clamp(this.hp[zone]-force*.26*cost,4)
    this.scars[zone]=this.t;this.hit=1;this.lastHit=zone;this.lastImpact=this.t;this.blocked=false;this.energy=clamp(force/90,.25,1)
    this.blackout=Math.max(this.blackout,force/110)
    if(this.hp.hull<67)this.hazards.hull='Breach'
    if(quiet)return w
    this.sound('hit');if(w.deep)this.sound('rupture')
    this.say(name+(this.frame.failing[section]?' is failing':w.deep?' breached':' scorched'),2.2);return w
  }
  // Structural damage from flying, not from weapons.
  jolt(amount,cause='impact'){
    this.hp.hull=clamp(this.hp.hull-amount,4);this.lastImpact=this.t;this.energy=clamp(amount/40,.25,1);this.hit=1;this.frame.strike(cause==='ground'?'hull':'field',clamp(amount*1.3,8,80))
    if(this.hp.hull<67){this.scars.hull=this.t;this.isolated.hull=false;this.hazards.hull='Breach';this.sound('rupture')}
  }
  get evadeBy(){return this.enemyGun==='Torpedo'?50:40}
  get tubeStatus(){
    return this.hp.guns<20?'Offline':!this.tubes?'Empty':this.reload>0?this.reload.toFixed(1)+' s':'× '+this.tubes
  }
  launchTorpedo(){
    if(this.failed||this.delay>0||this.torpedo)return
    if(this.hp.guns<20||!this.tubes||this.reload>0){this.say('Torpedoes · '+this.tubeStatus,1.2);return}
    if(this.enemy>0&&!this.locked){this.say('Lock the target first');return}
    const test=this.enemy<=0
    this.torpedo={side:this.tubes%2,age:0,test,duration:test?2.4:this.battle?clamp(this.distance/46,1,4):clamp((this.distance-18)/31+.38,1.23,3.1)}
    this.tubes--;this.reload=5.4+(100-this.hp.guns)*.036
    this.heat=clamp(this.heat+5,25,115);this.kick=1;this.sound('torpedo')
    this.say(test?'Test torpedo · Range 90 m':'Torpedo away · '+this.tubes+' remaining',1.3)
  }
  // Takes one round from the magazine for a target on a planet, or says why it cannot.
  loose(kind){
    const heavy=kind==='torpedo'
    if(this.failed)return 'Offline';if(this.hp.guns<20)return 'Weapons array offline'
    if(heavy?!this.tubes||this.reload>0:!this.missiles)return heavy?'Torpedoes · '+this.tubeStatus:'Out of missiles · The armoury is making more'
    if(heavy){this.tubes--;this.reload=3.4+(100-this.hp.guns)*.036;this.kick=1}else this.missiles--
    this.heat=clamp(this.heat+(heavy?4:1),25,115);this.shots++;return ''
  }
  hitEnemy(amount,kind='Beam'){
    if(this.enemy<=0)return
    this.enemyFlare=1;this.enemyBlock=this.enemyShield>0
    const absorbed=Math.min(this.enemyShield,amount)
    this.enemyShield-=absorbed
    const zone=kind==='Torpedo'?'drive':kind==='Missile'?'guns':'hull'
    this.impact('enemy',kind,zone,amount<=absorbed)
    this.enemy=clamp(this.enemy-amount+absorbed)
    if(amount>absorbed&&this.duel){
      if(zone==='drive')this.enemyDrive=clamp(this.enemyDrive-1.9*(amount-absorbed))
      if(zone==='guns')this.enemyGuns=clamp(this.enemyGuns-2*(amount-absorbed))
      if(zone!=='hull')this.say('Kestrel · '+systems[zone]+' damaged',1.55)
    }
    if(this.enemyBlock&&!this.enemyShield)this.say('Kestrel shields down · Armor exposed',1.9)
    if(this.enemy<=0){
      this.impact('enemy','Breakup','hull');this.torpedo=null;this.kills++;this.delay=2.7;this.explosion=1;this.sound('boom')
      this.incoming='';this.rounds=[]
      this.say(this.duel?'Kestrel disabled · Cease fire':this.wave===3?'Last raider destroyed':'Raider destroyed · Next contact inbound')
    }
  }
  estimate(id,local=false){
    const current=this.hp[id]
    const max=limit[id]+(local?5:0)
    const points=Math.max(0,Math.min(max-current,local?52:id==='hull'?24:38))
    const rate=local?20:id==='hull'?5:9
    const blocked=id==='drive'&&this.ejected?'No reactor · Dock to replace it':this.job?'Team busy':points<.01?'At field limit':this.parts<1?'No spares':''
    return {id,points,max,local,rate,blocked,to:current+points}
  }
  assign(id,local=false){
    const job=this.estimate(id,local)
    if(job.blocked){this.say(job.blocked);return false}
    this.parts--
    this.job={...job,left:job.points}
    this.patch=local?id:'';this.repair=id
    this.say(systems[id]+' · Repair to '+Math.round(job.to)+'% · 1 spare used')
    this.sound(local?'welder':'ok')
    return true
  }
  localService(id){
    if(this.hp[id]>=limit[id]+5){this.say(systems[id]+' · Within tolerance');this.sound('ok');return}
    if(this.repair===id){this.say(systems[id]+' · Repair in progress');return}
    if(!this.isolated[id]){
      this.isolated[id]=true;this.frame.close(id)
      this.sound('couple')
      this.say(id==='hull'?'Hull sealed · Fit a patch':id==='air'?'Air bypass active · Replace filters':'Power isolated · Fit spare module',3)
    }else this.assign(id,true)
  }
  // Work done at the hole itself: drop the shutter in the wall, then weld plate across it.
  mend(w){
    if(this.weld){this.say(this.weld.w===w?'Welding in progress':'Welder in use elsewhere');return false}
    if(w.sealed==='gone'){this.say('Section lost · Nothing left to mend');return false}
    if(w.deep&&w.sealed!=='bulkhead'){w.sealed='bulkhead';this.frame.emit('sealed',w);this.sound('couple');this.say('Shutter down · Weld a plate over it',3);return true}
    if(!w.deep)return false
    if(this.parts<1){this.say('No spares');return false}
    this.parts--;this.weld={w,left:weldTime};this.sound('welder');this.say('Welding plate · 1 spare used');return true
  }
  supply(){
    if(!this.reserve){this.say(this.berth?'Air cylinders empty · Resupply at '+(this.port||'Haven'):'All oxygen reserves spent');return false}
    const amount=Math.min(28,this.pressure-this.o2)
    if(amount<1){this.say(this.leak?'Seal the hull before adding air':'No additional air needed');return false}
    this.reserve--;this.o2+=amount;this.sound('wind')
    this.say('Oxygen +'+Math.round(amount)+'% · '+this.reserve+' cylinders left');return true
  }
  service(){
    if(!this.berth){this.say((this.port||'Haven')+' stores depleted for this voyage');return false}
    if(this.job){this.say('Finish current repair first');return false}
    if(Object.keys(this.hp).every(k=>this.hp[k]>=97)&&['parts','cells','reserve','missiles','tubes'].every(k=>this[k]>=stores[k])){
      this.say('No service required');return false
    }
    this.berth--
    for(const [k,n] of Object.entries({parts:4,cells:60,reserve:1,missiles:12,tubes:2}))this[k]=Math.min(stores[k],this[k]+n)
    for(const k in this.hp){
      this.hp[k]=Math.max(this.hp[k],Math.min(97,this.hp[k]+18))
      if(this.hp[k]>=67){delete this.scars[k];delete this.isolated[k]}
    }
    this.frame.restore();this.core=null;this.ejected=false
    this.say((this.port||'Haven')+' · Supply pack installed · '+this.berth+' remaining')
    this.sound('couple');return true
  }
  // A full refit in the city's yard. It takes eight hours and leaves nothing broken.
  get spotless(){return Object.values(this.hp).every(v=>v>=100)&&this.frame.integrity>=100&&!this.ejected&&!this.frame.wounds.length&&!this.hab.list.some(d=>d.gone)}
  refit(){
    if(this.spotless)return false
    this.frame.rebuild();this.hab.reopen();this.core=null;this.ejected=false;this.castoff=0;this.hazards={};this.isolated={};this.scars={}
    this.job=this.weld=this.repair=null;this.patch='';for(const k in this.hp)this.hp[k]=100
    this.o2=this.shield=this.pressure=100;this.heat=32;this.thermal=0;this.flushes=2;this.parts=stores.parts;this.hab.hour=(this.hab.hour+8)%24
    return true
  }
  stabilize(){
    if(!this.failed||!this.pod)return false
    if(this.perish)this.frame.restore()
    this.core=null;this.perish=0;this.pod--;this.failed='';this.repair=null;this.patch='';this.job=null
    this.hp.hull=Math.max(47,this.hp.hull);this.hp.air=Math.max(52,this.hp.air)
    this.pressure=Math.max(54,this.pressure);this.o2=Math.max(41,this.o2)
    this.isolated.hull=true;delete this.hazards.hull;this.say('Emergency pod spent · Hull sealed',4);return true
  }
  damage(key){
    if(this.duel){
      if(this.evade>=1&&this.enemyGun!=='Lance'){
        this.dodged=true;this.say(this.enemyGun+' evaded',1.45);this.sound('ok');return
      }
      this.dodged=false
      const impact=(this.enemyGun==='Torpedo'?79:this.enemyGun==='Missile'?53:38)*(this.boost?.68:1)*(.68+.0032*this.enemyGuns)
      const penetration=clamp(impact-this.shield)
      this.blocked=penetration===0
      this.shield=clamp(this.shield-impact)
      this.hp.hull=clamp(this.hp.hull-penetration*(key==='hull'?1:.66))
      if(key!=='hull')this.hp[key]=clamp(this.hp[key]-penetration*1.32)
      this.shield=Math.min(this.shield,this.hp.field)
      this.strike(key,penetration);this.hit=this.blocked?.48:1;this.lastHit=key;this.sound('hit')
      this.say(this.blocked?'Impact absorbed · Shields '+Math.ceil(this.shield)+'%':systems[key]+' hit · Integrity '+Math.ceil(this.hp[key])+'%',1.55)
      return
    }
    const single=!this.combat, absorption=this.boost?.66:1
    const amount=(single?54:39)*absorption
    let bypass=Math.max(0,amount-this.shield)
    this.shield=clamp(this.shield-amount)
    this.hp.hull=clamp(this.hp.hull-bypass*.65-(key==='hull'?(single?40:19):4)*absorption)
    if(key!=='hull')this.hp[key]=clamp(this.hp[key]-(single?85:46+Math.min(28,bypass))*absorption)
    this.shield=Math.min(this.shield,this.hp.field)
    this.blocked=false;this.strike(key,amount,key==='hull'?amount+20:18+bypass);this.hit=1;this.lastHit=key;this.sound('hit')
    this.say(systems[key]+' hit · '+Math.round(this.hp[key])+'% integrity')
    if(single)this.stop(false)
  }
  fire(manual=true){
    if(this.cool>0||this.failed||this.delay>0)return
    if(this.hp.guns<10){if(manual)this.say('Weapons offline · Repair weapons');return}
    if(this.dark(5)){if(manual)this.say('Weapons have no power · Restore deck 06');return}
    this.cool=(this.boost?.61:.38)*(1+(100-this.hp.guns)*.016)
    this.shots++;this.beam=1
    this.shotMissile=this.missiles>0&&this.salvo++%(this.duel||this.battle?5:2)===0
    if(this.shotMissile)this.missiles--
    this.sound('fire')
    if(this.battle){
      const heavy=this.shotMissile&&this.distance<190
      this.battle.strike(this,this.boost?3.7:4.2,'Beam')
      if(heavy){this.rounds.push({duration:clamp(this.distance/62,.5,2.6),age:0,side:this.missiles%2});this.sound('launch')}
      this.follow();return
    }
    if(this.enemy<=0){if(manual&&!this.running)this.say('Test fire · No hostile contact',1);return}
    // Turrets keep tracking in either camera, even while walking.
    if(!this.locked&&Math.abs(this.offset)>.065){this.say('Off target · Use Lock',1);return}
    if(this.duel){
      if(this.locked&&this.shotMissile){
        const duration=clamp((this.distance-19)/56,.53,1.14)
        this.rounds.push({duration,age:0,side:this.missiles%2})
        this.sound('launch')
      }
      this.hitEnemy(this.boost?2.5:3)
    }else this.hitEnemy((this.boost?6:8)*(this.missiles===0&&!this.shotMissile?.7:1))
  }
  get offset(){
    if(this.battle)return this.aside||0
    if(this.duel)return (.128+.00088*this.enemyDrive)*Math.sin((this.t-this.duelStart)*.39+.69)
    return .23*Math.sin(this.t*.58)+.06
  }
  get enemyY(){return this.duel?4.7+1.52*Math.sin((this.t-this.duelStart)*.53):5.5+Math.sin(this.t*1.6)*2.3}
  update(dt,trigger){
    if(this.failed)return
    if(dt>1/60+1e-6){
      const ticks=Math.ceil(dt*60)
      for(let i=0;i<ticks;i++)this.update(dt/ticks,trigger)
      return
    }
    this.t+=dt;this.slid+=this.slide*dt
    {const h=this.heel;for(const k of ['x','z']){h['v'+k]+=(-h[k]*1.1-h['v'+k]*.75)*dt;h[k]+=h['v'+k]*dt}}
    this.frame.update(dt,!this.perish&&this.hp.field>12&&this.blackout<.9)
    this.relay();this.dwell(dt)
    if(this.perish){
      // Nobody is flying any more. The hull comes apart in view before the voyage ends.
      this.perish+=dt;this.speed*=Math.exp(-dt*.3);this.shield=0;this.hit=Math.max(0,this.hit-dt);this.blackout=Math.max(this.blackout-dt*.5,.35+.4*Math.sin(this.t*13)*(this.perish<9))
      if(this.perish>14)this.failed='Hull breached'
      return
    }
    this.meltdown(dt)
    // Well clear of the ship, the reactor lets go.
    if(this.castoff>0&&(this.castoff-=dt)<=0){this.impact('ship','Breakup','drive',false,[0,-26,78],2.6);this.knock([0,-1,9],.5);this.hit=.8;this.sound('boom')}
    if(this.t>=this.nextSample){
      this.history.push([this.speedNow,this.heat,this.shield])
      if(this.history.length>120)this.history.shift()
      this.nextSample+=.2
    }
    if(this.torpedo){
      const r=this.torpedo;r.age+=dt
      if(r.age>=r.duration){
        this.torpedo=null;this.sound('detonate')
        if(r.test)this.impact('range','Torpedo','hull')
        else if(this.battle){this.battle.strike(this,this.enemyShield>0?40:62,'Torpedo');this.follow()}
        else this.hitEnemy(this.enemyShield>0?29:44,'Torpedo')
      }
    }
    this.enemyFlare=Math.max(0,this.enemyFlare-dt*4.4)
    if((this.duel||this.battle)&&this.rounds.length){
      for(const r of this.rounds)r.age+=dt
      if(this.rounds[0].age>=this.rounds[0].duration){
        this.rounds.shift();this.sound('impact');if(this.battle){this.battle.strike(this,14,'Missile');this.follow()}else this.hitEnemy(14,'Missile')
      }
    }
    for(const [key,factor] of [['cool',1],['reload',1],['blackout',1.25],['kick',3],['beam',5],['hit',1.65],['warning',1.4],['explosion',.53]])this[key]=Math.max(0,this[key]-dt*factor)
    if(this.assist&&!this.job&&this.parts>0){
      const key=['air','hull','drive','guns','field'].find(k=>this.hp[k]<55)
      if(key)this.assign(key)
    }
    if(this.weld&&(this.weld.left-=dt)<=0){
      const {w}=this.weld;this.weld=null;this.frame.plate(w)
      this.sound('ok');this.say('Hull plate holding · '+this.parts+' spares left',3)
    }
    if(this.job){
      const job=this.job,k=job.id,gain=Math.min(job.left,dt*job.rate)
      this.hp[k]=clamp(this.hp[k]+gain);job.left-=gain
      if(job.left<=.00001){
        this.hp[k]=Math.round(this.hp[k]*100)/100
        this.job=null;this.repair=null;this.patch=''
        this.frame.patch(k)
        if(this.hp[k]>=(k==='hull'?67:50)){delete this.scars[k];delete this.isolated[k]}
        this.say(systems[k]+' · '+Math.round(this.hp[k])+'% · '+this.parts+' spares left',3)
        this.sound('ok')
      }
    }
    for(const key in this.hazards){
      if(this.isolated[key]||this.hp[key]>=(key==='hull'?67:50))delete this.hazards[key]
    }
    this.caffeine=Math.max(0,this.caffeine-dt)
    this.farm=Math.max(0,this.farm-dt)
    const target=30+this.speed*.66+(100-this.hp.drive)*.22+(this.boost?9:0)+(this.hazards.drive?32:0)+this.beam*16
    const before=this.heat
    this.heat=clamp(before+(target-before-(this.cooling?34:0))*dt*.066,25,115)
    if(before<85&&this.heat>=85)this.say('Drive hot · Reduce thrust or boost cooling on deck 03')
    // Cabins lose pressure separately from the oxygen feed. Air bypass holds the
    // available oxygen while the pump is serviced. Drive management limits thrust.
    const pressureLimit=75+.25*this.hp.hull
    // Through an open hull it goes to whatever there is outside, and near the ground that is air too.
    const {outside}=this.frame,open=this.leak
    if(open)this.pressure=this.pressure>outside*100?Math.max(outside*100,this.pressure-open*dt*(1-outside)):Math.min(outside*100,this.pressure+open*dt)
    else if(this.pressure<pressureLimit)this.pressure=clamp(this.pressure+3.7*dt)
    // In a battle the crew are in suits: air runs low, but it is the hull that decides the day.
    const ration=this.battle?.2:1,least=this.battle?5:0
    const airRate=this.hp.air<50?(this.isolated.air?0:-(50-this.hp.air)*.097*ration):this.o2<70+this.hp.air*.3?2.2:0
    this.o2=clamp(this.o2+dt*(airRate-open*.55*ration*(1-outside)+(this.farm>0?4:0)),least,Math.max(least,this.pressure))
    this.thermal=clamp(this.thermal+dt*(this.hp.drive<50&&!this.isolated.drive&&this.speed>=60&&!this.cooling?6:-9))
    const charge=Math.max(0,Math.min(this.hp.field-this.shield,this.cells,dt*(this.veil?.45:1)*(1+1.5*this.hab.spare)*((this.boost?8:2.3)*(this.cooling?.6:1))))
    this.shield=clamp(this.shield+charge,0,this.hp.field);this.cells=Math.max(0,this.cells-charge)
    if(this.cells<.00001&&this.boost){this.boost=false;this.say('Shield boost offline · No battery energy')}
    if(this.incoming){
      this.eta-=dt
      if(!this.fired&&this.eta<(this.enemyGun!=='Lance'?this.flightTime:.17)){
        this.sound(this.enemyGun==='Torpedo'?'torpedo':this.enemyGun==='Missile'?'launch':'pulse');this.fired=true
      }
      if(this.duel&&this.enemyGun!=='Lance'){
        const delta=Math.hypot(this.trackedHeading-this.bearing,this.trackedPitch-this.angle)
        this.evade=Math.max(this.evade,Math.abs(this.speedNow-this.trackedSpeed)/this.evadeBy,delta*Math.min(1,this.speedNow/40)/.47,(this.slid-this.trackedSlide)/dodge)
      }
      if(this.eta<=0){
        let k=this.incoming;this.incoming='';this.damage(k);this.n++
        this.next=this.t+(this.duel?1.36+(100-this.enemyGuns)*.009:2.4)
      }
    }
    if(!this.hp.hull){
      this.battle?.finish(this,'lost');this.stop(false);this.perish=.001;this.frame.collapse();this.blackout=1
      this.say('Hull failing · All hands abandon ship',6);this.sound('alarm');this.sound('rupture');return
    }
    if(!this.o2){
      this.failed='Air depleted';this.battle?.finish(this,'lost');this.stop(false);this.sound('alarm');return
    }
    if(this.battle){this.battle.update(dt,this);this.follow()}
    else if(this.combat){
      if(this.delay>0){
        this.delay-=dt
        if(this.delay<=0){
          if(this.duel){this.stop(false);this.say('Duel won · Damage retained',4);this.sound('ok')}
          else if(this.wave===3){this.stop(false);this.say('Drill complete · All three raiders cleared',4);this.sound('ok')}
          else{this.wave++;this.enemy=100;this.distance=124;this.next=this.t}
        }
      }else{
        if(this.duel){
          const desired=57+(.11*this.enemyDrive)*Math.cos((this.t-this.duelStart)*.26)-this.speedNow*.064
          this.distance+=dt*(desired-this.distance)*.62
        }else this.distance=clamp(this.distance-dt*(2+this.speedNow*.12),51,190)
        if(!this.incoming&&this.t>=this.next){this.launch(cycle[this.n%cycle.length]);this.sound('warn')}
      }
    }
    if((trigger&&this.delay<=0)||(this.auto&&this.enemy>0&&(!this.battle||this.distance<150))){if(this.auto)this.locked=true;this.fire(trigger)}
  }
}
