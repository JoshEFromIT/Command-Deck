import {T,V,PI,tau,group,ring,cyl,box,halo,ink,silver,trim,lit,finish,rng,bake,mesh,screenColor} from './art.js'
import {clamp} from './ship.js'
import {hardpoints} from './hullform.js'

// Strike locations are in hull space and shared by incoming fire and repair scars.
export const platePoint=k=>V(...(hardpoints.plates[k]||hardpoints.plates.guns).p)

export function warhead(parent,hostile){
 const g=group(parent),body=group(g),glow=hostile?0xff4e29:0xffb044
 cyl(body,silver,0,0,0,.204,.195,1.68,16)
 cyl(body,ink,0,1.05,0,.041,.204,.43,16)
 for(let y of [-.71,-.58,.37,.56,.77])ring(body,y<0?trim:ink,0,y,0,.199,.021,PI/2,tau,16)
 for(let j=0;j<4;j++){
   const q=group(body);q.rotation.y=PI*j/2
   box(q,ink,0,-.67,.25,.039,.49,.22,-.23)
 }
 cyl(body,lit(0xffefd1),0,-1.47,0,.148,.001,1.4,12);bake(body)
 const flare=halo(g,0,-1,0,4,4,glow)
 const trail=group(parent)
 cyl(trail,lit(glow,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.45}),0,0,0,.146,.019,1,10)
 cyl(trail,lit(0xffecd6,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.88}),0,0,0,.063,.004,1,8)
 const v=V(),prev=V(),up=V(0,1,0)
 g.visible=trail.visible=false
 return (from,to,f,side)=>{
   g.visible=trail.visible=!!from
   if(!from)return
   function at(vec,t){
     const u=t*(.49+.51*t)
     vec.lerpVectors(from,to,u)
     const slope=Math.sin(u*PI)
     vec.x+=side*slope*2.72;vec.y+=slope*(hostile?3.68:1.68)
   }
   at(g.position,f);at(prev,Math.max(0,f-.085))
   v.subVectors(g.position,prev)
   trail.scale.y=v.length();trail.position.lerpVectors(prev,g.position,.5)
   g.quaternion.setFromUnitVectors(up,v.lengthSq()<.00001?V(0,0,hostile?1:-1):v.normalize())
   trail.quaternion.copy(g.quaternion);flare.material.opacity=.84+Math.sin(f*101)*.15
 }
}

// Finite pools keep the number of GPU objects stable in a sustained engagement.
// The flash expands through a noisy shell. Plate fragments keep their own spin.
function detonation(parent,seed){
 const root=group(parent),random=rng(seed)
 const u={time:{value:0},seed:{value:seed*.132},shield:{value:0}}
 const flash=halo(root,0,0,0,4.2,4.2,0xffb15a)
 // The fireball is a small volume, marched in a few steps: hot in the middle, breaking into
 // soot that the last of the heat lights from inside. Premultiplied, so soot can also darken.
 const core=mesh(root,new T.SphereGeometry(1,24,16),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
   vertexShader:`varying vec3 at,from;
    void main(){at=position;from=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 at,from;uniform float time,seed,shield;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float cloud(vec3 p){
     vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
     vec2 h=vec2(1.,0.);
     return mix(mix(mix(hash(a),hash(a+h.xyy),t.x),mix(hash(a+h.yxy),hash(a+h.xxy),t.x),t.y),
       mix(mix(hash(a+h.yyx),hash(a+h.xyx),t.x),mix(hash(a+h.yxx),hash(a+h.xxx),t.x),t.y),t.z);
   }
   void main(){
     vec3 d=normalize(at-from);float b=dot(at,d),span=max(0.,-2.*b);
     vec3 sum=vec3(0.);float see=1.,step1=span/14.;vec3 p=at+d*step1*hash(at*917.+time);
     for(int i=0;i<14;i++){
       float r=length(p);vec3 q=p*(2.1-time*.5)+vec3(seed,-time*.8,seed*.73);
       float n=cloud(q)*.52+cloud(q*2.3+seed)*.3+cloud(q*5.1)*.18;
       float dens=smoothstep(.0,.3,n*1.35-r*(.78+time*.35)-time*.2)*(1.-smoothstep(.82,1.,r));
       float hot=clamp(1.35-r*1.1-time*1.25+(n-.5)*1.5,0.,1.);
       vec3 fire=mix(vec3(.55,.05,.01),vec3(1.,.36,.06),smoothstep(.08,.42,hot));
       fire=mix(fire,vec3(1.,.86,.55),smoothstep(.5,.95,hot))*(.1+hot*hot*5.2);
       fire=mix(fire,vec3(.24,.62,.95)*hot*1.15,shield);
       float a=1.-exp(-dens*step1*11.);
       sum+=see*a*(fire*smoothstep(0.,.2,hot)+vec3(.035,.032,.03)*(1.-shield));see*=1.-a*(1.-shield*.7);p+=d*step1;
     }
     float gone=1.-smoothstep(.7,.98,time);
     gl_FragColor=vec4(sum*gone,(1.-see)*gone);${screenColor}
   }`
 }))
 const count=38,chip=new T.InstancedMesh(new T.BoxGeometry(),finish(0x453c36,.61,.53),count)
 chip.frustumCulled=false;root.add(chip)
 const form=new T.Object3D(),pieces=[]
 for(let j=0;j<count;j++){
   const angle=random()*tau,z=random()*2-1,r=Math.sqrt(1-z*z),speed=.57+random()*2.34
   pieces.push({v:V(Math.cos(angle)*r,Math.sin(angle)*r,z).multiplyScalar(speed),spin:random()*9+.85,w:.038+.188*random()})
 }
 root.visible=false
 return {root,age:0,duration:1,blocked:false,
   glow:.8,ignite(point,size,blocked,duration,age){
     this.glow=blocked?.3:.75;this.age=age;this.duration=duration;this.blocked=blocked
     root.visible=true;root.position.copy(point);root.scale.setScalar(size)
     flash.material.color.set(blocked?0x74bfe6:0xffab5d);u.shield.value=+blocked
   },
   step(dt){
     if(!root.visible)return
     const t=(this.age+=dt)/this.duration
     if(t>1){root.visible=false;return}
     // Fast at first, then it coasts as it cools.
     u.time.value=t
     core.scale.setScalar(.3+(1-Math.exp(-t*4.2))*1.35)
     flash.material.opacity=this.glow*Math.exp(-13*t)
     chip.visible=!this.blocked
     if(!chip.visible)return
     for(let i=0;i<count;i++){
       const q=pieces[i],w=q.w*Math.min(1,(1-t)*3.41)
       form.position.copy(q.v).multiplyScalar(t*1.87)
       form.rotation.set(t*q.spin,i+t*4,q.spin-t*7)
       form.scale.set(w,w*.24,w*.58);form.updateMatrix();chip.setMatrixAt(i,form.matrix)
     }
     chip.instanceMatrix.needsUpdate=true
   }}
}
export function effects(parent,lights){
 const pool=Array.from({length:9},(_,i)=>detonation(parent,729+i*31))
 const light=new T.PointLight(0xff7e38,0,29);lights.carry(parent,light)
 let seen=0,slot=0
 return (s,dt,hostile,indoors)=>{
   for(const q of pool)q.step(dt)
   light.intensity*=Math.exp(-dt*9)
   for(const e of s.impacts){
     if(e.id<=seen)continue
     seen=e.id
     const age=s.t-e.t
     if(age>1.5||e.kind==='Beam')continue
     const own=e.who==='ship',heavy=e.kind==='Torpedo',wreck=e.kind==='Breakup'
     const point=e.who==='range'?V(0,4,-90):e.at?V(...e.at):own?platePoint(e.zone):hostile.clone().add(V(0,.39,wreck?0:e.absorbed?9:4.1))
     if(own&&indoors)point.z=-12
     // A shield spreads a hit over its surface, so nothing burns there for long.
     const size=(wreck?8.7:heavy?5.5:own?2.67:1.68)*(e.scale||1)*(e.absorbed?.6:1)
     const duration=wreck?4.2:e.absorbed?1.2:heavy?2.6:1.9
     pool[slot++%pool.length].ignite(point,size,e.absorbed,duration,Math.min(age,.13))
     light.position.copy(point);light.position.y+=2
     light.intensity=size*(e.absorbed?14:40)*(indoors?.3:1);light.color.set(e.absorbed?0x9fd8ff:0xff8d39)
     if(wreck){
       for(const k of [-1,1])pool[slot++%pool.length].ignite(point.clone().add(V(5*k,1.17,-3)),3.77,false,1.91,.04)
     }
   }
 }
}
