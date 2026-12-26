// Concord is built from the same parts as the ship and finished in its own colours: white
// enamel, titanium and pale stone, however the captain has the ship painted. Each shared
// material gets one twin in the city's colour, made the first time it is needed.
import {ivory,ink,rim,trim,silver} from './art.js'
import {bulkhead,headliner,floorM,upholsteryM} from './materials.js'
import {pearl,ash} from './joinery.js'
const colours=new Map([[ivory,0xd3dbe2],[pearl,0xccd5dd],[ash,0xa9b4be],[bulkhead,0xdde3e9],[headliner,0xc3cdd6],[floorM,0xb9c3cc],[rim,0x74818e],[trim,0xb6c6d6],[silver,0xcfd6dd],[ink,0x1d2732],[upholsteryM,0x9fb2c6]])
const twins=new Map()
// `clone` leaves out the shader changes and defines, so they are carried over by hand.
export function twin(material,colour){
 const m=material.clone();m.color.set(colour);m.onBeforeCompile=material.onBeforeCompile;m.customProgramCacheKey=material.customProgramCacheKey;m.defines={...material.defines};return m
}
export function whitewash(root){
 root.traverse(o=>{
   const m=o.material;if(!o.isMesh||!(colours.has(m)||m.userData?.civic))return
   if(!twins.has(m))twins.set(m,twin(m,colours.get(m)??m.userData.civic));o.material=twins.get(m)
 })
}
