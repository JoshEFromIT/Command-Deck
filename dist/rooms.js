// The shape and character of every enclosed space, in one table. Light probes, ceiling
// fixtures and anything else that needs to know where a room ends read it from here.
export const HEIGHT=4.44
const wing=(left,fore)=>({x:left?[-15,-2.75]:[2.75,15],z:fore?[7,23]:[23,39]})
const hall=start=>({x:[-2.75,2.75],z:[start,39],lamp:.42})
const bay=(eye,more)=>({x:[-10,10],z:[12,29],eye,...more})
export const volumes={
 0:{x:[-9,9],z:[15,31],eye:[0,2.2,23.9],tone:0xe4edff,lamp:.62},
 1:hall(7),7:hall(31),8:hall(29),17:hall(29),18:hall(29),19:hall(29),
 2:{...wing(true,true),tone:0xffe3c6,lamp:.6},3:{...wing(false,true),tone:0xffe8d0,lamp:.62},
 4:{...wing(true,false),tone:0xeaf5ff,lamp:.7},5:{...wing(false,false),tone:0xf1ffe9,lamp:.8},
 6:bay([0,2.4,25.4],{tone:0xd9ecff,lamp:.7}),14:bay([0,2.6,24.6],{lamp:.5}),15:bay([0,2.8,24.4]),16:bay([0,2.3,20.5],{lamp:.7}),
 9:{x:[-2.75,2.75],z:[39,44]},11:{x:[2.75,18],z:[33,37]},12:{x:[18,34],z:[26,44],eye:[24.4,2.4,35]}
}
export function volume(id,level=0){
 const v=volumes[id];if(!v)return null
 const eye=v.eye||[(v.x[0]+v.x[1])/2,2.3,(v.z[0]+v.z[1])/2]
 return {low:[v.x[0],level,v.z[0]],high:[v.x[1],level+HEIGHT,v.z[1]],eye:[eye[0],eye[1]+level,eye[2]],tone:v.tone??0xeef5ff,lamp:v.lamp??1}
}
// Points along the two light coves that run fore and aft through the ceiling of each room.
export function lamps(id){
 const v=volumes[id];if(!v)return []
 const [a,b]=v.x,[c,d]=v.z,mid=(a+b)/2,narrow=b-a<8,reach=(b-a)*.25,n=Math.max(1,Math.round((d-c)/4.4)),out=[]
 // Set below the ceiling and in from the walls, so a point stands in for a long soft strip.
 for(let i=0;i<n;i++)for(const side of narrow?[0]:[-1,1])out.push([mid+side*reach,3.5,c+(d-c)*(i+.5)/n])
 return out
}
