// Works out where everything in the scene is. three does that for every object, hidden or not,
// and again for each picture it takes; but most of the ship is hidden most of the time, and
// nothing moves between two pictures of the same moment. So this looks only at what can be seen,
// and whoever takes a picture asks for it once, with `scene.updateMatrixWorld()`.
import {T} from './art.js'
const plain=T.Object3D.prototype.updateMatrixWorld
function place(o,moved){
 if(o.matrixAutoUpdate)o.updateMatrix()
 if(o.matrixWorldNeedsUpdate||moved){
   if(o.parent)o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix);else o.matrixWorld.copy(o.matrix)
   o.matrixWorldNeedsUpdate=false;moved=true
 }
 const {children}=o;for(let i=0;i<children.length;i++){
   const c=children[i];if(!c.visible)continue
   if(c.updateMatrixWorld===plain)place(c,moved);else c.updateMatrixWorld(moved)     // cameras and people have more to do
 }
}
export function placing(scene){scene.matrixWorldAutoUpdate=false;scene.updateMatrixWorld=function(moved){place(this,moved)}}
