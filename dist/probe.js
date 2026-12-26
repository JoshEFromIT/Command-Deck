// Light probes: the ship lights and reflects itself. A small cube camera photographs the
// room (or, in an atmosphere, the ground and sky), and that picture becomes the environment
// map. Indoors the lookup is projected onto the walls of the room, so the ceiling strips
// appear in the deck where they should and colour spills from carpet to bulkhead.
import {T} from './art.js'

// Four vectors shared by every standard material: low corner, high corner, centre, (on, spill, 0).
// three clones uniform values it recognises per material; a typed array passes by reference.
const box=new Float32Array(12)
T.ShaderLib.physical.uniforms.probe={value:box}
T.ShaderChunk.envmap_physical_pars_fragment=T.ShaderChunk.envmap_physical_pars_fragment
 .replace('vec3 getIBLIrradiance(',`uniform vec3 probe[4];
 vec3 parallax(vec3 d,float amount){
   if(probe[3].x<.5)return d;
   vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);
   if(any(lessThan(at,probe[0]-.6))||any(greaterThan(at,probe[1]+.6)))return d;
   at=clamp(at,probe[0]+.02,probe[1]-.02);
   vec3 far=max((probe[1]-at)/d,(probe[0]-at)/d);
   return normalize(mix(d,normalize(at+d*min(far.x,min(far.y,far.z))-probe[2]),amount));}
 vec3 getIBLIrradiance(`)
 .replace('envMap, worldNormal, 1.0','envMap, parallax(worldNormal,probe[3].y), 1.0')
 .replace('envMap, reflectVec, roughness','envMap, parallax(reflectVec,1.), roughness')

export function probes(renderer,scene){
 const source=new T.PMREMGenerator(renderer)
 // A lamp mirrored in polish can outshine a half float. Blurring would spread that one undefined
 // texel over the whole map, and the next room is lit by this one, so it is caught on the way in.
 source.compileCubemapShader();const reader=source._cubemapMaterial,plain='gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );'
 if(reader.fragmentShader.includes(plain)){reader.fragmentShader=reader.fragmentShader.replace(plain,plain+'\nvec3 c=gl_FragColor.rgb;gl_FragColor=vec4(c.r+c.g+c.b<4e3&&c.r+c.g+c.b>=0.?min(c,vec3(40.)):vec3(1.),1.);');reader.needsUpdate=true}
 const film=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:false}),eye=new T.CubeCamera(.12,1200,film)
 // Two developed maps: the one on show, and the next one.
 const maps=[null,null];let turn=0,key='',face=0
 function shoot(from,to,hidden){
   const seen=hidden.filter(o=>o.visible);seen.forEach(o=>o.visible=false)
   if(eye.coordinateSystem!==renderer.coordinateSystem){eye.coordinateSystem=renderer.coordinateSystem;eye.updateCoordinateSystem()}
   eye.updateMatrixWorld()
   const fresh=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false
   for(let i=from;i<to;i++){renderer.setRenderTarget(film,i);renderer.render(scene,eye.children[i])}
   renderer.setRenderTarget(null);renderer.shadowMap.needsUpdate=fresh
   seen.forEach(o=>o.visible=true)
 }
 function develop(){turn^=1;maps[turn]=source.fromCubemap(film.texture,maps[turn]);return maps[turn].texture}
 return {
   map:null,
   // A room is photographed once on entry, and again when its `mood` (id, alert, power) changes.
   room({low,high,eye:at},mood,hidden){
     const [x,y,z]=at,next=mood
     box.set([...low,...high,x,y,z,1,.45,0])
     if(key===next)return this.map
     key=next;eye.position.set(x,y,z)
     // The first picture is lit by the studio rig, the second by the first: one light bounce.
     for(let i=0;i<2;i++){scene.environment=this.map||scene.environment;shoot(0,6,hidden);this.map=develop()}
     return this.map
   },
   // Outdoors the view is refreshed continuously, one face per frame.
   sky(position,hidden){
     box[9]=0
     if(key!=='sky'){key='sky';face=0;eye.position.copy(position);shoot(0,6,hidden);return this.map=develop()}
     if(face===0)eye.position.copy(position)
     shoot(face,face+1,hidden);face=(face+1)%6
     return face?this.map:this.map=develop()
   },
   off(){box[9]=0;key=''}
 }
}
