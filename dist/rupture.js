// Holes torn through the inside of the ship. A hole is a circle with a ragged edge on a wall:
// the wall's own materials stop drawing inside it, and the pieces built here fill the gap
// between the inner bulkhead and the outer plating with what is really in there.
import {T,V,PI,tau,group,mesh,box,finish,surfaced,tile,rng,bake} from './art.js'

export const LIMIT=4
// The torn outline, as a multiple of the radius. The shader below evaluates the same curve.
export const edge=(a,s)=>1+.11*Math.sin(3*a+s)+.08*Math.sin(7*a+s*2.3)+.05*Math.sin(13*a+s*4.1)+(.03+.03*Math.sin(5*a+s*3))*Math.sin(23*a+s*7+2*Math.sin(4*a))+.014*Math.sin(41*a+s)

// Three vectors per hole: centre and radius; wall normal (x, z) and how far the cut reaches
// into the room and behind it; seed, heat, soot and a spare.
const cuts={value:Array.from({length:LIMIT*3},()=>new T.Vector4())}
const pars=`
varying vec3 vRent;uniform vec4 rents[${LIMIT*3}];
float rentHash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rentNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rentHash(i),rentHash(i+vec2(1.,0.)),f.x),mix(rentHash(i+vec2(0.,1.)),rentHash(i+1.),f.x),f.y);}
float rentEdge(float a,float s){return 1.+.11*sin(3.*a+s)+.08*sin(7.*a+s*2.3)+.05*sin(13.*a+s*4.1)+(.03+.03*sin(5.*a+s*3.))*sin(23.*a+s*7.+2.*sin(4.*a))+.014*sin(41.*a+s);}
float rentSoot=0.,rentGlow=0.;
void rent(){
  for(int i=0;i<${LIMIT};i++){
    vec4 c=rents[i*3],n=rents[i*3+1],k=rents[i*3+2];if(c.w<=0.)continue;
    vec3 d=vRent-c.xyz;float off=d.x*n.x+d.z*n.y;vec2 q=vec2(d.x*n.y-d.z*n.x,d.y);
    float r=length(q),lip=c.w*rentEdge(atan(q.y,q.x),k.x);
    if(off<n.z&&off>-n.w&&r<lip)discard;
    // Soot follows the blast across walls, deck and overhead alike.
    float far=length(vec3(q,off*.8))/c.w,ragged=rentNoise(q*5.+k.x)*.55+rentNoise(q*17.)*.28+rentNoise(vRent.xz*6.)*.3;
    rentSoot=max(rentSoot,k.z*smoothstep(2.9,.85,far-ragged*.9+.45));
    rentGlow=max(rentGlow,k.y*exp(-max(r-lip,0.)*(16.+12.*ragged))*step(off,n.z)*step(-n.w,off));
  }
}`
const variants=new Map(),cuttable=new Set()
// A copy of a wall material that can have holes in it. Only the meshes a hole touches wear
// one, because a shader that discards costs every pixel it covers its early depth test.
export function rentable(material){
  if(cuttable.has(material)||!(material.isMeshStandardMaterial||material.isMeshBasicMaterial))return material
  if(variants.has(material))return variants.get(material)
  const m=material.clone()
  if(material.defines)m.defines={...material.defines}
  // Shared, not copied: alert, power and livery keep repainting both.
  m.color=material.color;if(material.emissive)m.emissive=material.emissive
  m.userData=material.userData
  m.customProgramCacheKey=()=>'rent'+material.customProgramCacheKey()
  m.onBeforeCompile=(shader,renderer)=>{
    material.onBeforeCompile(shader,renderer)
    shader.uniforms.rents=cuts
    shader.vertexShader='varying vec3 vRent;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRent=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=(pars+'\n'+shader.fragmentShader)
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nrent();')
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.011,.01)+diffuseColor.rgb*.05,rentSoot*.96);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance=totalEmissiveRadiance*(1.-rentSoot*.9)+vec3(5.,1.05,.12)*rentGlow*rentGlow;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,rentSoot);')
  }
  variants.set(material,m);cuttable.add(m);return m
}
// Cut the walls: `holes` is what should be open on the deck in view.
export function cut(holes){
  for(let i=0;i<LIMIT;i++){
    const h=holes[i],[a,b,c]=cuts.value.slice(i*3)
    if(!h){a.w=0;continue}
    a.set(h.x,h.y,h.z,h.r);b.set(Math.sin(h.yaw),Math.cos(h.yaw),h.front,h.back);c.set(h.seed,h.heat,h.soot,0)
  }
}
// Two holes can share a wall, so each mesh remembers how many of them still need the copy.
const slab=new T.Box3(),bounds=new T.Box3(),users=new Map()
export function wear(level,h){
  const reach=h.r*3.2,worn=[];slab.setFromCenterAndSize(V(h.x,h.y,h.z),V(reach*2,reach*2,reach*2))
  level.updateWorldMatrix(true,true)
  level.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.whole||Array.isArray(o.material))return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    if(!bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(slab))return
    if(!users.has(o)){const was=o.material,now=rentable(was);if(now===was)return;users.set(o,{was,n:0});o.material=now}
    users.get(o).n++;worn.push(o)
  })
  return ()=>worn.forEach(o=>{const use=users.get(o);if(--use.n===0){o.material=use.was;users.delete(o)}})
}

// ---- What is inside a wall.
const both={side:T.DoubleSide}
const torn=surfaced('brushed',{color:0x6f7780,relief:1.2,...both}),charred=surfaced('brushed',{color:0x24211f,relief:1.4,...both})
const outer=surfaced('brushed',{color:0x3f4750,relief:1,...both}),frameM=surfaced('brushed',{color:0x58616a,...both})
const lagging=surfaced('wool',{color:0xa8905a,relief:1.6,...both}),foil=finish(0xc9ccd0,.9,.38,{...both,roughnessMap:tile('satin-arm')})
const rubber=finish(0x111417,.1,.7),copper=finish(0xb06a3c,.95,.42),scorched=finish(0x17120f,.35,.8,both)
torn.metalness=charred.metalness=outer.metalness=frameM.metalness=.9;lagging.metalness=0
const hazard=finish(0xd9a02a,.3,.5),steel=surfaced('brushed',{color:0x8b949d,relief:.8}),weld=finish(0x8a7f78,.9,.55)

function skin(rows,columns,at,material,uv=2){
  const p=[],t=[],index=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){const v=at(i/columns,j/rows);p.push(...v);t.push(i/columns*uv*3,j/rows*uv)}
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+columns+1;index.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(index);g.computeVertexNormals()
  return new T.Mesh(g,material)
}
// Tongues of plate folded back round the edge. `lean` is the way the blast went: 1 into the room.
function petals(g,rand,{r,z,seed,count,lean,material,length}){
  for(let i=0;i<count;i++){
    const a=(i+rand()*.7)/count*tau,half=tau/count*(.32+rand()*.34),L=r*length*(.35+rand()*1),curl=(rand()<.8?lean:-lean)*(.7+rand()*1.5),skew=(rand()-.5)*half*1.6,open=.25+rand()*.9
    const o=skin(5,4,(u,v)=>{
      const w=half*(1-v**1.5*.93),b=a+(u*2-1)*w+skew*v*v,base=r*edge(b,seed)
      // The plate follows an arc: first across the hole, then up out of the wall.
      const turn=curl*v,reach=L*Math.sin(turn)/curl,lift=L*(1-Math.cos(turn))/curl
      const q=base-reach*(1-open*v)+Math.sin(v*9+i)*.008
      return [Math.cos(b)*q,Math.sin(b)*q,z+lift+Math.sin(u*7+v*5+i)*.012]
    },material)
    g.add(o)
  }
}
// One draw call per material, exempt from the cut they decorate, and cheap to hide.
const settle=g=>{bake(g);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.whole=true}});return g}
const cord=(g,rand,pts,r,m)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,r,7),m)
const inside=(x,y,r,seed)=>Math.hypot(x,y)<r*edge(Math.atan2(y,x),seed)

// The space behind the wall. `open` holes go right through to vacuum; the others end at the
// machinery behind the panel. Everything is in the wall's own frame, with +z into the room.
export function wound(parent,{r,seed,depth=.95,open=false}){
  const g=group(parent),rand=rng(Math.floor(seed*7919)+17),wide=r*1.5
  const back=-depth
  // Cut edge of the inner bulkhead, bright where it parted.
  g.add(skin(1,120,(u,v)=>{const a=u*tau,q=r*edge(a,seed);return [Math.cos(a)*q,Math.sin(a)*q,.1-.2*v]},torn))
  petals(g,rand,{r,z:.09,seed,count:Math.round(9+r*7),lean:1,material:torn,length:.42})
  petals(g,rand,{r,z:-.08,seed:seed+.02,count:Math.round(6+r*4),lean:-1,material:charred,length:.36})
  // Walls of the void.
  g.add(skin(3,60,(u,v)=>{const a=u*tau,q=wide*(1+.03*Math.sin(a*9+v*4));return [Math.cos(a)*q,Math.sin(a)*q,-.1+(back+.1)*v]},charred))
  g.add(skin(2,80,(u,v)=>{const a=u*tau,q=r*edge(a,seed)*(1-v)+wide*v;return [Math.cos(a)*q,Math.sin(a)*q,-.1]},charred))
  // Lagging hangs in rags between the two skins.
  for(let i=0;i<9+r*5;i++){
    const a=rand()*tau,z=-.16-rand()*(depth-.3)*.7,L=.16+rand()*.34*r,w=.12+rand()*.24
    const o=skin(4,3,(u,v)=>{const b=a+(u-.5)*w,q=wide-(wide-r*.93)*Math.min(1,v*1.4)+Math.sin(u*9+i)*.02,sag=Math.max(0,v-.5)*L;return [Math.cos(b)*q,Math.sin(b)*q-sag,z+Math.sin(v*6+u*4+i)*.05]},i%3?lagging:foil);g.add(o)
  }
  // Frames and stringers cross the hole; each is snapped where the blast went through.
  const beam=(x0,y0,x1,y1,z,w)=>{
    const n=22,pts=Array.from({length:n+1},(_,i)=>[x0+(x1-x0)*i/n,y0+(y1-y0)*i/n]);let run=[]
    const flush=(toward)=>{
      if(run.length>1){
        const a=run[0],b=run.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]),h=group(g,(a[0]+b[0])/2,(a[1]+b[1])/2,z);h.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])
        box(h,frameM,0,0,0,L,.018,w);for(const s of [-1,1])box(h,frameM,0,0,s*w/2,L,w*.62,.02)
        for(let k=0;k<L/.16;k++)box(h,rubber,-L/2+k*.16,.012,0,.05,.006,.06)
        // Its broken end twists away from the blast.
        const e=toward?b:a,s=toward?1:-1,t=group(g,e[0],e[1],z);t.rotation.set((rand()-.5)*1.2,(rand()-.3)*.9*-s,Math.atan2(b[1]-a[1],b[0]-a[0])+(rand()-.5)*.9)
        const c=.1+rand()*.2;box(t,charred,s*c/2,0,0,c,.016,w*.9);box(t,torn,s*c/2,0,w*.42,c*(.6+rand()*.5),w*.5,.018)
      }run=[]
    }
    let first=true
    for(const q of pts){if(Math.hypot(...q)<wide&&!inside(q[0],q[1],r*(open?.96:.99),seed))run.push(q);else if(run.length){flush(first);first=false}}
    flush(false)
  }
  for(const x of [-.62,.1,.72])beam(x*r+rand()*.1,-wide,x*r+rand()*.1,wide,-.3-rand()*.08,.2)
  for(const y of [-.5,.42])beam(-wide,y*r,wide,y*r+rand()*.08,-.56,.13)
  // Services: rigid lines sheared through, with a bend toward the hole at the break.
  for(let i=0;i<3+r*2;i++){
    const y=(rand()*2-1)*r*.8,z=-.2-rand()*(depth-.35),q=.022+rand()*.05,m=[steel,copper,foil,rubber][i%4],half=Math.sqrt(Math.max(.01,wide*wide-y*y)),gap=r*(.35+rand()*.5)
    for(const s of [-1,1]){
      const end=V(s*gap,y+(rand()-.5)*.3,z+(rand()-.35)*.4);cord(g,rand,[V(s*half,y,z),V(s*(half+gap)/2,y,z),V(s*(gap+.14),y+(end.y-y)*.35,z+(end.z-z)*.3),end],q,m)
      const c=mesh(g,new T.CylinderGeometry(q*1.02,q*1.02,.012,10),charred,end.x,end.y,end.z);c.rotation.z=PI/2
    }
  }
  // Harness: bundles that droop out of the top and lie over the lower edge.
  for(let i=0;i<8+r*7;i++){
    const a=PI*.5+(rand()-.5)*2.3,q=r*(1+rand()*.3),x=Math.cos(a)*q,y=Math.sin(a)*q,L=(.25+rand()*.85)*r,z=-.3+rand()*.34
    cord(g,rand,[V(x,y,z-.12),V(x+(rand()-.5)*.1,y-L*.3,z+.04+rand()*.06),V(x+(rand()-.5)*.16,y-L*.72,z+rand()*.12),V(x+(rand()-.5)*.3,y-L,z+rand()*.2)],.008+rand()*.012,i%5===0?copper:rubber)
  }
  if(open){
    // Outer plating: a second torn sheet, and a hand's breadth of armour.
    const far=seed+1.7,R=r*1.02
    g.add(skin(3,120,(u,v)=>{const a=u*tau,q=R*edge(a,far)*(1-v)+wide*1.06*v;return [Math.cos(a)*q,Math.sin(a)*q,back+.015*Math.sin(a*11+v*7)]},outer))
    g.add(skin(1,120,(u,v)=>{const a=u*tau,q=R*edge(a,far);return [Math.cos(a)*q,Math.sin(a)*q,back-.13*v]},torn))
    petals(g,rand,{r:R,z:back,seed:far,count:Math.round(10+r*5),lean:rand()<.5?1:-1,material:outer,length:.5})
  }else{
    // Machinery: racks, junctions and the lit cores of the modules that were hit.
    const plate=mesh(g,new T.CircleGeometry(wide*1.02,48),scorched,0,0,back);plate.receiveShadow=true
    for(let i=0;i<26;i++){
      const a=rand()*tau,q=Math.sqrt(rand())*wide*.9,w=.08+rand()*.3*r,h=.06+rand()*.26*r,d=.05+rand()*depth*.4
      const o=box(g,[charred,frameM,rubber,steel,charred][i%5],Math.cos(a)*q,Math.sin(a)*q,back+d/2,w,h,d);if(i%4===0)o.rotation.set((rand()-.5)*.5,(rand()-.5)*.5,(rand()-.5)*.6)
    }
  }
  return settle(g)
}
// A ceiling tile that hangs by one side with its wiring behind it.
export function dangling(g,rand,px,pz,height,r=1){
  const t=group(g,px,height-.06,pz);t.rotation.set(1.05+rand()*.25,.3*(rand()-.5),.12)
  const tile=box(t,charred,0,0,.72,1.18,.035,1.42);tile.rotation.y=.02;box(t,frameM,0,.03,.72,1.05,.03,.05);box(t,frameM,0,.03,.3,.05,.03,1.1)
  for(let i=0;i<9;i++){
    const x=px+(rand()-.5)*1.5,z=pz+(rand()-.5)*.9,L=.5+rand()*1.35
    cord(g,rand,[V(x,height+.05,z),V(x+(rand()-.5)*.12,height-L*.4,z+(rand()-.5)*.1),V(x+(rand()-.5)*.3,height-L*.85,z+(rand()-.5)*.2),V(x+(rand()-.5)*.5,height-L,z+(rand()-.5)*.35)],.009+rand()*.012,i%3?rubber:copper)
  }
  return g
}
// Wreckage on the deck and hanging from the overhead, in the wall's frame at deck level.
export function wreckage(parent,{r,seed,height=4.5,front=.25}){
  const g=group(parent),rand=rng(Math.floor(seed*5231)+3)
  for(let i=0;i<34+r*30;i++){
    const far=front+.1+rand()**1.7*(1.3+r*2.1),side=(rand()+rand()-1)*(1.1+r*1.5),big=rand()<.14,w=(big?.24:.05)+rand()*(big?.4:.1)
    const sheet=rand()<.55,o=skin(3,3,(u,v)=>[(u-.5)*w*(1-.4*v*rand()),sheet?Math.sin(u*3+i)*w*.12+Math.sin(v*4+i)*w*.1:(rand()-.5)*w*.5,(v-.5)*w*(.5+rand()*.5)],[torn,charred,charred,foil,lagging,outer][i%6])
    o.position.set(side,.03+w*(sheet?.1:.2),far);o.rotation.set((rand()-.5)*.5,rand()*tau,(rand()-.5)*.5);g.add(o)
  }
  dangling(g,rand,(rand()-.5)*r*1.2,front+.8+rand()*.5,height,r)
  return settle(g)
}
// How a hole is closed: slats that drop inside the wall, then plate welded over the inside.
export function closure(parent,{r,seed}){
  const rand=rng(Math.floor(seed*3301)+9),shutter=group(parent,0,0,-.22),cover=group(parent,0,0,.13),w=r*2.7,n=Math.ceil(w/.26),slats=[]
  for(let i=0;i<n;i++){
    const s=group(shutter,0,(i-(n-1)/2)*.26,0),half=Math.sqrt(Math.max(.04,(r*1.42)**2-s.position.y**2));s.userData.y=s.position.y
    box(s,steel,0,0,0,half*2,.25,.05);box(s,rubber,0,-.125,.012,half*2,.016,.05);if(i%4===1)box(s,hazard,0,0,.027,half*1.7,.05,.006);slats.push(s)
  }
  const plates=[[-.42,.3,1.25,1.2,.03],[.55,.38,1.1,1.08,-.05],[-.3,-.62,1.3,1,-.03],[.6,-.5,1.05,1.1,.06],[.05,0,.95,.8,.16]]
  plates.forEach(([x,y,pw,ph,turn],i)=>{
    const o=group(cover,x*r,y*r,i*.022);o.rotation.z=turn;const W=pw*r,H=ph*r;box(o,i%2?steel:frameM,0,0,0,W,H,.024)
    for(const s of [-1,1]){cord(o,rand,Array.from({length:9},(_,k)=>V(W*(k/8-.5),s*H/2+(rand()-.5)*.012,.012)),.014,weld);cord(o,rand,Array.from({length:9},(_,k)=>V(s*W/2+(rand()-.5)*.012,H*(k/8-.5),.012)),.014,weld)}
    for(const u of [-1,1])for(const v of [-1,1]){const b=mesh(o,new T.CylinderGeometry(.026,.03,.03,6),steel,u*(W/2-.08),v*(H/2-.08),.02);b.rotation.x=PI/2}
  })
  settle(cover);slats.forEach(settle)
  return {shutter,cover,close(u){slats.forEach((s,i)=>{const at=Math.min(1,Math.max(0,u*1.5-(1-i/n)*.5));s.visible=at>0;s.position.y=s.userData.y+(1-at)*(r*2.6);s.visible=at>.02&&s.position.y<r*1.5})}}
}

// ---- Light, air and fire.
const noise=`float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){return v(p)*.5+v(p*2.03+7.)*.27+v(p*4.1+3.)*.15+v(p*8.3)*.08;}`
// A sheet of flame that turns to face the viewer about the vertical.
export function flame(parent,x,y,z,w,h,seed){
  const uniforms={time:{value:0},power:{value:0},seed:{value:seed},draw:{value:new T.Vector3()},span:{value:new T.Vector2(w,h)}}
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,
    vertexShader:`varying vec2 st;uniform vec2 span;uniform vec3 draw;void main(){st=uv;vec4 at=modelMatrix*vec4(0.,0.,0.,1.);vec3 to=cameraPosition-at.xyz;to.y=0.;to=normalize(to);
      vec3 side=vec3(to.z,0.,-to.x);at.xyz+=side*(uv.x-.5)*span.x+vec3(0.,uv.y*span.y,0.)+draw*uv.y*uv.y;gl_Position=projectionMatrix*viewMatrix*at;}`,
    fragmentShader:`varying vec2 st;uniform float time,power,seed;${noise}
      void main(){
        float t=time*1.5+seed*9.;vec2 q=vec2((st.x-.5)*2.,st.y);
        q.x+=(fbm(vec2(q.x*1.4+seed,q.y*2.2-t*1.1))-.5)*(.35+q.y*1.3);
        // The foot is ragged and round, so no edge of the sheet shows.
        q.y-=.1+.1*fbm(vec2(q.x*4.+seed,t*.6))+q.x*q.x*.16;
        float body=1.-smoothstep(.12,.78*(1.-q.y*.72),abs(q.x)),lick=fbm(vec2(q.x*2.6+seed*5.,q.y*3.-t*1.7))+.32*fbm(vec2(q.x*7.,q.y*7.-t*3.1));
        float d=body*(1.25-q.y*1.05)*smoothstep(-.03,.12,q.y)-(.95-lick)*(.45+q.y*.95);
        d=smoothstep(.0,.55,d)*power;
        q.y=max(q.y,0.);vec3 c=mix(vec3(.9,.07,.008),vec3(2.5,.62,.07),smoothstep(.1,.62,d));c=mix(c,vec3(3.6,1.9,.55),smoothstep(.7,1.,d)*(1.-q.y));
        gl_FragColor=vec4(c*d,d*.4);
        #include <colorspace_fragment>
      }`})
  const o=new T.Mesh(new T.PlaneGeometry(1,1),m);o.position.set(x,y,z);o.frustumCulled=false;o.renderOrder=6;o.userData.whole=true;parent.add(o)
  return {o,uniforms}
}
// Containment: a film that grows in from the torn edge and rings where it is touched.
export function film(parent,r,seed){
  const uniforms={time:{value:0},grown:{value:0},seed:{value:seed}}
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 at;uniform float time,grown,seed;${noise}
      float cells(vec2 p){p*=7.;vec2 a=mod(p,vec2(1.,1.732))-vec2(.5,.866),b=mod(p-vec2(.5,.866),vec2(1.,1.732))-vec2(.5,.866);vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return .5-max(dot(g,vec2(.5,.866)),g.x);}
      void main(){
        float r=length(at)/${r.toFixed(3)},shut=smoothstep(1.-grown*1.12,1.06-grown*1.12,r),c=cells(at);
        float web=smoothstep(.05,.0,c),swirl=fbm(at*2.2+vec2(time*.25,-time*.18)+seed);
        float ring=exp(-pow((r-(1.-grown*1.1))*9.,2.))*step(grown,.98)*2.5,rim=exp(-abs(1.-r)*7.);
        float k=shut*(.045+.11*swirl+web*(.1+.16*smoothstep(.45,.8,fbm(at*1.3-time*.4))))+ring*.5+rim*shut*.55;
        gl_FragColor=vec4(vec3(.16,.52,1.)*k*1.5+vec3(.6,.9,1.)*ring*.3,1.);
        #include <colorspace_fragment>
      }`})
  const o=new T.Mesh(new T.CircleGeometry(r*1.12,64),m);o.position.z=-.5;o.renderOrder=5;o.userData.whole=true;parent.add(o)
  return {o,uniforms}
}
