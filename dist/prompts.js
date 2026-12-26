// What the button in front of you says, for each thing on the ship that can be used. An entry
// that returns nothing falls back to the name of the thing itself.
import {systems,limit,weldTime} from './ship.js'

const injector=s=>s.hp.drive<limit.drive
const prompts={
 bay:(s,p)=>p.openBay?'Seal hangar':'Open bay doors',
 survey:(s,p)=>p.report?'Scanning · '+Math.round(Math.min(100,(s.t-p.survey)*20))+'%':'',
 tactical:(s,p)=>p.landed||p.docked?'Damage control':s.running?'End drill':'Tactical drills',
 boost:s=>s.boost?'Balance shields':'Boost shields',
 arm:s=>s.auto?'Safe weapons':'Enable auto fire',
 hull:(s,p)=>{const w=p.near.wound;return s.weld?.w===w?'Welding · '+Math.round(100-100*s.weld.left/weldTime)+'%':w.sealed==='bulkhead'?s.parts?'Weld hull plate · 1 spare':'No spares':'Drop bulkhead shutter'},
 port:(s,p)=>p.docked?'Board '+s.port:p.landed?'Sealed':'Dock at '+s.port,
 reactor:s=>injector(s)?s.isolated.drive?'Fit injector · 1 spare':'Isolate drive':s.boost?'Balance power':'Boost shields',
 lights:(s,p)=>p.dim?'Day lighting':'Night lighting',
 shade:s=>s.shade?'Open shutters':'Close shutters',
 cool:s=>s.cooling?'Normal cooling':'Boost coolant',
 flush:s=>'Purge heat · '+s.flushes,
 reserve:s=>s.reserve?'Release reserve air':'Reserve empty',
 drink:(s,p)=>s.t-p.coffee<2.4?'Brewing…':'Brew coffee · '+s.coffee,
 oxygen:s=>s.farm?'Scrubbing · '+Math.ceil(s.farm)+' s':'Run scrubbers · '+s.filters
}
function fault(k,s){
 const local=s.estimate(k,true)
 if(s.repair===k)return 'Repairing · '+Math.round(s.hp[k])+'%'
 if(local.points<.01)return 'Inspect '+systems[k]
 if(s.isolated[k])return local.blocked||'Fit 1 spare → '+Math.round(local.to)+'%'
 return k==='hull'?s.leak?'Seal breach':'Isolate panel':k==='air'?'Bypass air pump':'Isolate '+systems[k]
}
export function prompt(s,p){
 if(p.stand||p.lift||p.menu||p.out||!p.walk)return ''
 if(p.route)return 'Stop walking'
 if(p.seat)return 'Stand up'
 if(!p.near)return ''
 const {action='',name}=p.near
 return (action.startsWith('fault-')?fault(action.slice(6),s):prompts[action]?.(s,p))||name||''
}
