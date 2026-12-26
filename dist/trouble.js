// Where the damage is. One ranked list serves the button, the outside camera and the walk to it.
import {sections,spotOn} from './structure.js'
import {systems} from './ship.js'
import {opening} from './rooms.js'

const state=(w,outside)=>!w.deep?[w.along?'Scraped':'Scorched',1]:w.sealed==='field'?['Field holding',5]:w.sealed?['Sealed',2]:[outside>.4?'Torn open':'Open to space',7]
// Worst first: each hull section once, by its worst wound, then each system that needs repair.
export function trouble(s){
  const f=s.frame,found=new Map()
  const note=(section,label,rank,at)=>{const old=found.get(section);if(!old||old.rank<rank)found.set(section,{key:'hull-'+section,section,zone:sections[section].zone,name:sections[section].name,label,rank,p:at.p,n:at.n})}
  for(const w of f.wounds)if(w.sealed!=='gone'){const [label,rank]=state(w,f.outside);note(w.section,label,rank+Math.min(.9,w.r*.4),w)}
  for(const k in f.failing){const w=f.wounds.findLast(w=>w.section===k);note(k,'Failing',9,w||spotOn(k,.5,.5))}
  for(const k in systems)if(s.hp[k]<99.5)found.set('system-'+k,{key:'system-'+k,system:k,zone:k,name:systems[k],label:Math.ceil(s.hp[k])+'%',rank:1.5+3*(1-s.hp[k]/100)})
  return [...found.values()].sort((a,b)=>b.rank-a.rank)
}
// Outside there is only the hull to look at, when it is hurt; on foot, everything except
// the struts and engines, which have no cabin inside them.
export const reachable=(list,p)=>p.walk&&!p.out?list.filter(o=>o.system||opening(o)):!list.some(o=>o.p)?list:list.filter(o=>o.p)
// The next place to go after `last`, so repeated presses tour everything that is damaged.
export function following(list,last){
  const i=list.findIndex(o=>o.key===last);return list[(i+1)%list.length]||null
}
// The direction to stand off a point on the hull so that the damage faces the camera.
export function vantage([x,y,z],n){
  // Out along the plating, a little outboard and a little above or below: never from inside the ship.
  const out=[n[0]+x*.05,n[1]+(n[1]<-.3?-.25:.42),n[2]+(z+3)*.035],l=Math.hypot(...out)
  return out.map(v=>v/l)
}
// When to look by itself: a fresh hole or a failing section, not more often than `gap` seconds.
export function alarm(frame,since){return frame.events.findLast(e=>e.id>since&&(e.kind==='failing'||e.kind==='breach'||e.kind==='torn'))||null}
