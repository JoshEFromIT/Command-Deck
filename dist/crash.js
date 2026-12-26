// What a collision leads to. collide.js says where she struck and how hard; here each blow becomes
// damage to the ship and her people, words, and a moment of slow time. The city's side of it,
// dust and glass and fire, is drawn by siege.js: it gets the same events through `show`.
//
// One row for each kind of blow, so there is one place to look for what a kind of blow does.
import {sections} from './structure.js'
import {dented} from './tally.js'
const {max,min,round,abs,hypot}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x))

export const fatal=38                        // straight into the ground faster than this, nothing is left to repair
const ends=['dig','crash','touch','splash']
const pause=.62,crawl=.34                     // how long time is stretched after a heavy blow, and by how much
const brick=.5                               // walls tear her plating, but only half of it reaches her frame

export function crash(p,s,{sound=()=>{},show=()=>{},town=()=>null,floored=()=>{}}={}){
 const last={};let slow=0,pace=1,rest=0
 // True at most once in so many seconds for each key, so that a long scrape is not a drum roll.
 const every=(key,sec)=>{if(s.t-(last[key]??-99)<sec&&s.t>=last[key])return false;last[key]=s.t;return true}
 const stretch=force=>{if(force>30&&rest<=0){slow=pause;rest=5}}
 // The shields take what they can of a blow, as long as there is power for them.
 function shielded({p:at,n},force){
   if(s.shield<4||s.hp.field<20)return force
   const take=min(force*.6,s.shield*.7);s.shield=max(0,s.shield-take*.9)
   if(every('shield',.3)){s.impact('ship','Missile','field',true,at,.8);sound('impact')}
   return force-take
 }
 // What it has cost the ship goes into the same books as what it has cost the city.
 const entered=before=>{const t=town();if(t)dented(t,before.hull-s.hp.hull,before.fit-fit())}
 const fit=()=>Object.values(s.frame.aboard).reduce((n,v)=>n+v,0)
 function batter(e,force,what){
   const before={hull:s.hp.hull,fit:fit()};force=shielded(e,force);if(force<5)return
   const w=s.wreck(e.p,e.n,force,s.level,{quiet:true,along:e.along,long:e.long,cost:e.o?brick:1})
   // An engine that takes the full weight of it is torn from its pylon there and then.
   if(w&&force>58&&w.section.endsWith('Pod')&&!s.frame.shed[w.section])s.frame.tear(w.section)
   s.knock(e.p,force/210);stretch(force);entered(before)
   if(every('hit',.16))sound('hit');if(w?.deep&&every('tear',.5))sound('rupture')
   if(force>34&&every('alarm',14))sound('alarm')
   if(force>44)floored()
   if(w&&every('say',1.8)){const {name}=sections[w.section];s.say(what+' · '+name+(s.frame.failing[w.section]?' is failing':w.deep?' breached':' scraped'),2.6)}
 }
 const rows={
   // Into a building, and out of the other side.
   bite(e){show(e)},
   through(e){show(e);stretch(e.size*1.4)},
   crunch:e=>batter(e,e.force,e.o?'Collision':'Ground contact'),
   // Something came down on her, or went off beside her.
   struck(e){show(e);batter(e,e.force,e.blast?'Blast damage':'Hit by falling debris')},
   // Into the ground. The hole it makes is a wound of its own; this is what it does to the whole ship.
   dig(e){
     show(e);if(e.damage<1)return
     const before={hull:s.hp.hull,fit:fit()};s.hp.hull=max(e.v>fatal?0:4,s.hp.hull-e.damage);s.hit=1;s.energy=clamp(e.damage/40,.25,1);s.lastImpact=s.t;stretch(e.damage);entered(before)
     if(s.hp.hull<67){s.scars.hull=s.t;s.hazards.hull='Breach'}if(e.v>14)floored()
   },
   slide(e){show(e)},
   // In the water, and what runs off her afterwards.
   wade(e){show(e)},
   pour(e){show(e)}
 }
 return {
   // Returns whether the event was one of these.
   take(e){const row=rows[e.kind];if(!row)return false;if(!s.perish||!['crunch','struck'].includes(e.kind))row(e);return true},
   // She is lost, and this is the first solid ground or deep water she has met since: here it ends.
   last(e){
     if(!s.perish||s.frame.ended||!ends.includes(e.kind))return false
     s.perish=max(s.perish,10.3);s.frame.end();show({...e,kind:'end',water:e.kind==='splash'});sound('boom');s.hit=1;return true
   },
   // How fast time runs just now. Real seconds go in, because the pause itself must not stretch.
   pace(real,calm=false){rest-=real;slow-=real;const want=slow>0&&!calm?crawl:1;pace+=(want-pace)*-Math.expm1(-real*(want<pace?30:3.2));return abs(pace-1)<.004?pace=1:pace}
 }
}
// How hard she is scraping along something, for the loop of tearing metal.
export const scraping=a=>clamp(a.blows?.grind||0)
