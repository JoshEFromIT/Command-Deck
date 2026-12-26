// Flight model for the leg between open space and the air. Pure functions over plain state:
// no renderer, no DOM, so the same code runs in the tests and in the game.
//
//   space --(range closes to 0)--> atmospheric interface --(cruise)--> valley
//   valley --(climb past the interface)--> space, range opening again
import {clamp} from './ship.js'

const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)

export const parking=1                    // range of the parking orbit
export const kilometres=range=>Math.round(120+range*3880)
// `dir` is the direction of the planet in the frame of the stars, set by the scene.
export const navState=()=>({range:parking,rate:0,dir:[0,0,-1],aligned:-1,spool:0,charging:false})

// ---- Pointing. The ship's nose is -Z; the sky turns by `angle` about X after `bearing` about Y.
export function aimAt([x,y,z],lift=0){
  const level=Math.hypot(x,z)
  return {bearing:Math.atan2(x,-z),angle:clamp(-Math.atan2(y,level)+lift,-1.4,1.4)}
}
// Direction of the planet as seen from the bridge, for alignment and for the marker.
export function sight([x,y,z],bearing,angle){
  const c=Math.cos(bearing),s=Math.sin(bearing),u=x*c+z*s,w=z*c-x*s,a=Math.cos(angle),b=Math.sin(angle)
  return [u,y*a-w*b,y*b+w*a]
}
export function steerTo(s,goal,dt,rate=1.5){
  const turn=wrap(goal.bearing-s.bearing),nod=goal.angle-s.angle
  s.bearing+=turn*-Math.expm1(-rate*dt);s.angle+=nod*-Math.expm1(-rate*dt)
  return Math.abs(turn)+Math.abs(nod)
}

// ---- Space leg. Aim within about 40 degrees of the planet and thrust to close on it. Turn
// away to open the range. Momentum carries through, so the throttle never acts like a switch.
export function closeRange(nav,s,dt,held=false){
  nav.aligned=-sight(nav.dir,s.bearing,s.angle)[2]
  const drive=s.speedNow/100
  const toward=smooth((nav.aligned-.72)/.24),away=smooth((.45-nav.aligned)/.8)
  const goal=held?0:drive*(.03*away-.16*toward*(.45+.55*nav.range))
  nav.rate=ease(nav.rate,goal,1.1,dt)
  nav.range=clamp(nav.range+nav.rate*dt,0,parking)
  if(nav.range===parking&&nav.rate>0)nav.rate=0
  return nav.range===0
}

// ---- Atmosphere. `h` is the height used by the scene, 354 at the interface.
export const top=354
// Exponential atmosphere, 1 at the valley floor.
export const density=h=>Math.exp(-Math.max(0,h)/58)
// Entry begins far above cruising speed. Drag scales with density, so the excess bleeds off
// deeper down: little happens at first, then the deceleration builds and passes.
export const entrySpeed=58
export function airspeed(a,commanded,dt){
  if(a.v==null)a.v=commanded
  const rho=density(a.h),before=a.v
  a.v=ease(a.v,commanded,.02+4.6*rho,dt)
  a.g=dt?ease(a.g||0,(before-a.v)/dt/9.8,6,dt):a.g||0
  // Convective heating follows the square root of density times speed cubed.
  const flux=Math.sqrt(rho)*(a.v/entrySpeed)**3*(1+Math.max(0,-a.vh-28)*.05)
  a.heat=ease(a.heat||0,flux*7.4,1.5,dt)
  return a.v
}
// Heat beyond the hull's rating is carried by the shields first, then by the hull.
export function thermalLoad(a,s,dt){
  const over=Math.max(0,(a.heat||0)-1)
  if(!over)return false
  if(s.shield>0)s.shield=Math.max(0,s.shield-over*26*dt)
  else s.hp.hull=Math.max(12,s.hp.hull-over*7*dt)
  return true
}

// ---- Hyperdrive spool. Latched by one command and cancelled by another, so it works the
// same from a key, a pad, a tap or the lever. Returns true on the frame the jump is ready.
export const spoolTime=2.4
export function spool(nav,dt,able=true){
  if(nav.charging&&!able)nav.charging=false
  nav.spool=clamp(nav.spool+(nav.charging?dt/spoolTime:-dt/.7),0,1)
  if(nav.spool<1)return false
  nav.charging=false;return true
}
