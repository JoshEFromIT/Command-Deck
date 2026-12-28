// The ship's camera: renders the scene in linear HDR, then adds bloom, a faint
// anamorphic streak and a vignette before tone mapping. On hardware that is too slow for
// that, `enabled` is off and only the tone mapping is left. The scene is drawn into the same
// kind of target either way, so every material needs one shader, whatever the settings are.
// Two scales share its depth: a room in metres, and a world outside in units of six. See `split`.
import {T} from './art.js'
import {airPasses} from './air.js'

const vertexShader=`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const LEVELS=6
// Ambient occlusion from the depth buffer, in view space at half resolution. This is what
// seats furniture on the deck and separates one hull panel from the next.
const occlusion=`varying vec2 st;uniform sampler2D source;uniform vec2 texel,project,range;uniform float radius,split;
  float viewZ(vec2 at){float d=texture2D(source,at).x;if(d<split)d/=split;return range.x*range.y/((range.y-range.x)*d-range.y);}
  vec3 place(vec2 at){
    // Depth is sampled per texel, so the position has to use that texel's own centre.
    at=(floor(at/texel)+.5)*texel;float z=viewZ(at);return vec3((at*2.-1.)/project*-z,z);}
  void main(){
    // A half-size pixel centre falls between four texels; step off the boundary so that
    // neighbouring taps never collapse onto the same one.
    vec2 at=st+texel*.25;vec3 p=place(at);
    if(-p.z>range.y*.2){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
    // The nearer neighbour on each axis avoids bending normals across an edge.
    vec3 l=p-place(at-vec2(texel.x,0.)),r=place(at+vec2(texel.x,0.))-p;
    vec3 b=p-place(at-vec2(0.,texel.y)),t=place(at+vec2(0.,texel.y))-p;
    vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
    float reach=min(.09,radius*project.y*.5/-p.z);
    // Sixteen rotations in a 4x4 tile, which the 4x4 blur then averages out exactly.
    vec2 cell=mod(floor(gl_FragCoord.xy),4.);float turn=6.2831/16.*(mod(cell.x*4.+cell.y*7.+floor(cell.y*.5)*2.,16.)+.5);
    float sum=0.;
    for(int i=0;i<14;i++){
      float k=(float(i)+.5)/14.,a=turn+float(i)*2.39996;
      vec3 v=place(at+vec2(cos(a)*project.x/project.y,sin(a))*reach*sqrt(k)*k)-p;
      float d=dot(v,v);
      sum+=max(0.,dot(v,n)+p.z*.0012)/(d+radius*radius*.004)*pow(max(0.,1.-d/(radius*radius)),2.);
    }
    // Close to the eye the kernel covers less of the radius, so its answer is trusted less.
    gl_FragColor=vec4(max(.18,1.-sum*radius*.15*smoothstep(.2,1.6,-p.z)),-p.z,0.,1.);
  }`
const soften=`varying vec2 st;uniform sampler2D source;uniform vec2 texel;
  void main(){
    float z=texture2D(source,st).g,sum=0.,total=0.;
    for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){
      vec2 s=texture2D(source,st+vec2(float(x),float(y))*texel).rg;
      float w=max(.0001,1.-abs(s.g-z)/(z*.02+.02));sum+=s.r*w;total+=w;
    }
    gl_FragColor=vec4(vec3(sum/total),1.);
  }`
const downsample=`varying vec2 st;uniform sampler2D source;uniform vec2 texel;uniform float first;
  // One undefined pixel would otherwise spread over the whole chain. Asking whether it is one leads
  // nowhere, because Apple's chips say yes to anything about it; the larger of it and nothing is nothing.
  vec3 at(float x,float y){return min(max(texture2D(source,st+texel*vec2(x,y)).rgb,0.),48.);}
  // Weighting by luminance on the first pass stops single bright pixels from flickering.
  vec4 weigh(vec3 c,float w){float k=w/mix(1.,1.+dot(c,vec3(.2126,.7152,.0722)),first);return vec4(c*k,k);}
  void main(){
    vec3 a=at(-1.,-1.),b=at(1.,-1.),c=at(-1.,1.),d=at(1.,1.);
    vec3 l=at(-2.,0.),r=at(2.,0.),u=at(0.,2.),v=at(0.,-2.),m=at(0.,0.);
    vec3 p=at(-2.,-2.),q=at(2.,-2.),s=at(-2.,2.),t=at(2.,2.);
    vec4 sum=weigh((a+b+c+d)*.25,.5)+weigh((p+l+v+m)*.25,.125)+weigh((q+r+v+m)*.25,.125)
      +weigh((s+l+u+m)*.25,.125)+weigh((t+r+u+m)*.25,.125);
    vec3 o=sum.rgb/sum.a;
    if(first>.5){
      float e=max(o.r,max(o.g,o.b)),knee=clamp(e-.72,0.,.56);
      knee=knee*knee/1.12;
      o*=max(knee,e-1.)/max(e,.0001);
    }
    gl_FragColor=vec4(o,1.);
  }`
const upsample=`varying vec2 st;uniform sampler2D source;uniform vec2 texel;uniform float gain;
  vec3 at(float x,float y){return texture2D(source,st+texel*vec2(x,y)).rgb;}
  void main(){
    vec3 o=at(0.,0.)*4.+(at(-1.,0.)+at(1.,0.)+at(0.,1.)+at(0.,-1.))*2.+at(-1.,-1.)+at(1.,-1.)+at(-1.,1.)+at(1.,1.);
    gl_FragColor=vec4(o/16.*gain,1.);
  }`
const streakPass=`varying vec2 st;uniform sampler2D source;uniform vec2 texel;
  void main(){
    vec3 o=vec3(0.);float w=0.;
    for(int i=-14;i<=14;i++){
      float k=exp(-abs(float(i))*.2);
      o+=max(texture2D(source,st+vec2(texel.x*float(i)*2.6,0.)).rgb-.35,0.)*k;w+=k;
    }
    gl_FragColor=vec4(o/w,1.);
  }`
// three's own chunks do the tone mapping and encoding, so both render paths share one curve.
const develop=`varying vec2 st;uniform sampler2D source,bloom,streak,shade,meter;uniform float strength,strain,seed,aspect,full,used;
  float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))+seed));}
  void main(){
    vec2 c=st-.5;float r=dot(c*vec2(min(aspect,1.8)/1.4,1.),c*vec2(min(aspect,1.8)/1.4,1.));
    vec3 o=max(texture2D(source,st).rgb,0.);
    if(strain>.001){
      o.r=texture2D(source,st-c*r*strain*.05).r;
      o.b=texture2D(source,st+c*r*strain*.05).b;
    }
    if(full>.5){
      // Lamps and screens emit light, so occlusion fades out with brightness.
      o*=mix(texture2D(shade,st).r,1.,smoothstep(.55,1.3,max(o.r,max(o.g,o.b))));
      o+=texture2D(bloom,st).rgb*strength;
      o+=texture2D(streak,st).rgb*vec3(.42,.78,1.)*strength*.55;
    }
    o*=1.-smoothstep(.16,1.05,r)*.42;
    // The eye opens in a dim room and narrows in a bright one, though not all the way.
    if(used>.001)o*=mix(1.,clamp(pow(.34/max(texture2D(meter,vec2(.5)).x,.01),.42),.66,1.75),used);
    gl_FragColor=vec4(o,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)/170.;
  }`

export function lens(renderer){
  const supported=renderer.capabilities.isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'))
  const view=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene()
  const screen=new T.Mesh(new T.PlaneGeometry(2,2));screen.frustumCulled=false;stage.add(screen)
  const pass=(fragmentShader,uniforms,options)=>new T.ShaderMaterial({vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:Object.fromEntries(Object.entries({source:null,...uniforms}).map(([k,value])=>[k,{value}])),...options})
  const down=pass(downsample,{texel:new T.Vector2(),first:0})
  const up=pass(upsample,{texel:new T.Vector2(),gain:1},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true})
  const smear=pass(streakPass,{texel:new T.Vector2()})
  const crease=pass(occlusion,{texel:new T.Vector2(),project:new T.Vector2(),range:new T.Vector2(),radius:.6,split:1}),settle=pass(soften,{texel:new T.Vector2()})
  const print=pass(develop,{bloom:null,streak:null,shade:null,meter:null,used:0,strength:.5,strain:0,seed:0,aspect:1,full:1},{toneMapped:true})
  const air=airPasses(pass),cold=[down,up,smear,crease,settle,print],high=[air.march,air.settle,air.cast],size=new T.Vector2(),target=(w,h,options)=>new T.WebGLRenderTarget(w,h,{type:supported?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false,...options})
  const plate=(w,h,full)=>target(w,h,{samples:4,depthBuffer:true,...full&&{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)}})
  let film,chain=[],streak,shade=[],lit,mist=[],grain=0,trial=null
  // While the eye is indoors, whatever belongs to the room is drawn into the front half of the
  // depth buffer. So a tower that scrapes past the hull can be seen through the window and
  // nowhere else, however close it comes. The room gives up one bit of depth for that.
  const gl=renderer.getContext(),plain=renderer.renderBufferDirect,rooms=new WeakMap()
  let split=1,front=false,eye=null,dark=false
  const belongs=o=>{let k=rooms.get(o);if(k===undefined){let q=o;while(q&&!q.userData.indoors)q=q.parent;rooms.set(o,k=!!q)}return k}
  const range=on=>{if(on!==front){front=on;gl.depthRange(0,on?split:1)}}
  renderer.renderBufferDirect=(camera,scene,geometry,material,object,group)=>{if(dark&&scene)return;range(split<1&&camera===eye&&belongs(object));plain(camera,scene,geometry,material,object,group)}
  function allocate(w,h,full){
    release();film=plate(w,h,full);if(!full)return
    shade=[0,1].map(()=>target(w>>1,h>>1))
    for(let i=0;i<LEVELS;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);chain.push(target(w,h))}
    streak=target(chain[2].width,chain[2].height)
  }
  // The air needs a second full frame, and two small ones for the clouds.
  function vent(){lit?.dispose();mist.forEach(t=>t.dispose());lit=null;mist=[]}
  function release(){vent();film?.depthTexture?.dispose();film?.dispose();shade.forEach(t=>t.dispose());shade=[];streak?.dispose();chain.forEach(t=>t.dispose());film=streak=null;chain=[]}
  function draw(material,source,output){
    screen.material=material;material.uniforms.source.value=source.isTexture?source:source.texture
    const {width,height}=source.isTexture?source.image:source;material.uniforms.texel?.value.set(1/width,1/height)
    renderer.setRenderTarget(output);renderer.render(stage,view)
  }
  // Clouds and haze go over the solid scene; whatever glows or is glass nearby goes over them.
  function weather(scene,camera,state){
    const {near=[],scale=3}=state
    if(!lit||grain!==scale){vent();grain=scale;lit=target(film.width,film.height,{depthBuffer:true});mist=[0,1].map(()=>target(Math.ceil(film.width/scale),Math.ceil(film.height/scale)))}
    air.set(camera,{...state,split})
    draw(air.march,film.depthTexture,mist[0])
    air.settle.uniforms.depth.value=film.depthTexture;draw(air.settle,mist[0],mist[1])
    air.cast.uniforms.depth.value=film.depthTexture;air.cast.uniforms.clouds.value=mist[1].texture;air.cast.uniforms.cell.value.set(1/mist[1].width,1/mist[1].height)
    draw(air.cast,film,lit)
    if(!near.length)return
    const back=scene.background,seen=camera.layers.mask;scene.background=null;camera.layers.mask=2
    // The lamps shine on both. With another number of lamps every surface would be set up anew.
    for(const o of scene.children)if(o.isLight)o.layers.mask=3
    for(const o of near)o.layers.mask=2
    renderer.render(scene,camera);range(false)
    for(const o of near)o.layers.mask=1
    camera.layers.mask=seen;scene.background=back
  }
  return {supported,enabled:supported,release,get depth(){return film?.depthTexture||null},prepare:air.pump,tap:air.tap,
    // Two tiny plates, of the kinds the scene is drawn into. What is drawn here is seen by nobody, but
    // it leaves the shader, the pictures and the shape on the graphics chip, ready for the real thing.
    // `shade` draws nothing but the shadows.
    rehearse(draw,once=false,shade=false){
      trial??=[plate(8,8,supported),target(8,8,{depthBuffer:true})]
      const shadows=renderer.shadowMap.needsUpdate,was=split;renderer.shadowMap.needsUpdate=dark=shade;split=1;range(false)
      for(const t of once?[trial[0]]:trial){renderer.setRenderTarget(t);draw()}
      renderer.setRenderTarget(null);renderer.shadowMap.needsUpdate=shadows;split=was;dark=false
    },
    // The same for the passes above: all shaders are asked for, and each is used as soon as it is
    // there. Those of the atmosphere have time and come last, and only if `all` are wanted. Says
    // whether there are more to come.
    warm(all=true){
      const set=all&&!cold.length?high:cold;if(!set.length)return false
      if(!set.asked){set.asked=true;this.rehearse(()=>{for(const m of set){screen.material=m;renderer.compile(stage,view)}},true)}
      const i=set.findIndex(m=>renderer.properties.get(m).currentProgram.isReady())
      if(i>=0){const [m]=set.splice(i,1);this.rehearse(()=>{screen.material=m;renderer.render(stage,view)},true)}
      return cold.length>0||all&&high.length>0
    },
    // `indoors` says that the eye is in a room, and the rest of the scene outside it. `meter` holds how
    // bright it is there, and `used` how much the eye goes by it.
    render(scene,camera,{strength=.5,strain=0,time=0,contact=.6,indoors=false,meter=null,used=0,weather:state=null}={}){
      split=indoors?.5:1;eye=camera;scene.updateMatrixWorld()
      const full=this.enabled;renderer.getDrawingBufferSize(size)
      if(film?.width!==size.x||film?.height!==size.y||!film.depthTexture===full)allocate(size.x,size.y,full)
      const show=frame=>{
        print.uniforms.full.value=+full;print.uniforms.meter.value=meter;print.uniforms.used.value=used;print.uniforms.strength.value=strength;print.uniforms.strain.value=strain
        print.uniforms.seed.value=time%1;print.uniforms.aspect.value=size.x/size.y;draw(print,frame,null)
      }
      if(!full){
        renderer.setRenderTarget(film);renderer.render(scene,camera);range(false)
        const auto=renderer.autoClear;renderer.autoClear=false;show(film);renderer.autoClear=auto;return
      }
      // What lies in front of the air is held back until the air has been drawn.
      for(const o of state?.near||[])o.layers.mask=2
      renderer.setRenderTarget(film);renderer.render(scene,camera)
      for(const o of state?.near||[])o.layers.mask=1
      const auto=renderer.autoClear,shadows=renderer.shadowMap.needsUpdate
      renderer.autoClear=false;renderer.shadowMap.needsUpdate=false
      const m=camera.projectionMatrix.elements
      crease.uniforms.project.value.set(m[0],m[5]);crease.uniforms.range.value.set(camera.near,camera.far);crease.uniforms.radius.value=contact;crease.uniforms.split.value=split;range(false)
      draw(crease,film.depthTexture,shade[0]);draw(settle,shade[0],shade[1])
      if(state)weather(scene,camera,state);else if(lit)vent()
      const frame=state?lit:film
      chain.forEach((t,i)=>{down.uniforms.first.value=+(i===0);draw(down,i?chain[i-1]:frame,t)})
      draw(smear,chain[2],streak)
      for(let i=LEVELS-1;i>0;i--){up.uniforms.gain.value=i===LEVELS-1?.9:1;draw(up,chain[i],chain[i-1])}
      Object.assign(print.uniforms.bloom,{value:chain[0].texture});print.uniforms.streak.value=streak.texture;print.uniforms.shade.value=shade[1].texture
      show(frame)
      renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shadows
    }}
}
