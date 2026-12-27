// What the captain sees over the picture, and when. Quiet shows an instrument only while it
// matters, full keeps every instrument up, and clear leaves nothing but the view. The rules are
// plain functions of the state, so the tests can ask what is on the screen in any situation.
import {phaseOf} from './aero.js'
import {systems} from './ship.js'
import {trouble,reachable} from './trouble.js'
export const settings=['quiet','clear','full']
export const words={quiet:'Quiet display · Instruments appear when they matter',clear:'Clear view · Press I again for every instrument',full:'Full display · Press I again to quiet it'}
const store='meridian.display'
export const remembered=keep=>{try{const v=keep?.getItem(store);return settings.includes(v)?v:'quiet'}catch{return 'quiet'}}
export function turn(p,keep,to){
 p.display=to||settings[(settings.indexOf(p.display)+1)%settings.length]
 try{keep?.setItem(store,p.display)}catch{}
 return p.display
}

export const fighting=s=>!!s.battle||s.enemy>0||!!s.incoming
export const hurt=s=>s.frame.venting.length>0||Object.keys(s.frame.failing).length>0
// The parts of a flight where the pilot has to watch numbers: coming in from space, finding the
// pad, holding still over it, and under water. Cruising is not one of them.
export function closeWork(s,p){
 const phase=phaseOf(p),a=p.air
 if(!phase||p.trip)return ''
 if(phase==='down')return p.touchdown&&s.t-p.touchdown.t<8?phase:''
 if(phase!=='air')return phase
 return p.auto?.name==='land'||a.gear>.5||a.stall>.2||a.h<170&&Math.hypot(a.x,a.z)<230?phase:''
}
// The damage board comes up with the first loss over a city, unless it has been put away. It goes
// again when nothing more has been lost for a while and the weapons are safe.
const linger=45
function counting(s,p){
 const t=p.board&&p.below?.();if(!t||t.toll.since===null)return false
 return p.display==='full'||!!p.guns?.armed||t.t-t.toll.last<linger
}
// Everything the page can show, and whether it should.
export function needed(s,p){
 const list=wanted(s,p);return p.clam?below(list,s,p):list
}
// With the helm below the fold the console is always there: its gauges are lit, and a lever or a stick that has nothing to
// do is only dark. The instruments are down there too, so nothing lies over the picture but words: the large console has
// them on its display, and the small one between the stick and the lever, with the plan of the deck on foot.
function below(list,s,p){
 const rest={gauges:[true,true,true],glass:false,lever:p.walk?false:list.lever||'off',bar:!s.perish}
 const large=p.clam==='console',aboard=p.walk&&!p.out&&!p.ground&&!p.trip&&!p.stand
 return {...list,...rest,...large?{plan:false,panel:false,map:false}:{map:aboard}}
}
function wanted(s,p){
 // On the bridge the main viewer carries the instruments, unless the screen is too narrow for its ends.
 // Clear leaves the picture alone. What lies below the fold is not in its way.
 const full=p.display==='full',clear=p.display==='clear',bare=clear&&!p.clam,seat=!p.walk&&!p.out,read=seat&&!p.tall,aboard=p.walk&&!p.out&&!p.ground,ends=!!s.perish
 // While the lens is out with a shot there is only the picture, and the count once it has hit.
 const tally=counting(s,p)
 if(p.film)return {tally:tally&&p.chase?.phase==='watch',gauges:[false,false,false],plan:false,repairs:[],panel:false,compass:false,glass:false,lever:false,bar:false,marks:false,map:false,leg:false}
 const open=!p.trip&&!p.lift&&!p.stand,phase=closeWork(s,p),fight=fighting(s),work=p.trip?.sail&&p.sail?.manual&&p.sail.stage<3
 const plan=!read&&(p.out||seat)&&open&&!clear&&!ends&&(s.battle||hurt(s)||full&&s.frame.wounds.length>0)
 const repairs=open&&!p.ground&&!ends&&!bare?reachable(trouble(s),p).filter(o=>full||o.rank>=2.2):[]
 // A gauge that reads full says nothing, so it stays away until it does not.
 const low=[s.shield,s.hp.hull,s.o2].map(v=>!clear&&!ends&&!read&&open&&!plan&&(full?!(p.out&&phaseOf(p)):v<99.5))
 return {
   gauges:low,plan:!!plan,repairs,
   panel:!clear&&!read&&!p.walk&&(full?!!phaseOf(p)&&!p.trip&&(phaseOf(p)!=='down'||!!phase):!!phase),
   compass:full&&p.out&&!p.walk&&open&&!p.landed&&!p.docked&&!p.airborne&&!fight&&!p.missions?.active,
   glass:full&&seat&&!p.trip&&!ends&&!(p.tall&&(phase||fight)),
   lever:!bare&&!p.walk&&!p.docked&&!ends&&(!p.trip||!!work),
   bar:!bare&&!ends,marks:!clear&&!p.menu&&!p.walk&&!ends,map:aboard&&p.map&&!clear&&open,
   tally:tally&&!clear&&open&&!p.walk&&!ends,
   leg:!bare&&!!p.missions?.active&&open&&!p.walk&&!s.running&&!s.critical
 }
}
// What the main viewer lays over the stars, at its left and right ends. In quiet flight: nothing.
export function overlays(s,p){
 const full=p.display==='full',fight=fighting(s),down=Object.keys(systems).some(k=>s.hp[k]<75||s.hazards[k])
 return [
   p.trip?.type==='jump'||p.nav?.charging?'jump':fight?'combat':p.airborne||p.landed?full||closeWork(s,p)?'air':'':full?'nav':'',
   s.battle?'plan':down||full?'ship':''
 ]
}

// The three holograms ahead of the chair, in the full display. Each can be dismissed; the choice
// is one Set, shown as classes on the body and remembered between visits.
export const holograms=['engine','flight','tactical']
const name='meridian.hud.v3'
// `single` answers whether there is room for only one hologram at a time, as on a phone.
export function folding(root,storage,single=()=>false){
 let folded=new Set()
 try{folded=new Set(JSON.parse(storage?.getItem(name)||'[]').filter(k=>holograms.includes(k)))}catch{}
 const only=k=>{for(const h of holograms)h===k?folded.delete(h):folded.add(h)}
 function show(){
   if(single()&&holograms.filter(k=>!folded.has(k)).length>1)only('flight')
   for(const k of holograms)root.classList.toggle('fold-'+k,folded.has(k))
   for(const b of root.querySelectorAll?.('[data-fold]')||[]){
     const shut=folded.has(b.dataset.fold)
     b.setAttribute('aria-expanded',String(!shut));b.setAttribute('aria-label',(shut?'Show ':'Dismiss ')+b.dataset.title)
   }
 }
 const keep=()=>{try{storage?.setItem(name,JSON.stringify([...folded]))}catch{};show()}
 show()
 return {
   refresh:show,has:k=>folded.has(k),
   toggle(k){
     if(!folded.has(k))folded.add(k)
     else if(single())only(k)
     else folded.delete(k)
     keep()
   },
   // Brings a hologram forward where only one fits, unless they have all been put away.
   focus(k){if(single()&&holograms.some(h=>!folded.has(h))){only(k);keep()}}
 }
}
