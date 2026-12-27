// The shape and character of every enclosed space, in one table. Light probes, ceiling
// fixtures and anything else that needs to know where a room ends read it from here.
import {rooms as larger,ashore} from './floors.js'
export const HEIGHT=4.44
const wing=(left,fore)=>({x:left?[-15,-2.75]:[2.75,15],z:fore?[7,23]:[23,39]})
const hall=start=>({x:[-2.75,2.75],z:[start,39],lamp:.42,tone:0xf3f5f8})
const bay=(eye,more)=>({x:[-10,10],z:[12,29],eye,...more})
export const volumes={
 0:{x:[-9,9],z:[15,31],eye:[0,2.2,23.9],tone:0xe4edff,lamp:.62},
 1:hall(7),7:hall(31),8:hall(29),17:hall(29),18:hall(29),19:hall(29),
 2:{...wing(true,true),tone:0xffe3c6,lamp:.6,dims:true},3:{...wing(false,true),tone:0xffe8d0,lamp:.62},
 4:{...wing(true,false),tone:0xeaf5ff,lamp:.7},5:{...wing(false,false),tone:0xf1ffe9,lamp:.8},
 6:bay([0,2.4,25.4],{tone:0xd9ecff,lamp:.7}),14:bay([0,2.6,24.6],{lamp:.5}),15:bay([0,2.8,24.4]),16:bay([0,2.3,18.3],{lamp:.7}),
 9:{x:[-2.75,2.75],z:[39,44]},11:{x:[2.75,18],z:[33,37]},12:{x:[18,34],z:[26,44],eye:[24.4,2.4,35]},
 ...Object.fromEntries(larger.map(r=>[r.id,{x:r.x,z:r.z,h:r.h,tone:r.tone,lamp:r.lamp,eye:r.eye||[(r.x[0]+r.x[1])/2,r.h>6?3.4:2.3,(r.z[0]+r.z[1])/2+(r.h>6?1.7:0)]}]))
}
// Rooms aboard without a window, nor one at the end of the passage: nothing of the world outside can be seen there.
export const windowless=new Set([6,8,16,18,19,...larger.filter(r=>!ashore(r.deck)&&!r.view&&!(r.passage&&[20,24,29,47].includes(r.id))).map(r=>r.id)])
export function volume(id,level=0){
 const v=volumes[id];if(!v)return null
 const eye=v.eye||[(v.x[0]+v.x[1])/2,2.3,(v.z[0]+v.z[1])/2]
 return {id,dims:v.dims,low:[v.x[0],level,v.z[0]],high:[v.x[1],level+(v.h||HEIGHT),v.z[1]],eye:[eye[0],eye[1]+level,eye[2]],tone:v.tone??0xeef5ff,lamp:v.lamp??1}
}
// All rooms of a deck. The lift car stands at every one of them, and the lock at Concord counts while she is docked.
const first=[[0,7],[1,2,3,4,5],[6,8],[14,17],[15,18],[16,19]]
export const zones=(deck,docked)=>[...first[deck]||larger.filter(r=>r.deck===deck).map(r=>r.id),9,...docked?[11,12]:[]].map(id=>volume(id,deck*-6))
// Points along the two light coves that run fore and aft through the ceiling of each room.
export function lamps(id){
 const v=volumes[id];if(!v)return []
 // A tall hall is lit from lower than its roof, by fewer lamps that each reach further.
 const [a,b]=v.x,[c,d]=v.z,mid=(a+b)/2,narrow=b-a<8,reach=(b-a)*.25,tall=v.h>6,n=Math.max(1,Math.round((d-c)/(tall?7:4.4))),out=[]
 // Set below the ceiling and in from the walls, so a point stands in for a long soft strip.
 for(let i=0;i<n;i++)for(const side of narrow?[0]:[-1,1])out.push([mid+side*reach,tall?Math.min(6.4,v.h-1.2):3.5,c+(d-c)*(i+.5)/n,tall?1.9:1])
 return out
}

// Where each section of the hull can be seen from inside: a spot on an outer wall, the way it
// faces into the room, and the width of glazing to shutter there. Fore of the saucer's middle comes first.
const q=Math.PI/2
export const openings={
 bow:[{deck:3,room:14,x:-6,y:2.15,z:12,yaw:0,glazed:8},{deck:3,room:14,x:6,y:2.15,z:12,yaw:0,glazed:8}],
 port:[{deck:1,room:2,x:-15,y:2.1,z:17,yaw:q,glazed:12},{deck:1,room:4,x:-15,y:2.1,z:31,yaw:q,glazed:8}],
 starboard:[{deck:1,room:3,x:15,y:2.1,z:15,yaw:-q,glazed:8},{deck:1,room:5,x:15,y:2.1,z:31,yaw:-q,glazed:8}],
 bridge:[{deck:0,room:0,x:-9,y:2.35,z:28.38,yaw:q},{deck:0,room:0,x:9,y:2.35,z:28.38,yaw:-q}],
 engineering:[{deck:4,room:15,x:-10,y:2.2,z:25.9,yaw:q},{deck:4,room:15,x:10,y:2.2,z:25.9,yaw:-q}]
}
// The rooms people of each section live and work in, as [deck, room]. A blow to the section is
// felt in all of them, even where the outer wall holds.
export const housing={bow:[[3,14],[5,16],[3,17],[5,19]],port:[[1,2],[1,4],[1,1]],starboard:[[1,3],[1,5]],bridge:[[0,0],[0,7]],engineering:[[2,6],[4,15],[2,8],[4,18]]}
for(const r of larger)if(r.part)housing[r.part].push([r.deck,r.id])
export const sectionOf=(deck,room)=>Object.keys(housing).find(k=>housing[k].some(([d,r])=>d===deck&&r===room))
// The opening a wound shows up at. Struts and engines have nobody inside.
export function opening(w){
 const list=openings[w.section];if(!list)return null
 const [x,,z]=w.p;return list[+(w.section==='port'||w.section==='starboard'?z>-6:x>0)]
}
// The worst wound at each opening decides what is seen, heard and mended there.
export function torn(frame){
 const worst=new Map(),open=w=>w.deep&&!w.sealed
 for(const w of frame.wounds){
   const at=opening(w);if(!at||!w.deep&&w.sealed!=='plate'&&w.sealed!=='gone')continue
   const old=worst.get(at);if(!old||open(w)&&!open(old)||w.r>old.r&&open(w)===open(old))worst.set(at,w)
 }
 return worst
}
// Somewhere to stand and look at it.
export const facing=({x,z,yaw,deck},far=3.3)=>[x+Math.sin(yaw)*far,z+Math.cos(yaw)*far,yaw,deck]
