// Visible destruction. A ship is one set of merged meshes; to break it, the same meshes are
// drawn again with a shader that keeps only the fragments of one piece, and each copy drifts off
// on its own. Geometry and shader programs are shared, so a break costs draw calls, not memory.
import {T,V,group} from './art.js'

// A copy of a material that keeps only piece `k`. `slot` names the uniform that selects it.
export function piece(material,k,slot='only'){
 const m=material.clone()
 // clone() resets a standard material's defines to its own, which drops any that were added.
 m.defines={...material.defines};m.userData={...material.userData}
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey
 m.onBeforeCompile=(shader,renderer)=>{compile.call(material,shader,renderer);shader.uniforms[slot]={value:k}}
 m.customProgramCacheKey=()=>key.call(material)
 return m
}
export function copyMesh(o,material){
 const q=o.isInstancedMesh?new T.InstancedMesh(o.geometry,material,o.count):new T.Mesh(o.geometry,material)
 if(o.isInstancedMesh){q.instanceMatrix=o.instanceMatrix;q.instanceColor=o.instanceColor}
 q.position.copy(o.position);q.quaternion.copy(o.quaternion);q.scale.copy(o.scale)
 q.castShadow=o.castShadow;q.receiveShadow=o.receiveShadow;q.frustumCulled=false;return q
}
const grit=`float gritC(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float shredC(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gritC(i),gritC(i+vec3(1,0,0)),f.x),mix(gritC(i+vec3(0,1,0)),gritC(i+vec3(1,1,0)),f.x),f.y),mix(mix(gritC(i+vec3(0,0,1)),gritC(i+vec3(1,0,1)),f.x),mix(gritC(i+vec3(0,1,1)),gritC(i+1.),f.x),f.y),f.z);}`
// Prepares a model to break into quarters: fore and aft, port and starboard, along ragged lines.
// `cut` is the station of the break. Returns a function of time since the break, or null for whole.
export function brittle(root,cut=0,spread=1){
 const heat={value:0}
 const crack=material=>{
   if(material.userData.brittle)return
   material.userData.brittle=true
   const before=material.onBeforeCompile,key=material.customProgramCacheKey
   const shard={value:0}
   material.customProgramCacheKey=()=>'brittle'+cut+(key?.call(material)??'')
   material.onBeforeCompile=(shader,renderer)=>{
     before.call(material,shader,renderer);Object.assign(shader.uniforms,{shard,crackHeat:heat})
     shader.vertexShader='varying vec3 vCrack;\n'+shader.vertexShader.replace(/void main\(\)\s*\{/,m=>m+'vCrack=position;\n#ifdef USE_INSTANCING\nvCrack=(instanceMatrix*vec4(position,1.)).xyz;\n#endif\n')
     shader.fragmentShader='varying vec3 vCrack;uniform int shard;uniform float crackHeat;\n'+grit+'\n'+shader.fragmentShader.replace(/void main\(\)\s*\{/,m=>m+`
      float rend=0.;
      if(shard>0){
        float rag=(shredC(vCrack*.9)*.65+shredC(vCrack*3.1)*.35-.5)*2.4;
        float dz=vCrack.z-(${cut.toFixed(2)})+rag,dx=vCrack.x+rag*.7;int own=1+(dz>0.?2:0)+(dx>0.?1:0);
        if(own!=shard)discard;
        rend=smoothstep(.34,0.,min(abs(dz),abs(dx)));
      }`).replace('#include <color_fragment>','#include <color_fragment>\nif(shard>0)diffuseColor.rgb*=.3;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(shard>0)totalEmissiveRadiance+=vec3(3.2,.7,.1)*rend*crackHeat;')
   }
   material.userData.shard=true
 }
 const meshes=[];root.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial){crack(o.material);meshes.push(o)}})
 let shards=null
 const build=()=>[1,2,3,4].map(k=>{
   const g=group(root),x=k%2?-1:1,z=k>2?1:-1
   for(const o of meshes)g.add(copyMesh(o,piece(o.material,k,'shard')))
   return {g,dir:V(x*(.7+.2*(k%3)),.25*(k%3-1),z*.9),spin:V(.11*z,.07*x,.16*x*z)}
 })
 return since=>{
   const broken=since!==null
   if(broken&&!shards)shards=build()
   for(const o of root.children)if(!shards?.some(q=>q.g===o)){if(broken)o.userData.stood??=o.visible;o.visible=broken?false:o.userData.stood??o.visible;if(!broken)delete o.userData.stood}
   if(!shards)return
   heat.value=broken?Math.exp(-since*.22):0
   for(const {g,dir,spin} of shards){g.visible=broken;if(broken){const t=since*spread;g.position.copy(dir).multiplyScalar(.4+t*1.5);g.rotation.set(spin.x*since,spin.y*since,spin.z*since)}}
 }
}
