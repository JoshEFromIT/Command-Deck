// A running battle against ships that think. Pure simulation: no renderer and no page, so the
// tests can fight whole engagements at speed and the game draws whatever the state says.
//
// Positions are relative to the Meridian in the frame of the stars, in metres. Turning the ship
// therefore changes which of her four shield arcs faces an attacker, and thrust opens the range.
import {sections,spotOn} from './structure.js'
import {sight,unsight} from './frames.js'
export const dodge=15            // how far aside, in units, throws off a guided shot
const clamp=(v,a=0,b=100)=>Math.min(b,Math.max(a,v)),size=v=>Math.hypot(...v)
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),unit=v=>{const d=size(v)||1;return v.map(q=>q/d)}

export const arcs=['fore','starboard','aft','port']
const facings={fore:[0,0,-1],starboard:[1,0,0],aft:[0,0,1],port:[-1,0,0]}
// The shield arc that a direction in the ship's frame falls on.
export const arcOf=([x,,z])=>Math.abs(x)>Math.abs(z)?x>0?'starboard':'port':z<0?'fore':'aft'
// What an attacker on each arc can see, most exposed first.
const exposed={fore:['bow','bridge','port','starboard'],port:['port','portPod','bridge','engineering'],starboard:['starboard','starboardPod','bridge','engineering'],aft:['engineering','portPod','starboardPod','spine']}

// pace: top speed. The Meridian reaches 42 m/s at full thrust with both engines.
export const classes={
 kestrel:{name:'Kestrel',hull:92,shield:64,pace:36,agility:1.5,range:62,arms:['lance','missile']},
 shrike:{name:'Shrike',hull:270,shield:190,pace:28,agility:.7,range:92,arms:['lance','barrage','torpedo','siege'],interdictor:true,capital:true},
 pod:{name:'Boarding pod',hull:9,shield:0,pace:52,agility:2,range:0,arms:[]}
}
export const weapons={
 lance:{name:'Lance',damage:17,flight:.42,every:3.6,reach:150},
 missile:{name:'Missile',damage:30,speed:42,every:7.5,reach:190,guided:1},
 barrage:{name:'Barrage',damage:9,flight:.9,every:6.5,reach:125,salvo:5},
 torpedo:{name:'Torpedo',damage:54,speed:33,every:15,reach:210,guided:.7},
 siege:{name:'Siege lance',damage:92,flight:.5,every:32,reach:190,charge:6.5}
}
export const aims={hull:'Hull',guns:'Weapons',drive:'Engines',field:'Shields',jammer:'Interdictor'}
export const scenarios={
 skirmish:{name:'Skirmish',detail:'Two Kestrels',might:.95,waves:[{at:0,ships:['kestrel','kestrel']}]},
 assault:{name:'Assault',detail:'A Shrike and her escorts',might:.6,relief:330,waves:[{at:0,ships:['kestrel']},{at:22,ships:['shrike','kestrel']},{half:true,ships:['kestrel','kestrel']}]},
 siege:{name:'Last stand',detail:'Hold for six minutes',might:.62,relief:360,again:64,waves:[{at:0,ships:['kestrel','kestrel']},{at:30,ships:['shrike']}]}
}
export const modes={close:'Closing',strafe:'Attack run',flank:'Flanking',siege:'Charging siege lance',withdraw:'Regenerating',pursue:'Pursuing',board:'Launching boarders',ram:'Closing to board',flee:'Breaking off'}
export const escapeRange=265,battleSpool=8  // metres to be clear; seconds to charge a jump under fire
const maxShots=9

export class Battle{
 constructor(kind,ship,seed=ship.t*1000+7){
   this.kind=kind;this.plan=scenarios[kind];this.seed=Math.floor(seed)||7;this.t=0;this.sequence=0
   this.hostiles=[];this.wrecks=[];this.shots=[];this.log=[];this.waves=this.plan.waves.map(w=>({...w}));this.calls=0
   this.arc=Object.fromEntries(arcs.map(k=>[k,ship.shield]));this.mean=ship.shield;this.favour=''
   this.target=null;this.aim='hull';this.decoys=3;this.recharge=0;this.confused=0
   this.boarders=null;this.team=0;this.rest=0;this.clear=0;this.destroyed=0;this.driven=0;this.over=''
   this.before={missing:ship.frame.missing,kills:ship.kills}
 }
 random(){let t=this.seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
 note(ship,text,hold=2.6){this.log.unshift({t:this.t,text});this.log.length=Math.min(6,this.log.length);ship.say(text,hold)}
 // ---- The director: who arrives, and when it ends.
 arrive(ship,kinds){
   const around=this.random()*Math.PI*2
   kinds.forEach((kind,i)=>{
     const c=classes[kind],a=around+(i-.5*(kinds.length-1))*.7
     this.spawn(kind,[Math.sin(a)*230,30*(this.random()-.3),-Math.cos(a)*230],c)
   })
   if(!this.current)this.target=this.hostiles.at(-1).id
   const lead=kinds.includes('shrike')
   this.note(ship,lead?'Shrike assault cruiser on approach · All hands to stations':kinds.length>1?kinds.length+' Kestrels inbound':'Kestrel inbound',3.2);ship.sound('alarm')
 }
 spawn(kind,r,c=classes[kind]){
   const h={id:++this.sequence,kind,name:c.name,hull:c.hull,shield:c.shield,most:c,parts:{guns:100,drive:100,field:100,...(c.interdictor?{jammer:100}:{})},r,v:[0,0,0],face:unit(r.map(q=>-q)),
    mode:'close',until:this.t+2,ready:Object.fromEntries(c.arms.map((k,i)=>[k,this.t+2.5+i*2.4+this.random()*2])),charge:0,harm:0,flare:0,pods:2,side:'fore',born:this.t}
   this.hostiles.push(h);return h
 }
 get live(){return this.hostiles.filter(h=>h.hull>0)}
 get current(){return this.live.find(h=>h.id===this.target)}
 get jammer(){return this.live.find(h=>h.parts.jammer>35&&size(h.r)<250)}
 // The most dangerous thing in flight, for warnings.
 get threat(){return this.shots.filter(o=>o.kind!=='barrage').sort((a,b)=>(a.duration-a.age)-(b.duration-b.age))[0]}
 local(h,ship){return sight(h.r,ship.bearing,ship.angle)}
 // Which way its nose points, in the Meridian's frame.
 toward(h,ship){return sight(h.face,ship.bearing,ship.angle)}
 reckon(ship,c){return c*(ship.boost?.74:1)*this.plan.might}
 direct(ship,dt){
   const {live,plan}=this,lead=live.find(h=>h.kind==='shrike')
   if(this.over)return
   if(plan.relief&&this.t>plan.relief){live.forEach(h=>this.enter(h,'flee',99));this.finish(ship,'relieved');return}
   for(const w of this.waves)if(!w.sent&&(w.half?lead&&lead.hull<classes.shrike.hull*.55:this.t>=w.at||!live.length&&this.t>4)){w.sent=true;this.arrive(ship,w.ships);return}
   if(plan.again&&this.t>30&&this.t-(this.lastCall||30)>plan.again&&live.length<4){
     this.lastCall=this.t;this.calls++;this.arrive(ship,this.calls%3===0&&!lead?['shrike','kestrel']:['kestrel','kestrel'].slice(this.calls%2))
   }
   if(!live.length&&this.waves.every(w=>w.sent||w.half)&&!plan.again&&this.wrecks.every(h=>h.dead>h.last+5))this.finish(ship,'won')
   // Escape: every attacker left behind for a few seconds.
   // Beyond the reach of their guns counts too, but takes longer to be sure of.
   const nearest=Math.min(...live.map(h=>size(h.r)))
   this.clear=nearest>escapeRange&&live.length?this.clear+dt:nearest>205&&live.length?this.clear+dt*.35:0
   if(this.clear<4)return
   // Whoever is still on the way cuts off the first escape.
   const next=this.waves.find(w=>!w.sent&&!w.half)
   if(next){next.sent=true;this.clear=0;this.arrive(ship,next.ships)}else this.finish(ship,'escaped')
 }
 finish(ship,outcome){
   if(this.over)return
   this.over=outcome
   ship.report={outcome,kind:this.kind,time:this.t,destroyed:this.destroyed,driven:this.driven,lost:ship.frame.missing-this.before.missing,wounded:ship.frame.wounded,crew:ship.frame.crew,hull:ship.frame.lost,shed:Object.keys(ship.frame.shed)}
   ship.stop(false)
   ship.say({won:'Attack broken · Stand down from red alert',relieved:'Relief force on station · The attackers are withdrawing',escaped:'Clear of the attackers',lost:'Ship lost'}[outcome],5);ship.sound('ok')
 }
 // ---- How an attacker chooses what to do next.
 enter(h,mode,time,more={}){Object.assign(h,{mode,until:this.t+time,charge:0,harm:0},more)}
 weakest(){return [...arcs].sort((a,b)=>this.arc[a]-this.arc[b])[0]}
 decide(h,ship){
   const c=classes[h.kind],range=size(h.r),shield=h.shield/c.shield,frail=h.hull/c.hull,roll=this.random(),others=this.live.filter(o=>o!==h)
   if(h.kind==='pod'){this.enter(h,'ram',99);return}
   if(h.mode==='flee')return
   if(frail<(c.capital?.16:.24)&&(c.capital||roll<.55)){
     this.enter(h,'flee',99);this.driven++;this.note(ship,h.name+' is breaking off')
     if(c.capital)others.forEach(o=>{if(o.mode!=='flee'){this.enter(o,'flee',99);this.driven++}})
     return
   }
   if(shield<.1&&h.parts.field>20&&h.mode!=='withdraw'){this.enter(h,'withdraw',c.capital?9:7);return}
   // Someone who runs gets shot in the engines.
   if(range>150&&ship.speedNow>45||ship.escaping){this.enter(h,'pursue',5);return}
   if(c.capital){
     if(this.t>=h.ready.siege&&h.parts.guns>25&&range<weapons.siege.reach){this.enter(h,'siege',weapons.siege.charge);this.note(ship,'Shrike is charging her siege lance · Hit her hard or turn a fresh shield',3.4);ship.sound('warn');return}
     if(h.pods>0&&!this.boarders&&this.arc[this.weakest()]<18&&range<140&&!others.some(o=>o.kind==='pod')){this.enter(h,'board',4,{side:this.weakest()});return}
     this.enter(h,roll<.55?'flank':'close',7+roll*4,{side:this.weakest()});return
   }
   // Escorts take turns: one makes a run while the other works round to a weak side.
   if(!others.some(o=>o.mode==='strafe')&&roll<.62){this.enter(h,'strafe',11,{through:unit(h.r).map(v=>-v)});return}
   const taken=others.filter(o=>o.mode==='flank').map(o=>o.side),side=[...arcs].sort((a,b)=>this.arc[a]-this.arc[b]).find(k=>!taken.includes(k))
   this.enter(h,'flank',6+roll*4,{side})
 }
 goal(h,ship){
   const c=classes[h.kind],out=unit(h.r)
   if(h.mode==='flank'||h.mode==='board'){const [x,,z]=facings[h.side],sway=.35*Math.sin(this.t*.4+h.id);return unsight([(x-z*sway)*c.range,10+6*Math.sin(this.t*.6+h.id*2),(z+x*sway)*c.range],ship.bearing,ship.angle)}
   if(h.mode==='strafe')return add(h.through.map(v=>v*150),[0,15+4*(h.id%3),0])
   if(h.mode==='withdraw')return out.map(v=>v*185)
   if(h.mode==='flee')return out.map(v=>v*900)
   if(h.mode==='pursue')return out.map(v=>v*46)
   if(h.mode==='ram')return [0,0,0]
   return out.map(v=>v*(h.mode==='siege'?104:c.range))
 }
 fly(h,ship,own,dt){
   const c=classes[h.kind],reach=c.pace*(.3+.7*h.parts.drive/100)*(this.confused>0&&h.kind!=='pod'?.55:this.t-h.born<9?1.9:h.mode==='pursue'?1.12:1),to=add(this.goal(h,ship),h.r,-1)
   let want=add(own,to,h.mode==='strafe'||h.mode==='ram'?3:.55)
   const speed=size(want);if(speed>reach)want=want.map(v=>v*reach/speed)
   h.v=h.v.map((v,i)=>v+(want[i]-v)*-Math.expm1(-dt*c.agility))
   h.r=add(h.r,add(h.v,own,-1),dt)
   // Never through the hull.
   const near=size(h.r),keep=h.kind==='pod'?5:c.capital?34:19
   if(near<keep)h.r=h.r.map(v=>v*keep/(near||1))
   const look=h.mode==='strafe'||h.mode==='flee'||h.mode==='withdraw'?unit(add(h.v,own,-1)):unit(h.r.map(v=>-v))
   h.face=unit(add(h.face,add(look,h.face,-1),-Math.expm1(-dt*c.agility*1.6)))
   h.flare=Math.max(0,h.flare-dt*4)
   if(h.shield<c.shield)h.shield=Math.min(c.shield,h.shield+dt*(h.mode==='withdraw'?c.shield*.034:c.shield*.004)*h.parts.field/100)
 }
 // A dying attacker: blasts run along the hull, then she breaks into pieces that drift apart.
 founder(h,ship,own,dt){
   const was=h.dead;h.dead+=dt;h.r=add(h.r,add(h.v,own,-1),dt)
   const long=h.most.capital?19:6,at=()=>add(this.local(h,ship),this.toward(h,ship),(this.random()-.5)*2*long).map(v=>v+(this.random()-.5)*long*.35)
   if(h.dead<h.last&&(h.next-=dt)<=0){h.next=(h.most.capital?.62:.36)*(1.15-h.dead/h.last);ship.impact('enemy','Missile','hull',false,at(),h.most.capital?1.7:1);ship.sound('impact')}
   if(was<h.last&&h.dead>=h.last){ship.impact('enemy','Breakup','hull',false,this.local(h,ship),h.most.capital?2.4:1);ship.sound('boom')}
 }
 // ---- Attackers' fire.
 choose(h,ship){
   const side=arcOf(this.local(h,ship)),open=exposed[side].filter(k=>!ship.frame.shed[k])
   if(h.mode==='pursue'){const pods=['portPod','starboardPod'].filter(k=>!ship.frame.shed[k]);if(pods.length&&this.random()<.7)return pods[Math.floor(this.random()*pods.length)]}
   if(this.random()<.34)return [...open].sort((a,b)=>ship.frame.hp[a]-ship.frame.hp[b])[0]
   return open[Math.floor(this.random()**1.6*open.length)]||'engineering'
 }
 attack(h,ship){
   if(this.confused>0||h.mode==='flee'||h.mode==='withdraw')return
   const range=size(h.r)
   for(const kind of classes[h.kind].arms){
     const w=weapons[kind]
     if(kind==='siege'||this.t<h.ready[kind]||range>w.reach||h.parts.guns<12||this.shots.length>=maxShots)continue
     h.ready[kind]=this.t+w.every*(1.6-.6*h.parts.guns/100)*(.85+this.random()*.4)
     for(let i=0;i<(w.salvo||1);i++)this.launch(h,ship,kind,i*.13)
     ship.sound(kind==='torpedo'?'torpedo':kind==='missile'?'launch':'pulse');return
   }
 }
 launch(h,ship,kind,delay=0){
   const w=weapons[kind],section=this.choose(h,ship)
   this.shots.push({id:++this.sequence,by:h.id,kind,section,point:spotOn(section,this.random(),this.random()),age:-delay,duration:w.flight||clamp(size(h.r)/w.speed,.9,5),
    from:this.local(h,ship),bearing:ship.bearing,angle:ship.angle,speed:ship.speedNow,slid:ship.slid,evade:0,chance:this.random()})
   if(w.guided)ship.sound('warn')
 }
 land(o,ship){
   const w=weapons[o.kind],h=this.hostiles.find(q=>q.id===o.by)
   if(o.evade>=1){this.note(ship,w.name+' evaded',1.4);return}
   if(!w.guided&&o.kind!=='siege'&&o.chance<.3*Math.min(1.2,ship.speedNow/100+ship.slide/12))return
   const side=arcOf(h?this.local(h,ship):o.from),damage=this.reckon(ship,w.damage)*(.55+.45*(h?h.parts.guns:60)/100)
   // A thinning shield lets more through, and heavy weapons bleed through even a full one.
   const bleed=clamp((62-this.arc[side])/90,0,.6)+(o.kind==='torpedo'||o.kind==='siege'?.22:0),stopped=Math.min(this.arc[side],damage*(1-bleed)),through=damage-stopped,was=this.arc[side]
   this.arc[side]-=stopped;this.level(ship)
   ship.enemyGun=w.name
   if(was>0&&this.arc[side]<=0)this.note(ship,side[0].toUpperCase()+side.slice(1)+' shields are down',2.2)
   this.wound(ship,o.section,through,o.point)
 }
 wound(ship,section,through,point=spotOn(section,this.random(),this.random())){
   const zone=ship.frame.shed[section]?'hull':sections[section].zone,hard=through>1.5
   if(hard){
     ship.hp.hull=clamp(ship.hp.hull-through*.15);if(zone!=='hull')ship.hp[zone]=clamp(ship.hp[zone]-through*.25)
   }
   const crew=ship.frame.crew
   ship.strike(zone,hard?through:0,through*1.5+6,point)
   ship.hit=hard?Math.min(1,.4+through/40):.4;ship.blocked=!hard;ship.lastHit=zone;ship.sound('hit')
   if(hard)ship.setback=(ship.setback||0)+clamp(through/160,.03,.22)
   if(ship.frame.crew<crew)this.note(ship,sections[section].name+' hit · People down',2)
 }
 // Shield charge arrives as one figure from the ship and is shared among the arcs.
 level(ship){this.mean=arcs.reduce((sum,k)=>sum+this.arc[k],0)/4;ship.shield=this.mean}
 share(ship){
   let gain=(ship.shield-this.mean)*4
   const cap=ship.hp.field
   for(const k of [...(this.favour?[this.favour]:[]),...[...arcs].sort((a,b)=>this.arc[a]-this.arc[b])]){
     const take=Math.min(Math.max(0,cap-this.arc[k]),k===this.favour?gain*.7:gain);this.arc[k]+=take;gain-=take
   }
   for(const k of arcs)this.arc[k]=Math.min(this.arc[k],cap)
   this.level(ship)
 }
 // ---- What the captain can order.
 next(step=1){
   const list=[...this.live].sort((a,b)=>size(a.r)-size(b.r));if(!list.length)return null
   this.target=list[(list.findIndex(h=>h.id===this.target)+step+list.length)%list.length].id
   if(this.aim==='jammer'&&!this.current.parts.jammer)this.aim='hull'
   return this.current
 }
 focus(){const keys=Object.keys(aims).filter(k=>k!=='jammer'||this.current?.parts.jammer!==undefined);this.aim=keys[(keys.indexOf(this.aim)+1)%keys.length];return aims[this.aim]}
 favourNext(){const keys=['',...arcs];this.favour=keys[(keys.indexOf(this.favour)+1)%keys.length];return this.favour}
 decoy(ship){
   if(!this.decoys){this.note(ship,'Decoy launcher is reloading',1.4);return false}
   this.decoys--;this.confused=4.5;for(const o of this.shots)if(weapons[o.kind].guided&&this.random()<.85)o.evade=1
   this.note(ship,'Decoys away · Their locks are broken',2);ship.sound('launch');return true
 }
 security(ship){
   if(!this.boarders){this.note(ship,'No boarders aboard',1.4);return false}
   if(this.team>0||this.rest>0){this.note(ship,this.team>0?'Security is already engaged':'Security is regrouping',1.4);return false}
   this.team=14;this.note(ship,'Security to '+sections[this.boarders.section].name.toLowerCase(),2);return true
 }
 // Damage to the target. Its shield goes first; after that the aim point decides what breaks.
 strike(ship,amount,kind){
   const h=this.current;if(!h)return
   const range=size(h.r),worth=kind==='Beam'?(range>210?0:range>125?.6:1)*(h.mode==='strafe'?.8:1):1,hit=amount*worth
   if(!hit)return
   h.flare=1;h.block=h.shield>0
   const absorbed=Math.min(h.shield,hit),through=hit-absorbed,part=this.aim!=='hull'&&h.parts[this.aim]>0
   h.shield-=absorbed;h.harm+=hit;h.hull=clamp(h.hull-through*(part?.55:1),0,1e4)
   if(part&&through){
     const was=h.parts[this.aim];h.parts[this.aim]=clamp(was-through*(classes[h.kind].capital?1.15:2.2))
     if(!h.parts[this.aim])this.note(ship,h.name+' · '+aims[this.aim]+' disabled',2.2)
   }
   if(h.block&&!h.shield)this.note(ship,h.name+' shields are down',1.8)
   if(kind!=='Beam')ship.impact('enemy',kind,'hull',through<=0,this.local(h,ship))
   // Enough damage while the siege lance is charging breaks the shot.
   if(h.mode==='siege'&&h.harm>34){h.ready.siege=this.t+weapons.siege.every;this.enter(h,'withdraw',5);this.note(ship,'Siege lance disrupted',2.4)}
   if(h.hull<=0)this.destroy(h,ship)
 }
 destroy(h,ship){
   this.hostiles=this.hostiles.filter(o=>o!==h)
   if(h.kind==='pod'){ship.impact('enemy','Breakup','hull',false,this.local(h,ship),.4);ship.sound('boom');this.note(ship,'Boarding pod destroyed',2);this.next(0);return}
   // She burns and tumbles first; `wrecks` carries her until the pieces have scattered.
   this.wrecks.push(Object.assign(h,{hull:0,dead:0,next:0,last:h.most.capital?6.5:2.4,flare:0}));ship.sound('impact')
   if(h.mode==='flee')this.driven--            // she had broken off, but did not get away
   this.destroyed++;ship.kills++;this.note(ship,h.name+' destroyed',2.6);this.next(0)
 }
 // ---- Boarders fight whoever is in the compartment, then move on through the ship.
 boarding(ship,dt){
   this.rest=Math.max(0,this.rest-dt)
   const b=this.boarders;if(!b){this.team=0;return}
   b.t+=dt;if(this.team>0){this.team-=dt;if(this.team<=0)this.rest=12}
   const engaged=this.team>0&&this.team<11
   if(ship.frame.venting.some(w=>w.section===b.section)){this.boarders=null;this.note(ship,'Boarders lost to open space',2.4);return}
   if((b.beat+=dt)<1.7)return
   b.beat=0
   const defended=ship.frame.aboard[b.section]>0,odds=engaged?.82:defended?.34:0
   if(this.random()<odds&&--b.n<=0){this.boarders=null;this.team=0;this.note(ship,'Boarders repelled',2.6);ship.sound('ok');return}
   if(defended){if(this.random()<(engaged?.14:.5)){ship.frame.lose(b.section);this.note(ship,'Fighting in '+sections[b.section].name.toLowerCase()+' · One of ours is down',2)}}
   else if(!engaged){
     const {zone}=sections[b.section];ship.hp[zone]=clamp(ship.hp[zone]-3.4)
     const onward=Object.keys(ship.frame.aboard).filter(k=>ship.frame.aboard[k]>0);if(b.t>9&&onward.length){b.t=0;b.section=onward[Math.floor(this.random()*onward.length)];this.note(ship,'Boarders moving into '+sections[b.section].name.toLowerCase(),2.4)}
   }
 }
 dock(h,ship){
   this.hostiles=this.hostiles.filter(o=>o!==h)
   const side=arcOf(this.local(h,ship)),section=exposed[side].find(k=>sections[k].crew&&ship.frame.aboard[k]>0)||'engineering'
   if(this.arc[side]>30){this.note(ship,'Boarding pod broke up on the shields',2);ship.sound('hit');return}
   this.boarders={section,n:5,t:0,beat:0};this.note(ship,'Boarders in '+sections[section].name.toLowerCase()+' · Send security',3.4);ship.sound('alarm')
 }
 update(dt,ship){
   if(this.over)return
   this.t+=dt;this.share(ship)
   // Reactors keep the batteries alive through a long fight.
   ship.cells=Math.min(120,ship.cells+dt*.85*ship.hp.drive/100)
   this.confused=Math.max(0,this.confused-dt)
   if(this.decoys<3&&(this.recharge+=dt)>26){this.recharge=0;this.decoys++}
   const ahead=ship.speedNow*(ship.surge?.52:.42),[across,up]=ship.sliding,own=unsight([across,up,-ahead],ship.bearing,ship.angle)
   for(const h of [...this.hostiles]){
     if(this.t>=h.until||h.mode==='strafe'&&size(h.r)>110&&h.r.reduce((sum,v,i)=>sum+v*h.through[i],0)>0){
       if(h.mode==='siege'){h.ready.siege=this.t+weapons.siege.every;this.launch(h,ship,'siege');ship.sound('fire')}
       if(h.mode==='board'){h.pods--;const pod=this.spawn('pod',[...h.r]);pod.v=[...h.v];this.note(ship,'Boarding pod away · Shoot it down',3);ship.sound('warn');this.target=pod.id}
       this.decide(h,ship)
     }
     if(h.mode==='siege')h.charge=1-(h.until-this.t)/weapons.siege.charge
     this.fly(h,ship,own,dt);this.attack(h,ship)
     if(h.kind==='pod'&&size(h.r)<17)this.dock(h,ship)
     if(h.mode==='flee'&&size(h.r)>330)this.hostiles=this.hostiles.filter(o=>o!==h)
   }
   for(const h of this.wrecks)this.founder(h,ship,own,dt)
   this.wrecks=this.wrecks.filter(h=>h.dead<h.last+16)
   if(!this.current)this.next(0)
   for(const o of [...this.shots]){
     o.age+=dt
     const {guided}=weapons[o.kind]
     if(guided&&o.age>0){const turn=Math.hypot(ship.bearing-o.bearing,ship.angle-o.angle);o.evade=Math.max(o.evade,guided*(Math.abs(ship.speedNow-o.speed)/42+turn*Math.min(1,ship.speedNow/40)/.55+(ship.slid-o.slid)/dodge))}
     if(o.age>=o.duration){this.shots=this.shots.filter(q=>q!==o);this.land(o,ship);if(this.over)return}
   }
   this.boarding(ship,dt)
   this.direct(ship,dt)
 }
}
