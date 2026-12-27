import {sections,strikes,severities} from './structure.js'
import {sequences} from './sequences.js'
import {scenarios} from './battle.js'
import {wardsView,drawWards,logView,noticesView} from './wards.js'
import {drawSheet,sheet,debrief} from './tactics.js'
import {dispatch} from './missions.js'
import {roster} from './crew.js'
import {stars} from './stars.js'
import {chartView} from './chart.js'
import {systems,places,number,decks,levels,entries,sites} from './ship.js'
import {ashore,ASHORE} from './floors.js'
import {districts} from './districts.js'
import {consoleView,drawConsole} from './engineering.js'
import {manual,topics,gestures} from './manual.js'
import {boardView,drawReport} from './board.js'
import {steps} from './fullscreen.js'
import {layouts} from './fold.js'
import {build} from './build.js'
const $=s=>document.querySelector(s)
const text=(id,value)=>{const e=$(id);if(e&&e.textContent!==value)e.textContent=value}
let buttons=[]
// Menus whose numbers move while they are open.
export function refreshMenu(s,p){
 if(p.menu==='systems')drawConsole(s,p)
 else if(p.menu==='compartments')drawWards(s,p)
 else if(p.menu==='tally')drawReport(p.below())
 else if(p.menu)drawSheet(s)
}
export function drawMenu(s,p,keep=false){
 const menu=p.menu
 $('#overlay').hidden=!menu||menu==='orders'
 $('article').classList.toggle('ops',menu==='systems');$('article').dataset.menu=menu
 $('#hud').inert=!!menu
 if(!menu||menu==='orders')return
 const row=(id,name,value='',styles='')=>'<button data-act="'+id+'" class="'+styles+'">'+name+(value?'<span>'+value+'</span>':'')+'</button>'
 const col=(...elements)=>'<div class="sub">'+elements.join('')+'</div>'
 const state=v=>v?'On':'Off'
 const h=t=>'<h3>'+t+'</h3>'
 const para=t=>'<p>'+t+'</p>'
 const severity=()=>row('severity','Damage level',s.level,s.level==='Catastrophic'?'danger':'')

 const photo=i=>'<span class="portrait" aria-hidden="true" style="background-position:'+((i%4)/3*100)+'% '+(i<4?0:100)+'%"></span>'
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
 case 'tally':
   [title,html,hint]=boardView(p.below(),p,{row,para,h})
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
 case 'places':
   title='Go to a deck'
   html=para(p.walk?'You walk there and take the lift.':'You leave the chair, walk there and take the lift.')+decks.map((name,d)=>row('room-first-'+d,number(d)+' · '+name,p.walk&&p.deck===d?'You are here':[...new Set(entries.flatMap((e,i)=>e&&e[3]===d&&places[i]&&i!==9?[places[i]]:[]))].slice(0,3).join(' · '),p.walk&&p.deck===d?'spent':'')).join('')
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
     h('Audio')+para('Spacecraft Engine Loop 01 by Tim_Verberne and SCI_FI_DOOR by alexo400, Freesound · CC0. Everything else is layered from recordings by Kenney, by authors on OpenGameArt and Freesound (collected in Game Sound Effects) and by Wyzowl (SFX Kit), all CC0, over sound made for this project.')+
     h('Type and renderer')+para('Michroma and Inter Tight · SIL Open Font License. Three.js and GLTFLoader · MIT.')+'<a href="credits.txt" target="_blank" rel="noopener">Sources and acknowledgments</a></div>'+row('pause','Back to settings','','primary')
   break
 case 'help':
   title='Controls'
   html=(p.fingers?h('By touch')+'<dl class="gestures">'+gestures.map(([what,does])=>'<dt>'+what+'</dt><dd>'+does+'</dd>').join('')+'</dl>'+h('With a keyboard or a gamepad'):'')+'<div class="manual">'+manual.map(m=>'<section>'+h(m.name)+'<dl>'+m.rows.map(([key,what,pad=''])=>'<dt>'+key.split(/  | (?=[A-Z])/).map(k=>'<kbd>'+k+'</kbd>').join('')+'</dt><dd>'+what+'</dd><dd>'+pad+'</dd>').join('')+'</dl>'+(m.notes||[]).map(para).join('')+'</section>').join('')+'</div>'+
    para('Flight pitch is '+(p.invert?'inverted: push to dive, pull to climb.':'standard: push to climb, pull to dive.')+' Change it in settings.')+
    topics.map(([name,text])=>h(name)+para(text)).join('')+row('pause','Back to settings','','primary')
   break
 case 'fullscreen':
   title='Full screen'
   html='<div class="ways">'+(steps[p.way]||[]).map(([where,list,after])=>'<section>'+h(where)+'<ol>'+list.map(t=>'<li>'+t+'</li>').join('')+'</ol>'+(after?para(after):'')+'</section>').join('')+'</div>'+row('pause','Back to settings','','primary')
   break
 default:
   title='Command paused'
   html=row('close','Resume','','primary')+(!p.trip&&!p.lift&&!p.walk?row('nav','Flight control',p.landed?'Launch':p.docked?'Undock':'Fly, land or dock'):'')+row('missions','Relief routes','Missions')+row('drill','Combat',s.running?'Under way':'Attacks and drills')+row('chart','Star chart',p.sector)+row('compartments','Compartments','Decks, crew and residents')+row('log','Ship’s log',s.log[0]?.text||'')+row('crew','Duty officers','8')+
   (p.way?row('fullscreen','Full screen',{switch:p.whole?'On':'Off',whole:'On'}[p.way]||'How to, step by step'):'')+row('help','Controls','Xbox · Touch · Keys')+row('layout','Layout',{full:'Full view · The picture has the whole page',clam:'Clamshell · Picture above, helm below'+(p.halves?'':p.fingers?' · Hold the phone upright':' · Needs a high window'),fold:layouts.fold+' · Picture above, helm below'}[p.layout])+row('display','Display',{quiet:'Quiet · Instruments when they matter',clear:'Clear · Only the view',full:'Full · Every instrument'}[p.display])+row('graphics','Graphics',p.graphics)+row('weather','Weather',{Changing:'Changing · As it comes',Clear:'Clear',Unsettled:'Unsettled · Rain, snow or dust',Storm:'Storm · The worst each world has'}[p.weather])+row('hour','Time of day',{Day:'Day',Dusk:'Dusk · Low sun, lamps coming on',Night:'Night · City lights and stars'}[p.hour])+row('meter','Frame rate',p.meter?'Shown':'Hidden')+severity()+row('calm','Motion effects',p.calm?'Gentle · Less shake, no slow motion':'Full')+row('follow','Follow damage',p.follow?'On · Camera goes to new damage':'Off')+row('shots','Shot camera',{Torpedoes:'Torpedoes · Rides along and stays to watch','Every shot':'Every shot · Missiles and rail gun too',Off:'Off · Stays with the ship'}[p.chase.mode])+row('tallyboard','Damage board',p.board?'On · Comes up when something is hit':'Off')+row('harbour','Home port',p.harbour==='Haven'?'Haven · Relay station':'Concord · Harbour city')+row('livery','Ship finish',p.livery+(p.livery==='Pearl'?' · Bright':' · Dark'))+row('sensitivity','Look sensitivity',p.sens.toFixed(2))+row('zone','Stick dead zone',p.dz.toFixed(2))+row('guard','Collision guard',p.guard?'On · The crew climb over what is in the way':'Off · She goes where you point her')+row('steps','Landing',p.steps?'By steps · You say when':'Straight down')+row('invert','Flight pitch',p.invert?'Inverted · Push to dive':'Standard · Push to climb')+
   col(row('audio','Sound',state(p.sound)),row('volume','Volume',Math.round(p.volume*100)+'%'))+row('credits','Asset credits')+col(row('ambience','Ambience',state(p.ambience)),row('alarms','Alarms',state(p.alarms)))+row('alarm','Alarm sound',p.alarm+' · Tap to change and hear it')+row('restart','New voyage','Start over')
 }
 html=html.replaceAll('Haven',(menu==='missions'?s.home:s.port)||'Haven');title=title.replace('Haven',s.port||'Haven')
 text('#caption',title);text('#category',(menu==='pause'?'V6 · '+build:'MERIDIAN')+'  /  '+(['systems','trial','structure','compartments'].includes(menu)?'DAMAGE CONTROL':menu==='debrief'?'AFTER ACTION':menu==='tally'?'DAMAGE REPORT':'COMMAND'))
 text('#hint',hint)
 $('article').classList.toggle('wide',['systems','trial','structure','debrief','compartments','help','tally','fullscreen'].includes(menu))
 $('#close').hidden=menu==='failed'
 $('#content').innerHTML=html
 if(menu==='systems')drawConsole(s,p);else if(menu==='compartments')drawWards(s,p);else if(menu==='tally')drawReport(p.below(),true);else drawSheet(s)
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
