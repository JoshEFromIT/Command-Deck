import {Missions} from './missions.js'
import {rescuePod} from './rescue.js'
import {installGlass,updateGlass} from './glass.js'
import {drawConsole} from './engineering.js'
import {filmicFX} from './cinema.js'
import {entryFX} from './entry.js'
import {lens} from './lens.js'
import {reflections} from './rigs.js'
import {probes} from './probe.js'
import {radiance} from './radiance.js'
import {fixtures} from './fixtures.js'
import {volume,zones,opening,facing} from './rooms.js'
import {damageArt} from './faults.js'
import {theatre} from './stage.js'
import {trouble,following,reachable,vantage,alarm} from './trouble.js'
import {endpoint,route,approachAngle,platform} from './passage.js'
import {deckMap} from './deckmap.js'
import {skyState,motionState,viewDynamics,flySpace,hands,making,smooth5,ease,zoomed,zoomBy} from './motion.js'
import {thrusterState,work} from './thrusters.js'
import {jets} from './jets.js'
import {startApproach,advance,atmosphericFX,meetAir,leaveAir,clearance} from './approach.js'
import {conn} from './conn.js'
import {notched} from './lever.js'
import {chaser,chase,modes as chaseModes} from './follow.js'
import {gunner,reading} from './gunner.js'
import {strike as seek} from './gunnery.js'
import {siege} from './siege.js'
import {collide,hull as touchShape} from './collide.js'
import {crash,scraping} from './crash.js'
import {raised,spring} from './perch.js'
import {offTown,plan} from './capital.js'
import {climate,weathering,lightAt,falling,around,toneOf,forecast,skyOf,choices as skyChoices,hours,lit as strokeLight} from './climate.js'
import {tempest} from './tempest.js'
import {flightDeck} from './flightdeck.js'
import {pad as landingPad,guide as bearings} from './glide.js'
import {summary} from './tally.js'
import {fly,toggle,toll,settled,sea,orbital} from './aero.js'
import {ground,over,shoreline} from './world.js'
import {folding,needed,overlays,remembered,turn as turnDisplay,words as displayWords} from './hud.js'
import {wear,next} from './livery.js'
import {rained} from './plating.js'
import {flora} from './grove.js'
import {breeze} from './woods.js'
import {navState,closeRange,steerTo,spool} from './helm.js'
import {dockingState,portTrip,entryTrip,harbor,smooth} from './harbor.js'
import {cityView} from './berth.js'
import {cityState,closeCity,setSail,passage,breakOff,harbour} from './harbourmaster.js'
import {stars,charted,nextHop,linked,planetOf,home as homeSystem,weather,weatherState} from './stars.js'
import {amenities} from './amenities.js'
import {T,PI,V} from './art.js'
import {Ship,clamp,room,entries,sites,systems,decks,levels,where,places,limit} from './ship.js'
import {universe,cruiser,weaponry,warpEffect,home} from './space.js'
import {landscape} from './surface.js'
import {proceed} from './jobs.js'
import {meter} from './meter.js'
import {pacer,beat,share} from './pace.js'
import {placing} from './places.js'
import {rehearsal} from './rehearsal.js'
import {arrived} from './models.js'
import {supply,soon} from './supply.js'
import {start} from './start.js'
import {shared as town} from './masonry.js'
import {heavens,level,fallen,curve,sunward,thickness,paintSky,weathered} from './air.js'
import {interior} from './interior.js'
import {spotOn,strikes,severities} from './structure.js'
import {battleSpool} from './battle.js'
import {displays,floorAt} from './displays.js'
import {rise as terrace,FIRST,ASHORE,ashore} from './floors.js'
import {districts,axes} from './districts.js'
import {trip as transitTrip,harbourStop} from './transit.js'
import {carriage,eye as seatInCar} from './carriage.js'
import {duties} from './duties.js'
import {shipAudio,alarms} from './sound.js'
import {controls} from './controls.js'
import {refusal,situation,swaps,slots} from './orders.js'
import {installWheel,drawWheel,point,reach as onWheel,turnPage,chosen} from './wheel.js'
import {clamshell} from './clamshell.js'
import {layouts,pages as instruments} from './fold.js'
import {marks} from './marks.js'
import {exact} from './exact.js'
import {fullscreen} from './fullscreen.js'
import {installScreen,drawScreen} from './screen.js'
import {drawMenu,refreshMenu,moveChoice,choice,highlight} from './ui.js'

const $=id=>document.getElementById(id)
const p={map:false,display:'quiet',wheel:{page:'helm',at:-1},tips:{},stirred:0,page:'flight',stand:null,officer:0,ambience:true,alarms:true,openBay:false,bay:-10,survey:-100,report:null,docked:false,airborne:false,air:skyState(),gaze:null,vx:0,vz:0,stride:0,bob:0,near:null,
  instant:false,brisk:false,dim:false,scan:-100,coffee:-100,filter:-100,seat:null,route:null,out:true,walk:false,ground:false,deck:0,levelY:0,rise:0,hold:false,x:0,z:26.45,look:0,tilt:0,
  orbit:Math.atan2(home.x,home.z),elev:Math.asin(home.y),sector:'Vesper',planet:'Caldera',landed:false,trip:null,lift:null,
  menu:'',pad:false,graphics:'Adaptive',volume:.60,unlocked:false,choice:0,invert:true,burn:false,nav:navState(),sens:1,dz:.16,sound:true}
p.motion=motionState(p);p.follow=true;p.dark=p.loft=p.trembling=0;p.pace=1;p.chase=chaser();p.film=false;p.board=p.guard=true;p.clime=climate();p.weather='Changing';p.hour='Day';p.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;p.watch=null;p.watchMix=0;p.force=1;p.live=p.aim=false
let checkpoint
try{checkpoint=window.localStorage;p.follow=checkpoint.getItem('meridian.follow')!=='off';p.board=checkpoint.getItem('meridian.board')!=='off';p.guard=checkpoint.getItem('meridian.guard')!=='off';const w=checkpoint.getItem('meridian.weather'),o=checkpoint.getItem('meridian.hour');if(skyChoices.includes(w))p.weather=w;if(o in hours)p.hour=o;const m=checkpoint.getItem('meridian.motion');p.transfer=checkpoint.getItem('meridian.transfer')||'Transit car';if(m)p.calm=m==='gentle';p.alarm=checkpoint.getItem('meridian.alarm');p.chase.mode=checkpoint.getItem('meridian.shots')||p.chase.mode;p.meter=checkpoint.getItem('meridian.meter')==='on';p.steps=checkpoint.getItem('meridian.steps')!=='straight';p.harbour=checkpoint.getItem('meridian.harbour')}catch{}
if(p.harbour!=='Haven')p.harbour='Concord'
p.fingers=matchMedia('(pointer:coarse)').matches;p.display=remembered(checkpoint);try{Object.assign(p.tips,JSON.parse(checkpoint?.getItem('meridian.tips')||'{}'))}catch{}
p.auto=p.landing=p.touch=p.touchdown=p.called=null;p.lever=0;p.slide=false;p.jets=thrusterState();p.nav.city=cityState();p.sail=null;p.dest='Lyra';p.course=null;p.sky=weatherState();p.visited=new Set([homeSystem])
try{for(const k of JSON.parse(checkpoint?.getItem('meridian.charts')||'[]'))if(k in stars)p.visited.add(k)}catch{}
if(!(p.alarm in alarms))p.alarm='Deep horn'
p.missions=new Missions(checkpoint)
let savedLevel;try{savedLevel=checkpoint?.getItem('meridian.damage')}catch{}
const audio=shipAudio(p),{sound,unlock}=audio
const s=new Ship(sound);s.grade(savedLevel)
const helmsman=conn(p,s,{sound:(...a)=>sound(...a),store:checkpoint}),tactical=gunner(p,s,{sound:(...a)=>sound(...a),town:()=>p.below()}),flightPanel=flightDeck($('deckpanel'))
// Where the pilot is being guided to: the mission's landing place if it has one, or the pad.
p.marks=()=>[landingPad,landingSite()]
const landingSite=()=>{if(p.landing)return p.landing.site;const l=p.missions.active&&p.missions.leg;return l&&l.goal==='land'&&l.sector===p.sector?l.site:landingPad}
const scene=new T.Scene();placing(scene)
const cam=new T.PerspectiveCamera(40,1,.035,3400)
const renderer=exact(new T.WebGLRenderer({canvas:$('world'),antialias:false,depth:false,stencil:false,powerPreference:'high-performance'}))   // the lens smooths the edges and keeps the depth
renderer.debug.checkShaderErrors=/^(localhost|127\.)/.test(location.hostname)      // asking costs time, and only a developer reads the answer
// A phone may take the graphics chip away from a page in the background. What was sent there is
// lost, and much of it was not kept, so the page starts again; the voyage is stored.
$('world').addEventListener('webglcontextlost',e=>{
 e.preventDefault();const again=()=>location.reload();if(document.hidden)return document.addEventListener('visibilitychange',again,{once:true})
 $('load').hidden=false;$('load').dataset.said=1;$('load').querySelector('small').textContent='The picture was lost · Starting again';setTimeout(again,1200)
})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.055
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xfff2d8,3.1),ambient=new T.HemisphereLight(0xe1efff,0x7a91b4,1.47),bounce=new T.DirectionalLight(0xd6e1da,1.36)
scene.add(sun,ambient,bounce,sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.027;sun.shadow.bias=-.00022
// To do without shadows, every point is told that it lies outside their map. Switching them off would
// have every shader made anew, and stop the game for seconds on just the machine that is too slow already.
const shadeless=new T.Matrix4().set(0,0,0,9,0,0,0,9,0,0,0,9,0,0,0,1)
bounce.position.set(3,4,9)
const shine=new T.PointLight(0xff4830,0,24)
scene.add(shine)
const prefilter=new T.PMREMGenerator(renderer),rigs=reflections(prefilter),camera=lens(renderer),probe=probes(renderer,scene,prefilter),ceiling=fixtures(scene),glow=radiance(renderer)
scene.environment=rigs.space
if(document.fonts)await Promise.all(['22px Michroma','500 22px "Inter Tight"','600 22px "Inter Tight"'].map(f=>document.fonts.load(f))).catch(()=>{})
const space=universe(scene),ship=cruiser(scene),station=displays(),inside=interior(scene,station.screens),fx=weaponry(scene,ship.hull,ceiling),warp=warpEffect(scene)
installScreen(()=>keep('tips',JSON.stringify(p.tips)));installWheel();installGlass(station)
// The page in one piece, or in two halves with the helm below the fold.
const helmBelow=clamshell({station,store:checkpoint,changed:()=>resize()});p.layout='full';try{const v=checkpoint?.getItem('meridian.layout');if(v in layouts&&(v!=='fold'||helmBelow.follows))p.layout=v}catch{}
station.pilot.panel=p.panel=$('deckpanel');station.pilot.guide=()=>{const g=landingSite();return {...bearings(p.air,g),name:g.name}}
const facilities=amenities(inside,station),haven=harbor(scene,ship.hull),city=cityView(scene),map=deckMap($('map'))
const rescue=rescuePod(scene,inside)
const scars=damageArt(inside),drama=theatre(inside,{say:(line,time)=>s.say(line,time),sound:audio.cue}),cinema=filmicFX(scene,ship,space,ceiling),plumes=jets(ship.hull),blaze=entryFX(scene,ship.hull,ceiling)
let vapor
const fog=new T.FogExp2(0xf5d6c1,.0055)
let watching=null,shadowKey=null,shadowT=-1;const pace=pacer({size:p.fingers?.88:1}),due=beat();let land=null,altitude=0,sunMode='',idle=0,blown=0,field=null,storm=null;const daystar=new T.Color(),white=new T.Color(1,1,1)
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
function* groundwork(){
 const made=yield*landscape();scene.add(made.land);made.land.visible=false
 vapor=atmosphericFX(scene,made,ship.hull);yield;field=siege(made);yield;storm=tempest(made.near,matchMedia('(pointer:coarse)').matches?1700:2600);land=made;touchShape()
}
let works=null
// Without a limit the land is there at once. With one, it is false as long as there is more to build.
function openLand(ms){
 if(!land&&!proceed(works??=groundwork(),ms).done)return false
 if(land.world===p.sector)return true
 // Each world keeps what has been done to its city for as long as the voyage lasts.
 const {ground:look}=stars[p.sector];land.world=p.sector;land.setBiome(look,p.sector);field.visit(p.sector,look.city,look.glow?.8:.2);return true
}
// The state of the city below, for the weapons, the damage board and the log.
p.below=()=>p.airborne||p.landed?field?.town:null
// Leaving the air, the log takes down what was lost there since the last time.
function noteLosses(){const t=field?.town;if(!t||t.toll.since===null||t.noted===t.toll.last)return;t.noted=t.toll.last;s.log.unshift({h:s.hab.hour,text:summary(t)})}
function rebuild(){field.forget(p.sector);land.world=null;openLand();s.say(field.town.name+' · Rebuilt',2.4)}
// Quiet frames go toward what will be seen next, so that arriving there costs nothing: the bridge,
// the smaller decks, the cloud, a slice at a time, the land once the planet is near, the pictures
// of its trees, and then everything else that has come into the scene since the last look.
const ready=rehearsal(renderer,camera,scene,cam);let looked=0,unpacked=null
const fromAbove=()=>p.graphics==='High detail'?2048:p.graphics==='Performance'?512:1024
// What an arrival needs besides the land: the city seen from above, the smoke, the shade of the trees.
function unpack(){
 if(!land||unpacked===land.world||!land.forest.book.ready)return false
 unpacked=land.world;land.city.see(cam,land.land,renderer,fromAbove());field.prepare(renderer);land.forest.shade(renderer,{x:0,z:0},true);return true
}
// In the order in which it will be seen. Each takes about `ms`, or no time at all while it has to
// wait for a file or a shader, so that the next has its turn.
const nearby=()=>p.nav.range<.7&&!stars[p.sector].giant;let sighted=false
// The land is begun when the planet is near, or when everything else is done.
function shore(ms){
 const near=nearby();if(near?sighted:land||s.t<25||stars[p.sector].giant)return
 if(openLand(ms)){ready.add(land.land,near?soon.bridge:soon.near);sighted=near}
}
// Concord goes up in quiet frames, and is seen from afar once everything about her has been rehearsed.
function port(ms){if(!harbour(p)||city.met||city.work(ms))return;foreseen();if(!ready.left(soon.bridge,city.city.root))city.meet()}
// Works out the lamps of a deck before anyone stands on it.
const brighten=(deck,ms)=>{if(p.graphics!=='Performance')glow.foresee(lampsOf(deck),ms)}
// The deck the captain is walking to the lift for is built, unpacked and lit on the way there.
const onward=[(deck,ms)=>{if(!inside.built.has(deck)){inside.fetch();inside.prepare(deck,ms)}},(deck,ms)=>ready.work(ms,soon.near),brighten]
 .map(job=>ms=>{const to=p.route?.lift?.to;if(to!==undefined)job(to,ms)})
const first=[ms=>inside.work(ms,0),ms=>ready.work(ms,soon.bridge),()=>glow.warm(),ms=>brighten(0,ms),port],
 aboard=[ms=>inside.work(ms),ms=>ready.work(ms,soon.near)],
 arrival=[shore,ms=>p.graphics!=='Performance'&&camera.prepare(1),ms=>land?.forest.book.develop(renderer,4),unpack,()=>camera.warm()],
 rest=ms=>ready.work(ms)
function foreseen(){
 for(const [root,rank] of arrived.splice(0))ready.add(root,rank)
 const town=city.finished();if(town)ready.add(town,soon.bridge)
 for(const deck of inside.finished())ready.add(deck,deck===inside.levels[0]?soon.bridge:soon.near)
}
function foresee(dt){
 foreseen()
 // A deck that was just built is unpacked before the doors open. From the car nothing of it is to be seen yet.
 if(p.lift){ready.work(share(dt)-1,soon.near);if(p.lift.car)brighten(p.lift.to,share(dt));return}
 if(p.trip&&!entryTrip(p.trip.type)||s.battle||s.running)return
 // A few thousandths of a second in each frame, and more where the frames are long anyway: a slow
 // machine is to be ready in half a minute as well.
 const end=performance.now()+clamp(dt*130,3,40)
 for(const job of [...onward,...first,...nearby()?arrival:aboard,...nearby()?aboard:arrival,rest]){job(end-performance.now());if(performance.now()>end)return}
 if(s.t>looked){looked=s.t+6;ready.add(scene)}
}
// A cut to a deck that is not ready yet waits for it. The last picture stays meanwhile, and after a
// few seconds the new one opens as it is.
const bright=deck=>p.graphics==='Performance'||glow.lit(deck)
let showing=null,since=0,lined=0
function held(){
 const deck=p.out||p.ground?null:p.deck,now=performance.now()
 if(deck!==showing){showing=deck;since=now;lined=0}
 if(!since)return false
 const wait=now-since,open=()=>{since=0;$('hold').hidden=true;return false}
 if(deck===null||p.lift||wait>6000)return open()
 if(!inside.built.has(deck)){inside.fetch();inside.prepare(deck,24)}
 if(inside.built.has(deck)&&!ready.work(24,soon.now)){
   // Everything takes its place there without a picture, and what is in sight goes first. More may
   // have come in while that was made ready, so there is a second look round before it is shown.
   if(lined++<2){foreseen();draw(0,true);ready.add(scene,soon.now,true)}
   else if(!bright(deck))draw(0,true)
   if(!ready.left(soon.now)&&bright(deck))return open()
 }
 if(wait>300){$('hold').hidden=false;$('hold').textContent=where(deck)+' · Coming on line'}
 return true
}
// Behind the title only what the first picture shows is made ready, so that she flies as soon as
// possible. The rest is lined up in the order it will be seen, and its files are already travelling.
async function prologue(){
 const until=performance.now()+15000
 try{
   draw(0,true);ready.add(scene,soon.first,true);while(fx.muster());
   ready.add(fx.fx,soon.near)
   for(let all=ready.left(soon.first),more=true;more&&performance.now()<until;await new Promise(r=>requestAnimationFrame(r))){
     more=camera.warm(false);const left=ready.work(20,soon.first);more||=left>0
     start.made=1-left/Math.max(1,all)
   }
 }catch(e){console.warn('No rehearsal',e.message)}        // she flies without it, only less smoothly at first
 requestAnimationFrame(frame)
}
let fitted=0,blank=false
function resize(){
 fitted=innerWidth*1e5+innerHeight;blank=true
 const {kind,can,view}=helmBelow.fit(p.layout),{wide,high}=p.view=view;p.clam=kind;p.halves=can
 // Half a page has few points, so it can have more pixels to each of them for the same work.
 renderer.setPixelRatio((p.graphics==='Performance'?.64:p.graphics==='Adaptive'?pace.size:1)*Math.min(devicePixelRatio,kind?2.2:1.68,Math.sqrt((p.graphics==='High detail'?2900000:1850000)/(wide*high))))
 renderer.setSize(wide,high,false)
 $('world').style.width=wide+'px';$('world').style.height=high+'px'
 cam.aspect=wide/high;p.tall=cam.aspect<.9||!!kind&&wide<520     // too narrow for the ends of the main viewer, or too small to read them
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
// Whether something of the deck ahead is still to be unpacked, or its lamps are not on yet. After six
// seconds it has to do as it is.
const unready=(r,dt)=>(r.late=(r.late||0)+dt)<6&&(ready.left(soon.near,inside.levels[r.to])>0||!bright(r.to))
// Everything about the trip on one clock: fade out, ride, set down, fade in.
function carried(dt){
 const r=p.lift;r.time+=dt;let t=r.time-r.before
 if(t>=0&&!r.landed){
   r.landed=true;p.deck=r.to;p.levelY=-6*r.to;p.tilt=0;[p.x,p.z]=ashore(r.to)?[0,41.5]:platform;p.look=0;r.at=[p.x,p.levelY,p.z];r.arrive=ashore(r.to)?0:-PI/2
   if(r.beam)p.look=r.arrive
 }
 // Between the car and the platform nothing is seen: the moment to finish what is not ready.
 if(r.landed&&t>=r.span&&!r.open&&!(r.open=!unready(r,dt)))r.time=r.before+(t=r.span)
 r.car=!r.beam&&t>=0&&t<r.span;r.run=clamp((t-.45)/Math.max(.1,r.span-.9),0,1);r.left=r.span-t;r.pose=r.car?r.way.pose(t):null
 if(!r.beam&&r.landed&&t>=r.span&&!r.out){r.out=true;p.look=r.arrive;p.tilt=0;sound('door')}
 r.fade=t<0?smooth(r.time/r.before):r.car?r.pose.fade:1-smooth((t-r.span)/r.after)
 if(t>=r.span+r.after){
   p.lift=null;s.say(ashore(p.deck)?levels[p.deck]+' · '+districts[p.deck-ASHORE].note:'Arrivals hall · Berth 07',3)
   if(r.continueTo)beginWalk(r.continueTo)
 }
}
// The lever sets thrust under way, and a rate of climb on the ground or in the hover.
// `p.grip` is where the hand has it, and what the page draws; `beyond` is set above full thrust, up to 2 in the gate.
function lever(v,setting,{fresh,beyond}={}){
 if(p.menu)v=null
 if(!helmsman.lever(v,fresh))setThrust(setting)
 if(v===null){p.grip=null;return}
 p.grip=helmsman.lifting()?.5+.5*p.lever:beyond??notched(v);p.nav.gated=beyond>1.5
}
function setThrust(next){
 if(p.walk||p.docked||p.trip||p.menu||helmsman.lifting()||next===p.motion.target)return
 if(p.auto&&p.auto.name!=='hold')helmsman.release()
 p.missions.assist=p.nav.gated=false;p.motion.target=next;sound('shift')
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
// A gas giant has no ground. A pass through the cloud tops fills the cells, and warms the core.
function skim(){
 p.nav.range=.09;p.nav.rate=Math.max(.05,p.nav.rate);if(s.t<(p.skimmed||0)+6)return
 p.skimmed=s.t;s.cells=Math.min(120,s.cells+30);s.heat=Math.min(108,s.heat+14);s.hit=Math.max(s.hit,.35);sound('gust');s.say('Cloud tops · Shield cells '+Math.round(s.cells)+' of 120',3)
}
// One latch for every hyperdrive control: engage to spool up, again to stand down.
function hyperdrive(on=!p.nav.charging){
 if(on===p.nav.charging)return
 if(on){
   const reason=refusal('jump',s,p)
   if(reason){s.say(reason);return}
   p.missions.assist=false;sound('latch');sound('warp')
   s.say('Hyperdrive spooling · '+p.dest,3)
 }else{sound('latch');s.say('Hyperdrive stood down',1.5)}
 p.nav.charging=p.nav.gated=on
}
// Missions and menus depart through here, so a jump always spools first.
function depart(type){
 if(type==='jump'){const l=p.missions.leg;if(p.missions.active&&l&&l.sector!==p.sector)plotCourse(l.sector);hyperdrive()}
 else travel(type)
}
function travel(type){
 const reason=p.walk&&!p.out&&ashore(p.deck)?'Return to Meridian first · Take the transit':refusal(type,s,p)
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
// A place on the page as the camera counts it.
const onPicture=(x,y)=>new T.Vector2(x/p.view.wide*2-1,1-y/p.view.high*2)
// Where a tap lands on the hull, in the ship's own frame.
function strikeHull(x,y){
 ray.setFromCamera(onPicture(x,y),cam);ray.far=Infinity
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
// ---- Orders. A press goes through three steps: what the key means where the ship is now, then
// the menu or wheel that is open, if any, and last the order itself. Each order is one function
// in a table, so the wheel, the bar, a key and a gamepad button all end in the same place.
const live=new Set(['systems','trial','structure','compartments','tally','orders'])
// A gamepad's triggers brake and turn in the air, so they give no orders there; the D-pad does.
const aloft={fire:'',aim:'',deck:'hold',jump:'arms'},inAir={auto:'hover',fire:'arms',torpedo:'arms',aim:'hold',lock:'gear',boost:'heatshield',drill:'arms'}
// With the weapons armed, the keys next to the stick belong to them.
const armed={keys:{fire:'fire',torpedo:'torpedo',lock:'target',cruise:'missile',back:'rail',drill:'arms'},pad:{fire:'fire',torpedo:'torpedo',lock:'missile',back:'rail',aim:'target',jump:'arms'}}
function meaning(k){
 if(p.trip)return {lock:'manual',accept:'skip'}[k]??k
 if(s.battle&&swaps[k]&&!(k==='lock'&&p.walk&&p.near))return swaps[k]
 // With nobody to shoot at, the auto-fire key hands the stick to the thrusters.
 if(k==='auto'&&!s.combat&&situation(s,p)==='space')return 'thrusters'
 if(!p.airborne||p.walk)return k
 const weapon=p.guns.armed&&armed[p.pad?'pad':'keys'][k];if(weapon)return weapon
 if(p.pad)k=aloft[k]??k
 if(k==='accept')return p.landing?'proceed':['land','orbit'].includes(p.auto?.name)?'skip':k
 return inAir[k]??k
}
const silent=new Set(['fire','torpedo','missile','rail','target','arms','up','down','left','right','plus','minus','aim','yawl','yawr','rise','sink'])
function act(k){
 if(!p.menu)k=meaning(k)
 if(!k)return
 if(!silent.has(k))sound('tick')
 if(k.startsWith('stop-')){visitStop(+k.slice(5));return}
 if(k==='audio'){p.sound=!p.sound;unlock();audio.volume();sound('ok');if(p.menu)drawMenu(s,p,true);return}
 if(p.menu==='orders'){turnWheel(k);return}
 if(p.menu){k=choose(k);if(!k)return;menu('')}
 command(k)
}
// ---- The wheel. A key that is an order in its own right still works while the wheel is open.
function turnWheel(k){
 if(['orders','close','pause','back'].includes(k)){menu('');return}
 if(k==='minus'||k==='plus'){turnPage(p,k==='plus'?1:-1);return}
 if(k.startsWith('page-')){turnPage(p,k.slice(5));return}
 if(['fire','aim','brisk','up','down','left','right'].includes(k))return        // pointing is read from the sticks
 const slot=/^(?:slot|floor)-(\d)$/.exec(k)?.[1]
 if(k!=='accept'&&slot===undefined){menu('');k=meaning(k);if(k)command(k);return}
 if(slot!==undefined&&slots(s,p,p.wheel.page)[slot])p.wheel.at=+slot
 const o=chosen(p,slot===undefined?p.wheel.at:+slot)
 if(!o)return
 if(o.why){sound('warn');return}         // the hub says what is in the way
 if(!o.stay)menu('')
 command(o.id)
}
// ---- Choices in a menu. Returns the order to carry out once the menu has closed, or nothing.
const cycle=(list,now)=>list[(list.indexOf(now)+1)%list.length]
const keep=(name,value)=>{try{checkpoint?.setItem('meridian.'+name,value)}catch{}}
const settings={
 graphics(){
   p.graphics=cycle(['Adaptive','High detail','Performance'],p.graphics)
   pace.reset();shadowKey=null;resize()
 },
 display(){turnDisplay(p,checkpoint)},
 layout(to=cycle(Object.keys(layouts).filter(k=>k!=='fold'||helmBelow.follows),p.layout)){p.layout=to;keep('layout',to);resize()},
 meter(){p.meter=!p.meter;$('meter').hidden=!p.meter;$('meter').textContent='';keep('meter',p.meter?'on':'off')},
 severity(){s.grade(cycle(Object.keys(severities),s.level));keep('damage',s.level)},
 calm(){p.calm=!p.calm;keep('motion',p.calm?'gentle':'full')},
 alarm(){p.alarm=cycle(Object.keys(alarms),p.alarm);keep('alarm',p.alarm);unlock();audio.audition()},
 steps(){p.steps=!p.steps;keep('steps',p.steps?'steps':'straight')},
 follow(){p.follow=!p.follow;keep('follow',p.follow?'on':'off')},
 tallyboard(){p.board=!p.board;keep('board',p.board?'on':'off')},
 guard(){p.guard=!p.guard;keep('guard',p.guard?'on':'off')},
 weather(){p.weather=cycle(skyChoices,p.weather);keep('weather',p.weather)},
 hour(){p.hour=cycle(Object.keys(hours),p.hour);keep('hour',p.hour)},
 shots(){p.chase.mode=cycle(chaseModes,p.chase.mode);keep('shots',p.chase.mode)},
 harbour(){if(p.docked||p.trip){s.say('Undock first');return}p.harbour=cycle(['Concord','Haven'],p.harbour);p.nav.city=cityState();keep('harbour',p.harbour)},
 livery(){p.livery=wear(next(p.livery));keep('livery',p.livery);shadowKey=null},
 volume(){p.volume=p.volume>.98?.2:p.volume+.2;audio.volume()},
 sensitivity(){p.sens=p.sens>=2?.5:p.sens+.25},
 zone(){p.dz=p.dz>=.31?.08:p.dz+.04},
 carry(){p.transfer=cycle(['Transit car','Transfer pad'],p.transfer);keep('transfer',p.transfer)},
 fullscreen(){p.way==='switch'?wide.toggle():p.way&&menu('fullscreen')}
}
for(const k of ['instant','alarms','ambience','invert'])settings[k]=()=>{p[k]=!p[k]}
for(const k of ['auto','boost','assist'])settings[k]=()=>{s[k]=!s[k];sound('ok')}
const parent={officer:'crew',help:'pause',nav:'pause',credits:'pause',fullscreen:'pause'},pageless=new Set(['plus','minus','aim','fire','torpedo','view','lock','orders','brisk'])
const opens=new Set(['tally','missions','crew','chart','log','structure','transit','nav','help','credits','descent','report','places','restart'])
function newVoyage(){
 Object.assign(p.missions,{assist:false,working:false,progress:0})
 Object.assign(p,{openBay:false,bay:-100,survey:-100,report:null,dest:'Lyra',course:null,sail:null,sector:homeSystem,filter:-100,scan:-100,coffee:-100,dim:false,auto:null,touch:null,touchdown:null,lever:0,
   landed:false,docked:false,airborne:false,air:skyState(),trip:null,lift:null,nav:navState()})
 s.auto=s.boost=s.assist=false;s.kills=0;s.restored();altitude=0;field?.forget();if(land)land.world=null;tactical.arm(false,true);p.nav.city=cityState();chart();s.bearing=s.angle=s.speed=0
 helm();flip(true);p.orbit=Math.atan2(home.x,home.z);p.elev=Math.asin(home.y);p.motion=motionState(p);menu('')
}
function choose(k){
 if(k==='up'||k==='left'||k==='down'||k==='right'){moveChoice(p,k==='up'||k==='left'?-1:1);return}
 if(k==='accept')k=choice(p)
 if(!k||pageless.has(k)||p.menu==='failed'&&!['reset','rescue'].includes(k))return
 if(k==='close'||k==='pause'&&!['credits','help','fullscreen'].includes(p.menu)||k==='back'){menu(k==='back'?parent[p.menu]||'':'');return}
 if(k==='pause'){menu(k);return}
 if(k===p.menu&&k==='systems'){menu('');return}
 if(settings[k]){settings[k]();drawMenu(s,p,true);return}
 if(opens.has(k)){menu(k);return}
 const rest=name=>k.startsWith(name)?k.slice(name.length):null;let r
 if(k==='begin'){p.missions.begin(s);menu('');return}
 if(k==='replay'){p.missions.restart();menu('missions');return}
 if((r=rest('crew-'))!==null){p.officer=+r;menu('officer');return}
 if((r=rest('select-'))!==null){p.channel=r;drawConsole(s,p);if(p.pad){p.choice=5;highlight(p)}return}
 if((r=rest('diagnose-'))!==null){menu('systems');p.channel=r;return}
 if(k==='authorize'){s.assign(p.channel);drawConsole(s,p);return}
 if(k==='local')k='inspect-'+p.channel
 if((r=rest('inspect-'))!==null){
   const [a,,,x,z,angle,deck]=sites[r]
   menu('');if(p.airborne)return
   if(p.instant){visit(deck===0?7:a);p.x=x;p.z=z;p.look=angle;flip(false)}
   else beginWalk({point:[x,z,angle,deck],name:systems[r]})
   return
 }
 if(k==='reserve'){if(s.supply())p.filter=s.t;drawConsole(s,p);return}
 if(k==='replenish'&&p.docked){s.service();menu('systems');return}
 if(k==='rescue'){if(s.stabilize())menu('');return}
 if(k==='reset'){newVoyage();return}
 if(k.startsWith('trial')){trial(k);return}
 if((r=rest('ward-'))!==null){p.ward=+r;drawMenu(s,p,true);return}
 if((r=rest('deckorder-'))!==null){s.command(p.ward,r);return}
 if((r=rest('jettison-'))!==null){s.jettison(r);return}
 if((r=rest('room-first-'))!==null){menu('');goRoom(entries.findIndex(e=>e[3]===+r),p.ground);return}
 if((r=rest('room-'))!==null){menu('');goRoom(+r,p.ground);return}
 if((r=rest('dest-'))!==null){if(r in stars){r===p.sector?(p.course=null):plotCourse(r);sound('tick')}drawMenu(s,p,true);return}
 if(k==='engage'){menu('');if(p.walk){s.say('Return to the helm on deck 01');return}hyperdrive(true);return}
 if(k==='battle-end'){menu('');s.stop();return}
 if((r=rest('battle-'))!==null){menu('');s.engage(r);if(p.out||!p.walk)p.page='tactical';return}
 if((r=rest('attack-'))!==null){menu('');if(p.walk&&r==='duel'){s.say('Return to the helm for the duel');return}startAttack(r);return}
 if((r=rest('lift-'))!==null){
   const to=+r;menu('');stopPath()
   if(ashore(p.deck)){visitStop(to);return}
   if(to===p.deck){p.look=0;return}
   p.lift={from:p.deck,to,time:0};p.x=0;p.z=41.5;p.look=0;p.tilt=0;sound('lift');return
 }
 return k
}
// ---- The orders themselves.
const notch=by=>setThrust(clamp(p.motion.target+by))
const say=(...a)=>{s.say(...a)}
// Possible at any time, whatever the ship is doing.
const anytime={
 'next-leg'(){p.missions.act(p,s,depart,menu)},
 core(){s.ejectCore()},
 orders(){p.wheel={page:s.battle&&!p.walk?'tactical':'helm',at:-1};menu('orders')},
 display(){say(displayWords[turnDisplay(p,checkpoint)],2.6)},fullscreen:settings.fullscreen,
 // The key has two positions. When to fold by itself is for the settings.
 layout(){settings.layout(p.clam?'full':'clam');say(p.clam?'Clamshell · The helm is below the fold':p.layout==='full'?'Full view':p.fingers?'Clamshell · Hold the phone upright':'Clamshell · For a window that is higher than it is wide',2.8)},
 tactics(){p.wheel={page:'tactical',at:-1};menu('orders')},
 untally(){settings.tallyboard();say('Damage board put away · Orders, Damage report shows it again',3)},
 compartments(){p.ward=p.walk&&!ashore(p.deck)?p.deck:p.ward??0;menu('compartments')}
}
for(const k of ['tally','pause','missions','chart','report','log','crew','help'])anytime[k]=()=>menu(k)
for(const k in instruments)anytime['show-'+k]=()=>helmBelow.show(k)
// On the way somewhere by autopilot, dock or drive.
const onPassage={
 view(){flip(!p.out)},manual,breakoff(){breakOff(p,s)},skip(){advanceTrip(p.trip.duration)},
 plus(){if(p.sail?.manual)notch(10)},minus(){if(p.sail?.manual)notch(-10)},idle(){if(p.sail?.manual)setThrust(0)}
}
const commands={
 // Helm
 jump(){hyperdrive()},dock(){travel(p.docked?'undock':'dock')},cruise(){if(!p.airborne)travel('cruise')},descend(){travel('land')},
 climb(){p.auto?.name==='orbit'?helmsman.release():travel('climb')},
 land(){
   if(p.landed)travel('launch')
   else if(p.airborne){p.auto?.name==='land'?helmsman.release():travel('return')}
   else if(!p.docked)menu('descent')
 },
 hover(){if(!p.airborne)return;if(p.auto)helmsman.release(true);helmsman.hover()},
 thrusters(){p.slide=!p.slide;sound(p.slide?'field':'fieldoff');say(p.slide?'Thrusters · Stick slides her sideways, up and down':'Stick steers her',2.6)},
 setdown(){if(!p.airborne)return;p.landing?helmsman.byHand():helmsman.setDown()},
 proceed(){helmsman.proceed()},landall(){helmsman.proceed(true)},goaround(){helmsman.goAround()},
 hold(){if(!p.airborne)return;p.auto?.name==='hold'?helmsman.release():p.air.hover?say('Course hold works under way',1.6):helmsman.engage('hold')},
 gear(){if(!p.airborne)say(p.landed?'Gear is holding the ship':'Fly at '+p.planet+' to enter its air',2);else say(toggle(p.air,'gear')?'Landing gear down':'Landing gear up',1.8)},
 heatshield(){if(!p.airborne)return;const out=toggle(p.air,'shield');sound(out?'ok':'shift');say(out?'Heat shield out':'Heat shield stowed',1.8)},
 skip(){if(p.auto)helmsman.finish()},idle(){setThrust(0)},
 plus(){if(!p.walk&&!p.landed&&!p.docked)notch(10)},minus(){if(!p.walk&&!p.landed&&!p.docked)notch(-10)},
 view(){if(p.film){recalled=true;return}if(!p.out&&p.route)stopPath();flip(!p.out)},nearer(){zoom(.8)},farther(){zoom(1.25)},
 // Getting about
 helm(){goRoom(0)},ground(){board()},places(){menu('places')},transit(){menu('transit')},cancel(){stopPath()},
 deck(){if(p.walk)p.map=!p.map;else if(!p.airborne)leaveChair()},
 boardStation(){if(p.docked)goRoom(room(p.x,p.z,p.deck)===12?0:12)},
 service(){if(p.docked)menu('service')},
 brisk(){if(p.walk){p.brisk=!p.brisk;say(p.brisk?'Brisk pace':'Walking pace',1)}},
 ascend(){changeDeck(p.deck-1)},descendDeck(){changeDeck(p.deck+1)},
 back(){
   if(leaving())return
   p.walk?useHere():leaveChair()
 },
 accept(){
   if(p.airborne||leaving())return
   if(!p.walk){p.missions.active?p.missions.act(p,s,depart,menu):menu('nav');return}
   useHere()
 },
 interact(){if(inLift())callLift();else if(p.route)stopPath();else if(p.near||p.seat)use();else if(!p.ground)say('Move closer to a console or seat')},
 // Tactical
 lock(){
   if(p.walk){commands.interact();return}
   if(p.landed||p.docked)return
   p.look=p.tilt=p.orbit=0;p.elev=.23
   if(s.enemy>0){s.locked=true;say('Target locked',1.5)}else say('Weapons aligned · No raiders',1.5)
 },
 fire(){if(p.airborne)tactical.fire('beam');else if(!p.walk&&!p.landed&&!p.docked)s.fire()},
 torpedo(){if(p.airborne)tactical.fire('torpedo');else if(!p.walk&&!p.landed&&!p.docked)s.launchTorpedo()},
 missile(){if(p.airborne)tactical.fire('missile')},rail(){if(p.airborne)tactical.fire('rail')},target(){if(p.airborne)tactical.choose()},arms(){tactical.arm()},
 mend(){if(field&&land.world===p.sector)rebuild()},
 auto(){s.auto=!s.auto;say('Auto fire '+(s.auto?'on':'off'))},boost(){s.boost=!s.boost;say('Shield boost '+(s.boost?'on':'off'))},
 drill(){
   if(p.airborne||p.docked||p.landed){say('Return to orbit for attack drills');return}
   if(s.running&&!s.battle)s.stop();else menu('drill')
 },
 // Engineering
 systems(){menu('systems')},structure(){menu('structure')},nav(){menu('nav')},goto(){toDamage()},diag(){p.diag=!p.diag},
 cool(){operate({action:'cool'})},flush(){operate({action:'flush'})},reserve(){operate({action:'reserve'})},survey(){operate({action:'survey'})}
}
commands.aim=commands.lock
// Orders that name something: a deck, a target, a panel.
const families={
 'diagnose-'(k){menu('systems');p.channel=k;drawConsole(s,p)},'floor-'(k){changeDeck(+k)},'fold-'(k){tucked.toggle(k);sound('ok')},
 'target-'(k){order('target-'+k)},'order-'(k){order('order-'+k)},'trial'(k){trial('trial'+k)}
}
// Out of whatever the captain is in the middle of. Says whether there was anything.
function leaving(){
 if(p.seat)stand();else if(p.route)stopPath();else if(p.walk&&p.out)flip(false);else if(p.ground)board();else return false
 return true
}
const callLift=()=>ashore(p.deck)?menu('transit'):changeDeck((p.deck+1)%decks.length)
function useHere(){if(inLift())callLift();else if(p.near)use();else say('Move closer to a station or the bridge chair',1.7)}
function command(k){
 if(anytime[k]){anytime[k]();return}
 if(p.trip){onPassage[k]?.();return}
 if(p.lift||p.stand){if(p.lift?.tube&&['skip','accept','interact'].includes(k))hasten();return}
 if(p.airborne&&k==='back')return
 if(commands[k]){commands[k]();return}
 for(const name in families)if(k.startsWith(name)){families[name](k.slice(name.length));return}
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
// Along with a torpedo and back again. Any hand on the helm brings the lens home at once.
let recalled=false
function followShot(dt,ctrl,shots){
 const c=p.chase,able=p.airborne&&!p.menu&&!p.trip&&!s.perish&&!p.landing&&!!field&&(p.film||p.air.hover||p.air.agl>24),moved=recalled||!able||Math.abs(ctrl.x||0)+Math.abs(ctrl.y||0)>.3||!!ctrl.step;recalled=false
 const on=chase(c,{armed:p.guns.armed,rounds:p.guns.rounds,shots,town:field?.town,dt,aspect:cam.aspect,moved,calm:p.calm})
 if(on===p.film)return
 p.film=on;if(on){c.back=p.out;p.out=true;p.watch=null;s.say(p.fingers?'Following the shot · Tap to return':'Following the shot · Steer to return',2)}else p.out=c.back
}
function followDamage(){
 const e=alarm(s.frame,lastAlarm);if(!e)return
 lastAlarm=e.id
 const pause=s.battle?14:7,busy=p.airborne&&Math.abs(p.air.v)>3||p.menu||p.trip||p.lift||p.stand||p.route||p.watching||p.ground||s.perish||idle<2.5||p.force&&p.live
 if(!p.follow||busy||s.t-watchedAt<pause)return
 if(!p.out&&!p.walk)return   // at the helm the view belongs to the pilot: the button is enough
 const list=trouble(s).filter(o=>o.section===e.section);if(!list.length)return
 watchedAt=s.t;lastWatched='';toDamage(list,s.battle?4.5:6.5)
}
// Draws the sight over the ground by so many points on the screen. False when there is none.
function sweep(dx,dy){
 const at=p.guns.aim&&p.guns.armed&&p.airborne&&pins.place(p.guns.aim);if(!at)return false
 const h=seek(...sightline(at[0]+dx,at[1]+dy));if(h)Object.assign(p.guns,{point:h.at,on:h.lot,lock:null})
 return true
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
 // On a touch screen, dragging while the beams burn draws them across the city.
 if(p.guns.trigger&&p.fingers&&sweep(dx/.006,dy/.006))return
 if(p.out){p.orbit-=dx*p.sens;p.elev=clamp(p.elev+dy*p.sens,p.landed?.045:p.airborne?-.08:-1.3,1.37)}
 else{p.look-=dx*p.sens;p.tilt=clamp(p.tilt-dy*p.sens,-1.37,1.37)}
}
$('map').dataset.act='deck'
// The whole screen: a switch where the browser has one, the steps where it has not.
let wish=false;try{wish=checkpoint?.getItem('meridian.whole')==='on'}catch{}
const wide=fullscreen({wish,store:on=>keep('whole',on?'on':'off'),told(how){
 p.whole=wide.whole();if(p.menu==='pause')drawMenu(s,p,true)
 if(how==='slipped')s.say('Full screen comes back with your next tap',3)
 // Esc leaves full screen before the game hears of it. Whoever presses it wants the settings.
 else if(how==='left'&&!p.fingers&&!p.menu&&last)menu('pause')
}})
p.way=wide.way;p.whole=wide.whole();$('full').hidden=p.way!=='switch'
const input=controls({
  unlock,action:act,tap:pointAt,thrust:setThrust,lever,look,zoom,hyper:hyperdrive,gated:()=>p.nav.charging&&p.nav.gated,inMenu:()=>!!p.menu,reading:()=>!!p.menu&&p.menu!=='orders',
  // The thumb on a trigger has little room, so the sight goes further than it does.
  sweep(dx,dy){if(!sweep(dx*1.7,dy*1.7))look(dx*.006,dy*.006)},
  point(x,y){if(p.menu==='orders')point(p,x,y)},onWheel:()=>p.menu==='orders',reach:(x,y)=>onWheel(p,x,y),stir(){p.stirred=performance.now()},hover,
  pad(v){p.pad=v;if(p.menu)highlight(p)},
  pause(){if(!p.menu&&last&&!wide.moving)menu('pause')}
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
 if(p.seat)stand()
 else if(o)operate(o)
}
// Works a control, whether the captain is standing at it or gives the order from the chair.
function operate(o){
 const {action,x,z}=o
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
   case 'boost':commands.boost();break
   case 'arm':commands.auto();break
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
// From a place on the screen out over the land, in the land's own frame.
function sightline(x,y){
 ray.setFromCamera(onPicture(x,y),cam);land.land.updateWorldMatrix(true,false)
 const a=land.land.worldToLocal(ray.ray.origin.clone()),b=land.land.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction));return [a.toArray(),b.sub(a).toArray()]
}
// Where the mouse points while the weapons are armed. A click pins the aim until the mouse moves on.
function hover(x,y){p.pointer=x==null?null:[x,y];if(p.pinned&&(x==null||Math.hypot(x-p.pinned[0],y-p.pinned[1])>70))p.pinned=null}
// A tap on the display below the fold. On the plan of the deck it is a place to walk to. Any other page opens what belongs to it.
const behind={flight:'nav',tactical:'tactics',engine:'systems',damage:'structure',map:'places'}
function onScope(x,y){
 const {page,at}=helmBelow.under(x,y)
 if(page!=='map'||!p.walk){act(behind[page]);return}
 if(!p.ground&&!p.stand&&!p.lift&&!p.trip&&inside.canMove(...at,p.deck,p.docked))beginWalk({point:[...at,null,p.deck],name:''})
}
function pointAt(x,y,where){
 if(where!=='world'){if(where==='screen'&&!p.menu)onScope(x,y);return}
 if(p.lift?.car){hasten();return}
 if(p.film){recalled=true;return}
 if(p.guns.armed&&p.airborne&&!p.walk&&!p.menu&&!p.trip&&tactical.tap(seek(...sightline(x,y)))){p.pinned=p.pointer&&[x,y];return}
 if(p.aim&&p.out&&!p.menu&&!p.trip){strikeHull(x,y);return}
 if(p.ground||p.out||p.lift||p.menu||p.trip||p.stand)return
 ray.setFromCamera(onPicture(x,y),cam)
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
 if(p.person&&p.near?.action!=='helm'&&Math.hypot(p.person.u*p.view.wide-x,p.person.v*p.view.high-y)<68){use(p.person);return}
 for(let o of facilities.markers){
   if(o.active&&o.id===room(p.x,p.z,p.deck)&&Math.hypot(o.u*p.view.wide-x,o.v*p.view.high-y)<54){use(o);return}
 }
 ray.setFromCamera(onPicture(x,y),cam)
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
 if(ride.time>length+.5&&unready(ride,dt))ride.time=length+.5      // the doors stay shut until the deck is ready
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
   Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:exterior?.1:1.98,far:exterior?142:5.4});sun.shadow.camera.updateProjectionMatrix()
 }
 // The light of the open sky, for as long as no picture of it can be taken.
 scene.environment=!exterior?rigs.cabin:p.graphics==='Performance'&&(p.landed||p.airborne&&p.air.h<430)?rigs.sky(lightAt(p.clime,p.air.h).sky):rigs.space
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
   const deck=p.levelY,k=.5+.5*glow.on;sun.target.position.set(cam.position.x,deck,cam.position.z);sun.position.set(cam.position.x+.016,deck+4.5,cam.position.z-.02)
   const power=1-s.blackout*.85
   renderer.toneMappingExposure=1.16;sun.intensity=1.05*power*k;bounce.intensity=0;ambient.intensity=(.1+.3*power)*k
   ambient.color.set(0xeaf3ff);ambient.groundColor.set(0x8a9ab0)
   shine.position.copy(cam.position);shine.position.y+=1.54;bounce.position.set(3,4,9)
 }
 shine.intensity=s.hit*195+(s.alert?(1+Math.sin(s.t*5))*13:0)
}
const deepSpace=new T.Color(0x01030a)
// What radiance.js has to know about a deck to light it.
// What lights a deck. Furniture that is still on its way is not waited for by somebody who stands
// there or before the doors: the rooms are lit as they are, and once more when it has come.
function lampsOf(deck){
 const docked=deck===0&&p.docked,bare=!inside.furnished(deck),here=p.deck===deck&&(!p.lift||p.lift.late>1)
 return {key:deck+(docked?'+':'')+(bare?'~':''),deck,waiting:!inside.built.has(deck)||bare&&!here,zones:()=>zones(deck,docked),roots:()=>[[inside.levels[deck]],[inside.cab,-6*deck]]}
}
// A place on the land as it is drawn: out where the camera is, and lower with distance.
const worldly=at=>fallen(land.land.localToWorld(V(...at)))
// Where each thing that can be marked stands in the world at this moment.
const pins=marks($('marks'),{cam,at:{
 fighting:()=>fx.fx.visible,foe:h=>fx.fx.localToWorld(V(...s.battle.local(h,s))),hostile:()=>fx.hostile.getWorldPosition(V()),
 planet:()=>space.world.getWorldPosition(V()),cityShown:()=>city.shown,city:()=>city.city.root.getWorldPosition(V()),
 sight:(v=p.guns.aim)=>v&&worldly(v),
 // A way to go, in her own axes, as a point far off along it.
 way:(x,y,z)=>p.out?V(x,ship.hull.position.y+y,z):V(x,y,z).applyQuaternion(leaning).add(cam.position),reading:()=>reading(p.guns,field?.town),
 // The part of the view that looks out. On the bridge that is the main viewer, wherever it falls on the screen.
 window(){const a=V(5.6,3.62,16.2).project(cam),b=V(5.6,1.62,16.2).project(cam);return {wide:clamp(a.x*(!p.tall&&overlays(s,p).some(Boolean)?.47:1),.3,.8),high:a.y,low:b.y}}}})
// How the air goes past her, and which way is down, as seen from the hull.
const draught={down:V(),wind:V(),thick:0},attitude=new T.Quaternion()
function windward(){
 const a=p.air;attitude.copy(ship.hull.quaternion).invert();draught.thick=s.frame.outside
 draught.down.set(0,-1,0).applyQuaternion(attitude);draught.wind.set(-a.slip,-a.vh,Math.min(a.v,46)).applyQuaternion(attitude);draught.drop=field?shed:null;return draught
}
// How she moves over the land, in its own frame.
const overland=({yaw,v,vh,slip})=>{const c=Math.cos(yaw),q=Math.sin(yaw);return [c*slip-q*v,vh,-(c*v+q*slip)]}
// A part of her that has come off goes over to the land, with her speed and a push away from her.
function shed(o,{dir,size,spin}){
 const away=V(...dir).applyQuaternion(ship.hull.quaternion).applyQuaternion(attitude.copy(land.land.quaternion).invert()),push=s.frame.ended?13:3.2
 field.drop(o,{v:overland(p.air).map((v,i)=>v+away.getComponent(i)*push+(i===1&&s.frame.ended?9:0)),size,spin})
}
// Smoke from her worst wounds, handed over in the frame of the land.
function smoulder(dt){
 const open=s.frame.wounds.filter(w=>w.deep&&!['gone','plate'].includes(w.sealed)).sort((a,b)=>b.r-a.r).slice(0,5);if(!open.length)return
 const v=Math.max(0,p.air.v)
 field.trail(open.map(w=>({at:land.land.worldToLocal(ship.hull.localToWorld(V(...w.p))).toArray(),r:w.r*(w.sealed?.6:1),heat:w.heat})),overland(p.air).map(k=>k/Math.max(1,v)),v,dt)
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
 return land?.land.visible?[...glassy,...field.glowing()]:glassy
}
// On the bridge she stands still, and the world outside rolls and pitches round the captain's
// chair. The main viewer looks a little below the bow, and further down when there is something
// to see there: what the guns are on, or the pad while she comes down to it.
const chair=V(),leaning=new T.Quaternion(),angles=new T.Euler(0,0,0,'ZXY')
function tiltWorld(dt,outside){
 const {air:a,motion:m,guns:g,landing:l}=p,{upright,pivot,sunAt,sunHue,skyHue}=level,at=g.armed&&p.airborne?p.pointer&&!p.pinned&&!g.lock?null:g.aim:l?[l.site.x,l.site.h||0,l.site.z]:null
 let want=p.walk?0:p.airborne?g.armed?.075+.3*clamp(a.agl/90,0,1):.075:.03
 if(at&&!p.walk){const dx=at[0]-a.x,dz=at[2]-a.z,far=Math.hypot(dx,dz);if(-(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))>far*.4)want=clamp(Math.atan2(a.h+7.3-at[1],far+10)+.09,.05,.62)}
 m.dip=ease(m.dip,want,1.7,dt)
 if(outside){pivot.value.set(0,0,0);upright.value.set(0,1,0);leaning.identity();sunAt.value.w=0;skyHue.value=1;return}
 pivot.value.copy(chair.set(0,p.levelY+1.3,26));angles.set(m.dip-m.pitch*.85,0,-m.bank*.8);leaning.setFromEuler(angles);land.land.rotation.set(angles.x,-a.yaw,angles.z,'ZXY')
 land.land.position.sub(chair).applyQuaternion(leaning).add(chair);upright.value.set(0,1,0).applyQuaternion(leaning)
}
// The land seen from inside is lit by its own sun, not by the lamps in the cabin.
function sunlit(density,sky){
 const {sunAt,sunHue,skyHue}=level,v=V().copy(sunward).applyQuaternion(land.land.quaternion).transformDirection(cam.matrixWorldInverse);sunAt.value.set(v.x,v.y,v.z,1)
 sunHue.value.set(daystar.r,.94*daystar.g,.86*daystar.b).multiply(tinge.set(...sky.hue)).multiplyScalar((2.5+4.3*density)*.82*sky.sun);skyHue.value=1.7*(.06+.94*sky.sky)+sky.flash*2.4
}
// What comes in through the windows: the open sky by day, or a single star among the others.
const beam=V(),dawn=new T.Color()
function daylight(density,sky){
 const {up,level,low,orb,orbLight}=glow.sky,z=heavens.zenith.value,h=heavens.hazeTint.value,k=density*sky.sky*6.5
 up.set(z.x**2.2*k,z.y**2.2*k,z.z**2.2*k).addScalar(.004);level.set(h.r**2.2*k*.8,h.g**2.2*k*.8,h.b**2.2*k*.8).addScalar(.004);low.copy(level).multiplyScalar(.3)
 if(density>.5){beam.copy(sunward).applyQuaternion(land.land.quaternion);dawn.copy(starlight).multiplyScalar(60*density*sky.sun)}else{space.source.getWorldPosition(beam).normalize();dawn.copy(daystar).multiplyScalar(26)}
 orb.set(beam.x,beam.y,beam.z,.985);orbLight.set(dawn.r,dawn.g,dawn.b)
}
const tinge=V(),starlight=new T.Color(),gazing=V(),eyeAt=V()
// Everything in the land that answers to the light, the rain and the wind.
function airLight(sky,density,dt){
 const c=p.clime,{now,way}=c,{stuff}=skyOf(c),rain=stuff==='rain',air=around(c,eyeAt.y),lean=p.graphics==='Performance',u=land.sky.material.uniforms
 u.stars.value=sky.stars;u.disc.value.set(1,.9,.72).multiply(tinge.set(...sky.hue)).multiplyScalar(Math.sqrt(sky.day));land.moon.material.opacity=.58*density*(1-sky.gloom)
 vapor.update(p,s,dt,!camera.enabled,sky.sky,sky.gloom)
 town.power.value=(stars[p.sector].ground.city.life?1:0)*(1+.9*sky.lamps);town.dusk.value=sky.lamps
 town.soak.value.set(c.wet,rain?now.fall:0,clamp((now.wind-1.5)/3.6,0,1),0);town.gale.value.set(Math.cos(way),Math.sin(way),c.run,rain||stuff==='motes'?0:clamp((now.wind-1.2)/3.2,0,1)*Math.min(1,now.fall*1.3))
 land.land.worldToLocal(eyeAt.copy(cam.position));cam.getWorldDirection(gazing).applyQuaternion(attitude.copy(land.land.quaternion).invert());p.facing=Math.atan2(gazing.z,gazing.x)
 const f=land.forest;breeze.value.set(Math.cos(way),Math.sin(way),Math.min(2.4,.25+now.wind*.3),s.t);if(!f.book.ready)f.book.develop(renderer,24);if(f.update(p.air,eyeAt,lean?.25:!pace.lean?1:.5))f.shade(renderer,{x:p.air.x+gazing.x*110,z:p.air.z+gazing.z*110})
 rained.value.set(c.wet*smooth((330-p.air.h)/60),s.t%600)
 storm.update(dt,c,{...air,...p.air.sub>=1&&eyeAt.y<sea?{amount:0}:{},wind:[Math.cos(way)*now.wind,Math.sin(way)*now.wind],eye:eyeAt,look:gazing,clock:s.t,indoors:!p.out&&!p.ground,lean,above:density<.2,gentle:p.calm})
}
// The brightest stroke of the moment, for the cloud it lights from inside.
const sparkling=c=>{let best=null,k=.02;for(const q of c.strokes){const v=strokeLight(q)*q.power;if(v>k){k=v;best=q}}return best?[best.at[0],208,best.at[2],k*(p.calm?.4:1)]:null}
// Lightning goes for what stands tallest: now and then for her, if she is up in the storm.
let summits=null
function lure(rand){
 const a=p.air;if(p.airborne&&a.h>70&&a.h<320&&rand()<.05)return {at:[a.x,a.h+6.4,a.z],what:'ship'}
 summits??=plan().lots.filter(o=>o.h>15);const heights=land.city.heights
 for(let i=0;i<9&&rand()<.86;i++){const o=summits[Math.floor(rand()*summits.length)],dx=o.x-a.x,dz=o.z-a.z,d=Math.hypot(dx,dz),top=heights[o.id*4];if(d<620&&top-o.y>9&&(dx*Math.cos(p.facing)+dz*Math.sin(p.facing))/d>.45)return {at:[o.x,top+.3,o.z],what:'tower'}}
 const w=p.facing+(rand()-.5)*1.5,d=110+460*rand(),x=a.x+Math.cos(w)*d,z=a.z+Math.sin(w)*d,g=ground(x,z);return {at:[x,Math.max(sea,g),z],what:g<sea?'water':'ground'}
}
// What the weather has just done: a word when it turns, and whatever a bolt leaves behind it.
function happened(e){
 if(e.kind==='turn'){if(p.air.h<340&&!p.missions.guided)s.say(forecast(p.clime,e),3);return}
 const near=Math.hypot(e.at[0]-p.air.x,e.at[2]-p.air.z)<230&&e.what!=='cloud';field.noise(near?'thunder':'roll',e.at,near?1.1:1.9,11);if(e.what!=='cloud')field.struck(e)
 if(e.what==='ship'){
   s.hit=Math.max(s.hit,.6);if(s.shield>14){s.shield-=11;s.say('Lightning strike · Shields took it',3)}else{s.jolt(5,'lightning');s.say('Lightning strike · Hull hit',3)}
 }
}
// One moment of the scene. `unseen` brings everything to its place without a picture of it.
function draw(dt,unseen=false){
 const outside=p.out||p.ground,ext=p.out
 const phase=p.trip?p.trip.t/p.trip.duration:0
 const jumping=p.trip?.type==='jump'
 const m=p.motion,wave=viewDynamics(p,s,dt)
 const recoil=s.hit*s.energy
 // Thickness of the cloud the ship is passing through.
 camera.enabled=camera.supported&&p.graphics!=='Performance'&&!(p.graphics==='Adaptive'&&pace.lean)
 const skyward={wind:p.clime.run,cover:Math.min(1.02,(stars[p.sector].ground?.cover??.56)+p.clime.now.cover)},cloud=!p.airborne?0:camera.enabled?thickness(camera.tap,p.air.x,p.air.h,p.air.z,skyward):Math.exp(-(((p.air.h-215)/24)**2))+.6*Math.exp(-(((p.air.h-325)/24)**2))
 const rumble=(p.airborne?(cloud*.8+Math.min(1.4,p.air.heat)*1.4+p.air.stall*1.3+Math.min(3,p.air.g)*.22)*.0025:0)+p.nav.spool**3*.0032+(p.burn?.0012:0)+p.jets.lift*.0011+p.jets.side*.0007+(outside?0:Math.min(1,scars.pull.force*.5)*.0035)+(p.airborne||p.landed?field?.shake||0:0)*(p.calm?.002:outside?.011:.006)
 const jitter=recoil*.043*Math.sin(s.t*50)+rumble*Math.sin(s.t*32)
 const lurch=recoil*Math.sin(s.t*36)
 const air=p.air,planet=p.airborne||p.landed
 const berth=(p.docked||portTrip(p.trip?.type))&&!p.sail&&!p.trip?.sail,moored=p.docked||portTrip(p.trip?.type)
 // For the ears: cloud against the hull, and surf and gulls where the world is alive enough for them.
 // Over a city: its traffic, and its sirens until the streets are empty.
 const below=planet?field?.town:null,near0=below?clamp(1-(offTown(air.x,air.z)-10)/240,0,1)*clamp(1.25-air.h/280,0,1):0
 p.urban=near0*(below?below.life*(1-.95*below.fled):0);p.siren=below?.alarm&&below.life?near0*clamp((.93-below.fled)*8,0,1):0
 p.murk=cloud;p.coast=planet&&flora[p.sector]?.alive?shoreline(air.x,air.z):0
 const orbitalY=planet?4.71+air.h:0
 const walking=p.walk&&!outside
 const cameraY=p.seat?1.26:1.69+(p.stand?.rise||0)+(p.walk?.04:0)+(walking?.022*Math.sin(p.stride)*p.bob:0)
 const deckY=p.levelY
 p.rise+=((walking&&!p.ground&&!p.lift?terrace(p.x,p.z,p.deck):0)-p.rise)*(1-Math.exp(-dt*11))
 const density=planet?smooth5((640-air.h)/170):0
 if(land){
   land.land.visible=planet&&air.h<640
   const gap=air.h-Math.max(sea,ground(air.x,air.z)),work=(p.airborne||p.landed)&&air.sub<=0?clamp(1-(gap-1)/17,0,1)*clamp(air.hover?air.lifting*1.05:p.landed?air.lifting-.2:1.4-Math.abs(air.v)/22,0,1):0
   blown+=(work-blown)*(1-Math.exp(-dt*3));land.blow(air.x,air.z,blown,renderer.domElement.height)
   land.under.visible=air.h<.65&&air.h>-.5&&Math.hypot(air.x,air.z)<16
   land.spray.w.time.value=s.t;land.spray.w.from.value.set(air.x,air.h,air.z)
   land.land.rotation.set(0,-air.yaw,0)
   const c=Math.cos(air.yaw),a=Math.sin(air.yaw)
   land.land.position.set(-air.x*c+air.z*a,outside?0:deckY-6-air.h,-air.x*a-air.z*c+(outside?0:26));tiltWorld(dt,outside)
   const u=land.sky.material.uniforms
   heavens.airness.value=smooth((620-air.h)/460);heavens.dip.value=2*Math.sqrt(Math.max(0,air.h+3)*curve)
   u.fade.value=density;u.ice.value=camera.enabled?0:1-p.clime.now.gloom
   Object.assign(town.clock,{value:s.t});town.shipAt.value.set(air.x,orbitalY,air.z,air.yaw)
 }
 // Haze: thin and blue up high, pale at the horizon, thick inside cloud, and teal under water.
 const eye=planet?outside?cam.position.y:air.h+cam.position.y-deckY+6:9
 const diving=planet&&eye<sea&&ground(air.x,air.z)<sea
 // The hour and the weather, as they are where the eye is. Less of a flash for those who asked for less.
 const sky=lightAt(p.clime,planet?eye:999),{now,way}=p.clime,{stuff}=skyOf(p.clime),tone=toneOf(p.clime),thick=(1+(now.haze-1)*sky.under)*(1+1.7*sky.pall);if(p.calm)sky.flash*=.35
 daystar.set(stars[p.sector].sky.hue).lerp(white,.5)
 const tint=stars[p.sector].ground?.haze||stars.Vesper.ground.haze
 // With the full pipeline the air is drawn over the finished picture; otherwise this stands in.
 const aerial=planet&&!diving&&camera.enabled&&density>.002
 fog.density=aerial?0:(.00085*thick+.013*cloud)*density
 fog.color.set(tint[0]).lerp(new T.Color(tint[1]),smooth((air.h-60)/240)).lerp(new T.Color(tint[2]),smooth((air.h-330)/240))
 paintSky(sky,{zenith:stars[p.sector].ground?.zenith||stars.Vesper.ground.zenith,haze:new T.Color(tint[0]).lerp(new T.Color(tint[1]),smooth((air.h-60)/420)*.7).convertLinearToSRGB(),tone,star:daystar});weathered(fog.color,sky)
 starlight.copy(daystar).multiply(new T.Color(...sky.hue));if(land&&planet)airLight(sky,density,dt)
 level.clear.value=diving?0:1;town.thin.value=fog.density;if(diving){const deep=clamp((sea-eye)/95,0,1);fog.color.set(0x14606f).lerp(new T.Color(0x03141f),deep**.6).multiplyScalar(.12+.88*sky.sky);fog.density=.0105+.004*deep}
 if(land){land.fade(smooth5((600-air.h)/110),s.t,fog);land.sky.visible=!diving;land.spray.snow.visible=diving}
 scene.fog=fog;if(!planet)fog.density=0
 scene.background=planet?fog.color:deepSpace
 // Ashore, or in a transit car, everything outside turns to the ground you stand on.
 const car=p.lift?.car?p.lift.pose:null,view=car?seen(car,seatInCar):p.walk&&!outside&&ashore(p.deck)?seen(districts[p.deck-ASHORE].site,[0,deckY,10]):null
 space.sky.visible=density<.999;space.update(s,dt,1-density,p.trip||p.docked||planet?null:m.drift);if(view)space.sky.quaternion.premultiply(view.back);cinema.update(s,p,dt,wave,density,p.nav)
 // After dark the stars come out over the land as well.
 if(density>.5&&sky.stars>.02){space.sky.visible=true;space.sky.children[0].material.color.copy(space.backdrop).multiplyScalar(sky.stars*.8);space.sky.children[0].children[0].material.opacity=0;for(let j=1;j<4;j++)space.sky.children[j].material.opacity=sky.stars*[0,.46,.65,.9][j]}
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
 s.frame.outside=planet?Math.exp(-Math.max(0,air.h)/230):0;ship.update(s,dt,renderer.domElement.height,s.frame.outside>.03?windward():null);if(outside)plumes.update(p.jets,s,p,making(p,s),renderer.domElement.height)
 s.port=harbour(p)?'Concord':'Haven';s.home=p.harbour
 haven.update(s,p)
 const wide=city.near>0||city.shown,scale=wide?(ext?2.2:6.5):1;space.sky.scale.setScalar(scale);cam.near=planet?(ext?.5:.05):city.near>.02&&ext?.35:view?.09:.035;cam.far=planet?9400:3400*scale
 inside.root.visible=!outside&&!car;carriages.update(s,p.lift)
 if(!outside)station.update(s,p)
 scars.update(s,p);drama.update(s,p,dt);exposure(dt)
 if(planet&&field)p.trembling=Math.max(p.trembling,field.shake*(p.calm?.15:.5))
 if(!outside){inside.update(s,p,Math.min(.26,dt));facilities.update(s,p)}
 if(ext){
   // A longer lens as the view backs away flattens perspective, which reads as size.
   const wide=clamp((1-m.zoom)/.9,0,1),far=clamp((m.zoom-1)/3,0,1)
   cam.fov=38+m.angle+wave*23+wide*13-far*8
   // Among buildings the lens goes up until it can see her.
   const heading=m.az-m.bank*.22,level0=m.el-m.pitch*.36,far0=37*m.distance*m.zoom,tilt=level0+(planet&&!p.watch&&offTown(air.x,air.z)<70?raised(m.raise??=spring(),air,heading+air.yaw,level0,Math.max(24,far0),dt):0)
   const d=zoomed(Math.max(37,55/cam.aspect,31*Math.abs(Math.sin(m.el))+22)*m.distance,m.zoom,heading,tilt)
   let minHeight=planet&&Math.hypot(air.x,air.z)<30?-orbitalY+2.5:-300
   if(planet&&land&&air.h<330){
     const ax=air.x+Math.sin(heading+air.yaw)*d*Math.cos(tilt),az=air.z+Math.cos(heading+air.yaw)*d*Math.cos(tilt)
     // Stay out of the ground, and on the same side of the water as the ship.
     minHeight=Math.max(minHeight,Math.max(land.elevation(ax,az)+3.5,over(ax,az)+2.2,air.sub<1?sea+1.6:-1e9)-orbitalY)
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
   // She slides across the picture first and the camera follows; it does not dip into the ground.
   if(!berth&&p.watchMix<.02){const k=clamp(d/46,.12,1.3);cam.position.x-=m.lag.x*k;cam.position.y=Math.max(cam.position.y-m.lag.y*k,Math.min(cam.position.y,orbitalY+minHeight));cam.position.z-=m.lag.z*k*.6}
   if(p.sail)city.clear(cam,p)
   cam.rotateZ(jitter-m.bank*.19)
 }else if(car){
   const lean=.02*Math.sin(s.t*.7);cam.fov=(cam.aspect<1?80:64)*clamp(m.zoom,.38,1.12);cam.position.set(seatInCar[0],seatInCar[1]+.012*Math.sin(s.t*7.3),seatInCar[2]);cam.rotation.set(p.tilt-.03,p.look,lean,'YXZ')
 }else{
   cam.fov=(p.walk?(cam.aspect<1?84:69):(cam.aspect<1?61:49))*clamp(m.zoom,.38,1.12)+wave*12
   const sway=p.walk?{x:0,y:0,z:0}:m.sway           // pressed into the chair, or out of it
   cam.position.set(p.x+.08*lurch-sway.x*.011,p.ground?footing(p.x,p.z)+p.air.h+.39:deckY+p.rise+cameraY+.078*recoil*Math.sin(s.t*48)-sway.y*.006,p.z+.13*lurch+(p.walk?0:s.kick*.115)-sway.z*.011)
   cam.rotation.set(p.tilt+(p.walk?0:m.pitch*(planet?.2:.79)-.018)-(p.airborne?.034:0),p.look,jitter-s.heel.z*.42-(p.walk?0:m.bank*(planet?.12:.57))+sway.x*.0042+(walking?.005*Math.sin(.5*p.stride)*p.bob:0),'YXZ')
   stagger(dt)
 }
if(p.film&&land){
   // Out with a shot, or standing where it will hit.
   const c=p.chase,at=v=>land.land.localToWorld(V(...v));cam.position.copy(at(c.eye));cam.lookAt(at(c.look));cam.rotateZ(jitter*1.4);cam.fov=c.fov;cam.near=.25
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld();if(planet&&land&&!outside)sunlit(density,sky);blaze.update(s,p,dt,cam.position)
 city.update(s,p,cam,{tall:renderer.domElement.height,away:planet,ashore:view,inHall:!car&&!outside&&p.deck===ASHORE});if(view)city.berthed(ship.hull)
 // Between walls without a window the world outside is left alone.
 if(!outside&&!car&&!inside.outlook){space.sky.visible=false;if(city.shown)city.city.root.visible=false;if(land)land.land.visible=false}
 p.near=facilities.select(p,cam,cam.aspect)
 p.person=inside.people.closest(p,cam)
 if(p.person&&p.near?.action!=='helm'&&(!p.near||!p.near.active||Math.abs(p.person.u-.5)<.082)&&!/^(fault-|hull)/.test(p.near?.action||''))p.near=p.person
 if(p.fall||p.loft>.25)p.near=null
 // One decision a frame about what belongs on the screen, handed to everything that draws there.
 const show=needed(s,p)
 map(s,p,inside,show.map)
 const id=outside||car?null:p.lift?9:room(p.x,p.z,p.deck),dim=id===2&&p.dim
 // The lamps light the rooms they hang in. While the lift is on its way, the deck ahead is worked out.
 glow.update(dt,outside||car||p.graphics==='Performance'?null:{...lampsOf(p.deck),level:p.levelY,riding:!!p.lift,next:p.lift&&p.lift.to!==p.deck?lampsOf(p.lift.to):null,eye:volume(id,p.levelY)?.eye,at:cam.position.toArray()},{ms:unseen?24:p.lift?share(dt):4,points:p.fingers?16000:30000,lots:unseen?8:p.lift?Math.round(share(dt)/5)+2:1,inside:!outside&&!car,cut:unseen})
 if(!outside)daylight(planet?density:0,sky)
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

 if(dim)sun.intensity*=.25
 ceiling.update({id,x:p.x,z:p.z,level:p.levelY,power:Math.max(.17*p.dark,(1-s.blackout*(.72+.2*Math.cos(s.t*23)))*(1-p.strain*(.45+.35*(Math.sin(s.t*13)*Math.sin(s.t*2.9)>.35)))*(1-.86*p.dark)*(dim?.2:s.alert?.62:1))*(1-glow.on)*.5,tint:p.dark>.6?0xff5a44:s.alert?0xff9a86:dim?0xffb87c:undefined},dt)
 // Sunlight takes the colour of the star it comes from.
 if(outside&&planet){
   // Low sun, clear sky: about twice as much light from the one as from the other.
   // Cloud takes the sun away and spreads what is left; after dark the eye opens up a little.
   ambient.intensity=(.62+density*.12)*(.05+.95*sky.sky)*(1+.35*sky.gloom)+1.5*sky.flash;sun.intensity=(2.5+4.3*density)*sky.sun;sun.color.set(0xfff0dc).multiply(starlight);bounce.intensity*=.06+.94*sky.sky;renderer.toneMappingExposure=.91+.05*density+.3*(1-sky.day)*density
   ambient.color.set(0xcfe2f5);ambient.groundColor.set(0x77715f)
   // Sunlight fades and turns blue-green with depth.
   if(diving){const light=Math.exp(-Math.max(0,sea-eye)/38);sun.intensity=.25+1.9*light;ambient.intensity=.32+.7*light;sun.intensity*=.1+.9*sky.sun;ambient.intensity*=.12+.88*sky.sky;sun.color.set(0x9fe3e0);ambient.color.set(0x6fc3cf);ambient.groundColor.set(0x12333c)}
 }else{sun.color.set(ext&&!p.landed?0xfff6ea:0xfff2d8);if(planet&&p.deck===0)ambient.intensity+=sky.flash*.7}      // lightning lights the bridge through the viewer
 // Stars begin to draw out while the drive spools.
 warp.update(phase,Math.max(wave,.2*p.nav.spool**3),!ext,p.graphics)
 fx.fx.visible=!planet&&!moored&&(!p.walk||ext||p.deck===0&&p.z<31)
 fx.update(s,dt,!outside);rescue(p,s)
 pins.update(s,p,show.marks);if(!p.walk)flightPanel.update(s,p,landingSite())
 $('wash').style.opacity=Math.max(jumping?.05*wave+.5*Math.exp(-Math.pow((phase-.5)/.043,2)):0,Math.min(.86,drama.white**2)*(p.calm?.4:1),p.lift?.tube?p.lift.fade**(p.lift.beam?5:1):0)
 // Red at the edges of sight: a blow, or something aboard that will kill if it is left.
 $('edge').style.opacity=Math.min(.7,s.hit*.8+(s.critical?.15+.07*Math.sin(s.t*4):0))
 if(unseen)return
 // Static orbital lighting can reuse the depth pass between camera movements.
 const change=p.sector+outside+p.deck+String(p.landed)+String(p.airborne)+String(berth)
 if(p.graphics==='Performance'||pace.lean)sun.shadow.matrix.copy(shadeless)
 else if(shadowKey!==change||s.t-shadowT>=(p.graphics==='High detail'?0:.08)&&(!outside||p.trip||planet||moored||Math.abs(m.bank)+Math.abs(m.pitch)>.004)){
   shadowT=s.t
   renderer.shadowMap.needsUpdate=true
   shadowKey=change
 }
 if(p.graphics==='Performance'||car)probe.off()
 else if(!outside){if(probe.room(volume(id,p.levelY),p.lift?'lift':id+'/'+p.deck,[s.alert,s.blackout>.2||p.dark>.5,dim,p.livery,inside.furnished(p.deck),glow.left<1].join(),()=>[...inside.people.figures,drama.root]))glow.photographed()}
 else if(planet&&air.h<460)probe.sky(ship.hull.position,()=>[ship.hull,...land.city.fine])
 else if(ext&&p.sail)probe.sky(ship.hull.position,()=>[ship.hull],9)
 else probe.off()
 const fine=p.graphics==='High detail'
 if(planet&&land?.land.visible){
   field.update(dt,{time:s.t,camera:cam,renderer,indoors:!outside,depth:aerial?camera.depth:null,star:starlight.clone().multiplyScalar(sky.sun),sky:.05+.95*sky.sky,flash:sky.flash,thick,wind:[Math.cos(way),Math.sin(way)].map(v=>v*1.275*now.wind**.8),rain:stuff==='rain'?now.fall:stuff==='snow'?now.fall*.5:0,sunk:diving?fog.color:null,hull:ship.hull,air,arms:p.guns,haze:aerial?0:fog.density,lean:p.graphics==='Performance'})
   if(outside&&s.frame.outside>.03)smoulder(dt)
   // A blast lights what is round it.
   shine.distance=24;if(outside&&field.flash.power>shine.intensity){shine.position.copy(worldly(field.flash.at.toArray()));shine.distance=150;shine.color.set(0xffa25a);shine.intensity=field.flash.power}
   for(const h of field.sounds())audio.cue(h.name,h.gain,h.pan)
   land.city.see(cam,land.land,renderer,fromAbove())
 }
 camera.render(scene,cam,{strength:outside?.55:.34,strain:wave+recoil*.6,time:s.t,contact:outside?1.5:.42,indoors:!outside,meter:glow.meter,used:glow.on,
   weather:aerial?{...skyward,star:starlight,sun:sky.day,haze:.0006*thick,curtain:stuff==='motes'?0:falling(p.clime,eye)*.85,spark:sparkling(p.clime),land:land.land,clear:outside?0:19,strength:density,near:foreground(),steps:fine?72:48,scale:fine?2:3}:null})
 drawScreen(s,p,show);updateGlass(s,p,tucked,show.glass);refreshMenu(s,p);drawWheel(s,p);helmBelow.update(s,p,inside)
}
// One step of flight through air or water, and what the ship and crew notice of it.
const surroundings={ground,over,get drive(){return s.perish?0:s.hp.drive/100},get dead(){return !!s.perish},get wind(){return p.clime.push},assist:true,solid:(a,dt)=>collide(a,{town:field?.town,ground,heel:s.heel},dt)}
// Every blow goes through one table: what it does to the hull, the crew, the ears and the clock.
const crashes=crash(p,s,{sound,show:e=>field?.strike(e),town:()=>field?.town,floored(){if(p.walk&&!p.seat&&!p.lift&&!p.out&&!p.ground&&!p.fall)p.fall={t:0,side:Math.random()<.5?-1:1}}})
function atmosphere(stick,dt){
 const a=p.air,before=a.h,was=helmsman.before()
 for(const e of fly(a,stick,surroundings,dt)){
   // Where she is and the way she is going, for what it looks like from outside.
   const here={at:[a.x,Math.max(sea,ground(a.x,a.z)),a.z],way:[-Math.sin(a.yaw),0,-Math.cos(a.yaw)],v:Math.max(0,a.v),...e}
   crashes.last(here);if(crashes.take(e))continue
   const {kind,power,damage=0,sink=0,drift=0}=e;field?.strike(here)
   if(kind==='splash'||kind==='surface'){sound(kind);if(power>.9)sound('hit')}
   if(kind==='touch'||kind==='crash')helmsman.touch({sink,drift})
   if(kind==='touch')sound('touch')
   if(kind==='crash'){sound('hit');sound('crash');s.say('Hard landing · Damage control to all decks',4)}
   if(damage>1){s.jolt(damage,kind);if(kind!=='crash')s.say(kind==='splash'?'Hard water entry':a.gear<.6?'Belly landing':'Heavy touchdown',2.4)}
   s.hit=Math.max(s.hit,Math.min(1,power*.5))
 }
 helmsman.after(was);toll(a,s,dt)
 if(a.gearDown!==p.legs){p.legs=a.gearDown;if(Math.abs(a.gear-(a.gearDown?1:0))>.3)sound('gear')}
 // High cloud hides the stars, so the sky can turn to where a climb will need it.
 if(a.h<450)Object.assign(s,clearance(p.nav))
 if(before>=620&&a.h<620)sound('entry')
 for(const deck of [330,215])if((before-deck)*(a.h-deck)<0)sound('gust')
 if(settled(a)&&p.motion.target===0&&!s.perish){
   p.airborne=false;p.landed=true;const t=helmsman.arrived()
   s.say('Touchdown'+(p.onPad?' · Pad 07':'')+' · '+t.word,4);sound('ok')
 }
 if(a.escape){noteLosses();p.auto=null;p.lever=0;leaveAir(p);s.say('Clear of the atmosphere · '+p.sector);sound('ok')}
}
let last=0,consoleFrame=0;const pulse=meter();$('meter').hidden=!p.meter
function frame(ms){
 if(!due(ms,p.fingers&&p.graphics!=='Performance')){requestAnimationFrame(frame);return}
 const began=performance.now()
 // Folding the phone, turning it and putting Safari's bars away all change the size, and the news of it can come late or not at all.
 if(innerWidth*1e5+innerHeight!==fitted)resize()
 let dt=last?clamp((ms-last)/1000,0,.65):0;last=ms
 const said=p.meter&&pulse.read(ms);if(said)$('meter').textContent=said.rate+' fps · longest '+said.worst+' ms · game '+said.work+' ms · picture '+renderer.domElement.width+' × '+renderer.domElement.height+(camera.enabled?'':' · lean')
 if(p.menu)pace.settle()
 else if(p.graphics==='Adaptive'&&pace.step(dt))resize()
 const beforeX=p.x,beforeZ=p.z
 const ctrl=input.read(Math.min(.12,dt),p.dz)
 if(p.menu&&!live.has(p.menu)&&!$('load').hidden){draw(0);$('load').hidden=true}
 if(p.menu&&!live.has(p.menu)){if(blank)draw(0);blank=false;requestAnimationFrame(frame);return}
 blank=false
 if(p.menu)dt*=.25
 const real=dt;dt*=(p.pace??1)*p.chase.pace*crashes.pace(real,p.calm)            // a blow close by stretches time for a moment, and so does a shot seen from close up
 const running=s.running,flying=!p.menu||p.menu==='orders'     // she flies on while the captain picks an order
 // Flight pitch follows a yoke when inverted: push to dive, pull to climb.
 const pitch=(ctrl.y||0)*(p.invert?-1:1)
 if(p.stand)stepOut(dt)
 else if(p.lift)ride(dt)
 else if(p.trip)advanceTrip(dt,ctrl)
 else if(flying){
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
     if(p.pad&&p.guns.armed)ctrl.left=ctrl.right=0           // the triggers are on the weapons now
     atmosphere(helmsman.stick(ctrl,pitch,dt),dt)
   }
   else if(!p.landed&&!p.docked){
     if(p.nav.clear&&(!p.slide&&Math.abs(ctrl.x||0)+Math.abs(pitch)>.1||steerTo(s,p.nav.clear,dt)<.03))p.nav.clear=null
     flySpace(p,s,hands(p,ctrl,pitch),dt)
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
     if(spool(p.nav,s.battle?dt*2.4/battleSpool:dt,!refusal('jump',s,p))){travel('jump');s.battle?.finish(s,'escaped')}
     if(ctrl.aim&&s.enemy)s.locked=true
   }
 }
 if(flying){
   const open=!p.landed&&!p.docked&&!p.airborne&&!p.trip&&!s.perish&&!s.failed,news=weather(p.sky,p.sector,s,{open:open&&!s.running,dt})
   s.veil=!!p.sky.veil;if(news.say)s.say(news.say,4);if(news.cue)sound(news.cue);if(news.attack&&!p.stand&&!p.lift){s.say('Raiders · They were waiting',3);s.engage('skirmish')}
 }
 if(flying&&land&&(p.airborne||p.landed)&&land.world===p.sector)for(const e of weathering(p.clime,p.sector,dt,{choice:p.weather,hour:p.hour,aim:lure,here:[p.air.x,p.air.z,p.facing||0],smoke:field.pall}))happened(e)
 if(flying)p.missions.update(p,s,dt,ctrl)
 const shots=tactical.update(dt,{trigger:!!ctrl.fire&&flying,missile:!!ctrl.missile&&flying,torpedo:!!ctrl.torpedo&&flying,ray:p.guns.armed&&p.pointer&&!p.pinned&&!p.guns.lock&&land?sightline(...p.pointer):null});if(shots.length)field.hits(shots)
 followShot(real,ctrl,shots)
 // The thrusters answer whatever is flying her: stick, crew or harbour pilot.
 s.sliding=situation(s,p)==='space'?[p.motion.drift.x,p.motion.drift.y]:[0,0]
 work(p.jets,s,p,dt);if(p.jets.puff)sound('puff',p.jets.pan)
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
 p.scraping=p.airborne?scraping(p.air):0
 {const c=p.clime,on=p.airborne||p.landed,k=on?falling(c,p.air.h):0,{stuff}=skyOf(c);p.drops=stuff==='rain'?k:0;p.raining=k*({rain:1,sand:.3,ash:.12,snow:.06}[stuff]||0);p.blaze=on&&field?field.roar:0;p.blow=on?clamp((c.now.wind-1.2)/4.4,0,1)*clamp((420-p.air.h)/160,0,1):0}
 audio.update(s,p.walk&&(beforeX!==p.x||beforeZ!==p.z),nearby)
 // Leave GPU time to the live controls while the scene is behind the console.
 if(p.menu==='systems'&&ms-consoleFrame<110)drawConsole(s,p)
 else if(!held()){consoleFrame=ms;draw(dt)}
 if(!$('load').hidden){$('load').hidden=true;p.stirred=performance.now()}
 foresee(dt);if(p.meter)pulse.worked(performance.now()-began)
 requestAnimationFrame(frame)
}
prologue()
// The drawings for the larger decks arrive in the background, ready for the first lift ride.
setTimeout(()=>inside.fetch(),4000)
