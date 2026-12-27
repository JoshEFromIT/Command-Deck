// Puts the captain's display on the page. It decides nothing: hud.js says what is needed (`n`),
// status.js finds the words and orders.js names the buttons. Here they become elements, and
// only what changed since the last frame is touched.
import {status,whereabouts} from './status.js'
import {bar,read,shortcut,situation} from './orders.js'
import {prompt} from './prompts.js'
import {icon} from './icons.js'
import {planCard} from './hullplan.js'
import {flightInfo} from './approach.js'
import {following} from './trouble.js'
import {battleSpool} from './battle.js'
import {installBoard,drawBoard} from './board.js'
import {film,housing,lamp,picture,swing} from './lever.js'

const $=id=>document.getElementById(id),root=document.body
// One memory for everything written to the page: a value goes out only when it is new.
const said=new Map()
const put=(key,value,write)=>{if(said.get(key)!==value){said.set(key,value);write(value)}}
const text=(id,value)=>put(id,value,v=>$(id).textContent=v)
const shown=(id,on)=>put(id+'?',!!on,v=>$(id).hidden=!v)
const mark=(name,on)=>put('body.'+name,!!on,v=>root.classList.toggle(name,v))
// A control of the console that has nothing to do at the moment.
const dark=(id,on)=>put(id+'~',!!on,v=>$(id).classList.toggle('off',v))
const style=(id,name,value)=>put(id+name,value,v=>$(id).style.setProperty(name,v))

let list=[],drawn=-1,remember=()=>{},moved=0,beat=0
const kept=[],yoke={at:0,v:0}
const touch=matchMedia('(pointer:coarse)'),still=matchMedia('(prefers-reduced-motion:reduce)'),rest=5000
const readings=[['field','shield','Shields'],['hull','hull','Hull'],['air','air','Oxygen']]
// `keepTips` stores how often each tip has been shown.
export function installScreen(keepTips){
 remember=keepTips;installBoard()
 $('gauges').innerHTML=readings.map(([zone,ic,name])=>'<button class="gauge" data-act="diagnose-'+zone+'" hidden>'+icon(ic)+'<span>'+name+'</span><b></b><i></i></button>').join('')
 $('detents').innerHTML='<i></i>'.repeat(11)
 // The lever's pictures are fetched now, so that it is whole when it is first seen.
 for(const name of ['quadrant','lever'])kept.push(Object.assign(new Image(),{src:'helm/'+name+'.webp'}))
 $('tape').innerHTML=Array.from({length:41},(_,i)=>'<i>'+(i%5===0?'<span></span>':'')+'</i>').join('')
 $('pause').innerHTML=icon('pause');$('hyper').insertAdjacentHTML('beforeend',icon('jump'))
}
export function drawScreen(s,p,n){
 const now=situation(s,p)
 root.dataset.now=now;put('display',p.display,v=>{root.dataset.display=v;$('display').innerHTML=icon(v);$('display').setAttribute('aria-label','Display: '+v+'. Press to change')})
 put('view',p.out,v=>{$('view').innerHTML=icon(v?p.walk?'walk':'bridge':'view');$('view').setAttribute('aria-label',v?p.walk?'Back inside':'Bridge view':'Outside view')})
 put('layout',p.clam,v=>{$('layout').innerHTML=icon(v?'sheet':'clam');$('layout').setAttribute('aria-label',v?'Full view':'Clamshell: picture above, helm below')});shown('layout',p.halves)
 put('whole',!!p.whole,v=>{$('full').innerHTML=icon(v?'shrink':'expand');$('full').setAttribute('aria-label',v?'Leave full screen':'Full screen')})
 mark('seated',!p.walk&&!p.out);mark('aiming',p.aim&&p.out);mark('perishing',s.perish&&!s.failed);mark('fighting',s.combat);mark('alarmed',s.alert)
 mark('resting',!touch.matches&&performance.now()-p.stirred>rest)
 corner(s,p,n);drawBoard(p.below?.(),n.tally);lever(s,p,n);buttons(s,p,n);words(s,p,n)
 const steers=!p.trip&&!p.lift&&!p.stand&&!((p.landed||p.docked)&&!p.walk)&&!(p.walk&&p.out)||p.trip?.sail&&p.sail?.manual&&p.sail.stage<3
 shown('stick',steers||p.clam);dark('stick',!steers);shown('pad',p.clam&&p.walk)
 if(n.compass)compass(s.heading)
 shown('compass',n.compass)
}
// ---- The left side: where she is, the mission, and whatever is wrong.
function corner(s,p,n){
 const [place,figure]=whereabouts(s,p,p.trip?flightInfo(p):[])
 text('place',place);text('figure',figure||'');shown('where',p.display!=='clear')
 shown('leg',n.leg)
 if(n.leg){
   const m=p.missions,o=m.order(p,s)
   text('step',o.label);text('detail',o.detail||m.leg.name);style('leg','--v',Math.round(100*m.ratio)+'%')
   put('leg!',['wait','fly'].includes(o.id),v=>$('leg').classList.toggle('still',v))
 }
 ;[s.shield,s.hp.hull,s.o2].forEach((v,i)=>{
   const e=$('gauges').children[i],value=Math.round(v)+'%';put('gauge'+i,n.gauges[i],on=>e.hidden=!on)
   put('level'+i,value,()=>{e.children[2].textContent=value;e.style.setProperty('--v',value);e.classList.toggle('low',v<40)})
 })
 shown('panel',n.panel)
 const next=following(n.repairs,p.watch?.key),here=p.watch||next
 shown('harm',n.plan||next||s.core&&!p.menu);shown('plan',n.plan);shown('goto',next);shown('core',s.core)
 if(next){text('spot',here.name);text('fault',(n.repairs.find(o=>o.key===here.key)||here).label);put('goto!',!!p.watch,v=>$('goto').classList.toggle('on',v))}
 if(s.core){text('eject',s.core.armed?'Press again to eject':'Eject reactor');text('fuse','Fails in '+Math.ceil(s.core.left)+' s')}
 if(n.plan&&Math.abs(s.t-drawn)>.11){drawn=s.t;planCard($('plan').firstElementChild,s)}
}
// ---- The lever: thrust under way, a rate of climb on the ground and in the hover.
function lever(s,p,n){
 shown('throttle',n.lever);if(!n.lever){moved=0;return}
 dark('throttle',n.lever==='off')
 const lifting=p.landed||p.airborne&&p.air.hover,climb=p.landed?0:p.air.vh*6,setting=Math.round(p.motion.target),gate=$('gate')
 put('setting',setting,v=>gate.setAttribute('aria-valuenow',v))
 put('lifting',lifting,v=>$('throttle').classList.toggle('lifting',v))
 text('power',lifting?(climb>.05?'+':climb<-.05?'−':'')+Math.abs(climb).toFixed(1):Math.round(s.speedNow)+'%')
 put('power!',s.speed-s.speedNow>=1,v=>$('power').classList.toggle('reduced',v))
 style('gate','--actual',Math.min(100,s.speedNow).toFixed(1)+'%')
 const charging=p.nav.charging
 style('hyper','--charge',(p.nav.spool*100).toFixed(1)+'%')
 put('hyper!',charging,v=>$('hyper').classList.toggle('live',v))
 put('hyper?',!p.trip&&!p.airborne&&!p.landed&&(!s.running||!!s.battle),v=>$('hyper').disabled=!v)
 text('leap',charging?((1-p.nav.spool)*(s.battle?battleSpool:2.4)).toFixed(1)+' s':p.dest)
 put('burn!',!!p.burn,v=>{$('burn').classList.toggle('live',v);$('throttle').classList.toggle('burning',v)});put('burn?',s.heat<85&&!lifting,v=>$('burn').disabled=!v)
 put('working',charging||!!p.burn||lifting,v=>$('throttle').classList.toggle('working',v))
 // The lever goes where the hand has it, or where the ship has set it, on a spring.
 const now=performance.now(),dt=(now-moved)/1000,held=p.grip!=null,lift=p.lever||(p.auto||p.landing?.go?0:p.stepped||0)
 const aim=held?p.grip:lifting?.5+.5*lift:charging&&p.nav.gated?2:setting/100
 if(!moved||still.matches)Object.assign(yoke,{at:aim,v:0});else swing(yoke,aim,dt,lifting&&!held)
 moved=now
 style('handle','transform','translateY(calc('+(100-100*Math.min(1,yoke.at)).toFixed(2)+'% - '+(Math.max(0,yoke.at-1)*housing.gate).toFixed(3)+'*var(--u)))')
 put('film',picture(yoke.at),i=>{
   const e=$('handle').firstElementChild,rows=film.frames/film.row
   e.style.backgroundPosition=i%film.row/(film.row-1)*100+'% '+Math.floor(i/film.row)/(rows-1)*100+'%';e.style.setProperty('--lamp',lamp(i).toFixed(3))
 })
 // Its light beats while the hyperdrive charges, faster as the charge builds.
 beat=charging?beat+dt*(5+13*p.nav.spool):0
 style('handle','--beat',charging?(.62+.38*Math.cos(beat)).toFixed(2):'1')
}
// ---- The action bar, and the prompt for whatever is in front of the captain.
function buttons(s,p,n){
 const nav=$('bar'),ids=n.bar&&!p.menu?bar(s,p):[];shown('bar',ids.length)
 list=ids.map(id=>read(id,s,p))
 put('bar',ids.join()+p.pad,()=>{
   p.stirred=performance.now()         // new buttons are always seen for a moment
   nav.innerHTML=list.map(o=>'<button data-act="'+o.id+'" class="'+o.id+'">'+icon(o.icon)+'<span></span><kbd>'+shortcut(o.id,p.pad)+'</kbd></button>').join('')
   for(let i=0;i<9;i++)for(const k of ['','on','no','hot'])said.delete('b'+i+k)
 })
 list.forEach((o,i)=>{
   const e=nav.children[i];put('b'+i,o.label,v=>e.children[1].textContent=v)
   for(const [k,v] of [['on',o.on],['no',!!o.why],['hot',o.hot]])put('b'+i+k,v,v=>e.classList.toggle(k,v))
 })
 const use=p.display==='clear'&&!p.clam?'':prompt(s,p);shown('use',use);if(use){text('do',use);put('cap',p.pad?'X':'E',v=>$('cap').textContent=v)}
}
// ---- One line for everything the ship says.
function words(s,p,n){
 const {warn,text:line}=p.menu?{warn:'',text:''}:status(s,p,p.tips),quiet=p.display==='clear'
 put('tip',p.tip?.id,()=>remember());text('warn',warn);text('say',quiet?'':line);shown('event',warn||line&&!quiet)
}
function compass(heading){
 put('heading',heading,v=>{
   $('course').textContent=String(v).padStart(3,'0')+'°'
   $('tape').querySelectorAll('span').forEach((e,i)=>{e.textContent=String((Math.floor(v/10)*10+10*(i-4)+360)%360).padStart(3,'0')})
   $('tape').style.transform='translateX('+(-v%10*4.5)+'px)'
 })
}
