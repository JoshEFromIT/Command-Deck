// Draws what structure.js records. The hull shader cuts ragged holes where the plating has
// gone and chars the metal round them; behind each hole are torn decks and compartments;
// bent plates stand at the edge; air, sparks, debris and people pour out until it is sealed.
import {T,V,group,mesh,finish,lit,rng,screenColor} from './art.js'
import {skin} from './skin.js'
import {capacity,bend} from './structure.js'

const vec4s=()=>Array.from({length:capacity},()=>new T.Vector4())
// spot: centre and radius. face: outward normal and heat. state: open hole, venting, field, age.
const shared={spot:{value:vec4s()},face:{value:vec4s()},state:{value:vec4s()},wounds:{value:0},clock:{value:0}}
const pars=`
uniform vec4 spot[${capacity}],face[${capacity}],state[${capacity}];uniform int wounds;uniform float clock;
float grit3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float shred(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(grit3(i),grit3(i+vec3(1,0,0)),f.x),mix(grit3(i+vec3(0,1,0)),grit3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(grit3(i+vec3(0,0,1)),grit3(i+vec3(1,0,1)),f.x),mix(grit3(i+vec3(0,1,1)),grit3(i+1.),f.x),f.y),f.z);}
`
// Adds holes, charring and hot edges to any material. The object's own coordinates must be
// the ship's, which holds for everything baked into the hull.
export function woundable(material){
 material.userData.hull=true
 const before=material.onBeforeCompile?.bind(material),key=material.customProgramCacheKey?.bind(material)
 material.customProgramCacheKey=()=>'wound'+(key?.()??'')
 material.onBeforeCompile=(shader,renderer)=>{
   before?.(shader,renderer)
   Object.assign(shader.uniforms,shared)
   shader.vertexShader='varying vec3 vWound;\n'+shader.vertexShader.replace(/void main\(\)\s*\{/,m=>m+'vWound=position;')
   shader.fragmentShader='varying vec3 vWound;\n'+pars+shader.fragmentShader.replace(/void main\(\)\s*\{/,m=>m+`
    float charred=0.,ember=0.;
    for(int i=0;i<wounds;i++){
      vec3 d=vWound-spot[i].xyz;float q=length(d)/spot[i].w;
      if(q>3.)continue;
      float rag=shred(vWound*5.5+float(i))*.62+shred(vWound*15.)*.3+shred(vWound*41.)*.12,edge=q-(.55+rag*.6);
      if(state[i].x>.5&&edge<0.)discard;
      float soot=smoothstep(2.7,1.1,q+rag*.9)*.96;
      charred=max(charred,soot);
      ember=max(ember,face[i].w*face[i].w*smoothstep(.17,0.,edge)*smoothstep(.42,.72,shred(vWound*7.+clock*.12))*(.5+.9*shred(vWound*23.+clock*.7)));
    }`)
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.09,charred);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,charred);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(shred(vWound*3.1),shred(vWound*3.1+9.),shred(vWound*3.1+5.))-.5)*1.1*charred);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(3.4,.75,.12)*ember;')
 }
 return material
}
// What shows through a hole: one storey of compartments behind the skin, traced per pixel, so
// a flat sheet has the depth of real rooms. Deck edges catch light; some rooms still have power.
const inner=()=>new T.ShaderMaterial({uniforms:shared,
 vertexShader:'varying vec2 at;varying vec3 eye,n,vWound;void main(){at=uv;vWound=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',
  fragmentShader:pars+`varying vec2 at;varying vec3 eye,n,vWound;
  void main(){
    float reach=9.,heat=0.;for(int i=0;i<wounds;i++){float q=length(vWound-spot[i].xyz)/spot[i].w;if(q<reach){reach=q;heat=face[i].w;}}
    if(reach>1.6)discard;
    vec3 dx=dFdx(-eye),dy=dFdy(-eye);vec2 ux=dFdx(at),uy=dFdy(at);float det=ux.x*uy.y-ux.y*uy.x;
    vec3 t=normalize((dx*uy.y-dy*ux.y)*sign(det)),b=normalize((dy*ux.x-dx*uy.x)*sign(det)),v=normalize(-eye);
    vec3 ray=vec3(dot(v,t),dot(v,b),max(.06,dot(v,-normalize(n))));
    vec3 size=vec3(.46,.2,.62);vec2 cell=floor(at/size.xy);vec3 from=vec3(at-cell*size.xy,0.);
    vec3 wall=(step(0.,ray)*size-from)/ray;float far=min(wall.x,min(wall.y,wall.z));vec3 hit=from+ray*far;
    float id=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5),id2=fract(id*37.7);
    vec3 c=far==wall.y?(ray.y<0.?vec3(.085,.09,.1):vec3(.045,.05,.06)):far==wall.x?vec3(.075,.085,.1):vec3(.06,.07,.085)*(.6+.8*step(.5,fract(hit.x*9.)));
    // Doors, conduits and shelving on the back and side walls.
    if(far==wall.z){c*=.55+.45*step(.012,abs(fract(hit.x*6.)-.5)/6.);c+=vec3(.02,.05,.08)*step(.8,fract(hit.y*21.+id));}
    float fade=exp(-hit.z*2.4);
    float lamp=id<.3?1.:0.,flick=step(.35,fract(sin(floor(clock*11.+id*50.)*12.9)*437.));
    vec3 glow=id2<.4?vec3(1.5,.52,.12)*(.4+.6*flick)*heat:vec3(.62,.8,1.)*lamp*(.35+.65*flick)*.8;
    c=c*(.05+.5*fade)+c*glow*3.4*(.4+fade)+glow*.12*step(size.y-.035,hit.y);
    // The cut edges of decks and frames.
    vec2 e=min(from.xy,size.xy-from.xy);float rim=smoothstep(.022,.008,min(e.x*.7,e.y));
    c=mix(c,vec3(.075,.08,.088)*(.35+1.1*shred(vWound*30.)),rim);c+=vec3(2.6,.6,.1)*rim*heat*heat*smoothstep(.45,.8,shred(vWound*9.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`})
// A torn plate: rises from the hull at its root, then curls out and back.
function petal(){
 const pos=[],idx=[],rows=5
 for(let i=0;i<=rows;i++){const t=i/rows,w=(.36-.26*t)*(1+.35*Math.sin(t*9)),y=.72*t-.22*t*t,z=-.62*t+.95*t*t;pos.push(-w,y,z,w*(1-.4*t),y+.03*Math.sin(t*7),z)}
 for(let i=0;i<rows;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const flat=g.toNonIndexed();flat.computeVertexNormals();return flat
}
// A person, seen from far enough away that a silhouette is all there is.
function figure(){
 const parts=[[0,.5,0,.13,.42],[0,.93,0,.1,.04],[-.2,.62,.05,.045,.36,.7],[.2,.6,-.05,.045,.36,-.9],[-.09,.05,.06,.06,.42,.25],[.09,.07,-.06,.06,.42,-.3]],pos=[],nor=[]
 for(const [x,y,z,r,h,lean=0] of parts){const g=new T.CapsuleGeometry(r,h,3,8).toNonIndexed();g.rotateZ(lean);g.translate(x,y,z);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g
}
const GAS=1500,CHUNKS=70,PEOPLE=8,PETALS=13,tall=.052
export function wreckage(hull,shells){
 const rand=rng(9124),root=group(hull),guts=inner(),liners=shells.map(([s,options,parent=root])=>{const o=mesh(parent,skin(s,{...options,gap:-.07,lip:0,round:0}),guts);o.castShadow=o.receiveShadow=false;o.visible=false;return o})
 const burnt=finish(0x23262a,.75,.55,{side:T.DoubleSide}),torn=new T.InstancedMesh(petal(),burnt,capacity*PETALS),beams=new T.InstancedMesh(new T.BoxGeometry(.05,1,.05),burnt,capacity*4)
 const chunks=new T.InstancedMesh(new T.TetrahedronGeometry(1).scale(1,.35,.7),burnt,CHUNKS),people=new T.InstancedMesh(figure(),finish(0x5d7896,.05,.8),PEOPLE)
 for(const o of [torn,beams,chunks,people]){o.count=0;o.frustumCulled=false;o.castShadow=o!==people;root.add(o)}
 // Air freezes as it escapes. Every particle is a function of the clock; nothing is simulated.
 const seed=new Float32Array(GAS*4);for(let i=0;i<GAS;i++)seed.set([i%capacity,rand(),rand(),rand()],i*4)
 const cloud=new T.BufferGeometry();cloud.setAttribute('position',new T.BufferAttribute(new Float32Array(GAS*3),3));cloud.setAttribute('seed',new T.BufferAttribute(seed,4))
 const gas=new T.Points(cloud,new T.ShaderMaterial({uniforms:{...shared,scale:{value:600}},transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 seed;uniform vec4 spot[${capacity}],face[${capacity}],state[${capacity}];uniform int wounds;uniform float clock,scale;varying float alpha;varying vec3 hue;
   void main(){int i=int(seed.x);gl_Position=vec4(2.,2.,2.,1.);alpha=0.;gl_PointSize=1.;if(i>=wounds)return;
    float strength=state[i].y,spark=step(.86,seed.w),age=fract(clock*mix(.55,1.3,seed.y)*mix(1.,1.6,spark)+seed.z);
    if(strength<.01&&spark<.5)return;if(spark>.5&&face[i].w<.25&&strength<.01)return;
    vec3 n=face[i].xyz,a=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0))),b=cross(n,a);float turn=seed.w*97.+seed.y*31.,cone=sqrt(seed.y)*mix(.34,.8,spark);
    vec3 dir=normalize(n+(a*cos(turn)+b*sin(turn))*cone);float r=spot[i].w;
    vec3 at=spot[i].xyz+(a*cos(turn)+b*sin(turn))*r*.5*seed.z+dir*(1.-pow(1.-age,1.7))*mix(4.6,3.2,spark)*r*mix(.6,1.,strength);
    vec4 p=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=min(190.,scale*(spark>.5?.028:mix(.1,.95,age)*r)/-p.z);
    alpha=spark>.5?(1.-age):strength*.075*pow(1.-age,1.4)*smoothstep(0.,.05,age);hue=spark>.5?mix(vec3(1.,.8,.45),vec3(1.,.3,.05),age)*2.6:mix(vec3(.95,.98,1.),vec3(.62,.76,.92),age);}`,
  fragmentShader:`varying float alpha;varying vec3 hue;void main(){if(alpha<.003)discard;float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(hue,alpha*pow(max(0.,1.-d),1.4));${screenColor}}`}))
 gas.frustumCulled=false;gas.renderOrder=6;root.add(gas)
 // Containment: a sheet of light across the hole, brightest where it meets the metal.
 const field=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{clock:shared.clock},
  vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 at;uniform float clock;void main(){float r=length(at);if(r>1.)discard;vec2 q=at*7.;float net=max(smoothstep(.42,.5,abs(fract(q.x+q.y*.577)-.5)),max(smoothstep(.42,.5,abs(fract(q.x-q.y*.577)-.5)),smoothstep(.42,.5,abs(fract(q.y*1.154)-.5))));
   float wave=.5+.5*sin(r*16.-clock*4.);gl_FragColor=vec4(vec3(.3,.68,1.)*(.06+.22*pow(r,5.)+net*.1*wave),1.);${screenColor}}`}),sheets=new T.InstancedMesh(new T.CircleGeometry(1,40),field,capacity)
 sheets.count=0;sheets.frustumCulled=false;sheets.renderOrder=5;root.add(sheets)

 const m=new T.Matrix4(),q=new T.Quaternion(),lean=new T.Quaternion(),e=new T.Euler(),up=V(0,1,0),fwd=V(0,0,1),flying=[],folk=[]
 let layout='',seen=-1
 const throwOut=(list,limit,w,n,make)=>{for(let i=0;i<n;i++){if(list.length>=limit)list.shift();const N=V(...w.n),d=V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.9);list.push({at:V(...w.p).addScaledVector(d,w.r*.7),v:N.clone().addScaledVector(d,1.1).normalize().multiplyScalar(make.speed*(.5+rand())),turn:e.set(rand()*6,rand()*6,0)&&new T.Quaternion().setFromEuler(e),spin:V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(make.spin),size:make.size*(.5+rand()),life:make.life})}}
 function arrange(wounds){
   let a=0,b=0,c=0
   wounds.forEach((w,i)=>{
     if(!w.deep)return
     const N=V(...w.n),X=V(0,0,1).cross(N);if(X.lengthSq()<.02)X.set(1,0,0);X.normalize();const Y=N.clone().cross(X),k=bend[w.section]||0
     for(let j=0;j<PETALS;j++){
       const t=(j+rng(w.id*31+j)()*.7)/PETALS*Math.PI*2,r=w.r*(.78+.2*rng(w.id*7+j)()),u=Math.cos(t)*r,v=Math.sin(t)*r
       const at=V(...w.p).addScaledVector(X,u).addScaledVector(Y,v).addScaledVector(N,-k*u*u-.02),out=X.clone().multiplyScalar(-Math.cos(t)).addScaledVector(Y,-Math.sin(t))
       const side=N.clone().cross(out);m.makeBasis(side,N,side.clone().cross(N));q.setFromRotationMatrix(m);const s=w.r*(.34+.34*rng(w.id*3+j)())
       torn.setMatrixAt(a++,m.compose(at,q,V(s,s*(.7+.8*rng(w.id+j*5)()),s)))
     }
     for(let j=0;j<4;j++){
       const t=rng(w.id*13+j)()*6.28;q.setFromUnitVectors(up,N);lean.setFromEuler(e.set(1.1*rng(w.id+j)()-.2,t,1.2*rng(w.id+j*3)()-.6));q.multiply(lean)
       beams.setMatrixAt(b++,m.compose(V(...w.p).addScaledVector(X,Math.cos(t)*w.r*.55).addScaledVector(Y,Math.sin(t)*w.r*.55).addScaledVector(N,-w.r*.12),q,V(1,w.r*(.5+.6*rng(w.id*5+j)()),1)))
     }
     if(w.sealed==='field'){q.setFromUnitVectors(fwd,N);sheets.setMatrixAt(c++,m.compose(V(...w.p).addScaledVector(N,-.03),q,V(w.r*1.02,w.r*1.02,1)))}
   })
   torn.count=a;beams.count=b;sheets.count=c;torn.instanceMatrix.needsUpdate=beams.instanceMatrix.needsUpdate=sheets.instanceMatrix.needsUpdate=true
 }
 const drift=(list,object,dt)=>{
   for(let i=list.length-1;i>=0;i--)if((list[i].life-=dt)<0)list.splice(i,1)
   list.forEach((o,i)=>{o.at.addScaledVector(o.v,dt);q.setFromEuler(e.set(o.spin.x*dt,o.spin.y*dt,o.spin.z*dt));o.turn.premultiply(q);const s=o.size*Math.min(1,o.life/2);object.setMatrixAt(i,m.compose(o.at,o.turn,V(s,s,s)))})
   object.count=list.length;if(list.length)object.instanceMatrix.needsUpdate=true
 }
 return {root,update(frame,dt,height){
   const list=frame.wounds.slice(0,capacity),open=list.some(w=>w.deep)
   shared.wounds.value=list.length;shared.clock.value=(shared.clock.value+dt)%1000;gas.material.uniforms.scale.value=height
   list.forEach((w,i)=>{shared.spot.value[i].set(...w.p,w.r);shared.face.value[i].set(...w.n,w.heat);const was=shared.state.value[i],venting=w.deep&&!w.sealed?1:0;was.x=w.deep||w.sealed==='field'?1:0;was.y+=(venting-was.y)*-Math.expm1(-dt*(venting?6:1.6))})
   for(let i=list.length;i<capacity;i++)shared.state.value[i].set(0,0,0,0)
   liners.forEach(o=>o.visible=open);gas.visible=list.length>0
   const key=list.map(w=>[w.id,w.r.toFixed(2),w.deep,w.sealed]).join();if(key!==layout){layout=key;arrange(list)}
   for(const event of frame.events)if(event.id>seen){
     seen=event.id;const w=event.wound;if(!w||frame.t-event.t>1)continue
     if(event.kind==='breach')throwOut(flying,CHUNKS,w,20,{speed:1.5,spin:5,size:.09*w.r+.02,life:16})
     if(event.kind==='scorch')throwOut(flying,CHUNKS,w,5,{speed:1.1,spin:6,size:.03,life:7})
     if(event.kind==='lost')throwOut(folk,PEOPLE,w,1,{speed:1.1,spin:2.4,size:tall*1.33,life:26})
   }
   drift(flying,chunks,dt);drift(folk,people,dt)
 }}
}
