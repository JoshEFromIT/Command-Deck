import {T,V,PI,tau,group,box,mesh,halo,paint,finish,rng} from './art.js'
import {clamp} from './ship.js'
import {dangling,flame} from './rupture.js'
import {volume,sectionOf,HEIGHT} from './rooms.js'

// What a heavy blow does to the rooms behind the hull: the overhead comes down, fires start,
// smoke gathers and the lights go. There is one set of wreckage for the whole ship. It is
// laid out afresh, always the same way for the same room, wherever the captain is standing.
export function plumeMap(rand){
 return paint(128,128,(c)=>{
   for(let j=0;j<95;j++){
     let x=31+rand()*66,y=31+rand()*66,r=13+rand()*18
     let f=c.createRadialGradient(x,y,0,x,y,r)
     f.addColorStop(0,'#e5e7e938');f.addColorStop(1,'#fafbff00')
     c.fillStyle=f;c.fillRect(0,0,128,128)
   }
 })
}
// Falling sparks from a broken conductor. Each follows its own arc and dies on the deck.
export function shower(parent,rand,x,y,z,floor){
 const n=34,at=new Float32Array(n*6),geo=new T.BufferGeometry(),kick=Array.from({length:n},()=>[(rand()-.5)*2.6,rand()*1.5,.5+rand()*1.9,rand()])
 geo.setAttribute('position',new T.BufferAttribute(at,3))
 const o=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffd28c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));o.frustumCulled=false;parent.add(o)
 return {o,update(t,on,blue){
   o.visible=on;if(!on)return
   o.material.color.set(blue?0x9feaff:0xffb765).multiplyScalar(2.6)
   for(let i=0;i<n;i++){
     const [u,v,w,phase]=kick[i],life=(t*1.35+phase)%1,far=V=>[x+u*V,Math.max(floor,y+v*V-3.6*V*V),z+w*V]
     at.set([...far(life),...far(life+.035)],i*6)
   }
   geo.attributes.position.needsUpdate=true
 }}
}

const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export function aftermath(inside,smoke){
 const make=rng(5501),root=new T.Group(),soot=finish(0x0b0c0e,.2,.95)
 const ceiling=Array.from({length:6},()=>{
   const g=group(root),hang=group(g),hole=mesh(g,new T.CircleGeometry(.95,9).rotateX(PI/2),soot,0,HEIGHT-.035,.5);hole.scale.set(.8,1,1.05);dangling(hang,make,0,0,0,1);hang.position.y=HEIGHT
   return {g,hang,k:make()}
 })
 const showers=[0,1,2].map(()=>{const g=group(root);return {g,s:shower(g,make,0,0,0,-4.1)}})
 const fires=[0,1,2,3,4].map(i=>{const g=group(root),f=flame(g,0,-.08,0,1.5+make()*.8,1.5+make()*.9,make()*5),side=flame(g,.5-make(),-.08,.3,.9,1,make()*5);const glow=halo(g,0,.55,0,3.4,3,0xff7a22,0),burnt=mesh(g,new T.CircleGeometry(.95,14).rotateX(-PI/2),soot,0,.012,0);return {g,f,side,glow,burnt,k:make()}})
 const haze=Array.from({length:18},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,transparent:true,color:0x15161a,opacity:0}));root.add(o);return {o,k:make(),q:make(),r:make()}})
 // Broken tile, glass and fittings on the deck.
 const chip=new T.TetrahedronGeometry(1,1),pos=chip.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)*.28);chip.computeVertexNormals()
 const litter=new T.InstancedMesh(chip,finish(0xffffff,.35,.75),130),tones=[0x1b1f24,0x3a424b,0x6d7781,0x14171b,0x8b949c,0x2a2018],form=new T.Object3D(),tint=new T.Color()
 litter.frustumCulled=false;litter.receiveShadow=true;for(let i=0;i<130;i++)litter.setColorAt(i,tint.set(tones[i%6]));root.add(litter)
 // Dust shaken out of the overhead by every blow.
 const grains=260,at=new Float32Array(grains*3),seat=Array.from({length:grains},()=>[make(),make(),make()]),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(at,3))
 const dust=new T.Points(geo,new T.PointsMaterial({color:0x9da6ae,size:.035,transparent:true,opacity:0,depthWrite:false}));dust.frustumCulled=false;root.add(dust)
 root.traverse(o=>{o.userData.whole=true;if(o.isMesh)o.castShadow=false})
 const last={},low={};let laid='',where=null,shaken=-99,span=null
 const lay=(deck,id)=>{
   const v=volume(id);span=v;if(!v)return
   const rand=rng(deck*977+id*131+17),wide=v.high[0]-v.low[0],long=v.high[2]-v.low[2],pick=(clear)=>{
     let x=0,z=0;for(let i=0;i<24;i++){x=v.low[0]+wide*(.1+.8*rand());z=v.low[2]+long*(.1+.8*rand());if(!clear||inside.canMove(x,z,deck))break}return [x,z]}
   inside.levels[deck].add(root)
   for(const o of ceiling){const [x,z]=pick(false);o.g.position.set(x,0,z);o.g.rotation.y=rand()*tau}
   showers.forEach((o,i)=>{const {x,z}=ceiling[i].g.position;o.g.position.set(x,HEIGHT-.3,z)})
   // Fires keep to the walls and furniture, so there is always a way through.
   for(const o of fires){let best=null,score=-1;for(let i=0;i<7;i++){const [x,z]=pick(true),edge=Math.max(Math.abs((x-v.low[0])/wide-.5),Math.abs((z-v.low[2])/long-.5));if(edge>score){score=edge;best=[x,z]}}o.g.position.set(best[0],0,best[1])}
   for(let i=0;i<130;i++){const [x,z]=pick(true),s=.03+rand()**3*.16;form.position.set(x,s*.2,z);form.rotation.set((rand()-.5)*.5,rand()*tau,(rand()-.5)*.5);form.scale.set(s*(1+rand()),s,s);form.updateMatrix();litter.setMatrixAt(i,form.matrix)}
   litter.instanceMatrix.needsUpdate=true
 }
 const out={level:0,strain:0,at:null}
 return {root,update(s,p,dt,here){
   for(const k in s.frame.hp){if(s.frame.hp[k]<(low[k]??100)-1)last[k]=s.t;low[k]=s.frame.hp[k]}
   const section=here>=0?sectionOf(p.deck,here):null,hp=section?s.frame.hp[section]:100
   const ruin=section?smooth((56-hp)/50):0,age=s.t-(last[section]??-999),t=s.t
   out.level=out.strain=0;out.at=null
   if(s.hit>.6&&t-shaken>.7)shaken=t
   const shock=Math.exp(-(t-shaken)*.55)*(here>=0?1:0)
   root.visible=ruin>.01||shock>.03;if(!root.visible)return out
   const key=p.deck+'/'+here;if(key!==laid){laid=key;lay(p.deck,here)}
   if(!span){root.visible=false;return out}
   const heel=s.heel.z
   ceiling.forEach((o,i)=>{o.g.visible=ruin>.12+i*.13;o.hang.rotation.set(.05*Math.sin(t*1.3+o.k*9)*(.3+shock*3),0,-heel*.8+.05*Math.sin(t*1.7+o.k*5)*(.3+shock*3))})
   showers.forEach((o,i)=>{const on=ruin>.2+i*.2&&((t*(.7+i*.13)+i*.37)%(2.1+i*.5)<.55||shock>.5);o.s.update(t+i*.3,on,i===1)})
   // Fires burn down over a minute or two, sooner once the section is being repaired.
   const burn=ruin*Math.exp(-age/70),down=inside.people.all.filter(a=>a.down&&a.d===p.deck);let hot=null,near=1e9
   fires.forEach((o,i)=>{
     // Never where someone is lying.
     const k=down.some(a=>Math.hypot(a.g.position.x-o.g.position.x,a.g.position.z-o.g.position.z)<2)?0:clamp(burn*1.5-i*.17,0,1)*(.86+.14*Math.sin(t*3+o.k*8));o.g.visible=k>.03||ruin>.3+i*.12;o.f.o.visible=o.side.o.visible=o.glow.visible=k>.03
     for(const [u,m] of [[o.f.uniforms,1],[o.side.uniforms,.85]]){u.power.value=k*m;u.time.value=t}
     o.glow.material.opacity=k*.26*(.75+.25*Math.sin(t*17+o.k*9))
     const {x,z}=o.g.position,d=Math.hypot(x-p.x,z-p.z);if(k>.05&&d<near){near=d;hot=[x,.8-6*p.deck,z];out.level=k*clamp(1.25-d/14,.15,1)}
   })
   out.at=hot;out.strain=ruin*.95
   haze.forEach(({o,k,q,r},i)=>{
     const u=(t*.018*(1+r)+k)%1,w=span.high[0]-span.low[0],l=span.high[2]-span.low[2];o.visible=ruin>.05
     o.position.set(span.low[0]+w*((q+.06*Math.sin(t*.2+i))%1),3.15+r*.9,span.low[2]+l*u);o.scale.setScalar(2.6+r*2.4);o.material.rotation=t*.03*(r-.5)+i;o.material.opacity=.34*ruin*Math.sin(u*PI)
   })
   litter.count=Math.round(130*Math.min(1,ruin*1.4))
   dust.visible=shock>.03;if(dust.visible){
     const since=t-shaken;dust.material.opacity=.75*shock
     seat.forEach(([a,b,c],i)=>{const fall=Math.max(0,since-c*.5);at[i*3]=span.low[0]+(span.high[0]-span.low[0])*a+.1*Math.sin(t+i);at[i*3+1]=Math.max(.03,HEIGHT-.05-(.35+c)*fall-.5*fall*fall*c);at[i*3+2]=span.low[2]+(span.high[2]-span.low[2])*b})
     geo.attributes.position.needsUpdate=true}
   return out
 }}
}
