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

export function probes(renderer,scene,source){
 // A lamp mirrored in polish can outshine a half float. Blurring would spread that one undefined
 // texel over the whole map, and the next room is lit by this one, so it is caught on the way in.
 // One that is no number at all turns to nothing first, for on Apple's chips it passes any question.
 source.compileCubemapShader();const reader=source._cubemapMaterial,plain='gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );'
 if(reader.fragmentShader.includes(plain)){reader.fragmentShader=reader.fragmentShader.replace(plain,plain+'\nvec3 c=max(gl_FragColor.rgb,0.);gl_FragColor=vec4(c.r+c.g+c.b<4e3?min(c,vec3(40.)):vec3(1.),1.);');reader.needsUpdate=true}
 // Its shader is asked for now, for the kind of plate it will develop, and is there when the first picture is taken.
 const plate=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});renderer.setRenderTarget(plate);source._compileMaterial(reader);renderer.setRenderTarget(null)
 const film=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:false}),eye=new T.CubeCamera(.12,1200,film)
 // Rooms and the open air have a developed map each, and every new picture goes into the same map:
 // with another map in its place, all surfaces in the scene would have to be set up anew. So both
 // are still there when the captain looks out and in again. `left` counts the sides still to take.
 const room={sheet:null,at:new T.Vector3(),left:0,place:'',mood:''},open={sheet:null,at:new T.Vector3(),left:6,side:0,rest:0}
 let last=null
 function shoot(k,from,n,hidden){
   const seen=hidden().filter(o=>o.visible);seen.forEach(o=>o.visible=false)
   if(eye.coordinateSystem!==renderer.coordinateSystem){eye.coordinateSystem=renderer.coordinateSystem;eye.updateCoordinateSystem()}
   eye.position.copy(k.at);eye.updateMatrixWorld();scene.updateMatrixWorld()
   const fresh=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false
   for(let i=from;i<from+n;i++){renderer.setRenderTarget(film,i);renderer.render(scene,eye.children[i])}
   renderer.setRenderTarget(null);renderer.shadowMap.needsUpdate=fresh
   seen.forEach(o=>o.visible=true)
 }
 const develop=k=>{k.sheet=source.fromCubemap(film.texture,k.sheet);scene.environment=k.sheet.texture}
 return {
   // A room is photographed on entry, and again when its `mood` (alert, power, what stands in it)
   // changes. The first picture of its six sides is lit by the one before it, the second by the
   // first: one light bounce. It takes two sides a frame, so nobody waits; only the very first room
   // is done at once. True when a picture has just been finished.
   room({low,high,eye:[x,y,z]},place,mood,hidden){
     const k=room;let done=false;box.set(low);box.set(high,3);box[6]=x;box[7]=y;box[8]=z;box[9]=1;box[10]=.45
     if(last!==k){last=k;if(k.left)k.left=k.left>6?12:6}         // what was begun on the film has been overwritten
     if(k.place!==place||!k.left&&k.mood!==mood){k.place=place;k.mood=mood;k.left=12;k.at.set(x,y,z)}
     if(k.sheet)scene.environment=k.sheet.texture
     for(let n=k.sheet?1:6;n&&k.left;n--){shoot(k,(12-k.left)%6,2,hidden);k.left-=2;if(k.left%6===0){develop(k);done=true}}
     return done
   },
   // Outdoors the view is refreshed all the time, one side a frame, or one in `every`, and lit by the
   // last picture, as it is when the eye sees it. Until the first is complete the scene keeps the
   // light it has; coming straight from a room, the first is taken at once.
   sky(position,hidden,every=1){
     const k=open;let n=1;box[9]=0
     if(last!==k){if(k.left){k.left=6;if(last===room)n=6}last=k;k.side=0}
     if(!k.left)scene.environment=k.sheet.texture
     for(;n&&(k.left||++k.rest>=every);n--){
       if(!k.side)k.at.copy(position)
       shoot(k,k.side,1,hidden);k.rest=0;k.side=(k.side+1)%6;if(k.left)k.left--
       if(!k.side)develop(k)
     }
   },
   // Somewhere else: the last view of the open is of no use there.
   off(){box[9]=0;open.left=6;last=null}
 }
}
