// The thrust lever as a machine: where it is seen, and what the hand feels on it. hardware.py turned the
// same lever through the same angles for its pictures, so the sizes here are the sizes there, in centimetres;
// the page multiplies them by the scale it draws the housing at. Pure arithmetic, so the tests can push it.
import {clamp} from './ship.js'
const {sin,asin,abs,sign,round,min,PI}=Math,degrees=PI/180
// The console leans toward the captain, the pivot lies below it, and the grip swings over it on an arc.
const tilt=28*degrees,face=10,arm=13.9,low=-30*degrees,high=26*degrees,over=37*degrees
const seen=a=>arm*sin(a+tilt)-face*sin(tilt)
// On the housing: its width, how far below its top edge full thrust lies, how far above its lower edge zero
// does, and from full thrust up to the ridge and to the place of the grip in the hyperdrive gate behind it.
export const housing={wide:5.8,top:4.1,foot:3.95,ridge:1.25,gate:2.1}
// The film strip: pictures in a row, how many, and the size of one with the grip's place in it.
export const film={row:5,frames:25,wide:6,high:7.5,grip:1.3}
// Where the lever stands is one number: 0 to 1 along the scale, 1 to 2 over the ridge and into the gate.
export const picture=at=>round(clamp(at<=1?at*20:16+at*4,0,24))
const angle=n=>n>20?high+(over-high)*(n-20)/4:asin((seen(low)+(seen(high)-seen(low))*n/20+face*sin(tilt))/arm)-tilt
// The light set into the grip is seen above its middle, more so the further the lever leans over.
export const lamp=n=>.85*sin(angle(n)+tilt)
// Between two notches the lever does not want to stay: it falls into the nearer one.
export function notched(v,notches=10){const q=v*notches,n=round(q),off=(q-n)*2;return (n+sign(off)*abs(off)**2.4/2)/notches}
// Beyond full thrust it comes up against the ridge and gives a little. Push harder and it goes over into the
// gate, if the gate is open; it comes back out sooner than it went in, so it never chatters on the edge.
const enter=1.7,leave=.95
export function push(cm,open,past){
 past=open&&cm>(past?leave:enter)
 return {past,at:past?1.65+.35*clamp((cm-leave)/(enter-leave),0,1):1+.09*clamp(cm/enter,0,1)**2}
}
// A heavy lever on a stiff spring: it passes a notch by a hair and settles. Let go in the hover, where only a
// light spring holds it, it swings back to the middle.
export function swing(l,aim,dt,loose=false){
 const stiff=loose?17:46,damp=loose?.4:.72
 for(let left=min(dt,.1);left>1e-6;left-=1/240){
   const h=min(left,1/240);l.v+=(stiff*stiff*(aim-l.at)-2*damp*stiff*l.v)*h;l.at+=l.v*h
   if(l.at<-.012||aim<=1.1&&l.at>1.1){l.at=clamp(l.at,-.012,1.1);l.v*=-.2}       // the ends of the slot
 }
 if(abs(l.v)<.004&&abs(aim-l.at)<.0008){l.at=aim;l.v=0}
 return l
}
