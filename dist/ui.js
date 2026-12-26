import {sections,strikes,severities} from './structure.js'
import {sequences} from './sequences.js'
import {scenarios,battleSpool} from './battle.js'
import {wardsView,drawWards,logView,noticesView} from './wards.js'
import {battleView,drawSheet,sheet,debrief} from './tactics.js'
import {dispatch} from './missions.js'
import {roster} from './crew.js'
import {advice,top,crushDepth,altitude} from './aero.js'
import {distance} from './passage.js'
import {flightInfo} from './approach.js'
import {stars} from './stars.js'
import {chartView} from './chart.js'
import {systems,places,number,lastDeck,decks,levels,where,room,entries,sites,limit,weldTime} from './ship.js'
import {ashore,ASHORE} from './floors.js'
import {districts} from './districts.js'
import {phaseOf} from './flightdeck.js'
import {consoleView,drawConsole} from './engineering.js'
const $=s=>document.querySelector(s)
const paths={
 dock:'M5 4H19L22 9V15L19 20H5L2 15V9Z M8 8H16V16H8Z M2 12H8 M16 12H22',
 nav:'M12 2L21 21L12 16L3 21Z M12 9V16',

 shield:'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6Z M12 6V18',
 hull:'M2 15L12 4 22 15 12 20Z M2 15L12 13 22 15 M12 4V13',
 air:'M2 9H14A3 3 0 1 0 11 6 M3 13H19A2 2 0 1 0 17 11 M5 17H14A2 2 0 1 1 12 19',
 drill:'M12 2L23 21H1Z M12 9V14 M12 17V17.2',
 pause:'M8 5V19 M16 5V19',
 muted:'M3 9H7L13 4V20L7 15H3Z M17 10L22 15 M22 10L17 15',
 audio:'M2 9H6L12 4V20L6 15H2Z M16 9Q19 12 16 15 M19 5Q25 12 19 19',
 bridge:'M3 19V10Q12 1 21 10V19H15V15H9V19Z M4 11H20 M12 6V11',
 view:'M2 12Q12 -2 22 12Q12 26 2 12Z M15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12',
 walk:'M15 4A1.7 1.7 0 1 1 11.6 4A1.7 1.7 0 1 1 15 4 M6 12L9 8 13 7 16 11 20 12 M13 7L11 14 16 17 17 22 M11 14L8 20 4 21',
 systems:'M3 7H8M12 7H21M3 17H13M17 17H21 M8 4H12V10H8Z M13 14H17V20H13Z',
 lock:'M5 12A7 7 0 1 1 19 12A7 7 0 1 1 5 12 M12 2V7 M12 17V22 M2 12H7 M17 12H22',
 torpedo:'M3 21L6 15 15 6Q18 3 22 3Q22 7 19 10L10 19 3 21Z M7 14L3 13 6 10H11 M11 18L12 22 15 19V14 M14 7L18 11 M6 15L10 19',
 fire:'M4 20L15 9M7 22L17 12M2 17L12 7M17 2V5 M20 8H23 M4 8H7 M16 17V20 M20 5L22 3',
 deck:'M2 8L12 3 22 8 12 13Z M2 12L12 17 22 12 M2 16L12 21 22 16',
 jump:'M2 8H8 M3 16H8 M1 12H10 M9 5H13L20 12 13 19H9L16 12Z',
 land:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12 M2 15Q16 12 22 4 M8 18L16 15',
 lift:'M5 3H19V21H5Z M12 8V21 M8 6H9 M15 6H16',
 hover:'M3 9Q12 3 21 9L17 12H7Z M7 15V19 M12 15V22 M17 15V19',
 turnL:'M5 4V10H11 M5 10A8 8 0 1 1 4.5 15',
 turnR:'M19 4V10H13 M19 10A8 8 0 1 0 19.5 15'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const key=t=>'<i class="key">'+t+'</i>'
const btn=(id,label,ic,shortcut='',className='')=>'<button data-act="'+id+'" id="'+id+'" class="'+className+'">'+icon(ic)+'<span>'+label+'</span>'+(shortcut?key(shortcut):'')+'</button>'
function text(id,value){let e=$(id);if(e&&e.textContent!==value)e.textContent=value}
let last='',buttons=[],prevSound,lastHeading=-1,lastSetting=-1
$('#detents').innerHTML=Array.from({length:11},(_,i)=>'<i><span>'+(i%2?'':100-i*10)+'</span></i>').join('')
$('#tape').innerHTML=Array.from({length:41},(_,i)=>'<i>'+(i%5===0?'<span></span>':'')+'</i>').join('')
const tape=$('#tape'),ticks=[...tape.querySelectorAll('span')]
const readings=[['shield','Shields','#91d4d4'],['hull','Hull','#c8dbe2'],['air','Oxygen','#f3b460']]
$('#gauges').innerHTML='<button class="fold" data-act="fold-readings" data-fold="readings" data-title="readings"></button>'+readings.map(([i,t,h])=>'<button data-act="diagnose-'+(i==='shield'?'field':i)+'" class="meter" style="--tone:'+h+'">'+icon(i)+'<div><label>'+t+'<strong></strong></label><div class="track"><i></i></div></div></button>').join('')
const meters=Array.from(document.querySelectorAll('.meter'))
$('#pause').innerHTML=icon('pause')
export function hud(s,p){
 const a=room(p.x,p.z,p.deck)
 const m=p.missions,leg=$('#leg')
 leg.hidden=!m.active||!!p.trip||s.running||p.walk||!!p.lift||s.critical
 $('#missions').classList.toggle('active',m.active)
 if(!leg.hidden){
   const order=m.order(p,s)
   text('#leg small','0'+(m.index+1)+'   /   '+m.current.title.toUpperCase())
   text('#leg strong',order.label)
   text('#leg span',order.detail)
   leg.style.setProperty('--pct',Math.round(100*m.ratio)+'%')
 }
 document.body.classList.toggle('mission',!leg.hidden)
 const atLift=p.walk&&!p.ground&&!p.out&&p.z>=39.65&&a===9
 const atHelm=!p.out&&!p.walk
 const protectedSpace=p.landed||p.docked||p.airborne
 const canFly=p.trip&&['land','launch','return','cruise'].includes(p.trip.type)&&p.air.h<=820&&p.air.h>=20
 const place=p.out?'Exterior':p.ground?'Landing pad':p.lift?.tube?'Transit':p.walk?places[a]:'Bridge'
 const barKey=[p.out,p.walk,p.ground,p.landed,atLift,p.deck,p.map,!!p.stand,!!p.lift,!!p.lift?.car,p.docked,p.airborne,!!p.route,!!canFly,p.brisk,p.air.gearDown,p.air.shieldUp,p.air.sub>.25,p.air.hover,p.auto?.name,p.planet,s.drill,p.pad,p.trip?.type,p.sector,p.aim,p.force,p.sail?.manual,p.sail?.way,p.sail?.stage].join()
 if(last!==barKey){
   document.body.classList.toggle('travel',!!p.trip);document.body.classList.toggle('conning',!!p.trip&&!!p.sail?.manual&&p.sail.stage<3)
   document.body.classList.toggle('surface',protectedSpace)
   last=barKey
   $('#attack').innerHTML=icon('drill')+(s.running?(s.duel?'Disengage':s.battle?'Battle':'End drill'):'Combat')+key('D▶')
   $('#attack').classList.toggle('active',s.running)
   const camera=btn('view',p.out?(p.ground?'Surface':p.walk?'Inside':'Bridge'):'Exterior',p.out?'bridge':'view','View')
   const sys=btn('systems','Systems','systems','Y','action')
   let controls=camera
   if(!p.walk){
     controls+=(p.airborne?'':btn('back','Walk','walk','B'))+sys
     if(!protectedSpace)controls+=(atHelm||s.combat?'':btn('lock','Lock','lock','X'))+btn('torpedo','Torpedo','torpedo','LS')+btn('fire','Fire','fire','RT')
   }else if(p.ground){
     controls+=btn('accept','Board','bridge','A')
   }else if(atLift&&ashore(p.deck)){
     controls=btn('transit','Choose a stop','lift','A','action')+btn('stop-0','Back to Meridian','bridge')
   }else if(atLift){
     controls=(p.deck>0?btn('ascend','Up · '+number(p.deck-1),'lift','','action'):'')+
       (p.deck<lastDeck?btn('descendDeck','Down · '+number(p.deck+1),'lift','','action'):'')
   }else if(!p.out){
     controls+=btn('deck',p.map?'Hide map':'Map','deck','D◀')+(ashore(p.deck)?btn('transit','Transit','lift'):sys)+btn('brisk',p.brisk?'Walk':'Jog','walk')
   }
   $('#bar').innerHTML=controls;$('#bar').hidden=!!p.lift||!!p.stand
   document.body.classList.toggle('aiming',!!p.aim&&p.out)
   $('#flight').innerHTML=p.aim&&p.out?btn('trial-force',strikes[p.force][0]+' hit','torpedo','','active')+btn('trial','End trial','drill'):
    p.walk||atHelm||s.combat?'':
    p.docked?btn('service','Service','systems')+btn('dock','Undock','dock'):
    p.landed?btn('ground','Explore','walk'):
    ['land','orbit'].includes(p.auto?.name)?btn(p.auto.name==='land'?'land':'climb','Take over','nav','','active')+btn('skip','Finish','jump','A'):
    p.airborne?btn('gear',p.air.gearDown?'Gear up':'Gear down','land','X',p.air.gearDown?'active':'')+(p.air.hover?btn('yawl','Left','turnL','LT')+btn('yawr','Right','turnR','RT'):btn('heatshield',p.air.shieldUp?'Stow shield':'Heat shield','shield','D▲',p.air.shieldUp?'active':''))+(p.air.sub>=1?'':btn('hover',p.air.hover?'Fly on':'Hover','hover','D▼',p.air.hover?'active':''))+(p.air.sub>.25?'':btn('land','Autoland','nav')):
    btn('nav','Flight','nav','A')+btn('cruise',(stars[p.sector].giant?'Skim ':'Fly to ')+p.planet,'land')+btn('chart','Chart','nav')
   $('#throttle').hidden=p.walk||p.docked
   $('#voyage').hidden=!p.trip&&!p.lift?.car
   $('#voyage').innerHTML=p.lift?.car?btn('skip','Arrive now','lift','A','action'):p.trip?btn('view',p.out?'Bridge':'Exterior','view','View')+(canFly||p.trip.sail&&p.sail?.way==='in'&&p.sail.stage<3?btn('manual',p.sail?.manual?'Autodock':'Take control','nav','X',p.sail?.manual?'active':''):'')+(p.trip.sail&&p.trip.type==='dock'&&(!p.sail||p.sail.stage<1)?btn('breakoff','Break off','drill'):'')+btn('skip','Finish','jump','A'):''
   $('#compass').hidden=p.walk||p.landed||s.combat||atHelm
   $('#hostile').hidden=!s.duel
   document.body.classList.toggle('battle',s.combat);document.body.classList.toggle('perishing',!!s.perish&&!s.failed)
   $('#stick').hidden=(p.landed||p.docked)&&!p.walk||p.walk&&p.out||!!p.lift||!!p.stand
   document.body.classList.toggle('aboard',p.walk&&!p.out&&!p.ground)
 }
 const us=$('#use')
 let label=p.route?'Stop walking':p.seat?'Stand up':p.near?.name
 const act=p.near?.action||''
 if(act==='bay')label=p.openBay?'Seal hangar':'Open bay doors'
 if(act==='survey'&&p.report)label='Scanning · '+Math.round(Math.min(100,(s.t-p.survey)*20))+'%'
 if(act==='tactical')label=p.landed||p.docked?'Damage control':s.running?'End drill':'Tactical drills'
 if(act==='boost')label=s.boost?'Balance shields':'Boost shields'
 if(act==='arm')label=s.auto?'Safe weapons':'Enable auto fire'
 if(act.startsWith('fault-')){
   const k=act.slice(6)
   const local=s.estimate(k,true)
   label=s.repair===k?'Repairing · '+Math.round(s.hp[k])+'%':local.points<.01?'Inspect '+systems[k]:s.isolated[k]?local.blocked||'Fit 1 spare → '+Math.round(local.to)+'%':k==='hull'?(s.leak?'Seal breach':'Isolate panel'):k==='air'?'Bypass air pump':'Isolate '+systems[k]
 }
 if(act==='hull'){const w=p.near.wound;label=s.weld?.w===w?'Welding · '+Math.round(100-100*s.weld.left/weldTime)+'%':w.sealed==='bulkhead'?(s.parts?'Weld hull plate · 1 spare':'No spares'):'Drop bulkhead shutter'}
 if(p.near?.action==='port')label=p.docked?'Board '+s.port:p.landed?'Sealed':'Dock at '+s.port
 if(act==='reactor'&&s.hp.drive<limit.drive)label='Engine diagnostics'
 if(act==='oxygen')label='Air controls'
 if(p.near?.action==='reactor'&&s.hp.drive>=limit.drive)label=s.boost?'Balance power':'Boost shields'
 if(p.near?.action==='lights')label=p.dim?'Day lighting':'Night lighting'
 if(act==='shade')label=s.shade?'Open shutters':'Close shutters'
 if(act==='cool')label=s.cooling?'Normal cooling':'Boost coolant'
 if(act==='flush')label='Purge heat · '+s.flushes
 if(act==='reserve')label=s.reserve?'Release reserve air':'Reserve empty'
 if(act==='drink')label=s.t-p.coffee<2.4?'Brewing…':'Brew coffee · '+s.coffee
 if(act==='oxygen')label=s.farm?'Scrubbing · '+Math.ceil(s.farm)+' s':'Run scrubbers · '+s.filters
 if(act==='reactor'&&s.hp.drive<limit.drive)label=s.isolated.drive?'Fit injector · 1 spare':'Isolate drive'
 if(p.route)label='Stop walking'
 us.hidden=!!p.stand||!label||p.out||!!p.lift||!!p.menu
 if(!us.hidden)text('#use',(p.pad?'X  ·  ':'')+label)
 const phase=phaseOf(p),info=phase&&!p.trip?[p.planet.toUpperCase(),altitude(p.air.h),'']:flightInfo(p,s),meter=$('#instruments'),deck=!!phase&&!p.trip&&!p.walk&&(phase!=='down'||!!p.touchdown&&s.t-p.touchdown.t<11)
 meter.hidden=!info.length||!!phase&&!p.trip&&!deck;meter.classList.toggle('deck',deck);$('#deckpanel').hidden=!deck
 if(info.length){
   text('#instruments small',info[0]);text('#instruments b',info[1]);text('#instruments span',info[2])
   meter.querySelector('progress').value=p.trip?.fraction??(p.air.sub>=1?p.air.depth/crushDepth:p.air.h/top)
   const heat=$('#heat')
   heat.hidden=!(p.airborne&&(p.air.heat>.12||p.air.shield>.02))
   text('#heat b',p.air.shield>.02?'SHIELD '+Math.round(p.air.guard)+'%':'')
   heat.style.setProperty('--v',Math.min(100,p.air.heat*70)+'%');heat.classList.toggle('over',p.air.heat>1)
 }


 const tube=$('#torpedo')
 if(tube){
   text('#torpedo span','Torpedo '+s.tubeStatus)
   tube.classList.toggle('loading',!!s.reload||!s.tubes||s.hp.guns<20)
   tube.style.setProperty('--ready',100*(1-Math.min(1,s.reload/5.4))+'%')
 }
 $('#compass').hidden=!leg.hidden||p.walk||protectedSpace||s.running||atHelm||s.critical||!!s.repair
 if(prevSound!==p.sound){prevSound=p.sound;$('#sound').setAttribute('aria-pressed',p.sound);$('#sound').innerHTML=icon(p.sound?'audio':'muted')}
 text('#where',(p.walk&&!p.out&&!p.ground?(ashore(p.deck)?'Concord':'DECK '+number(p.deck)):(p.docked?s.port:p.landed||p.airborne?p.planet:p.sector)).toUpperCase()+'  /  '+place.toUpperCase())
 const setting=Math.round(p.motion.target)
 if(lastSetting!==setting){
   lastSetting=setting;$('#gate').setAttribute('aria-valuenow',setting)
   $('#gate').style.setProperty('--setting',setting+'%')
 }
 const lifting=p.landed&&!p.walk||p.airborne&&p.air.hover,climb=p.landed?0:p.air.vh*6
 $('#throttle').classList.toggle('lifting',!!lifting);text('#leverName',lifting?'LIFT':'THRUST')
 if(lifting)$('#gate').style.setProperty('--lever',50+50*(p.lever||(p.auto?0:p.stepped||0))+'%')
 text('#power',lifting?(climb>.05?'+':climb<-.05?'−':'')+Math.abs(climb).toFixed(1):Math.round(s.speedNow)+'%')
 $('#power').classList.toggle('reduced',s.speed-s.speedNow>=1)
 $('#gate').style.setProperty('--actual',Math.min(100,s.speedNow).toFixed(1)+'%')
 const hyper=$('#hyper'),ready=!p.trip&&!p.airborne&&!s.running
 hyper.style.setProperty('--charge',(p.nav.spool*100).toFixed(1)+'%');hyper.classList.toggle('live',p.nav.charging);hyper.disabled=!ready
 text('#hyper b',p.nav.charging?'HOLD FOR JUMP':'HYPER');text('#hyper small',p.nav.charging?((1-p.nav.spool)*(s.battle?battleSpool:2.4)).toFixed(1)+' s':p.dest.toUpperCase())
 $('#burn').classList.toggle('live',!!p.burn);$('#burn').disabled=s.heat>=85
 if(lastHeading!==s.heading){
   lastHeading=s.heading
   text('#course',String(lastHeading).padStart(3,'0')+'°')
   ticks.forEach((e,i)=>{e.textContent=String((Math.floor(lastHeading/10)*10+10*(i-4)+360)%360).padStart(3,'0')})
   tape.style.transform='translateX('+(-lastHeading%10*4.5)+'px)'
 }
 if(s.duel){
   text('#range',Math.round(s.distance)+' m')
   $('#eShield').style.setProperty('--v',s.enemyShield+'%')
   $('#eHull').style.setProperty('--v',s.enemy+'%')
   text('#ammo',(s.locked?'LOCK  ':'MANUAL  ')+' /  MSL × '+s.missiles)
 }
 ;[s.shield,s.hp.hull,s.o2].forEach((v,j)=>{
   const m=meters[j],value=Math.round(v)+'%'
   if(m.querySelector('strong').textContent!==value){
     m.querySelector('strong').textContent=value;m.querySelector('i').style.width=value;m.classList.toggle('low',v<40)
   }
 })
 let contact=''
 if(s.duel&&s.incoming)contact=(s.evade>=1?'EVADED':s.enemyGun.toUpperCase()+'  /  '+systems[s.incoming])+'  '+s.eta.toFixed(1)+' s'
 else if(s.duel)contact=s.enemy>0?'KESTREL  /  '+Math.ceil(s.enemy)+'%':'CONTACT LOST'
 else if(s.incoming)contact=systems[s.incoming]+' · Impact in '+s.eta.toFixed(1)+' s'

 else if(s.battle)contact=s.battle.boarders?'Boarders aboard':s.battle.current?.mode==='siege'?'Siege lance charging':s.frame.venting.length?'Hull breach · '+Math.round(s.pressure)+'% pressure':''
 else if(s.combat)contact='Raider '+s.wave+'/3 · '+s.enemy+'%'+(s.locked?' · Locked':'')
 else if(s.breach)contact='Hull breach · '+Math.round(s.pressure)+'% pressure'
 else if(p.airborne&&!p.trip&&advice(p.air)[1])contact=advice(p.air)[0]
 else if(s.thermal>=85)contact='Overheating · Reduce thrust'
 else if(s.critical)contact=Object.values(s.hazards)[0]||(s.hp.air<50?'Life support failing':s.hp.hull<40?'Hull critical':'Low oxygen')
 else if(s.repair)contact='Repairing '+systems[s.repair]+' · '+Math.floor(s.hp[s.repair])+'%'
 text('#contact',contact);$('#contact').classList.toggle('alert',!!s.incoming||s.critical||p.airborne&&!p.trip&&advice(p.air)[1])
 let msg=s.duel&&s.incoming&&s.enemyGun!=='Lance'&&s.evade<1?'Shift thrust by '+s.evadeBy+' to evade':p.trip?p.trip.label:p.lift?p.lift.tube?(p.lift.beam?'Transfer · ':'Transit · ')+p.lift.goal:'Lift · '+decks[p.lift.to]:s.t<s.until?s.message:
 atLift?'Touch a deck on the wall display':p.walk?(p.out?'Inside to resume walking':''):
 s.battle?'Hold Fire · Turn a strong shield to the attack':s.combat?'Hold Fire · Tap Torpedo  ·  '+Math.round(s.distance)+' m':s.hp.air<50?'Systems · Repair life support':
 s.auto||s.boost?[s.auto?'Auto fire':'',s.boost?'Shield boost':''].filter(Boolean).join('  /  '):''
 if(!msg&&p.pad&&!p.unlocked&&p.sound)msg='Tap the screen once to enable audio'
 if(p.ground&&!p.out)msg=s.t<s.until?s.message:'Surface  /  '+p.planet
 if(p.docked&&!p.walk&&!p.trip&&s.t>=s.until)msg='Berth 07  /  Airlock open'
 if(p.airborne&&!p.trip&&s.t>=s.until)msg=p.auto?'Autopilot · '+p.auto.label:advice(p.air)[0]||(p.pad?'Left stick to fly · LB / RB thrust · RT brakes':'Push to dive, pull to climb · Slow down low to hover')
 if(p.landed&&!p.walk&&!p.trip&&s.t>=s.until)msg='Raise the lever to lift off'
 if(p.route&&!p.lift)msg=(p.route.lift?.tube?'Transit to '+(p.route.lift.to?levels[p.route.lift.to]:'Meridian'):p.route.lift?'Lift to '+decks[p.route.lift.to]:p.route.dest.name||'Walking')+'  ·  '+distance(p)+' m'
 text('#event',!leg.hidden&&s.t>=s.until&&!p.airborne?'':msg)
 if(p.menu==='systems')drawConsole(s,p)
 else if(p.menu==='compartments')drawWards(s,p)
 else drawSheet(s)
 battleView(s,p)
}
export function drawMenu(s,p,keep=false){
 const menu=p.menu
 $('#overlay').hidden=!menu
 $('article').classList.toggle('ops',menu==='systems')
 $('#hud').inert=!!menu
 if(!menu)return
 const row=(id,name,value='',styles='')=>'<button data-act="'+id+'" class="'+styles+'">'+name+(value?'<span>'+value+'</span>':'')+'</button>'
 const col=(...elements)=>'<div class="sub">'+elements.join('')+'</div>'
 const state=v=>v?'On':'Off'
 const h=t=>'<h3>'+t+'</h3>'
 const para=t=>'<p>'+t+'</p>'
 const severity=()=>row('severity','Damage level',s.level,s.level==='Catastrophic'?'danger':'')

 const photo=i=>'<span class="portrait" aria-hidden="true" style="background-position:'+((i%4)/3*100)+'% '+(i<4?0:100)+'%"></span>'
 const station=(j)=>row('room-'+j,places[j],number(entries[j][3]))
 let title='',html='',hint=p.pad?'D-pad to move · A to select · B to return':'Select a control or close to resume'
 switch(menu){
 case 'missions':
   title='Relief routes'
   html=dispatch(p,s,row,para)
   hint=p.missions.persistent?'Transfer checkpoints saved on this browser':'Checkpoints available for this session only'
   break
 case 'drill':
   title='Combat'
   html=s.battle?para('The battle is paused.')+row('close','Return to the fight','','primary')+row('battle-end','End the battle','Damage and losses stay','danger'):h('Under attack')+para('Several ships that manoeuvre, charge heavy weapons and send boarders. Hold, drive them off, or escape: outrun them, or open the range and jump.')+
   Object.entries(scenarios).map(([k,v])=>row('battle-'+k,v.name,v.detail,'danger')).join('')+h('Damage level')+para(severities[s.level].note+'. Applies to every hit from here on.')+severity()+h('Drills')+
   (p.walk?para('Return to the bridge chair for the Kestrel duel.'):row('attack-duel','Engage Kestrel','1 vs 1','danger')+
   para('Hold Fire for beams and guided missiles. Launch a heavy torpedo after the shield drops for maximum damage. Change thrust by 40 points to evade a missile or 50 to evade a torpedo.'))+
   row('attack-ambush','Run ambush drill','3 raiders','primary')+h('Simulate a system hit')+
   Object.keys(systems).map(k=>row('attack-'+k,systems[k],{air:'Oxygen loss',guns:'Firing delay',drive:'Thrust loss',field:'Lower capacity',hull:'Hull breach'}[k])).join('')+
   h('Structural damage')+row('trial','Damage trial',s.frame.wounds.length?s.frame.wounds.length+' wounds':'Choose where to hit','danger')
   break
 case 'trial':{
   const f=s.frame,state=k=>f.shed[k]?'Torn away':f.wounds.some(w=>w.section===k&&w.deep&&!w.sealed)?'Venting · '+Math.round(f.hp[k])+'%':f.wounds.some(w=>w.section===k&&w.sealed==='field')?'Field holding · '+Math.round(f.hp[k])+'%':Math.round(f.hp[k])+'%'
   title='Damage trial'
   html=sheet+para(p.live?'Interlocks are off. Every strike is real: compartments vent, people aboard can be lost and an engine can be torn away.':'Strike your own hull to test how the ship and crew cope. Shields are bypassed and the results are real until you refit.')+
   row('trial-arm',p.live?'Interlocks released':'Release interlocks',p.live?'Tap to make safe':'Required',p.live?'danger':'primary')+
   (p.live?row('trial-force','Strength',strikes[p.force][0],strikes[p.force][2]?'danger':'')+(strikes[p.force][2]?para('Tears a crater through several decks and sets off explosions that run through the ship. Expect heavy losses.'):'')+row('trial-aim','Aim by hand','Tap the hull from outside','primary')+h('Stage a disaster')+para('Plays out around you, on foot. The people and systems it hurts are real ones.')+Object.entries(sequences).filter(([,v])=>!v.hidden).map(([k,v])=>row('trial-stage-'+k,v.name,v.note)).join('')+h('Strike a section')+
     Object.entries(sections).map(([k,v])=>row('trial-hit-'+k,v.name,state(k),f.shed[k]?'spent':'')).join(''):'')+
   (f.wounds.length||Object.keys(f.shed).length?h('Afterwards')+(f.missing?para(f.missing+(f.missing===1?' person has':' people have')+' been lost.'+(f.away?' '+f.away+' are in lifeboats.':'')):'')+row('trial-refit','Refit the ship','Hull, systems and crew restored'):'')
   break
 }
 case 'compartments':
   title='Compartments';html=wardsView(s,p,{row,para,h})+row('close','Return to duty','','primary');hint='¼ speed · Orders take effect at once'
   break
 case 'log':title='Ship’s log';html=logView(s,{para})+row('close','Close','','primary');break
 case 'notices':title='Notices';html=noticesView(s,{h})+row('close','Close','','primary');break
 case 'structure':
   title='Structural plan'
   html=sheet+(s.frame.missing?para(s.frame.missing+(s.frame.missing===1?' person has':' people have')+' been lost.'+(s.frame.away?' '+s.frame.away+' are in lifeboats.':'')):'')+
   row('goto','Go to damage',p.walk&&!p.out?'On foot':'Outside camera')+
   col(row('compartments','Compartments','Air, power, bulkheads'),row('systems','Damage control','Repair systems'))+col(severity(),row('trial','Damage trial','Strike the hull'))+row('close','Return to duty','','primary')
   break
 case 'debrief':
   [title,html]=debrief(s,{row,para,h})
   break
 case 'systems':
   title='Systems control'
   html=consoleView(s,p,row,col)
   hint='¼ speed in Systems · Close for full speed · D-pad and A to operate'
   break
 case 'service':
   title=s.port+' depot'
   html=para(s.berth+' supply packs remaining this voyage. One pack adds up to 4 spares, 1 air cylinder, 60 shield energy, 12 missiles and 2 torpedoes.')+
    para('The yard repairs each section by up to 18 points, limited to 97%. Supplies are capped at ship capacity.')+
    (s.berth?row('replenish','Install supply pack','Use 1 pack','primary'):'')+row('systems','Review inventory')+row('close','Cancel')
   break
 case 'restart':
   title='Start a new voyage?'
   html=para('This ends the current flight and clears all damage, inventory and combat progress.')+
     row('close','Keep current voyage')+row('reset','New voyage','Start over','danger')
   break
 case 'report':
   title='Damage control'
   html=para('Choose a fault to reach the service panel. Isolate the fault, then fit a spare. Flashing dots mark damaged panels on the map.')+
     Object.keys(systems).filter(k=>s.hp[k]<100).sort((a,b)=>s.hp[a]-s.hp[b]).map(k=>row('inspect-'+k,systems[k]+' · '+Math.ceil(s.hp[k])+'%',number(sites[k][6])+'  /  '+places[sites[k][0]],'primary')).join('')+
     row('systems','Back to systems')
   hint=p.instant?'Instant travel enabled':'A walking route includes any lift ride'
   break
 case 'crew':
   title='Duty officers'
   html='<div class="roster">'+roster.map(([name,role],i)=>row('crew-'+i,photo(i)+'<div>'+name+'<em>'+role+'</em>')).join('')+'</div>'+row('close','Return')
   hint='Select an officer for a status report'
   break
 case 'officer':{
   const [name,rank,dept,key,id]=roster[p.officer]
   const lines=[
    'Engines at '+Math.floor(s.hp.drive)+'%. '+(s.thermal>50?'Drive temperature is high. Reduce thrust.':'We can sustain '+Math.round(s.speedNow)+'% thrust on the current setting.'),
    p.docked?'The collar is locked. You can cross to '+s.port+' through the Deck 01 airlock.':stars[p.sector].hazard?stars[p.sector].note:p.landed?'We are clear to launch from Pad 07.':'We can dock at Haven or descend to '+p.planet+'. I can guide the approach.',
    'Oxygen at '+Math.round(s.o2)+'%. '+(s.isolated.air?'We have isolated the pump. Fit a spare to bring it back online.':s.hp.air<50?'The pump has failed. We need a bypass in Hydroponics.':'The scanners in Medical are ready.'),
    s.combat?'We have a raider at '+Math.round(s.distance)+' metres. '+(s.locked?'Weapons locked.':'Use target lock before firing.'):'Weapon integrity is '+Math.floor(s.hp.guns)+'%. '+(s.auto?'The turrets are tracking automatically.':'The turrets are under manual control.'),
    'We have '+p.planet+' on the survey table. Run a scan on Deck 04 to check the landing site.',
    'The shield grid can hold '+Math.round(s.hp.field)+'%. '+(s.boost?'Extra power is cutting into our firing rate.':'I can divert weapons power into the shields.'),
    p.openBay?'Both shuttles are hovering under the pressure field.':'Both shuttles are secure. You can raise them from the launch console on Deck 05.',
    s.leak?'The hull is venting. Seal the breach on the aft wall of the bridge.':'Cabin pressure is at '+Math.round(s.pressure)+'%. '+(s.criticalFault?'We have a fault in '+systems[s.criticalFault]+'.':'All sections report clear.')
   ]
   title=name
   html='<div class="officer">'+photo(p.officer)+'<div>'+h(rank)+para(lines[p.officer])+'</div></div>'+
    (s.hp[key]<100?row('diagnose-'+key,'Review repair',dept,'primary'):'')+
    (key==='nav'?row('nav','Flight control',p.planet,'primary'):key==='guns'?row('auto','Auto fire',state(s.auto)):key==='field'?row('boost','Boost shields',state(s.boost)):'')+
    row('room-'+id,'Walk to '+places[id],'Deck '+number(entries[id][3]))+
    col(row('crew','Officers'),row('close','Dismiss'))
   hint='Meridian   /   '+dept
   break
 }
 case 'failed':
   title=s.failed;html=para(s.pod?'Your emergency pod can seal the ship and restore minimum life support once.':'Emergency pod expended. This voyage has ended.')+
     (s.pod?row('rescue','Stabilize ship','Use last pod','primary'):'')+row('reset','New voyage','Start over','danger')
   break
 case 'chart':{
   title='Star chart'
   const v=chartView(s,p,{row,col,para});html=v.html;hint=v.hint;break
 }
 case 'transit':{
   title='Concord transit'
   html=para(ashore(p.deck)?'You are at '+levels[p.deck]+'. Cars leave from the platform.':'Cars leave from the arrivals hall, through the airlock on deck 01.')+
     districts.map((d,i)=>row('stop-'+(ASHORE+i),d.name,p.deck===ASHORE+i?'You are here':d.note,p.deck===ASHORE+i?'spent':'primary')).join('')+
     (ashore(p.deck)?row('stop-0','Meridian','Berth 07 · Arrivals hall'):'')+row('carry','Travel by',p.transfer)
   break
 }
 case 'descent':
   title='Approach '+p.planet
   html=para('You can fly there yourself: aim at the planet and add thrust. Guidance can also take the ship to Pad 07.')+
      row('descend','Guided landing','Orbit to pad','primary')+
      row('cruise','Fly in atmosphere','Take the controls')
   hint='In flight · Left stick steers and controls altitude'
   break
 case 'nav':
   title='Flight control'
   html=p.docked?row('boardStation','Visit '+s.port,'Boarding bridge','primary')+(s.port==='Concord'?row('transit','Transit to the city','Six districts'):'')+row('dock','Undock','Return to orbit')+row('service','Repair and resupply',s.berth+' packs'):
     p.airborne?row('land','Autoland at Pad 07','Guided','primary')+row('climb','Return to orbit',p.sector):
     p.landed?row('land','Launch',p.sector,'primary')+row('ground','Explore surface',p.planet):
     (stars[p.sector].giant?row('cruise','Skim '+p.planet,'Refill cells','primary'):row('cruise','Fly into '+p.planet+' atmosphere','Pilot control','primary')+row('land','Land on '+p.planet,'Approach'))+(stars[p.sector].port?row('dock','Dock at Haven','Berth 07'):'')+row('chart','Star chart','Seven systems')+row('jump','Hyperspace jump',p.dest)+
     row('drill',s.running?'End drill':'Attack drill')
   html+=row('systems','Ship systems')+row('compartments','Compartments','Decks, crew and residents')
   break
 case 'credits':
   title='Asset credits'
   html='<div class="credits">'+h('Environment')+para('Deep Star Maps 2020 and CGI Moon Kit by Ernie Wright, NASA Scientific Visualization Studio. Stellar data include Gaia DR2 (ESA) and lunar data from LRO, NASA / GSFC / ASU. Star map adapted to JPEG.')+
     para('Earth Day Map and Earth Clouds by Solar System Scope. Used under CC BY 4.0 with custom lighting, colors and cloud motion. '+
      '<a target="_blank" rel="noopener" href="https://www.solarsystemscope.com/textures/">Source maps</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">License</a>')+
     h('Crew')+para('Microsoft Rocketbox Avatar Library · MIT, © 2020 Microsoft. Avatars and motion capture, adapted with ship’s uniforms.')+
     h('Materials and equipment')+para('Poly Haven · CC0. Industrial pipes, microscope, medical box, utility box, cart, tool chest and plant. Furniture by Kirill Sannikov, Ulan Cabanilla, James Ray Cock and others. Leather, linen, wool and terrazzo by Rob Tuytel, colormass, Rico Cilliers and Amal Kumar. Metal and plastic from ambientCG · CC0.')+
     h('Audio')+para('Spacecraft Engine Loop 01 by Tim_Verberne and SCI_FI_DOOR by alexo400, Freesound · CC0. Footsteps from Impact Sounds and RPG Audio by Kenney · CC0. Edited for interactive playback.')+
     h('Type and renderer')+para('Michroma and Inter Tight · SIL Open Font License. Three.js and GLTFLoader · MIT.')+'<a href="credits.txt" target="_blank" rel="noopener">Sources and acknowledgments</a></div>'+row('pause','Back to settings','','primary')
   break
 case 'help':
   title='Controls'
   html=para('Drag to look or orbit. Use the left stick or W A S D to steer and walk. Slide the throttle or tap a notch. Hold Burn or Shift for a short surge. Idle cuts thrust. Hold Fire for beams and guided missiles. Tap Torpedo to launch a heavy round. Four rounds per voyage. Dock at Haven to rearm. With no target you can test fire into space.')+
   para('Walk from the chair to the doors behind you. Follow the corridor to the lift and touch its display. Deck 02 has quarters, lounge, medical and hydroponics. Deck 03 has cooling, heat purge and drive repair.')+
   para('Gold squares on the map are stations. Approach one and use its action. Return to the bridge chair to pilot. A hot drive loses thrust above 85 °C. Boosted cooling slows shield recharge.')+
   para('Xbox · Left stick steers, right stick looks. View changes camera. B stands, A interacts or cycles decks in the lift. LB / RB change thrust. X locks, RT fires, click the left stick for torpedoes. Y opens systems.')+
   para('D-pad · Left toggles the map, right opens combat, up boosts shields and down toggles auto fire. Menu opens flight control and settings.')+
   para('Keyboard · N missions, V camera, B walk, E interact, 1–9 inside lift, Q / R throttle, X lock, Space fire, Z torpedo, Y systems, T drill, M map, H flight, O dock, C cruise, J jump, G land or launch. Escape pauses.')+
   para('Entry · Follow the planet marker, line it up and thrust to fly into the air. A shallow glide keeps the hull cool. The heat shield carries the worst of it but wears down. Pull up with thrust on to climb back to space.')+
   para('Landing · Fly low and slow. Gear comes down by itself, or press G. Cut thrust to settle anywhere level. Add thrust to lift off. Too slow up high and the ship falls: nose down and add thrust.')+
   para('Water · Level off low over the sea below 34% thrust and ease down. Push to dive, pull to surface. The hull is safe to about 770 m.')+
   para('Star chart · Seven systems. Pick one, and the drive is set for the next jump toward it. Some need two. Concord keeps the harbour at Vesper. Haven has relays at Lyra and Halcyon. Skim Goliath to refill the shield cells.')+
   para('Concord · Line up the harbour city and thrust. Past the outer mark you can fly her in by hand or press Autodock. Stay in the lane through the gate and slow down.')+
   para('Hyperspace · Push the lever past 100% into the Hyper gate, press J or tap Hyper. The drive spools for 2.4 s. Do it again to stand down.')+
   para('Pitch · Push forward to dive and pull back to climb. Change it under Flight pitch in settings.')+
   para('Damage · Select a section in Systems. Repair uses a spare. Walk to the panel, isolate the fault, then fit a spare for a stronger repair. Flashing dots on the map mark damage. Go to damage, or 0, flies the outside camera to it, or walks you there on foot. Press again for the next place. Follow damage in settings does this by itself.')+
   para('Fourteen decks. 01–06 hold the bridge, lounge, engineering, science, shuttles and tactical. 07 is operations, 08 the promenade, 09 the arboretum, 10 cabins, 11 medical and research, 12 recreation, 13 cargo, 14 the reactor.')+
   para('Compartments · Darken, seal, evacuate or vent any deck, or jettison a section. Orders that can kill ask twice. Power you save goes to shields and engines. Find it in the pause menu, in Systems or on deck 07.')+
   para(' Tap the floor to walk or steer with the stick. Walk through the Deck 01 airlock to board Haven.')+row('pause','Back to settings','','primary')
   break
 default:
   title='Command paused · v6'
   html=row('close','Resume','','primary')+(!p.trip&&!p.lift&&!p.walk?row('nav','Flight control',p.landed?'Launch':p.docked?'Undock':'Fly, land or dock'):'')+row('missions','Relief routes','Missions')+row('chart','Star chart',p.sector)+row('compartments','Compartments','Decks, crew and residents')+row('log','Ship’s log',s.log[0]?.text||'')+row('crew','Duty officers','8')+
   row('help','Controls','Xbox · Touch · Keys')+row('graphics','Graphics',p.graphics)+severity()+row('calm','Motion effects',p.calm?'Gentle · Less shake, no slow motion':'Full')+row('follow','Follow damage',p.follow?'On · Camera goes to new damage':'Off')+row('harbour','Home port',p.harbour==='Haven'?'Haven · Relay station':'Concord · Harbour city')+row('livery','Ship finish',p.livery+(p.livery==='Pearl'?' · Bright':' · Dark'))+row('sensitivity','Look sensitivity',p.sens.toFixed(2))+row('zone','Stick dead zone',p.dz.toFixed(2))+row('invert','Flight pitch',p.invert?'Inverted · Push to dive':'Standard · Push to climb')+
   col(row('audio','Sound',state(p.sound)),row('volume','Volume',Math.round(p.volume*100)+'%'))+row('credits','Asset credits')+col(row('ambience','Ambience',state(p.ambience)),row('alarms','Alarms',state(p.alarms)))+row('alarm','Alarm sound',p.alarm+' · Tap to change and hear it')+row('restart','New voyage','Start over')
 }
 html=html.replaceAll('Haven',(menu==='missions'?s.home:s.port)||'Haven');title=title.replace('Haven',s.port||'Haven')
 text('#caption',title);text('#category','MERIDIAN  /  '+(['systems','trial','structure','compartments'].includes(menu)?'DAMAGE CONTROL':menu==='debrief'?'AFTER ACTION':'COMMAND'))
 text('#hint',hint)
 $('article').classList.toggle('wide',['systems','trial','structure','debrief','compartments'].includes(menu))
 $('#close').hidden=menu==='failed'
 $('#content').innerHTML=html
 if(menu==='systems')drawConsole(s,p);else if(menu==='compartments')drawWards(s,p);else drawSheet(s)
 buttons=Array.from(document.querySelectorAll('#content button'))
 if(!keep){p.choice=0;$('article').scrollTop=0}
 highlight(p)
}
export function highlight(p){
 buttons.forEach((el,i)=>el.classList.toggle('selected',p.choice===i&&p.pad))
 if(p.pad)buttons[p.choice]?.scrollIntoView({block:'nearest'})
}
export function moveChoice(p,dir){
 if(buttons.length)p.choice=(p.choice+dir+buttons.length)%buttons.length
 highlight(p)
}
export function choice(p){return buttons[p.choice]?.dataset.act}
