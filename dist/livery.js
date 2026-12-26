// Paint schemes for the whole ship. A material registers the colour it takes in each scheme;
// choosing a scheme repaints every registered material at once, inside and out.
export const schemes=['Midnight','Pearl']
const coats=[]
let current=0
export function coat(material,midnight,pearl){
 coats.push([material,[midnight,pearl]]);material.color.set([midnight,pearl][current]);return material
}
export function wear(name){
 current=Math.max(0,schemes.indexOf(name))
 for(const [material,colours] of coats)material.color.set(colours[current])
 return schemes[current]
}
export const next=name=>schemes[(schemes.indexOf(name)+1)%schemes.length]
