// What the captain can hear from here: the level of every looping sound, worked out from the
// state of the ship. Pure arithmetic, so the tests can listen without an audio device.
//
// Each loop gets {gain, rate, cut}. `cut` is the brightest pitch that arrives: with a hull
// between you and the wind, only the low part of it comes through.
import {density} from './aero.js'
import {clamp} from './ship.js'
import {ASHORE} from './floors.js'
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}

// Every level by deck: engine felt through the plates, how close the walls answer, how far away
// the hall answers, and whatever lives there.
const at=(engine,walls,hall=0,life={})=>({engine,walls,hall,...life})
export const acoustics=[
 at(.24,.12),at(.11,.07),at(.42,.16,.04),at(.13,.18),at(.32,.16,.16),at(.23,.11),                 // command to tactical
 at(.13,.12,.05),at(.07,.12,.14,{crowd:.3,people:1}),at(.05,.05,.05,{park:.6}),at(.05,.05),at(.09,.1),at(.07,.12,.1,{crowd:.16,people:1}),at(.26,.12,.24,{works:.1}),at(.46,.12,.26),
 at(.03,.1,.24,{crowd:.5}),at(.03,.12,.1,{crowd:.12}),at(.09,.1,.3,{works:.5}),at(.02,.14,.1,{crowd:.09}),at(.02,.1,.26,{crowd:.05}),at(.01,.03,.03,{park:.95,crowd:.12})  // the city
]
const silent=()=>({gain:0,rate:1,cut:9000})
// The loops and their length in seconds; each file holds a little more than one turn.
export const loops={hum:11,drive:16,surge:10,wind:9,fury:8,field:8,jets:7,deep:12,shore:15,crowd:14,park:15,works:13,lance:5,scrape:6,siren:16,city:14,rain:13,blaze:12}

export function surround(s,p){
 const out=Object.fromEntries(Object.keys(loops).map(k=>[k,silent()])),a=p.air,inside=!p.out&&!p.ground,deck=acoustics[p.deck]
 const under=p.airborne?smooth(.45,1,a.sub):0,open=1-under
 // The ship's own voice. Without power it stops, which is the loudest thing that can happen.
 const dead=Math.max(clamp(p.outage||0,0,1),clamp((s.blackout||0)*1.2-.3,0,1))
 // Cruising: the note of the drive rises and opens up with her speed, and the hum of the hull is bent with it. While
 // she gathers way, burns or jumps it works hard, and settles again once she has the speed the lever asks for.
 const ashore=inside&&p.deck>=ASHORE,pace=clamp(s.speedNow/100,0,1.3),jump=p.trip?.type==='jump'?Math.sin(p.trip.fraction*Math.PI)**2:0
 const ask=((p.burn?130:p.motion?.target??s.speed)-s.speedNow)/60,strain=Math.max(ask>0?Math.min(1,ask):Math.min(.4,-ask*.4),p.burn?.8:0,jump)*(1-dead)
 const felt=ashore||p.ground?0:(inside?.35+1.5*deck.engine:1)*(p.docked||p.landed?.3:1),pitch=.86+.27*pace+.4*jump-.25*dead
 out.hum=inside?{gain:(ashore?.12:.34)*(1-.92*dead),rate:ashore?1:pitch,cut:p.walk?4200:3400}:{gain:p.ground?0:.1,rate:pitch,cut:700}
 out.drive={gain:felt*(1-dead)*(.17+(inside?.4:.5)*pace**.8+.2*jump),rate:pitch,cut:inside?(620+900*pace+700*jump)*(.76+deck.engine):1700+5200*pace}
 out.surge={gain:felt*strain*(inside?.3:.5),rate:pitch+.04*strain,cut:inside?640+560*strain:3000+3600*strain}
 // Moving air: its pressure goes with density and the square of speed.
 const push=p.airborne?Math.sqrt(density(a.h))*Math.abs(a.v)/60:0,cloud=p.airborne?clamp(p.murk||0,0,1):0,gale=clamp(p.gale||0,0,1)
 const rush=Math.min(1.15,push)*(1+.35*cloud)*open
 out.wind={gain:Math.max(rush*(inside?.42:.72),p.ground?.13:0,gale*.75),rate:.84+.3*Math.min(1.3,push)+.2*gale,cut:gale>.05?1200+4200*gale:inside?360+1000*Math.min(1,push):900+8000*Math.min(1,push)}
 // Burning air, and the drives held above their rating.
 const blaze=p.airborne?smooth(.06,1.5,a.plasma)*open:0
 out.fury={gain:Math.max(blaze*(inside?.7:.95),p.burn?(inside?.08:.24):0),rate:blaze>.1?.8+.18*Math.min(1.6,a.plasma):1.25,cut:inside?520+620*blaze:2400+5600*blaze}
 // The lift field hums, and the jets that carry her roar: loudest as she leaves the ground.
 const lifting=p.airborne&&a.hover?1:0,q=p.jets||{lift:0,side:0},gas=clamp(q.lift*.85+q.side*.4,0,1.2)
 out.jets={gain:gas*open*(inside?.4:.72),rate:.84+.22*q.lift+.1*q.side,cut:inside?380+260*gas:1500+5200*gas}
 out.field={gain:lifting*open*(inside?.26:.3)*(.8+.2*Math.abs(p.lever||0)),rate:1+.09*(p.lever||0)+clamp(a.vh*.015,-.08,.08),cut:inside?900:3200}
 out.deep={gain:under*.7,rate:1-.12*clamp(a.depth/128,0,1),cut:inside?620:1800}
 // The sea, close to it and out in the open.
 const near=(p.coast||0)*(p.landed?1:p.airborne?smooth(46,7,a.agl):0)*open
 out.shore={gain:near*(inside?.05:p.ground?.5:.34),rate:1,cut:inside?480:9000}
 // Rain on her plates and on the ground, and a gale round her.
 const rain=clamp(p.raining||0,0,1)*open,blow=clamp(p.blow||0,0,1)*open
 if(rain>.01)out.rain={gain:rain*(inside?.12:p.ground?.5:.42),rate:.94+.1*rain,cut:inside?620:7500}
 if(blow>.01)Object.assign(out.wind,{gain:Math.max(out.wind.gain,blow*(inside?.2:.52)),cut:Math.max(out.wind.cut,inside?520:1500+2600*blow)})
 // Fire near by, in the woods or in the streets.
 const fire=clamp(p.blaze||0,0,1)*open;if(fire>.02)out.blaze={gain:fire*(inside?.1:.5),rate:.95+.1*fire,cut:inside?420:6500}
 // The city below: its traffic, and its sirens once it has been warned. Her own beams, and her
 // plating when it is dragged over stone.
 out.city={gain:(p.urban||0)*open*(inside?.07:.34),rate:1,cut:inside?520:6500}
 out.siren={gain:(p.siren||0)*open*(inside?.05:.2),rate:1,cut:inside?700:4200}
 out.lance={gain:(p.guns?.beam||0)*(inside?.34:.42),rate:1+.02*Math.sin(s.t*9),cut:inside?1700:9000}
 out.scrape={gain:clamp(p.scraping||0,0,1)*(inside?.8:.7),rate:.8+.3*clamp(p.scraping||0,0,1),cut:inside?1500:8000}
 // Decks with a life of their own fall quiet as people leave them.
 if(inside&&!p.lift?.car){
   const home=p.deck<ASHORE&&s.hab?s.hab.list[p.deck]:null,people=home&&deck.people?clamp((home.people+home.civil)/45,0,1):1
   for(const k of ['crowd','park','works'])if(deck[k])out[k]={gain:deck[k]*(k==='crowd'?people*(s.alert&&p.deck<ASHORE?.4:1):1)*(p.walk?1:.4),rate:1,cut:7500}
 }else if(p.lift?.car)Object.assign(out.wind,{gain:.3,rate:1.1,cut:1500}),Object.assign(out.field,{gain:.24,rate:1.3,cut:1200})
 return out
}
