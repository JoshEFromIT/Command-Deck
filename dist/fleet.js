// Draws a battle: the attacking ships and everything in flight. Models are built once, ahead of
// time or when they are first needed, and then reused, so no battle allocates while it is fought.
import {T,V,PI,tau,group,rng,lit,finish,mesh,box,cyl,ring,halo,bake,screenColor} from './art.js'
import {sweep} from './skin.js'
import {plated} from './plating.js'
import {kestrel} from './kestrel.js'
import {warhead} from './ordnance.js'
import {brittle} from './breakup.js'

const additive=(color,opacity=1)=>lit(color,{transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
const bubble=()=>new T.ShaderMaterial({uniforms:{alpha:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'varying vec3 N,E;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;E=-p.xyz;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 N,E;uniform float alpha;void main(){float f=1.-max(dot(normalize(N),normalize(E)),0.);gl_FragColor=vec4(.8,.36,.1,alpha*(.02+pow(f,2.8)*.6));${screenColor}}`})

// Shrike assault cruiser, bow +Z, 46 m long. Two armoured prongs cradle the siege emitter; the
// hangar mouths open between them and the engine block.
function shrike(parent){
 const g=group(parent),body=group(g),rand=rng(4417),glows=[],wounds=[]
 const shell={metalness:.55,roughness:.5,clearcoat:.1,weave:.3,contrast:.4}
 const plate=plated({...shell,color:0x4c4640,scale:.5}),dark=plated({...shell,color:0x23242a,scale:.4}),rust=plated({...shell,color:0x71291b,scale:.6}),bare=finish(0x14161b,.6,.5),bone=finish(0x9d917c,.35,.55)
 const windows=lit(0xffb27a),hot=lit(0xff6a38),engine=lit(0xffa06a)
 // Eight-sided sections, wider than tall, with the shoulder line above the middle.
 const shape=[[-.55,1],[.55,1],[1,.34],[.86,-.46],[.42,-1],[-.42,-1],[-.86,-.46],[-1,.34]]
 const forge=(m,side,rows)=>sweep(body,m,rows.map(([x,y,z,w,h])=>shape.map(([a,b])=>[x*side+a*w,y+b*h,z])))
 // Keel and dorsal armour.
 forge(dark,1,[[0,.2,-21,3.2,2],[0,.1,-17,5.2,2.8],[0,0,-9,5.6,2.9],[0,-.2,-1,4,2.3],[0,-.3,6,2.4,1.5],[0,-.3,9.5,1.5,1]])
 forge(plate,1,[[0,2.3,-19.5,2.6,1.1],[0,2.9,-14,3.9,1.5],[0,2.6,-6,3.6,1.3],[0,1.6,2,2.3,.9],[0,.9,7,1.1,.5]])
 forge(plate,1,[[0,-2.4,-16,3.4,1.1],[0,-2.7,-8,3.2,1.1],[0,-1.9,1,1.9,.7]])
 // Command tower, set well aft behind a stepped glacis.
 forge(rust,1,[[0,4.4,-15.5,1.9,.9],[0,4.9,-12.5,2,1.1],[0,4.2,-8.6,1.3,.6]])
 forge(plate,1,[[0,6.1,-14.8,1.1,.8],[0,6.5,-12.8,1.3,.8],[0,6,-10.9,.9,.4]])
 for(let i=0;i<9;i++)box(body,windows,-1+i*.25,6.3,-10.92+Math.abs(i-4)*.035,.15,.09,.05)
 for(const s of [-1,1]){
   // Prongs: swept shoulders running forward into armoured rams.
   forge(plate,s,[[5.2,.5,-15,2.4,1.5],[8.8,.7,-8,3.4,1.7],[9.8,.4,1,2.9,1.6],[7.6,.1,11,2.1,1.35],[5,-.1,19.5,1.1,.9],[3.9,-.2,23.5,.28,.34]])
   forge(rust,s,[[9.1,2,-7,2.1,.7],[10,1.75,1,1.8,.7],[7.8,1.2,10.5,1.2,.55],[5.4,.65,18,.6,.3]])
   forge(dark,s,[[8.6,-1.1,-8,2.5,.9],[9.3,-1.2,2,2.1,.8],[7.2,-1.1,10.5,1.4,.6]])
   // Swept fins above and below.
   forge(plate,s,[[7.4,3.2,-15.5,.3,1.9],[7.9,3,-10,.42,1.5],[8.5,2.2,-4.5,.2,.3]])
   forge(dark,s,[[6.6,-3.5,-14.5,.26,1.6],[7,-3.2,-9.5,.34,1.2],[7.5,-2.4,-5,.16,.2]])
   // Hangar mouth, lit from inside.
   box(body,bare,s*5.35,-.1,-3.2,2,1.55,6.4);box(body,hot,s*4.36,-.1,-3.2,.03,.9,5.2);for(let i=0;i<6;i++)box(body,bone,s*4.33,-.1,-5.5+i*.95,.06,1.2,.07)
   // Engine block: two bells a side.
   for(const [x,y,r] of [[3.1,.4,1.35],[6.2,.6,1]]){
     cyl(body,bare,s*x,y,-20.6,r*.82,r,2.6,28,-PI/2);ring(body,bone,s*x,y,-21.9,r,.09,0,tau,28);cyl(body,engine,s*x,y,-21.86,r*.7,r*.7,.05,28,PI/2)
     glows.push(halo(g,s*x,y,-22.4,r*5,r*5,0xff7a3c,.7))
   }
   // Turrets along the prongs.
   for(let i=0;i<4;i++){const z=-6+i*5.4,x=9.7-Math.max(0,i-1)*1.45;cyl(body,dark,s*x,2.55-i*.36,z,.42,.56,.42,12);for(const k of [-1,1])cyl(body,bone,s*x+k*.17,2.68-i*.36,z+.75,.05,.065,1.3,8,PI/2)}
   // Rows of lit ports.
   for(let i=0;i<34;i++)if(rand()>.25)box(body,windows,s*(12.1-Math.abs(i-15)*.082),.98,-9+i*.52,.05,.075,.16)
   for(let i=0;i<3;i++)wounds.push(halo(g,s*(4+i*2.4),1.8-i*.5,-9+i*8,4.5,4.5,0xff6a22,0))
   halo(g,s*3.9,-.2,23.7,1.6,1.6,0xff5038,.7)
 }
 // Surface machinery, finest detail nearest the spine.
 const kit=new T.InstancedMesh(new T.BoxGeometry(),dark,420),m=new T.Matrix4(),q=new T.Quaternion()
 for(let i=0;i<420;i++){
   const top=i%3,z=-19+rand()*24,x=(rand()-.5)*(top===2?6:7.4),y=top===2?-3.55:Math.abs(x)<1.7&&z<-8?5.2:3.85-Math.abs(x)*.42-Math.max(0,z+6)*.13
   kit.setMatrixAt(i,m.compose(V(x,y,z),q.setFromEuler(new T.Euler(0,0,top===2?0:-x*.08)),V(.12+rand()*.5,.1+rand()*.26,.14+rand()*.9)))
 }
 kit.userData.keep=true;kit.castShadow=true;g.add(kit)
 // Siege emitter: coils round a core, slung between the prongs.
 cyl(body,bare,0,-.3,11.5,.6,1.25,6,24,PI/2);for(let i=0;i<7;i++)ring(body,i%2?bone:bare,0,-.3,9.4+i*.85,1.18-i*.09,.13,0,tau,28)
 cyl(body,hot,0,-.3,14.55,.34,.34,.06,20,PI/2)
 bake(body)
 const charge=halo(g,0,-.3,15,1,1,0xffb070,0),shield=mesh(g,new T.SphereGeometry(1,40,24),bubble(),0,.4,0);shield.scale.set(17,9.5,27)
 return {g,reach:15,muzzles:[V(9.8,2.6,2),V(-9.8,2.6,2),V(6,1.6,13),V(-6,1.6,13)],siege:V(0,-.3,15),update(h,s){
   shield.visible=h.block&&h.flare>.01;shield.material.uniforms.alpha.value=h.flare
   const hurt=1-h.hull/h.most.hull
   wounds.forEach((o,i)=>{const on=hurt>.18+i*.11;o.visible=on;o.material.opacity=on?(.3+.35*Math.sin(s.t*11+i*2.1))*hurt:0})
   glows.forEach((o,i)=>o.material.opacity=(.35+.12*Math.sin(s.t*19+i))*h.parts.drive/100)
   charge.visible=h.mode==='siege';if(charge.visible){const k=h.charge;charge.material.opacity=k;charge.scale.setScalar(2+11*k*k+Math.sin(s.t*40)*k)}
 }}
}
// Boarding pod: a clamp-nosed cylinder with a hot engine.
function pod(parent){
 const g=group(parent),body=group(g),hull=finish(0x3b3a3c,.6,.45),rust=finish(0x7c2d1d,.4,.5)
 cyl(body,hull,0,0,0,.72,.82,3.2,18,PI/2);cyl(body,rust,0,0,.6,.86,.86,.5,18,PI/2);cyl(body,hull,0,0,1.8,.4,.72,.6,18,PI/2)
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;box(body,rust,Math.cos(a)*.62,Math.sin(a)*.62,2.15,.2,.2,.9,0,0,a)}
 bake(body);const glow=halo(g,0,0,-1.9,3.4,3.4,0xff8040,.9)
 return {g,reach:3,muzzles:[V()],update(h,s){glow.material.opacity=.7+.3*Math.sin(s.t*31)}}
}
const makers={shrike,pod,kestrel:parent=>{
 const k=kestrel(parent)
 // The duel's model reads one ship's state; give it this ship's.
 return {g:k.g,reach:6,muzzles:k.ports,update(h,s){k.update({t:s.t,n:h.id,incoming:'',eta:9,enemy:100*h.hull/h.most.hull,enemyBlock:h.block,enemyFlare:h.flare})}}
}}

export function fleet(fx,{ray,align}){
 const hangar={kestrel:[],shrike:[],pod:[]},crew=new Map(),bolts=Array.from({length:10},()=>ray(0xff4a24)),darts=[],lance=ray(0xff7a3a)
 const aimLine=ray(0xff3820),face=V(),at=V(),gun=V(),end=V(),look=new T.Matrix4(),turn=new T.Quaternion(),origin=V(),up=V(0,1,0)
 const build=kind=>{
   const ship=makers[kind](fx);ship.g.visible=false;ship.shatter=kind==='pod'?()=>{}:brittle(ship.g,kind==='shrike'?-4:0,kind==='shrike'?1.6:1)
   hangar[kind].push(ship);return ship
 }
 const place=h=>{
   let ship=crew.get(h.id)
   if(!ship){ship=hangar[h.kind].find(o=>!o.busy)||build(h.kind);ship.busy=true;crew.set(h.id,ship)}
   return ship
 }
 const clear=()=>{for(const o of [...bolts,lance,aimLine])o.visible=false;for(const d of darts)d()}
 let was=false
 return {active:false,target:V(),struck:V(),
 // Builds one ship of a kind there is none of yet, so that it is there when trouble comes.
 muster(){const kind=Object.keys(makers).find(k=>!hangar[k].length);if(kind)build(kind);return !!kind},
 update(s,dt,indoors){
   const b=s.battle;this.active=!!b
   if(!b){if(was){clear();for(const o of crew.values()){o.busy=false;o.g.visible=false}crew.clear()}was=false;return}
   was=true
   const present=[...b.hostiles,...b.wrecks]
   for(const [id,o] of crew)if(!present.some(h=>h.id===id)){o.busy=false;o.g.visible=false;crew.delete(id)}
   clear()
   for(const h of present){
     const o=place(h);o.g.visible=true;const broken=h.dead>=h.last;if(o.broken!==broken){o.broken=broken;if(!broken)o.shatter(null)}
     o.g.position.set(...b.local(h,s))
     face.set(...b.toward(h,s));look.lookAt(face,origin,up);turn.setFromRotationMatrix(look)
     // Bank into turns: the roll follows how fast the nose is swinging.
     const swing=o.last?face.x*o.last.z-face.z*o.last.x:0;(o.last??=V()).copy(face);o.roll=(o.roll||0)+(Math.max(-.9,Math.min(.9,-swing/Math.max(.001,dt)*1.1))-(o.roll||0))*Math.min(1,dt*2.2)
     if(h.dead!==undefined)o.roll+=h.dead*(h.most.capital?.05:.3)*Math.sin(h.id*7)
     o.g.quaternion.copy(turn).multiply(turn.setFromAxisAngle(fwd,o.roll));if(broken)o.shatter(h.dead-h.last);else o.update(h,s)
     if(h.id===b.target)this.target.copy(o.g.position)
     if(h.mode==='siege'&&h.charge>.25){gun.copy(o.siege).applyQuaternion(o.g.quaternion).add(o.g.position);align(aimLine,gun,end.set(0,0,-3));aimLine.scale.x=aimLine.scale.z=.25+.35*h.charge*Math.abs(Math.sin(s.t*(8+20*h.charge)))}
   }
   let bolt=0,dart=0
   for(const shot of b.shots){
     if(shot.age<0)continue
     const o=crew.get(shot.by),t=Math.min(1,shot.age/shot.duration)
     end.set(...shot.point.p);if(indoors)end.z=-12.5
     if(shot.evade>=1)end.add(V(-15,7,3))
     if(o)gun.copy(shot.kind==='siege'?o.siege:o.muzzles[shot.id%o.muzzles.length]).applyQuaternion(o.g.quaternion).add(o.g.position);else gun.set(...shot.from)
     if(shot.kind==='siege'){align(lance,gun,end);lance.scale.x=lance.scale.z=(indoors?2.2:3.4)*Math.sin(PI*Math.min(1,.15+t))}
     else if(shot.kind==='lance'){if(t>.35&&bolt<bolts.length){const q=bolts[bolt++];align(q,gun,end);q.scale.x=q.scale.z=1.5*Math.sin(PI*(t-.35)/.65)}}
     else if(shot.kind==='barrage'){if(bolt<bolts.length){const q=bolts[bolt++];at.lerpVectors(gun,end,t);align(q,at,gun.lerp(end,Math.min(1,t+.09)));q.scale.x=q.scale.z=1.2}}
     else{
       if(!darts[dart])darts.push(warhead(fx,true))
       const from=shot.muzzle||=gun.clone();darts[dart++](from,end,t,shot.id%2?1:-1)
     }
     if(t>.9)this.struck.copy(end)
   }
 }}
}
const fwd=V(0,0,1)
