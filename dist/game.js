import {Missions} from './missions.js'
import {rescuePod} from './rescue.js'
import {installGlass,updateGlass} from './glass.js'
import {drawConsole} from './engineering.js'
import {filmicFX} from './cinema.js'
import {entryFX} from './entry.js'
import {lens} from './lens.js'
import {reflections} from './rigs.js'
import {probes} from './probe.js'
import {fixtures} from './fixtures.js'
import {volume,opening,facing} from './rooms.js'
import {damageArt} from './faults.js'
import {theatre} from './stage.js'
import {trouble,following,reachable,vantage,alarm} from './trouble.js'
import {plan,endpoint,route,approachAngle,platform} from './passage.js'
import {deckMap} from './deckmap.js'
import {skyState,orbitHeight,motionState,viewDynamics,flySpace,smooth5,ease,zoomed,zoomBy} from './motion.js'
import {startApproach,advance,atmosphericFX,meetAir,leaveAir,clearance} from './approach.js'
import {conn} from './conn.js'
import {flightDeck} from './flightdeck.js'
import {pad as landingPad,guide as bearings} from './glide.js'
import {fly,toggle,toll,settled,sea,orbital} from './aero.js'
import {ground,shoreline} from './world.js'
import {folding} from './hud.js'
import {wear,next} from './livery.js'
import {navState,closeRange,steerTo,spool,sight,kilometres} from './helm.js'
import {dockingState,portTrip,entryTrip,harbor,smooth} from './harbor.js'
import {cityView} from './berth.js'
import {cityState,closeCity,setSail,passage,breakOff,harbour,distance} from './harbourmaster.js'
import {stars,charted,nextHop,linked,planetOf,home as homeSystem,weather,weatherState} from './stars.js'
import {amenities} from './amenities.js'
import {T,PI,V} from './art.js'
import {Ship,clamp,room,entries,sites,systems,decks,levels,where,places,limit} from './ship.js'
import {universe,cruiser,weaponry,warpEffect,home} from './space.js'
import {landscape} from './surface.js'
import {heavens,curve,sunward,thickness,deck as cloudDeck} from './air.js'
import {interior} from './interior.js'
import {spotOn,strikes,severities} from './structure.js'
import {battleSpool} from './battle.js'
import {displays,floorAt} from './displays.js'
import {rise as terrace,FIRST,ASHORE,ashore} from './floors.js'
import {districts,axes} from './districts.js'
import {trip as transitTrip,harbourStop} from './transit.js'
import {carriage,eye as seatInCar} from './carriage.js'
import {berth as berthAt} from './concord.js'
import {duties} from './duties.js'
import {shipAudio,alarms} from './sound.js'
import {controls} from './controls.js'
import {hud,drawMenu,moveChoice,choice,highlight} from './ui.js'

const $=id=>document.getElementById(id)
const p={map:true,page:'flight',stand:null,officer:0,ambience:true,alarms:true,openBay:false,bay:-10,survey:-100,report:null,docked:false,airborne:false,air:skyState(),gaze:null,vx:0,vz:0,stride:0,bob:0,near:null,
  instant:false,brisk:false,dim:false,scan:-100,coffee:-100,filter:-100,seat:null,route:null,out:true,walk:false,ground:false,deck:0,levelY:0,rise:0,hold:false,x:0,z:26.45,look:0,tilt:0,
  orbit:Math.atan2(home.x,home.z),elev:Math.asin(home.y),sector:'Vesper',planet:'Caldera',landed:false,trip:null,lift:null,
  menu:'',pad:false,graphics:'Adaptive',volume:.60,unlocked:false,choice:0,invert:true,burn:false,nav:navState(),sens:1,dz:.16,sound:true}
p.motion=motionState(p);p.follow=true;p.dark=p.loft=p.trembling=0;p.pace=1;p.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;p.watch=null;p.watchMix=0;p.force=1;p.live=p.aim=false
let checkpoint
try{checkpoint=window.localStorage;p.follow=checkpoint.getItem('meridian.follow')!=='off';const m=checkpoint.getItem('meridian.motion');p.transfer=checkpoint.getItem('meridian.transfer')||'Transit car';if(m)p.calm=m==='gentle';p.alarm=checkpoint.getItem('meridian.alarm');p.harbour=checkpoint.getItem('meridian.harbour')}catch{}
if(p.harbour!=='Haven')p.harbour='Concord'
p.auto=p.touch=p.touchdown=p.called=null;p.lever=0;p.nav.city=cityState();p.sail=null;p.dest='Lyra';p.course=null;p.sky=weatherState();p.visited=new Set([homeSystem])
try{for(const k of JSON.parse(checkpoint?.getItem('meridian.charts')||'[]'))if(k in stars)p.visited.add(k)}catch{}
if(!(p.alarm in alarms))p.alarm='Deep horn'
p.missions=new Missions(checkpoint)
let savedLevel;try{savedLevel=checkpoint?.getItem('meridian.damage')}catch{}
const audio=shipAudio(p),{sound,unlock}=audio
const s=new Ship(sound);s.grade(savedLevel)
const helmsman=conn(p,s,{sound:(...a)=>sound(...a),store:checkpoint}),flightPanel=flightDeck($('deckpanel'))
// Where the pilot is being guided to: the mission's landing place if it has one, or the pad.
const landingSite=()=>{const l=p.missions.active&&p.missions.leg;return l&&l.goal==='land'&&l.sector===p.sector?l.site:landingPad}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.035,3400)
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.055
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xfff2d8,3.1),ambient=new T.HemisphereLight(0xe1efff,0x7a91b4,1.47),bounce=new T.DirectionalLight(0xd6e1da,1.36)
scene.add(sun,ambient,bounce,sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.027;sun.shadow.bias=-.00022
bounce.position.set(3,4,9)
const shine=new T.PointLight(0xff4830,0,24)
scene.add(shine)
const rigs=reflections(renderer),camera=lens(renderer),probe=probes(renderer,scene),ceiling=fixtures(scene)
scene.environment=rigs.space
if(document.fonts)await Promise.all(['22px Michroma','500 22px "Inter Tight"','600 22px "Inter Tight"'].map(f=>document.fonts.load(f))).catch(()=>{})
const space=universe(scene),ship=cruiser(scene),station=displays(),inside=interior(scene,station.screens),fx=weaponry(scene,ship.hull),warp=warpEffect(scene)
installGlass(station)
station.pilot.panel=$('deckpanel');station.pilot.guide=()=>{const g=landingSite();return {...bearings(p.air,g),name:g.name}}
const facilities=amenities(inside,station),haven=harbor(scene,ship.hull),city=cityView(scene),map=deckMap($('map'))
const rescue=rescuePod(scene,inside)
const scars=damageArt(inside),drama=theatre(inside,{say:(line,time)=>s.say(line,time),sound:audio.cue}),cinema=filmicFX(scene,ship,space),blaze=entryFX(scene,ship.hull)
let vapor
const fog=new T.FogExp2(0xf5d6c1,.0055)
let watching=null,shadowKey=null,shadowT=-1,quality=matchMedia('(pointer:coarse)').matches?.88:1,slow=0,fast=0;let land=null,altitude=0,sunMode='',idle=0,blown=0;const daystar=new T.Color(),white=new T.Color(1,1,1)
// Turns the sky, the world and the ground into those of the current system.
function chart(){p.nav.dir=space.chart(p.sector);p.planet=planetOf(p.sector);p.sky=weatherState()}
chart()
// Sets the drive for the next jump toward a system; some take more than one.
function plotCourse(to){p.course=to===p.sector?null:to;p.dest=nextHop(p.sector,to)||p.dest}
function arrive(from){
 chart();p.nav.range=1;p.nav.rate=0;p.nav.city=cityState();s.bearing=s.angle=0
 if(p.course===p.sector)p.course=null
 p.dest=p.course?nextHop(p.sector,p.course):linked(p.sector,from)?from:nextHop(p.sector,from)||charted.find(k=>linked(p.sector,k))
 if(!p.visited.has(p.sector)){p.visited.add(p.sector);s.log.unshift({h:s.hab.hour,text:'First arrival at '+p.sector+' · '+stars[p.sector].star});try{checkpoint?.setItem('meridian.charts',JSON.stringify([...p.visited]))}catch{}}
 s.say(p.sector+' · '+stars[p.sector].note,6)
}
function openLand(){
 if(!land){land=landscape(scene);vapor=atmosphericFX(scene,land,ship.hull)}
 land.setBiome(stars[p.sector].ground)
}
// Quiet frames go toward the next world, so that arriving there costs nothing: first the cloud,
// a slice at a time, then the land itself and its shaders once the planet is near.
function foresee(dt){
 if(dt>.034||p.trip||s.battle||s.running||!camera.supported&&land)return
 if(p.graphics!=='Performance'&&!camera.prepare(1))return
 if(!land&&s.t>4&&(p.nav.range<.7||s.t>25)&&!stars[p.sector].giant){openLand();land.land.visible=false;renderer.compile(land.land,cam,scene)}
}
function resize(){
 renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.68,Math.sqrt((p.graphics==='High detail'?2900000:1850000)/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 $('world').style.width=innerWidth+'px';$('world').style.height=innerHeight+'px'
 cam.aspect=innerWidth/innerHeight
 cam.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
try{p.livery=wear(checkpoint?.getItem('meridian.livery'))}catch{p.livery=wear()}
const narrow=matchMedia('(max-width:710px) and (min-height:481px)'),tucked=folding(document.body,checkpoint,()=>narrow.matches)
narrow.addEventListener('change',()=>tucked.refresh())
// Taking the camera back leaves it where it is looking from, so the view does not jump.
function leaveDamage(){p.watch=null}
function flip(show){p.watch=null;if(p.out!==show)p.zoom=p.motion.zoom=1;p.out=show;p.aim=false;idle=0}
function leaveChair(){
 if(p.walk||p.airborne||p.trip)return
 stopPath();flip(false);p.walk=true
 p.stand={t:0,look:Math.atan2(Math.sin(p.look),Math.cos(p.look)),tilt:p.tilt,rise:0}
 input.reset();s.say('Walk straight ahead to the lift',4)
}
function stepOut(dt){
 const q=p.stand
 q.t+=dt
 const t=Math.min(1,q.t/1.27),f=smooth5(t)
 q.rise=.14*Math.sin(Math.PI*t)
 p.look=q.look+((q.look<-.08?-PI:PI)-q.look)*f
 p.tilt=q.tilt*(1-f)-.041*Math.sin(PI*t)
 p.x=1.72*Math.sin(PI*f);p.z=26.44+1.95*smooth5((t-.27)/.73)
 if(t===1){p.stand=null;p.x=0;p.look=PI}
}
function inLift(){return p.walk&&!p.ground&&!p.out&&p.z>=39.65&&!p.lift&&room(p.x,p.z,p.deck)===9}
function changeDeck(to){
 if(!inLift()||to<0||p.deck===to)return
 if(ashore(p.deck)){embark(to);return}
 if(to>=decks.length)return
 stopPath();p.lift={from:p.deck,to,time:0,x:p.x,z:p.z,yaw:Math.atan2(Math.sin(p.look),Math.cos(p.look)),pitch:p.tilt}
 input.reset();sound('lift')
}
// By transit car through the city, or at once by the transfer pad. `then` is where to walk on to.
const stopOf=deck=>ashore(deck)?districts[deck-ASHORE]:harbourStop
function embark(to,then=null){
 stopPath();stand();const beam=p.transfer==='Transfer pad',from=stopOf(p.deck),goal=stopOf(to),way=beam?null:transitTrip(from,goal)
 p.lift={tube:true,beam,from:p.deck,to,time:0,way,before:beam?1.25:.5,after:beam?1.25:.6,span:way?.length||0,origin:from.name,goal:goal.name,continueTo:then,look:p.look,at:[p.x,p.levelY,p.z],fade:0}
 inside.fetch();input.reset();sound(beam?'transfer':'transit')
}
// Everything about the trip on one clock: fade out, ride, set down, fade in.
function carried(dt){
 const r=p.lift;r.time+=dt;const t=r.time-r.before
 if(t>=0&&!r.landed){
   r.landed=true;p.deck=r.to;p.levelY=-6*r.to;p.tilt=0;[p.x,p.z]=ashore(r.to)?[0,41.5]:platform;p.look=0;r.at=[p.x,p.levelY,p.z];r.arrive=ashore(r.to)?0:-PI/2
   if(r.beam)p.look=r.arrive;inside.prepare(r.to)
 }
 r.car=!r.beam&&t>=0&&t<r.span;r.run=clamp((t-.45)/Math.max(.1,r.span-.9),0,1);r.left=r.span-t;r.pose=r.car?r.way.pose(t):null
 if(!r.beam&&r.landed&&t>=r.span&&!r.out){r.out=true;p.look=r.arrive;p.tilt=0;sound('door')}
 r.fade=t<0?smooth(r.time/r.before):r.car?r.pose.fade:1-smooth((t-r.span)/r.after)
 if(t>=r.span+r.after){
   p.lift=null;s.say(ashore(p.deck)?levels[p.deck]+' · '+districts[p.deck-ASHORE].note:'Arrivals hall · Berth 07',3)
   if(r.continueTo)beginWalk(r.continueTo)
 }
}
// The lever sets thrust under way, and a rate of climb on the ground or in the hover.
function lever(v,setting,fresh){if(!helmsman.lever(p.menu?null:v,fresh))setThrust(setting)}
function setThrust(next){
 if(p.walk||p.docked||p.trip||p.menu||helmsman.lifting()||next===p.motion.target)return
 if(p.auto&&p.auto.name!=='hold')helmsman.release()
 p.missions.assist=false;p.motion.target=next;sound('shift')
 if(next===0||next===100)sound('thrust')
}
function visit(id){
 stopPath();p.seat=null;p.near=null;p.bob=0
 if(id===0){helm();return}
 const [x,z,look,floor]=entries[id]
 p.ground=false;p.walk=true;p.x=x;p.z=z;p.look=look;p.tilt=0;p.lift=null
 if(id!==9)p.deck=floor
 p.levelY=-6*p.deck;p.rise=terrace(x,z,p.deck)
 flip(false)
 if(id===9)p.look=PI
 else s.until=0
}
function helm(){
 stopPath();p.seat=null;p.near=null;p.bob=0
 p.deck=0;p.levelY=0;p.lift=null;p.stand=null;p.z=26.44;p.x=0;p.ground=false;p.walk=false;p.look=p.tilt=0
 flip(false);s.until=0
}
function menu(m,keep=false){
 if(m==='systems'&&!keep&&p.menu!=='systems')p.channel=s.repair||s.incoming||s.criticalFault||'air'
 p.menu=m;input.reset();audio.pause(!!m&&!live.has(m))
 drawMenu(s,p,keep)
}
function board(){
 if(!p.landed)return
 stopPath();p.seat=null
 if(p.ground){visit(6);return}
 p.ground=true;p.walk=true;p.x=-10;p.z=-13;p.look=-2.52;p.tilt=.21;flip(false);s.until=0
}
// Why a maneuver cannot start right now, or nothing when it can.
function blocked(type){
 if(p.walk)return 'Return to the helm on deck 01'
 if(s.battle){
   if(type!=='jump')return 'Break off the attack first'
   if(s.battle.jammer)return 'Interdictor is holding the drive · Disable it or open the range'
   if(s.hp.drive<25)return 'Engines are too damaged to jump'
 }else if(s.running||p.lift)return 'End the drill or lift ride first'
 if(type==='jump'&&!linked(p.sector,p.dest))return p.dest+' is beyond one jump'
 if(type==='dock'&&!stars[p.sector].port)return 'No port at '+p.sector
 if(type==='land'&&stars[p.sector].giant)return p.planet+' has no ground to land on'
 if(s.ejected&&type==='jump')return 'No reactor aboard · Dock to replace it'
 if(portTrip(type)&&s.running)return 'End the drill first'
 if(!s.battle&&s.hp.drive<50&&!portTrip(type)&&!(p.airborne&&type==='return'))return 'Repair engines to 50% or dock for service'
 if((p.docked&&type!=='undock')||(p.landed&&type!=='launch')||(p.airborne&&!['return','climb'].includes(type)))return p.docked?'Undock before departure':'Return to orbit first'
}
// A gas giant has no ground. A pass through the cloud tops fills the cells, and warms the core.
function skim(){
 p.nav.range=.09;p.nav.rate=Math.max(.05,p.nav.rate);if(s.t<(p.skimmed||0)+6)return
 p.skimmed=s.t;s.cells=Math.min(120,s.cells+30);s.heat=Math.min(108,s.heat+14);s.hit=Math.max(s.hit,.35);sound('gust');s.say('Cloud tops · Shield cells '+Math.round(s.cells)+' of 120',3)
}
// One latch for every hyperdrive control: engage to spool up, again to stand down.
function hyperdrive(on=!p.nav.charging){
 if(on===p.nav.charging)return
 if(on){
   const reason=blocked('jump')
   if(reason){s.say(reason);return}
   p.missions.assist=false;sound('warp')
   s.say('Hyperdrive spooling · '+p.dest,3)
 }else{sound('shift');s.say('Hyperdrive stood down',1.5)}
 p.nav.charging=on
}
// Missions and menus depart through here, so a jump always spools first.
function depart(type){
 if(type==='jump'){const l=p.missions.leg;if(p.missions.active&&l&&l.sector!==p.sector)plotCourse(l.sector);hyperdrive()}
 else travel(type)
}
function travel(type){
 const reason=p.walk&&!p.out&&ashore(p.deck)?'Return to Meridian first · Take the transit':blocked(type)
 if(reason){s.say(reason);return}
 p.nav.charging=false;p.nav.clear=null
 if(entryTrip(type))openLand()
 // In the air and on the ground the autopilot flies these; the pilot can take over at any point.
 if(p.airborne||p.landed&&type==='launch'){
   p.motion.turn=p.motion.nod=0;if(p.walk)helm();helmsman.engage(type==='return'?'land':'orbit',{gentle:!!(p.missions.active&&p.missions.leg.limit)})
   p.landed=false;return
 }
 if(p.openBay){p.openBay=false;p.bay=s.t;sound('door')}
 const wasInside=!p.out&&!p.walk
 const fromCruise=p.airborne
 helm();flip(!wasInside||portTrip(type))
 const sailing=portTrip(type)&&harbour(p)
 if(type==='jump'){p.orbit=.028;p.elev=.145}
 else if(sailing){p.orbit=type==='dock'?.3:-.55;p.elev=.17;p.zoom=1.15}
 else if(portTrip(type)){p.orbit=-.8;p.elev=.28}
 else if(!fromCruise||type==='return'||type==='climb'){p.orbit=type==='launch'?-.25:.018;p.elev=type==='return'?.37:.21}
 p.motion.turn=0;p.motion.nod=0;p.motion.target=type==='cruise'?Math.max(60,p.motion.target):0
 if(!entryTrip(type)&&type!=='jump'&&!sailing){s.bearing=s.angle=0}
 if(type!=='cruise')s.speed=0
 s.beam=0;s.explosion=0
 if(sailing)setSail(p,s,type);else{startApproach(p,type==='land'?'cruise':type);if(type==='land')p.trip.then='land'}
 if(type==='jump')s.speed=p.motion.target=0
}
function manual(){
 if(p.trip?.sail){
   if(p.sail?.way==='in'&&p.sail.stage<3){const d=p.sail;d.manual=!d.manual;p.motion.target=d.manual?Math.round(d.v/98*10)*10:0;s.speed=d.v;s.say(d.manual?'You have the helm · Stay inside the lane':'Harbour control has the helm',2.5)}
   return
 }
 if(!p.trip||!['land','launch','return','cruise'].includes(p.trip.type)||p.air.h>820||p.air.h<20)return
 p.trip=null;p.landed=false;p.motion.target=40;s.speed=36;p.air.manual={};s.say('Pilot control · Push to dive, pull to climb')
}
function advanceTrip(dt,ctrl={}){
 if(p.trip.sail){
   const d=p.sail,hand=d?.manual&&d.stage<3,moor=p.docked
   if(hand)s.speed=ease(s.speed,p.motion.target,1.4,dt)
   else{p.motion.target=0;s.speed=ease(s.speed,d?Math.min(46,Math.abs(d.v)*.5):60,1.6,dt)}
   passage(p,s,hand?{x:ctrl.x||0,y:-(ctrl.y||0)*(p.invert?-1:1),throttle:s.speed/100}:{},dt,sound)
   if(!p.trip){p.motion.target=s.speed=0;if(p.docked&&!moor){p.orbit=-.72;p.elev=.2;p.zoom=1.25}else{p.orbit=.41;p.elev=.24;p.zoom=1}}
   return
 }
 const t=p.trip,type=t.type,before=p.sector
 advance(p,s,dt,sound)
 if(t.then&&!p.trip)helmsman.engage(t.then)
 if(type==='jump'){
   if(before!==p.sector){
     arrive(before)
   }
   if(!p.trip){p.orbit=-.36;p.elev=.17}
 }
 if(type==='undock'&&!p.trip){p.orbit=.41;p.elev=.28}
}

function startAttack(kind){
 s.drillStart(kind);s.bearing=s.angle=0
 if(p.out||!p.walk){p.orbit=.035;p.elev=.25;p.page='tactical';p.look=0;p.tilt=0}
}
// The damage trial: the player strikes the hull by section from a menu, or by hand from outside.
function trial(k){
 if(k==='trial'){
   p.aim=false
   if(p.docked||p.landed||p.trip){s.say('Return to open flight for a damage trial');return}
   menu('trial');return
 }
 if(k==='trial-force'){p.force=(p.force+1)%strikes.length;if(p.menu)drawMenu(s,p,true);return}
 if(k==='trial-arm'){p.live=!p.live;drawMenu(s,p,true);return}
 if(k==='trial-refit'){const kills=s.kills;s.restored();s.kills=kills;p.live=false;s.say('Refit complete · All sections sound',3);drawMenu(s,p,true);return}
 if(!p.live)return
 if(k==='trial-aim'){menu('');stopPath();flip(true);p.aim=true;s.say('Tap the hull to strike it',4);return}
 if(k.startsWith('trial-stage-')){disaster(k.slice(12));return}
 const section=k.slice(10);if(s.frame.shed[section])return
 const {p:point,n}=spotOn(section,Math.random(),Math.random());s.wreck(point,n,strikes[p.force][1],strikes[p.force][2]);drawMenu(s,p,true)
}
// What an order to a deck does to the captain, if that is where the captain is standing.
function exposure(dt){
 const d=p.walk&&!p.ground&&!p.lift&&!p.docked?s.hab.list[p.deck]:null
 p.outage=(p.outage||0)+((d&&!d.power?.96:0)-(p.outage||0))*(1-Math.exp(-dt*5));p.dark=Math.max(p.dark,p.outage)
 if(d?.vent&&d.air>1)p.gale=Math.max(p.gale||0,Math.min(1,d.air/60))
 // Thirteen seconds without air, and someone has to come and find you.
 p.choke=Math.max(0,(p.choke||0)+(d&&d.air<30?dt*(1-d.air/45):-dt*2.4))
 if(p.choke>4&&p.warned!==p.deck){p.warned=p.deck;s.say('No air on this deck · Get to the lift',3);sound('warn')}
 if(p.choke>13){p.choke=9;p.warned=-1;stand();stopPath();goRoom(4,true,true);if(p.deck!==1){p.deck=1;p.x=0;p.z=30;p.levelY=-6}p.lift=p.route=null;s.hab.hour=(s.hab.hour+1)%24;s.say('You collapsed. A rescue team brought you to Medical.',5)}
}
// Plays a disaster where the captain stands if the room suits it, and otherwise where it belongs.
function disaster(name){
 const at=drama.sequences[name].at;menu('')
 if(!drama.suits(name,p)){stopPath();visit(7);[p.deck,p.x,p.z,p.look]=at;p.levelY=-6*p.deck}
 else{stand();stopPath();flip(false)}
 p.tilt=.03;p.fall=null;drama.start(name,s,p)
}
// Where a tap lands on the hull, in the ship's own frame.
function strikeHull(x,y){
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);ray.far=Infinity
 const plates=[];ship.hull.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material.userData.hull)plates.push(o)})
 const at=ray.intersectObjects(plates,false)[0]
 if(!at)return
 const point=ship.hull.worldToLocal(at.point.clone()),n=at.face.normal.clone()
 if(n.dot(ship.hull.worldToLocal(cam.position.clone()).sub(point))<0)n.negate()
 s.wreck(point.toArray(),n.toArray(),strikes[p.force][1],strikes[p.force][2])
}
// Orders in a running battle. They work from the chair, from outside and while walking.
function order(k){
 const b=s.battle;if(!b)return
 if(k==='target-next'){b.next();s.say('Target · '+(b.current?.name||'None'),1.2)}
 else if(k.startsWith('target-'))b.target=+k.slice(7)
 else if(k==='order-aim')s.say('Aim for · '+b.focus(),1.2)
 else if(k==='order-decoy')b.decoy(s)
 else if(k==='order-arc'){const side=b.favourNext();s.say(side?'Shield power to '+side:'Shields balanced',1.4)}
 else if(k==='order-security')b.security(s)
 s.follow()
}
const swaps={lock:'target-next',aim:'order-aim',heatshield:'order-decoy',gear:'order-arc',land:'order-security'}
const live=new Set(['systems','trial','structure','compartments'])
// A gamepad's triggers brake and turn in the air, so they give no orders there; the D-pad does.
const aloft={fire:'',aim:'',deck:'hold',drill:'land'}
function act(k){
 if(s.battle&&!p.menu&&swaps[k])k=swaps[k]
 if(p.pad&&p.airborne&&!p.menu&&!p.walk)k=aloft[k]??k
 if(!k)return
 if(!['fire','up','down','plus','minus','aim','yawl','yawr'].includes(k))sound('tick')
 if(k.startsWith('stop-')){visitStop(+k.slice(5));return}
 if(k==='audio'){p.sound=!p.sound;unlock();audio.volume();sound('ok');if(p.menu)drawMenu(s,p,true);return}
 if(p.menu){
   if(k==='up'||k==='down'){moveChoice(p,k==='up'?-1:1);return}
   if(k==='accept')k=choice(p)
   if(!k||p.menu==='failed'&&!['reset','rescue'].includes(k))return
   if(['close','pause','back'].includes(k)){menu(k==='back'&&p.menu==='officer'?'crew':k==='back'&&p.menu==='crew'?'deck':p.menu==='help'||p.menu==='nav'||p.menu==='credits'?'pause':'');return}
   if(['plus','minus','aim','fire','torpedo','view','lock'].includes(k))return
   if(k==='systems'&&p.menu==='systems'){menu('');return}
   if(['instant','brisk','alarms','ambience','invert'].includes(k)){p[k]=!p[k];drawMenu(s,p,true);return}
   if(k==='graphics'){
     p.graphics=p.graphics==='Adaptive'?'High detail':p.graphics==='High detail'?'Performance':'Adaptive'
     quality=p.graphics==='Performance'?.64:1;renderer.shadowMap.enabled=p.graphics!=='Performance'
     shadowKey=null;slow=0;fast=0;resize();drawMenu(s,p,true);return
   }
   if(k==='severity'){const all=Object.keys(severities);s.grade(all[(all.indexOf(s.level)+1)%all.length]);try{checkpoint?.setItem('meridian.damage',s.level)}catch{};drawMenu(s,p,true);return}
   if(k==='calm'){p.calm=!p.calm;try{checkpoint?.setItem('meridian.motion',p.calm?'gentle':'full')}catch{};drawMenu(s,p,true);return}
   if(k==='alarm'){const all=Object.keys(alarms);p.alarm=all[(all.indexOf(p.alarm)+1)%all.length];try{checkpoint?.setItem('meridian.alarm',p.alarm)}catch{};unlock();audio.audition();drawMenu(s,p,true);return}
   if(k==='follow'){p.follow=!p.follow;try{checkpoint?.setItem('meridian.follow',p.follow?'on':'off')}catch{};drawMenu(s,p,true);return}
   if(k==='harbour'){
     if(p.docked||p.trip){s.say('Undock first');return}
     p.harbour=p.harbour==='Concord'?'Haven':'Concord';p.nav.city=cityState();try{checkpoint?.setItem('meridian.harbour',p.harbour)}catch{};drawMenu(s,p,true);return}
   if(k==='livery'){p.livery=wear(next(p.livery));try{checkpoint?.setItem('meridian.livery',p.livery)}catch{};shadowKey=null;probe.off();drawMenu(s,p,true);return}
   if(k==='volume'){p.volume=p.volume>.98?.2:p.volume+.2;audio.volume();drawMenu(s,p,true);return}
   if(k==='sensitivity'||k==='zone'){
     if(k==='sensitivity')p.sens=p.sens>=2?.5:p.sens+.25
     else p.dz=p.dz>=.31?.08:p.dz+.04
     drawMenu(s,p,true);return
   }
   if(k==='begin'){p.missions.begin(s);menu('');return}
   if(k==='replay'){p.missions.restart();menu('missions');return}
   if(k==='next-leg'){menu('');p.missions.act(p,s,depart,menu);return}
   if(k==='missions'){menu(k);return}
   if(k==='audio')return
   if(k==='auto'||k==='boost'||k==='assist'){
     s[k]=!s[k];sound('ok');drawMenu(s,p,true);return
   }
   if(k.startsWith('crew-')){p.officer=+k.slice(5);menu('officer');return}
   if(k==='crew'){menu('crew');return}
   if(k.startsWith('select-')){
     p.channel=k.slice(7);drawConsole(s,p)
     if(p.pad){p.choice=5;highlight(p)}
     return
   }
   if(k.startsWith('diagnose-')){menu('systems');p.channel=k.slice(9);return}
   if(k==='authorize'){s.assign(p.channel);drawConsole(s,p);return}
   if(k==='local')k='inspect-'+p.channel
   if(k.startsWith('inspect-')){
     const id=k.slice(8),[a,x,z,ax,az,angle,deck]=sites[id]
     menu('')
     if(p.airborne)return
     const dest={point:[ax,az,angle,deck],name:systems[id]}
     if(p.instant){
       visit(deck===0?7:a)
       p.x=ax;p.z=az;p.look=angle;flip(false)
     }else beginWalk(dest)
     return
   }
   if(k==='reserve'){if(s.supply())p.filter=s.t;drawConsole(s,p);return}
   if(k==='replenish'&&p.docked){s.service();menu('systems');return}
   if(k==='rescue'){if(s.stabilize())menu('');return}
   if(k==='restart'){menu('restart');return}
   if(k==='reset'){
     p.missions.assist=false;p.missions.working=false;p.missions.progress=0
     p.openBay=false;p.bay=-100;p.survey=-100;p.report=null;
     p.dest='Lyra';p.course=null
     p.sail=null;     p.sector=homeSystem
     p.filter=p.scan=p.coffee=-100;p.dim=false;s.auto=s.boost=s.assist=false
     s.kills=0;s.restored();p.auto=p.touch=p.touchdown=null;p.lever=0;p.landed=false;p.docked=false;p.airborne=false;p.air=skyState();p.trip=null;p.lift=null;altitude=0;p.nav=navState();p.nav.city=cityState();chart();s.bearing=s.angle=s.speed=0
     helm();flip(true);p.orbit=Math.atan2(home.x,home.z);p.elev=Math.asin(home.y);p.motion=motionState(p);menu('');return
   }
   if(k.startsWith('trial')){trial(k);return}
   if(k.startsWith('ward-')){p.ward=+k.slice(5);drawMenu(s,p,true);return}
   if(k.startsWith('deckorder-')){s.command(p.ward,k.slice(10));return}
   if(k.startsWith('jettison-')){s.jettison(k.slice(9));return}
   if(k.startsWith('room-first-')){const d=+k.slice(11);menu('');goRoom(entries.findIndex(e=>e[3]===d),p.ground);return}
   if(['compartments','log','chart'].includes(k)){if(k==='compartments')p.ward=p.walk&&!ashore(p.deck)?p.deck:p.ward??0;menu(k);return}
   if(k==='structure'){menu('structure');return}
   if(k.startsWith('dest-')){const to=k.slice(5);if(to in stars){to===p.sector?(p.course=null):plotCourse(to);sound('tick')}drawMenu(s,p,true);return}
   if(k==='engage'){menu('');if(p.walk){s.say('Return to the helm on deck 01');return}hyperdrive(true);return}
   if(k==='goto'){menu('');toDamage();return}
   if(k==='battle-end'){menu('');s.stop();return}
   if(k.startsWith('battle-')){menu('');s.engage(k.slice(7));if(p.out||!p.walk)p.page='tactical';return}
   if(k.startsWith('attack-')){menu('');if(p.walk&&k==='attack-duel'){s.say('Return to the helm for the duel');return}startAttack(k.slice(7));return}
   if(k.startsWith('room-')){menu('');goRoom(+k.slice(5),p.ground);return}
   if(k==='carry'){p.transfer=p.transfer==='Transfer pad'?'Transit car':'Transfer pad';try{checkpoint?.setItem('meridian.transfer',p.transfer)}catch{};drawMenu(s,p,true);return}
   if(k==='transit'){menu('transit');return}
   if(k.startsWith('lift-')){
     let to=+k.slice(5);menu('');stopPath()
     if(ashore(p.deck)){visitStop(to);return}
     if(to===p.deck){p.look=0;return}
     p.lift={from:p.deck,to,time:0};p.x=0;p.z=41.5;p.look=0;p.tilt=0;sound('lift');return
   }
   if(k==='nav'||k==='help'||k==='credits'||k==='descent'||k==='report'){menu(k);return}
   menu('')
 }
 if(k.startsWith('diagnose-')&&!p.lift&&!p.trip){menu('systems');p.channel=k.slice(9);drawConsole(s,p);return}
 if(k==='pause'){menu('pause');return}
 if(k==='missions'){menu('missions');return}
 if(k==='chart'){menu('chart');return}
 if(k==='next-leg'){p.missions.act(p,s,depart,menu);return}
 if(k==='report'){menu('report');return}
 if(k==='core'){s.ejectCore();return}
 if(p.trip){
   if(k==='view')flip(!p.out)
   if(k==='manual'||k==='lock')manual()
   if(k==='plus'||k==='minus'||k==='idle')if(p.sail?.manual)setThrust(k==='idle'?0:p.motion.target+(k==='plus'?10:-10))
   if(k==='breakoff')breakOff(p,s)
   if(k==='skip'||k==='accept')advanceTrip(p.trip.duration)
   return
 }
 if(p.auto&&k==='skip'){helmsman.finish();return}
 if(p.airborne&&(k==='hover'||k==='auto'||k==='fire'&&!p.walk)){p.auto&&helmsman.release(true);helmsman.hover();return}
 if(p.airborne&&(k==='hold'||k==='aim')){p.auto?.name==='hold'?helmsman.release():p.air.hover?s.say('Course hold works under way',1.6):helmsman.engage('hold');return}
 if(k==='yawl'||k==='yawr')return
 if(p.lift?.tube&&['skip','accept','interact'].includes(k)){hasten();return}
 if(p.lift||p.stand)return
 if(k==='transit'){menu('transit');return}
 if(k.startsWith('floor-')){changeDeck(+k.slice(6));return}
 if(k==='ascend'||k==='descendDeck'){changeDeck(p.deck+(k==='ascend'?-1:1));return}
 if(k==='diag'){p.diag=!p.diag;return}
 if(k==='idle'){setThrust(0);return}
 if(k==='deck'){if(p.walk)p.map=!p.map;else if(!p.airborne)leaveChair();return}
 if(k==='view'){if(!p.out&&p.route)stopPath();flip(!p.out);return}
 if(k==='systems'){menu(k);return}
 if(k==='nav'){menu('nav');return}
 if(k==='dock'){travel(p.docked?'undock':'dock');return}
 if(k==='cruise'){
   if(!p.airborne)travel('cruise')
   return
 }
 if(k==='climb'){if(p.auto?.name==='orbit')helmsman.release();else travel('climb');return}
 if(k==='boardStation'&&p.docked){goRoom(room(p.x,p.z,p.deck)===12?0:12);return}
 if(k==='service'&&p.docked){menu('service');return}
 if(k==='brisk'){
   if(!p.walk)return
p.brisk=!p.brisk;s.say(p.brisk?'Brisk pace':'Walking pace',1);return}
 if(k==='cancel'){stopPath();return}
 if(k==='interact'||(k==='lock'&&p.walk)){
   if(inLift()){if(ashore(p.deck))menu('transit');else changeDeck((p.deck+1)%decks.length);return}
   if(p.route){stopPath();return}
   if(p.near||p.seat)use();else if(!p.ground)s.say('Move closer to a console or seat')
   return
 }
 if(k.startsWith('trial')){trial(k);return}
 if(k.startsWith('target-')||k.startsWith('order-')){order(k);return}
 if(k==='goto'){toDamage();return}
 if(k==='structure'){menu('structure');return}
 if(k==='drill'){
   if(p.airborne||p.docked||p.landed){s.say('Return to orbit for attack drills');return}
   if(s.running&&!s.battle)s.stop()
   else menu('drill')
   return
 }
 if(k==='land'){
   if(p.landed)travel('launch')
   else if(p.airborne){if(p.auto?.name==='land')helmsman.release();else travel('return')}
   else if(!p.docked)menu('descent')
   return
 }
 if(k==='jump'){hyperdrive();return}
 if(k==='descend'){travel('land');return}
 if(k==='ground'){board();return}
 if(k.startsWith('fold')){const n=tucked.toggle(k.slice(5));sound('ok');if(!k.slice(5)&&n)s.say('Clear view · Press the frame or I to bring the panels back',2.6);return}
 if(k==='nearer'||k==='farther'){zoom(k==='nearer'?.8:1.25);return}
 if(k==='gear'||p.airborne&&k==='lock'){
   if(!p.airborne)s.say(p.landed?'Gear is holding the ship':'Fly at '+p.planet+' to enter its air',2)
   else{const down=toggle(p.air,'gear');s.say(down?'Landing gear down':'Landing gear up',1.8)}
   return
 }
 if(k==='heatshield'||p.airborne&&k==='boost'){
   if(p.airborne){const out=toggle(p.air,'shield');sound(out?'ok':'shift');s.say(out?'Heat shield out':'Heat shield stowed',1.8)}
   return
 }
 if(k==='boost'||k==='auto'){s[k]=!s[k];s.say((k==='auto'?'Auto fire':'Shield boost')+(s[k]?' on':' off'));return}
 if(p.airborne&&['back','fire','aim','accept'].includes(k)){
    return
 }
 if(k==='back'||k==='accept'){
   if(p.seat){stand();return}
   if(p.route){stopPath();return}
   if(p.walk&&p.out){flip(false);return}
   if(p.ground){board();return}
   if(!p.walk){if(k==='back')leaveChair();else if(p.missions.active)p.missions.act(p,s,depart,menu);else menu('nav');return}
   if(inLift()){if(ashore(p.deck))menu('transit');else changeDeck((p.deck+1)%decks.length);return}
   if(p.near){use();return}
   s.say('Move closer to a station or the bridge chair',1.7);return
 }
 if(p.walk||p.landed||p.docked)return
 if(k==='plus'||k==='minus'){setThrust(clamp(p.motion.target+(k==='plus'?10:-10)));return}
 if(p.airborne)return
 if(k==='lock'||k==='aim'){
   p.look=0;p.tilt=0;p.orbit=0;p.elev=.23
   if(s.enemy>0){s.locked=true;s.say('Target locked',1.5)}else s.say('Weapons aligned · No raiders',1.5)
 }
 if(k==='fire')s.fire()
 if(k==='torpedo')s.launchTorpedo()
}
// Goes to the damage: on foot by walking to the panel for it, otherwise with the outside camera.
let lastWatched='',lastAlarm=0,watchedAt=-99
function toDamage(list=trouble(s),stay=9){
 // Outside there is only the hull to look at; faults aboard are reached on foot.
 list=reachable(list,p)
 const o=following(list,lastWatched);if(!o){s.say('No damage to visit');return}
 if(p.walk&&!p.out){
   // To the hole itself when the hull is open, otherwise to the panel of the system.
   const [,,,ax,az,angle,deck]=sites[o.zone]
   lastWatched=o.key;beginWalk({point:o.p?facing(opening(o)):[ax,az,angle,deck],name:o.p?o.name:systems[o.zone]});if(p.route)s.say('Walking to '+o.name+' · '+o.label,2);return
 }
 if(!o.p){lastWatched=o.key;menu('systems');p.channel=o.zone;drawConsole(s,p);return}
 if(p.landed||p.docked||p.airborne){lastWatched=o.key;menu('structure');return}
 if(!p.out)flip(true)
 lastWatched=o.key;watchedAt=s.t;p.watch={...o,until:s.t+stay};s.say(o.name+' · '+o.label,2)
}
// With Follow damage on, new holes and failing sections call the camera, or you, to them.
function followDamage(){
 const e=alarm(s.frame,lastAlarm);if(!e)return
 lastAlarm=e.id
 const pause=s.battle?14:7,busy=p.menu||p.trip||p.lift||p.stand||p.route||p.watching||p.ground||s.perish||idle<2.5||p.force&&p.live
 if(!p.follow||busy||s.t-watchedAt<pause)return
 if(!p.out&&!p.walk)return   // at the helm the view belongs to the pilot: the button is enough
 const list=trouble(s).filter(o=>o.section===e.section);if(!list.length)return
 watchedAt=s.t;lastWatched='';toDamage(list,s.battle?4.5:6.5)
}
// Pinch, wheel or +/-: outside it moves the camera, inside it narrows the view.
function zoom(factor){
 if(p.menu||p.lift||p.trip?.type==='jump')return
 idle=0;if(p.watch)leaveDamage();zoomBy(p,factor)
}
function look(dx,dy){
 if(!(dx||dy)||p.menu||p.lift&&!p.lift.car||p.stand||p.trip?.type==='jump')return
 p.gaze=null;if(p.watch)leaveDamage()
 idle=0
 if(p.out){p.orbit-=dx*p.sens;p.elev=clamp(p.elev+dy*p.sens,p.landed?.045:p.airborne?-.08:-1.3,1.37)}
 else{p.look-=dx*p.sens;p.tilt=clamp(p.tilt-dy*p.sens,-1.37,1.37)}
}
$('map').addEventListener('click',()=>act('deck'))
const input=controls({
  unlock,action:act,tap:pointAt,thrust:setThrust,lever,look,zoom,hyper:hyperdrive,inMenu:()=>!!p.menu,
  pad(v){p.pad=v;if(p.menu)highlight(p)},
  pause(){if(!p.menu&&last)menu('pause')}
})
function stopPath(){
 p.route=null;p.gaze=null;p.vx=0;p.vz=0
}
function stand(){
 if(p.seat){const {x,z,look}=p.seat;Object.assign(p,{x,z,look,tilt:0,seat:null})}
}
function beginWalk(dest){
 if(p.lift||p.airborne||p.trip)return
 stand();stopPath()
 if(p.ground)visit(6)
 if(!p.walk){visit(7);p.z=28.5;p.x=1.63;p.look=0}
 flip(false)
 p.route=route(p,inside,dest)
 if(!p.route)s.say('Path blocked · Try a nearby spot')
 else{s.until=0;sound('ok')}
}
function goRoom(id,instant=false){
 if(id===12&&!p.docked){s.say('Dock at Haven first');return}
 if(instant||p.instant){visit(id);return}
 beginWalk(endpoint(id,p.deck))
}
function reach(){
 let {lift,dest}=p.route
 p.route=null
 if(lift){
   if(lift.tube){embark(lift.to,dest);return}
   p.x=0;p.z=41.5;p.look=0;p.tilt=0
   p.lift={from:p.deck,to:lift.to,time:0,continueTo:dest};sound('lift')
   return
 }
 if(dest.name==='Lift'){p.look=PI;return}
 if(dest.point[2]!=null)p.gaze=dest.point[2]
 if(dest.name==='Bridge'){helm();return}
 if(dest.name)s.say('Arrived · '+dest.name,1.65)
}
function use(o=p.near){
 if(p.seat){stand();return}
 if(!o)return
 let {action,x,z}=o
 if(action.startsWith('fault-')){s.localService(action.slice(6));return}
 switch(action){
   case 'hull':s.mend(o.wound);break
   case 'officer':p.officer=o.officer;menu('officer');break
   case 'survey':p.survey=s.t;p.report=p.planet;sound('scan');s.say('Scanning '+p.planet+' · Surface and atmosphere',5);break
   case 'bay':
     if(s.t-p.bay<2)break
     p.bay=s.t;p.openBay=!p.openBay;sound('lift');sound('door')
     s.say(p.openBay?'Pressure field active · Shuttles hovering':'Hangar sealed · Shuttles secure');break
   case 'shuttle':
     sound('radio')
     s.say(s.hp.drive<50?'Preflight · Check launch power':p.openBay?'Preflight passed · Flight bay clear':'Preflight passed · Open bay at central console',4);break
   case 'tactical':
     if(p.docked||p.landed)menu('systems')
     else if(s.running){s.stop();s.say('Tactical drill ended')}
     else menu('drill')
     break
   case 'boost':act('boost');break
   case 'arm':act('auto');break
   case 'helm':helm();break
   case 'nav':case 'deck':case 'lift':case 'systems':menu(action);break
   case 'port':if(p.docked)goRoom(12);else if(!p.landed)travel('dock');else s.say('Airlock sealed · Launch to orbit first');break
   case 'shade':s.shade=!s.shade;sound('door');s.say(s.shade?'Privacy shutters closing':'Observation window opening');break
   case 'reserve':s.supply();break
   case 'cool':
     s.cooling=!s.cooling;sound('wind');s.say(s.cooling?'Cooling boosted · Slower shield recharge':'Coolant flow normal');break
   case 'flush':
     if(!s.flushes){s.say('Purge tanks empty');break}
     if(s.heat<=30&&s.thermal<=1){s.say('Core already cold');break}
     s.flushes--;s.heat=Math.max(25,s.heat-36);s.thermal=0;s.purged=s.t;sound('wind');s.say('Heat purge · Core '+Math.round(s.heat)+' °C');break
   case 'lights':p.dim=!p.dim;s.say(p.dim?'Cabin · Night lighting':'Cabin · Day lighting');sound('ok');break
   case 'sofa':
     p.seat={x:p.x,z:p.z,look:p.look}
     p.x=x;p.z=z;p.tilt=-.043;p.look=o.look??(x<0?0:(z===10||z===28.06)?PI:0)
     s.say('Seated · Move to stand');break
   case 'drink':if(s.t-p.coffee<2.4)break;if(!s.coffee){s.say('Coffee supply empty');break}s.coffee--;s.caffeine=62.4;p.coffee=s.t;sound('pour');s.say('Galley · Brewing coffee',2.33);break
   case 'scan':p.scan=s.t;sound('scan');s.say('Medical · Scanning cabin exposure',3.8);break
   case 'oxygen':
     if(s.farm>0){s.say('Filters active · '+Math.ceil(s.farm)+' s');break}
     if(!s.filters){s.say('No filter cartridges remaining');break}
     s.filters--;p.filter=s.t;s.farm=45;sound('wind');s.say('Scrubbers online · Air recovery boosted for 45 s');break
   case 'reactor':if(s.hp.drive<limit.drive){s.localService('drive')}
     else{s.boost=!s.boost;s.say(s.boost?'Power routed to shields':'Power balanced');sound('ok')}
     break
   case 'service':if(p.docked)menu('service');break
   default:duties[action]?.({s,p,o,menu,sound,act,inside})
 }
}
const carriages=carriage(scene)
const ray=new T.Raycaster()
function pointAt(x,y){
 if(p.lift?.car){hasten();return}
 if(p.aim&&p.out&&!p.menu&&!p.trip){strikeHull(x,y);return}
 if(p.ground||p.out||p.lift||p.menu||p.trip||p.stand)return
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam)
 if(inLift()){
   const tap=ray.intersectObjects(inside.buttons.filter(b=>b.userData.action==='lift'),false)[0]
   if(tap&&tap.distance<5.5){
     const to=floorAt(tap.uv,p);if(to>=0)changeDeck(to)
     return
   }
 }
 ray.far=8
 const surfaces=[]
 inside.root.traverseVisible(o=>{if(o.isMesh&&(o.material===station.material||!o.material.transparent))surfaces.push(o)})
 const at=ray.intersectObjects(surfaces,false)[0]
 ray.far=Infinity
 if(at?.object.material===station.material){
   const channel=station.pick(at.uv)
   menu('systems');if(channel)p.channel=channel
   sound('ok');return
 }
 if(!p.walk)return
 if(p.seat){stand();return}
 if(p.route){stopPath();return}
 if(p.person&&p.near?.action!=='helm'&&Math.hypot(p.person.u*innerWidth-x,p.person.v*innerHeight-y)<68){use(p.person);return}
 for(let o of facilities.markers){
   if(o.active&&o.id===room(p.x,p.z,p.deck)&&Math.hypot(o.u*innerWidth-x,o.v*innerHeight-y)<54){use(o);return}
 }
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam)
 let point=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-p.levelY),V())
 // On decks with terraces and stairs, follow the ray down to the first floor it meets.
 if(p.deck>=FIRST)for(let d=1;d<17;d+=.15){const at=ray.ray.at(d,V());if(at.y<=p.levelY+terrace(at.x,at.z,p.deck)){point=at;break}}
 if(!point||point.distanceTo(cam.position)>17)return
 if(inside.canMove(point.x,point.z,p.deck,p.docked))beginWalk({point:[point.x,point.z,null,p.deck],name:''})
}
// Height of the ground beside the ship, measured from its landing feet.
function footing(x,z){
 const {x:X,z:Z,yaw,h}=p.air,c=Math.cos(yaw),a=Math.sin(yaw)
 return ground(X+x*c+z*a,Z-x*a+z*c)-h
}
function walk(dt,x,y){
 if(p.out)return
 if(p.fall||p.loft>.25){p.vx=p.vz=0;return}   // off your feet
 const hasInput=Math.hypot(x,y)>.05
 if(hasInput){if(p.route)stopPath();stand();p.gaze=null}
 if(p.seat)return
 const can=(x,z)=>p.ground?Math.hypot(x,z)<(p.onPad?19.8:34)&&!(Math.abs(x)<5.5&&Math.abs(z)<9)&&footing(x,z)>sea-p.air.h:inside.canMove(x,z,p.deck,p.docked,true)
 const prev=p.z
 let ticks=Math.ceil(dt/.04)
 let step=ticks?dt/ticks:0
 for(let i=0;i<ticks;i++){
   let dx=0,dz=0
   // Escaping air pulls the captain across the deck. Leaning away from it holds it off.
   const wind=p.ground?null:scars.pull
   if(wind?.force>.05){if(can(p.x+wind.x*step,p.z))p.x+=wind.x*step;if(can(p.x,p.z+wind.z*step))p.z+=wind.z*step}
   if(p.route){
     const [tx,tz]=p.route.pts[0]
     let a=tx-p.x,b=tz-p.z,len=Math.hypot(a,b)
     p.look=approachAngle(p.look,Math.atan2(-a,-b),step*6.5);p.tilt*=Math.exp(-step*4)
     let u=Math.min(1,step*(p.brisk?5.24:3.25)/Math.max(.001,len))
     dx=a*u;dz=b*u
     if(!can(p.x+dx,p.z+dz)){if(inside.canMove(p.x+dx,p.z+dz,p.deck,p.docked))break;stopPath();s.say('Path interrupted');break}
     p.x+=dx;p.z+=dz
     if(u===1){p.route.pts.shift();if(!p.route.pts.length){reach();break}}
   }else{
     if(p.gaze!=null)p.look=approachAngle(p.look,p.gaze,step*5)
     let c=Math.cos(p.look),a=Math.sin(p.look),speed=(p.ground?1.32:3.1)*(p.brisk?1.58:s.caffeine>0&&s.t-p.coffee>=2.4?1.25:1)/Math.max(1,Math.hypot(x,y))
     const easing=1-Math.exp(-step*(hasInput?12:18))
     p.vx+=((x*c+y*a)*speed-p.vx)*easing;p.vz+=((y*c-x*a)*speed-p.vz)*easing
     if(Math.abs(p.vx)<.005)p.vx=0
     if(Math.abs(p.vz)<.005)p.vz=0
     dx=p.vx*step;dz=p.vz*step
     if(can(p.x+dx,p.z))p.x+=dx
     if(can(p.x,p.z+dz))p.z+=dz
   }
   let moving=Math.hypot(dx,dz)
   p.stride+=moving*(p.ground?6:3.35)
   p.bob+=((moving>.001?1:0)-p.bob)*(1-Math.exp(-step*10))
 }
 if(!p.ground&&!p.route&&!p.lift&&!p.menu&&prev<39.65&&inLift()){s.say(ashore(p.deck)?'Touch the display to choose a stop':'Touch the lift display to choose a deck',2.4)}
}


function ride(dt){
 const ride=p.lift
 if(ride.tube){carried(dt);return}
 ride.time+=dt
 const length=1.53+Math.abs(ride.to-ride.from)*.32
 const u=clamp((ride.time-.53)/length,0,1)
 p.levelY=-6*(ride.from+(ride.to-ride.from)*smooth5(u))
 const f=smooth5((ride.time-.22)/1.69)
 p.look=(ride.yaw||0)*(1-f);p.tilt=(ride.pitch||0)*(1-f)
 p.x=(ride.x||0)*(1-f);p.z=41.5+((ride.z??41.5)-41.5)*(1-f)
 if(u>.5)p.deck=ride.to
 ride.seal=smooth((ride.time-.03)/.44)*(1-smooth((ride.time-length-.55)/.47))
 if(ride.time>length+1.03){p.lift=null;p.levelY=-p.deck*6;sound('ok');s.say(where(p.deck),1.8);if(ride.continueTo)beginWalk(ride.continueTo)}
}
// Cut a ride short: the car is already pulling in.
function hasten(){const r=p.lift;if(r?.car)r.time=Math.max(r.time,r.before+r.span-1)}
// Go to a stop from wherever you are; the walk to the platform is part of the journey.
function visitStop(to){
 menu('');if(to===p.deck)return
 if(!p.docked||!harbour(p)){s.say('Dock at Concord first');return}
 const dest={point:ashore(to)?[0,37.2,0,to]:[22,33,-PI/2,to],name:''}
 if(p.instant){visit(ashore(to)?entries.findIndex(e=>e[3]===to):12);return}
 beginWalk(dest)
}
function lighting(exterior){
 const mode=exterior?'exterior':'interior'
 if(sunMode!==mode){
   sunMode=mode
   const r=exterior?22:17
   Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:exterior?.1:.42,far:exterior?142:5.4});sun.shadow.camera.updateProjectionMatrix()
 }
 scene.environment=!exterior?rigs.cabin:p.landed||p.airborne&&p.air.h<430?rigs.day:rigs.space
 if(exterior){
   sun.target.position.set(0,ship.hull.position.y,0)
   // In the air the light comes from the sun you can see, whichever way the ship is turned.
   if((p.landed||p.airborne)&&p.air.h<620)sun.position.copy(sunward).applyAxisAngle(V(0,1,0),-p.air.yaw).multiplyScalar(41).lerp(V(-14,25,-29),smooth5((p.air.h-440)/180)).add(sun.target.position)
   else sun.position.copy(sun.target.position).add(V(-14,25,-29))
   renderer.toneMappingExposure=.91;sun.intensity=p.landed?2.75:2.5;bounce.intensity=1.15;ambient.intensity=p.landed?1.15:.62
   // The planet below is a second, softer sky: it keeps the shaded side of the hull readable.
   ambient.color.set(p.landed?0xdce6ee:0xc4d2e4);ambient.groundColor.set(p.landed?0x667482:0x86a2c6)
   shine.position.set(-3,ship.hull.position.y+2,-10)
   // In orbit the visible star rims the hull; the key light stands off the bow.
   if(p.landed||p.airborne)bounce.position.set(3,4,9)
   else space.source.getWorldPosition(bounce.position).normalize().multiplyScalar(40)
 }else{
   // The ceiling as one soft source: it starts below the coves, so the overhead structure
   // casts nothing and only people and furniture throw a shadow on the deck.
   const deck=p.levelY;sun.target.position.set(cam.position.x,deck,cam.position.z);sun.position.set(cam.position.x+.16,deck+4.5,cam.position.z-.2)
   const power=1-s.blackout*.85
   renderer.toneMappingExposure=1.16;sun.intensity=1.05*power;bounce.intensity=0;ambient.intensity=.1+.3*power
   ambient.color.set(0xeaf3ff);ambient.groundColor.set(0x8a9ab0)
   shine.position.copy(cam.position);shine.position.y+=1.54;bounce.position.set(3,4,9)
 }
 shine.intensity=s.hit*195+(s.alert?(1+Math.sin(s.t*5))*13:0)
}
// Bracket on the planet, or an arrow at the edge of the view, with the turn that lines it up.
const deepSpace=new T.Color(0x01030a),beacon=$('beacon')
function planetMarker(){
 const site=!p.walk&&!p.trip&&!p.menu?p.missions.target(p):null
 if(site){surfaceMarker(site);return}
 const free=!p.walk&&!p.trip&&!p.landed&&!p.docked&&!p.airborne&&!s.running&&!p.menu&&!p.missions.tracking(p,s)
 beacon.hidden=!free
 if(!free)return
 const inside=pin(space.world.getWorldPosition(V()))
 beacon.classList.toggle('lined',p.nav.aligned>.93)
 const [u,v]=sight(p.nav.dir,s.bearing,s.angle)
 const cue=p.nav.aligned>.93?(s.speedNow>4?'CLOSING':'ON COURSE · THRUST'):Math.abs(u)>Math.abs(v)||p.nav.aligned<0?(u<0?'◂ TURN PORT':'TURN STARBOARD ▸'):v>0?'NOSE UP ▴':'NOSE DOWN ▾'
 beacon.children[1].textContent=p.planet+'  '+kilometres(p.nav.range).toLocaleString('en-US')+' km'
 beacon.children[2].textContent=cue
}
// The city has a marker of its own, so there is always a way home in sight.
const haven2=beacon.cloneNode(true);haven2.id='';haven2.className='beacon city';beacon.after(haven2)
function cityMarker(){
 const n=p.nav.city,free=harbour(p)&&city.shown&&!p.walk&&!p.trip&&!p.landed&&!p.docked&&!p.airborne&&!s.running&&!p.menu&&!p.missions.tracking(p,s)
 haven2.hidden=!free;if(!free)return
 pin(city.city.root.getWorldPosition(V()),haven2)
 haven2.classList.toggle('lined',n.aligned>.93)
 haven2.children[1].textContent='Concord  '+(distance(n.range)*.006).toFixed(1)+' km'
 haven2.children[2].textContent=n.aligned>.93?(s.speedNow>4?'CLOSING':'ON COURSE · THRUST'):'HOME PORT'
}
// Where she is really going, which is not always where the nose points.
const vector=$('vector'),seeing=V()
function flightVector(){
 const a=p.air,on=p.airborne&&!p.trip&&!p.menu&&!p.walk&&!a.hover&&a.sub<1&&a.v>13
 vector.hidden=!on;if(!on)return
 const k=130/Math.hypot(a.v,a.vh,a.slip),run=Math.min(a.v,42+Math.max(0,a.v-42)*.14)/a.v
 seeing.set(a.slip*k,p.out?ship.hull.position.y+a.vh*k/run:cam.position.y+a.vh*k/run,-a.v*k+(p.out?0:cam.position.z)).project(cam)
 vector.hidden=seeing.z>1||Math.abs(seeing.x)>.9||Math.abs(seeing.y)>.9
 vector.style.left=(1+seeing.x)*50+'%';vector.style.top=(1-seeing.y)*50+'%'
 vector.classList.toggle('low',a.vh<-1&&a.agl/-a.vh<4.5&&a.gear<.5)
}
// A named place on the ground, with its bearing off the bow.
function surfaceMarker({x,z,h,name}){
 const a=p.air,dx=x-a.x,dz=z-a.z,c=Math.cos(a.yaw),k=Math.sin(a.yaw),range=Math.hypot(dx,dz)
 const side=dx*c-dz*k,ahead=dx*k+dz*c,turn=Math.atan2(side,-ahead)
 beacon.hidden=false
 pin(V(side,p.out?h:h-a.h,ahead+(p.out?0:26)))
 beacon.classList.toggle('lined',Math.abs(turn)<.12)
 beacon.children[1].textContent=name+'  '+(range*6>9500?(range*.006).toFixed(1)+' km':Math.round(range*6)+' m')
 beacon.children[2].textContent=range<60?(a.h>h+20?'DESCEND ▾':'IN POSITION'):Math.abs(turn)<.12?'ON COURSE':turn<0?'◂ TURN PORT':'TURN STARBOARD ▸'
}
// Places the marker over a point, or at the edge of the view on the side to turn toward.
function pin(point,beacon=$('beacon')){
 const at=point.project(cam),behind=at.z>1
 let x=behind?-at.x:at.x,y=behind?-at.y:at.y
 // Keep clear of the throttle, the gauges and, on the bridge, the console glass.
 const wide=.7,low=p.out?.42:.03,tall=y<0?low:.62
 const inside=!behind&&Math.abs(x)<wide&&Math.abs(y)<tall
 if(!inside){const k=Math.max(Math.abs(x)/wide,Math.abs(y)/tall)||1;x/=k;y/=k}
 beacon.style.left=(1+x)*50+'%';beacon.style.top=(1-y)*50+'%'
 beacon.classList.toggle('edge',!inside)
 beacon.style.setProperty('--turn',Math.atan2(-y*innerHeight,x*innerWidth)+'rad')
 return inside
}
// A place in the city to look from: which way its ground lies, and the turn that levels it.
const basis=new T.Matrix4(),vec=a=>V(...a)
function seen(site,eye){const a=axes(site),q=new T.Quaternion().setFromRotationMatrix(basis.makeBasis(vec(a.x),vec(a.y),vec(a.z)));return {at:site.at,q,back:q.clone().invert(),eye}}
// What the captain's own body does in a disaster: shaken, thrown to the deck, or adrift.
function stagger(dt){
 const {trembling:q=0,loft=0,fall}=p,t=s.t,shake=q*q*(p.walk?1:.55)
 if(shake>.001){
   cam.position.x+=shake*.05*Math.sin(t*37);cam.position.y+=shake*.045*Math.sin(t*43+1);cam.rotation.x+=shake*.022*Math.sin(t*29+2);cam.rotation.z+=shake*.03*Math.sin(t*23);cam.fov+=shake*3
 }
 if(loft>.001){cam.position.y+=loft*(.78+.16*Math.sin(t*.7));cam.rotation.z+=loft*.34*Math.sin(t*.42);cam.rotation.x+=loft*.12*Math.sin(t*.53+1)}
 if(fall){
   // Down in a third of a second, dazed for two, then up on one knee and back to standing.
   fall.t+=dt;const u=clamp(fall.t/.34,0,1),v=clamp((fall.t-2.3)/1.5,0,1),k=u*u*(1-smooth(v)),calm=p.calm?.35:1
   cam.position.y+=(p.levelY+.36-cam.position.y)*k;cam.rotation.z+=fall.side*k*calm*(.82+.05*Math.sin(t*1.9));cam.rotation.x+=k*calm*.2+(u<1?.12*Math.sin(u*PI):0);if(v===1)p.fall=null
 }
}
// Glass, glows and spray near the ship: drawn after the air, so cloud behind them stays behind.
let glassy=[],counted=-9
function foreground(){
 if(s.t-counted>.4||s.t<counted){
   counted=s.t;glassy=[]
   for(const root of [ship.hull,inside.root,fx.fx,land.near,...blaze.roots])root.traverse(o=>{if((o.isMesh||o.isSprite||o.isPoints||o.isLine)&&(Array.isArray(o.material)?o.material[0]:o.material).transparent)glassy.push(o)})
 }
 return glassy
}
function draw(dt){
 const outside=p.out||p.ground,ext=p.out
 const phase=p.trip?p.trip.t/p.trip.duration:0
 const jumping=p.trip?.type==='jump'
 const m=p.motion,wave=viewDynamics(p,s,dt)
 const recoil=s.hit*s.energy
 // Thickness of the cloud the ship is passing through.
 camera.enabled=camera.supported&&p.graphics!=='Performance'&&quality>.7
 const skyward={wind:s.t*.8,cover:stars[p.sector].ground?.cover??.56},cloud=!p.airborne?0:camera.enabled?thickness(camera.tap,p.air.x,p.air.h,p.air.z,skyward):Math.exp(-(((p.air.h-215)/24)**2))+.6*Math.exp(-(((p.air.h-325)/24)**2))
 const rumble=(p.airborne?(cloud*.8+Math.min(1.4,p.air.heat)*1.4+p.air.stall*1.3+Math.min(3,p.air.g)*.22)*.0025:0)+p.nav.spool**3*.0032+(p.burn?.0012:0)+(outside?0:Math.min(1,scars.pull.force*.5)*.0035)
 const jitter=recoil*.043*Math.sin(s.t*50)+rumble*Math.sin(s.t*32)
 const lurch=recoil*Math.sin(s.t*36)
 const air=p.air,planet=p.airborne||p.landed
 const berth=(p.docked||portTrip(p.trip?.type))&&!p.sail&&!p.trip?.sail,moored=p.docked||portTrip(p.trip?.type)
 // For the ears: cloud against the hull, and surf and gulls where the world is alive enough for them.
 p.murk=cloud;p.coast=planet&&stars[p.sector].ground?.woods?shoreline(air.x,air.z):0
 const orbitalY=planet?4.71+air.h:0
 const walking=p.walk&&!outside
 const cameraY=p.seat?1.26:1.69+(p.stand?.rise||0)+(p.walk?.04:0)+(walking?.022*Math.sin(p.stride)*p.bob:0)
 const deckY=p.levelY
 p.rise+=((walking&&!p.ground&&!p.lift?terrace(p.x,p.z,p.deck):0)-p.rise)*(1-Math.exp(-dt*11))
 const density=planet?smooth5((640-air.h)/170):0
 if(land){
   land.land.visible=planet&&air.h<640
   land.forest.update(air.x,air.z,air.h,p.graphics==='Performance'?.25:quality>.7?1:.5)
   const gap=air.h-Math.max(sea,ground(air.x,air.z)),work=p.airborne&&air.sub<=0?clamp(1-(gap-1)/17,0,1)*clamp(air.hover?1:1.4-Math.abs(air.v)/22,0,1):0
   blown+=(work-blown)*(1-Math.exp(-dt*3));land.blow(air.x,air.z,blown,renderer.domElement.height)
   land.under.visible=air.h<.65&&air.h>-.5&&Math.hypot(air.x,air.z)<16
   land.spray.u.age.value+=dt;land.spray.w.time.value=s.t;land.spray.w.from.value.set(air.x,air.h,air.z)
   land.land.rotation.y=-air.yaw
   const c=Math.cos(air.yaw),a=Math.sin(air.yaw)
   land.land.position.set(-air.x*c+air.z*a,outside?0:deckY-6-air.h,-air.x*a-air.z*c+(outside?0:26))
   const u=land.sky.material.uniforms
   heavens.airness.value=smooth((620-air.h)/460);heavens.dip.value=2*Math.sqrt(Math.max(0,air.h+3)*curve)
   u.fade.value=density;u.ice.value=camera.enabled?0:1
   land.moon.material.opacity=.58*density
   vapor.update(p,s,dt,!camera.enabled)
 }
 // Haze: thin and blue up high, pale at the horizon, thick inside cloud, and teal under water.
 const eye=planet?cam.position.y-(outside?0:deckY-6-air.h):9
 const diving=planet&&eye<sea&&ground(air.x,air.z)<sea
 const tint=stars[p.sector].ground?.haze||stars.Vesper.ground.haze
 // With the full pipeline the air is drawn over the finished picture; otherwise this stands in.
 const aerial=planet&&!diving&&camera.enabled&&density>.002
 fog.density=aerial?0:(.00085+.013*cloud)*density
 fog.color.set(tint[0]).lerp(new T.Color(tint[1]),smooth((air.h-60)/240)).lerp(new T.Color(tint[2]),smooth((air.h-330)/240))
 heavens.hazeTint.value.copy(new T.Color(tint[0]).lerp(new T.Color(tint[1]),smooth((air.h-60)/420)*.7).convertLinearToSRGB())
 if(diving){const deep=clamp((sea-eye)/95,0,1);fog.color.set(0x14606f).lerp(new T.Color(0x03141f),deep**.6);fog.density=.0105+.004*deep}
 if(land){land.fade(smooth5((600-air.h)/110),s.t,fog,-air.yaw);land.sky.visible=!diving;land.spray.snow.visible=diving}
 scene.fog=fog;if(!planet)fog.density=0
 scene.background=planet?fog.color:deepSpace
 // Ashore, or in a transit car, everything outside turns to the ground you stand on.
 const car=p.lift?.car?p.lift.pose:null,view=car?seen(car,seatInCar):p.walk&&!outside&&ashore(p.deck)?seen(districts[p.deck-ASHORE].site,[0,deckY,10]):null
 space.sky.visible=density<.999;space.update(s,dt,1-density);if(view)space.sky.quaternion.premultiply(view.back);cinema.update(s,p,dt,wave,density,p.nav)
 space.sky.position.y=planet&&outside?air.h:0
 ship.hull.visible=outside
 ship.hull.position.set(0,orbitalY,0)
 ship.hull.rotation.set(m.pitch+s.heel.x*.5,m.bank*.19,m.bank+s.heel.z,'YXZ')
 if(!planet&&!moored)ship.hull.position.y+=.074*Math.sin(s.t*.73)+.27*wave
 ship.stance(planet?air.gear:0,air.squat)
 if(planet)ship.hull.position.y+=air.squat+(air.sub>0?.22*Math.sin(s.t*.9)*air.sub*(air.sub<1?1:.3):0)
 // The hull stretches along its axis as the field forms and recovers as it collapses.
 const snap=jumping?Math.exp(-(((phase-.1)/.05)**2))+.6*Math.exp(-(((phase-.88)/.045)**2)):0
 ship.hull.scale.set(1-.12*snap,1-.12*snap,1+1.5*snap+.05*p.nav.spool**4)
 ship.update(s,dt,renderer.domElement.height)
 s.port=harbour(p)?'Concord':'Haven';s.home=p.harbour
 haven.update(s,p)
 const wide=city.near>0||city.shown,scale=wide?(ext?2.2:6.5):1;space.sky.scale.setScalar(scale);cam.near=planet?(ext?.5:.05):city.near>.02&&ext?.35:view?.09:.035;cam.far=planet?9400:3400*scale
 inside.root.visible=!outside&&!car;carriages.update(s,p.lift)
 if(!outside)station.update(s,p)
 scars.update(s,p);drama.update(s,p,dt);exposure(dt)
 if(!outside){inside.update(s,p,Math.min(.26,dt));facilities.update(s,p)}
 if(ext){
   // A longer lens as the view backs away flattens perspective, which reads as size.
   const wide=clamp((1-m.zoom)/.9,0,1),far=clamp((m.zoom-1)/3,0,1)
   cam.fov=38+m.angle+wave*23+wide*13-far*8
   const heading=m.az-m.bank*.22,tilt=m.el-m.pitch*.36
   const d=zoomed(Math.max(37,55/cam.aspect,31*Math.abs(Math.sin(m.el))+22)*m.distance,m.zoom,heading,tilt)
   let minHeight=planet&&Math.hypot(air.x,air.z)<30?-orbitalY+2.5:-300
   if(planet&&land&&air.h<330){
     const ax=air.x+Math.sin(heading+air.yaw)*d*Math.cos(tilt),az=air.z+Math.cos(heading+air.yaw)*d*Math.cos(tilt)
     // Stay out of the ground, and on the same side of the water as the ship.
     minHeight=Math.max(minHeight,Math.max(land.elevation(ax,az)+3.5,air.sub<1?sea+1.6:-1e9)-orbitalY)
   }
   let h=Math.max(minHeight,d*Math.sin(tilt))
   if(planet&&air.sub>=1)h=Math.min(h,Math.max(2,sea-2-orbitalY))
   cam.position.set(Math.sin(heading)*d*Math.cos(tilt),orbitalY+h,Math.cos(heading)*d*Math.cos(tilt))
   // Up close, sight along the hull instead of at its centre, so it recedes into depth.
   const along=wide*wide*6.5
   cam.lookAt(-Math.cos(heading)*along*.35,orbitalY+(m.frame+3.14*m.focus)*(1-wide)+.94*wave,-along*Math.abs(Math.sin(heading)))
   if(berth){
      const {stage,close}=dockingState(p)
      const focus=V(13+6*(1-close),0,-5-21*(1-close))
      const dist=Math.max(77,113/cam.aspect)*(1+(1-close)*.27)
      cam.position.copy(focus).add(V(Math.sin(m.az)*Math.cos(m.el),Math.sin(m.el),Math.cos(m.az)*Math.cos(m.el)).multiplyScalar(dist))
      cam.lookAt(focus)
   }
   // Drawn off to a damaged place: the camera swings from its orbit to stand off the hole.
   if(p.watch&&(s.t>p.watch.until||s.perish||berth))p.watch=null
   const w=p.watch;p.watchMix+=((w?1:0)-p.watchMix)*(1-Math.exp(-dt*(w?2.6:2)));if(w)watching=w
   if(watching&&p.watchMix>.003){
     const live=s.frame.wounds.findLast(o=>o.section===watching.section&&o.deep),at=ship.hull.localToWorld(V(...(live?.p||watching.p))),sway=s.t*.05
     const dir=V(...vantage(watching.p,watching.n)).applyAxisAngle(V(0,1,0),Math.sin(sway)*.35).applyQuaternion(ship.hull.quaternion)
     const k=smooth(p.watchMix),from=cam.quaternion.clone();cam.position.lerp(at.clone().addScaledVector(dir,14.5/Math.min(1,cam.aspect)),k);cam.lookAt(at);cam.quaternion.slerpQuaternions(from,cam.quaternion.clone(),k)
     cam.fov+=(36-cam.fov)*k
   }
   if(p.sail)city.clear(cam,p)
   cam.rotateZ(jitter-m.bank*.19)
 }else if(car){
   const lean=.02*Math.sin(s.t*.7);cam.fov=(cam.aspect<1?80:64)*clamp(m.zoom,.38,1.12);cam.position.set(seatInCar[0],seatInCar[1]+.012*Math.sin(s.t*7.3),seatInCar[2]);cam.rotation.set(p.tilt-.03,p.look,lean,'YXZ')
 }else{
   cam.fov=(p.walk?(cam.aspect<1?84:69):(cam.aspect<1?61:49))*clamp(m.zoom,.38,1.12)+wave*12
   cam.position.set(p.x+.08*lurch,p.ground?footing(p.x,p.z)+p.air.h+.39:deckY+p.rise+cameraY+.078*recoil*Math.sin(s.t*48),p.z+.13*lurch+(p.walk?0:s.kick*.115))
   cam.rotation.set(p.tilt+(p.walk?0:m.pitch*.79-.018)-(p.airborne?.062:0),p.look,jitter-s.heel.z*.42-(p.walk?0:m.bank*.57)+(walking?.005*Math.sin(.5*p.stride)*p.bob:0),'YXZ')
   stagger(dt)
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld();blaze.update(s,p,dt,cam.position)
 city.update(s,p,cam,{tall:renderer.domElement.height,away:planet,ashore:view,inHall:!car&&!outside&&p.deck===ASHORE});if(view)city.berthed(ship.hull)
 p.near=facilities.select(p,cam,cam.aspect)
 p.person=inside.people.closest(p,cam)
 if(p.person&&p.near?.action!=='helm'&&(!p.near||!p.near.active||Math.abs(p.person.u-.5)<.082)&&!/^(fault-|hull)/.test(p.near?.action||''))p.near=p.person
 if(p.fall||p.loft>.25)p.near=null
 map(s,p,inside)
 lighting(outside)
 // Near the city her star and her glow take over from the studio key.
 if(ext&&city.near>0&&!planet){const w=city.near;sun.position.sub(sun.target.position).normalize().lerp(city.sun,w).normalize().multiplyScalar(41).add(sun.target.position);ambient.intensity+=.3*w}
 if(!outside){
   const flicker=1-Math.min(.67,recoil*(.53+.47*Math.sin(s.t*31)))
   ambient.intensity*=flicker*(1-.78*p.dark);sun.intensity*=flicker*(1-.85*p.dark)
   // Fire, arcs and the containment field light the room they are in.
   shine.color.set(0xff4830)
   if(p.faultSound.level>.03&&p.faultSound.at){
     shine.position.set(...p.faultSound.at);shine.color.set(p.faultSound.hue)
     shine.intensity+=p.faultSound.level*(p.faultSound.hue===0xff8a3a?34+14*Math.sin(s.t*18)+8*Math.sin(s.t*41):20)
   }
 }
 const id=outside||car?null:p.lift?9:room(p.x,p.z,p.deck),dim=id===2&&p.dim
 if(dim)sun.intensity*=.25
 ceiling.update({id,x:p.x,z:p.z,level:p.levelY,power:Math.max(.17*p.dark,(1-s.blackout*(.72+.2*Math.cos(s.t*23)))*(1-p.strain*(.45+.35*(Math.sin(s.t*13)*Math.sin(s.t*2.9)>.35)))*(1-.86*p.dark)*(dim?.2:s.alert?.62:1)),tint:p.dark>.6?0xff5a44:s.alert?0xff9a86:dim?0xffb87c:undefined},dt)
 // Sunlight takes the colour of the star it comes from.
 daystar.set(stars[p.sector].sky.hue).lerp(white,.5)
 if(outside&&planet){
   ambient.intensity=.62+density*.4;sun.intensity=2.5+1.3*density;sun.color.set(0xfff4e6).multiply(daystar);renderer.toneMappingExposure=.91+.07*density
   ambient.color.set(0xcfe2f5);ambient.groundColor.set(0x77715f)
   // Sunlight fades and turns blue-green with depth.
   if(diving){const light=Math.exp(-Math.max(0,sea-eye)/38);sun.intensity=.25+1.9*light;ambient.intensity=.32+.7*light;sun.color.set(0x9fe3e0);ambient.color.set(0x6fc3cf);ambient.groundColor.set(0x12333c)}
 }else sun.color.set(ext&&!p.landed?0xfff6ea:0xfff2d8)
 // Stars begin to draw out while the drive spools.
 warp.update(phase,Math.max(wave,.2*p.nav.spool**3),!ext,p.graphics)
 fx.fx.visible=!planet&&!moored&&(!p.walk||ext||p.deck===0&&p.z<31)
 fx.update(s,dt,!outside);rescue(p,s)
 const aim=$('target')
 aim.hidden=true
 if(fx.fx.visible&&s.enemy>0){
   let v=fx.hostile.getWorldPosition(V()).project(cam)
   if(Math.abs(v.x)<.96&&Math.abs(v.y)<.94&&v.z<1&&v.z>0){
     aim.hidden=false
     const size=cam.projectionMatrix.elements[5]*innerHeight/(2*fx.hostile.getWorldPosition(V()).distanceTo(cam.position))
     aim.style.width=Math.min(innerWidth*.79,Math.max(54,size*23))+'px'
     aim.style.height=Math.min(innerHeight*.37,Math.max(30,size*9))+'px'
     aim.style.left=(1+v.x)*50+'%';aim.style.top=(1-v.y)*50+'%';aim.classList.toggle('locked',s.locked)
   }
 }
 planetMarker();cityMarker();flightVector();if(!p.walk)flightPanel.update(s,p,landingSite())
 $('wash').style.opacity=Math.max(jumping?.05*wave+.5*Math.exp(-Math.pow((phase-.5)/.043,2)):0,Math.min(.86,drama.white**2)*(p.calm?.4:1),p.lift?.tube?p.lift.fade**(p.lift.beam?5:1):0)
 $('edge').style.opacity=Math.min(.86,s.hit+(s.alert?.21+.09*Math.sin(s.t*4):0))
 // Static orbital lighting can reuse the depth pass between camera movements.
 const change=p.sector+outside+p.deck+String(p.landed)+String(p.airborne)+String(berth)
 if(shadowKey!==change||s.t-shadowT>=(p.graphics==='High detail'?0:.08)&&(!outside||p.trip||planet||moored||Math.abs(m.bank)+Math.abs(m.pitch)>.004)){
   shadowT=s.t
   renderer.shadowMap.needsUpdate=true
   shadowKey=change
 }
 if(p.graphics==='Performance'||car)probe.off()
 else if(!outside)scene.environment=probe.room(volume(id,p.levelY),[p.lift?'lift':id+'/'+p.deck,s.alert,s.blackout>.2||p.dark>.5,dim,p.livery,inside.furnished()].join(),[...inside.people.figures,drama.root])
 else if(planet&&air.h<460)scene.environment=probe.sky(ship.hull.position,[ship.hull])
 else if(ext&&p.sail){if(!probe.map||beat++%9===0)probe.sky(ship.hull.position,[ship.hull]);scene.environment=probe.map}
 else probe.off()
 const fine=p.graphics==='High detail'
 camera.render(scene,cam,{strength:outside?.55:.34,strain:wave+recoil*.6,time:s.t,contact:outside?1.5:.42,
   weather:aerial?{...skyward,star:daystar,land:land.land,clear:outside?0:19,strength:density,near:foreground(),steps:fine?72:48,scale:fine?2:3}:null})
 hud(s,p);updateGlass(s,p,tucked)
}
// One step of flight through air or water, and what the ship and crew notice of it.
const surroundings={ground,get drive(){return s.hp.drive/100},assist:true}
function atmosphere(stick,dt){
 const a=p.air,before=a.h,was=helmsman.before()
 for(const {kind,power,damage=0,sink=0,drift=0} of fly(a,stick,surroundings,dt)){
   if(kind==='splash'||kind==='surface'){land.spray.burst(power);sound(kind);if(power>.9)sound('hit')}
   if(kind==='touch'||kind==='crash')helmsman.touch({sink,drift})
   if(kind==='touch'){land.spray.burst(.35+power*.4,true);sound('touch')}
   if(kind==='crash'){land.spray.burst(1.3,true);sound('hit');sound('crash');s.say('Hard landing · Damage control to all decks',4)}
   if(damage>1){s.jolt(damage,kind);if(kind!=='crash')s.say(kind==='splash'?'Hard water entry':a.gear<.6?'Belly landing':'Heavy touchdown',2.4)}
   s.hit=Math.max(s.hit,Math.min(1,power*.5))
 }
 helmsman.after(was);toll(a,s,dt)
 if(a.gearDown!==p.legs){p.legs=a.gearDown;if(Math.abs(a.gear-(a.gearDown?1:0))>.3)sound('gear')}
 // High cloud hides the stars, so the sky can turn to where a climb will need it.
 if(a.h<450)Object.assign(s,clearance(p.nav))
 if(before>=620&&a.h<620)sound('entry')
 for(const deck of [330,215])if((before-deck)*(a.h-deck)<0)sound('gust')
 if(settled(a)&&p.motion.target===0){
   p.airborne=false;p.landed=true;const t=helmsman.arrived()
   s.say('Touchdown'+(p.onPad?' · Pad 07':'')+' · '+t.word,4);sound('ok')
 }
 if(a.escape){p.auto=null;p.lever=0;leaveAir(p);s.say('Clear of the atmosphere · '+p.sector);sound('ok')}
}
let last=0,consoleFrame=0,beat=0
function frame(ms){
 let dt=last?clamp((ms-last)/1000,0,.65):0;last=ms
 if(!p.menu&&p.graphics==='Adaptive'){
   if(dt>.19&&quality>.64&&ms>950){quality=.61;renderer.shadowMap.enabled=false;resize()}
   if(dt>.041){slow+=dt>.125?3:1;fast=0}else{slow=Math.max(0,slow-1);if(dt<.021)fast++}
   if(slow>=15&&quality>.55){
     quality=Math.max(.55,quality-.15);slow=0;resize()
     if(quality<.63)renderer.shadowMap.enabled=false
   }else if(fast>350&&quality<1){quality=Math.min(1,quality+.1);if(quality>.8&&!renderer.shadowMap.enabled){renderer.shadowMap.enabled=true;shadowKey=null}fast=0;resize()}
 }
 const beforeX=p.x,beforeZ=p.z
 const ctrl=input.read(Math.min(.12,dt),p.dz)
 if(p.menu&&!live.has(p.menu)&&!$('load').hidden){draw(0);$('load').hidden=true}
 if(p.menu&&!live.has(p.menu)){requestAnimationFrame(frame);return}
 if(p.menu)dt*=.25
 dt*=p.pace??1                         // a blow close by stretches time for a moment
 const running=s.running
 // Flight pitch follows a yoke when inverted: push to dive, pull to climb.
 const pitch=(ctrl.y||0)*(p.invert?-1:1)
 if(p.stand)stepOut(dt)
 else if(p.lift)ride(dt)
 else if(p.trip)advanceTrip(dt,ctrl)
 else if(!p.menu){
   // Mass takes time to move. Guidance keeps its crisper response for precise stops, and
   // the burn holds the drives above their rating for as long as the core stays cool.
   if(p.landed&&!p.walk&&(p.motion.target>0||p.lever>.1||ctrl.step>0)){openLand();p.motion.target=0;p.touchdown=null;helmsman.engage('lift');sound('thrust');s.say('Lift off',2)}
   s.compass=p.airborne||p.landed?-p.air.yaw:null
   const burning=p.burn;p.burn=!!(ctrl.burn||ctrl.aim&&!s.running)&&!p.walk&&!p.landed&&!p.docked&&!(p.airborne&&p.air.hover)&&s.heat<85;s.surge=p.burn;if(p.burn&&!burning)sound('ignite')
   const goal=p.burn?130:p.motion.target
   s.speed=ease(s.speed,goal,p.missions.guided||s.running?2.24:p.burn?1.5:goal>s.speed?.95:1.45,dt)
   if(Math.abs(p.motion.target-s.speed)<.05)s.speed=p.motion.target
   if(p.walk)walk(Math.min(.28,dt),ctrl.x||0,ctrl.y||0)
   else if(p.airborne){
     atmosphere(helmsman.stick(ctrl,pitch,dt),dt)
   }
   else if(!p.landed&&!p.docked){
     if(p.nav.clear&&(Math.abs(ctrl.x||0)+Math.abs(pitch)>.1||steerTo(s,p.nav.clear,dt)<.03))p.nav.clear=null
     flySpace(p,s,{...ctrl,y:pitch},dt)
     const held=s.running||p.nav.charging||p.missions.tracking(p,s)||p.missions.working
     const air=closeRange(p.nav,s,dt,held)
     if(stars[p.sector].giant){if(p.nav.range<.05)skim()}
     else if(air){
       openLand();meetAir(p);sound('entry')
       s.say('Atmospheric interface · Keep the glide shallow',4)
     }
     if(harbour(p)&&!p.airborne&&closeCity(p.nav.city,s,dt,held)){setSail(p,s,'dock',true);s.say('Concord Control · Berth 07 is yours',3)}
     // Under fire the drive takes longer to charge, and every hit that gets through sets it back.
     s.escaping=!!s.battle&&p.nav.charging
     if(s.setback){p.nav.spool=Math.max(0,p.nav.spool-s.setback);s.setback=0}
     if(spool(p.nav,s.battle?dt*2.4/battleSpool:dt,!blocked('jump'))){travel('jump');s.battle?.finish(s,'escaped')}
     if(ctrl.aim&&s.enemy)s.locked=true
   }
 }
 if(!p.menu){
   const open=!p.landed&&!p.docked&&!p.airborne&&!p.trip&&!s.perish&&!s.failed,news=weather(p.sky,p.sector,s,{open:open&&!s.running,dt})
   s.veil=!!p.sky.veil;if(news.say)s.say(news.say,4);if(news.cue)sound(news.cue);if(news.attack&&!p.stand&&!p.lift){s.say('Raiders · They were waiting',3);s.engage('skirmish')}
 }
 if(!p.menu)p.missions.update(p,s,dt,ctrl)
 s.update(dt,!p.walk&&!p.trip&&!p.landed&&!p.airborne&&!p.docked&&ctrl.fire)
 followDamage()
 // Cut to a slow outside camera when the ship is lost: her end should be seen, not read about.
 const aboard=s.perish&&s.perish<5.2&&p.walk&&!p.out&&!p.ground&&!p.lift
 if(aboard&&p.menu)menu('')
 if(s.perish&&!p.watching&&!aboard){p.watching=true;menu('');helm();flip(true);p.orbit=2.3;p.elev=.42;p.zoom=p.motion.zoom=1.6}
 if(p.watching){if(s.perish){p.orbit+=dt*.055;p.motion.target=0}else p.watching=false}
 if(s.running!==running&&p.menu==='systems')drawMenu(s,p,true)
 if(s.report&&!s.failed&&!s.perish&&!s.reported&&s.t>=(s.debriefAt??=s.t+3.4)&&!p.trip&&!p.menu){s.reported=true;menu('debrief')}
 if(s.failed){if(p.airborne){p.airborne=false;p.trip=p.auto=null;p.air=skyState();p.motion.target=s.speed=0}menu('failed')}
 if(p.report&&s.t-p.survey>=5){
   if(!p.trip&&p.planet===p.report){
     s.say(p.planet+' · '+stars[p.sector].survey,5)
     sound('ok')
   }
   p.report=null
 }
 if(p.scan>=0&&s.t-p.scan>=3.8){p.scan=-100;s.say(s.o2>77?'Scan complete · Cabin air stable':'Scan complete · Check life support');sound('ok')}
 let nearby=''
 p.nearSteps=null
 const pan=(x,z)=>clamp(((x-p.x)*Math.cos(p.look)-(z-p.z)*Math.sin(p.look))/Math.max(1,Math.hypot(x-p.x,z-p.z)),-1,1)
 if(!p.out&&!p.ground){
   for(let o of inside.doors)if(o.d===p.deck&&o.open>.2&&Math.hypot(o.x-p.x,o.z-p.z)<4.25){
     nearby+=o.x+'-'+o.z;p.doorPan=pan(o.x,o.z)
   }
   for(let o of inside.people.walkers)if(o.d===p.deck&&o.g.visible&&o.pace>.45){
     const {x,z}=o.g.position,dist=Math.hypot(p.x-x,p.z-z)
     if(dist<6.1&&(!p.nearSteps||dist<p.nearSteps.dist)){
       p.nearSteps={dist,pan:pan(x,z),gain:.255*(1-dist/6.1)}
     }
   }
 }
 audio.update(s,p.walk&&(beforeX!==p.x||beforeZ!==p.z),nearby)
 // Leave GPU time to the live controls while the scene is behind the console.
 if(p.menu==='systems'&&ms-consoleFrame<110)drawConsole(s,p)
 else{consoleFrame=ms;draw(dt)}
 $('load').hidden=true;foresee(dt)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
// The drawings for the larger decks arrive in the background, ready for the first lift ride.
setTimeout(()=>inside.fetch(),4000)
