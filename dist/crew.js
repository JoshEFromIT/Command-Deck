// The ship's company. Bodies are scanned people with motion-captured movement (see credits.txt).
// Paths and posts are plain data, so routes and doors work before any model has loaded.
import {T,V,PI,group,rng} from './art.js'
import {model,arrived} from './models.js'
import {soon} from './supply.js'
import {clamp,room} from './ship.js'
import {volumes} from './rooms.js'
import {rise,free as open,FIRST,ashore} from './floors.js'
import {company,nameOf} from './company.js'
import {plan} from './passage.js'

export const roster=[
 ['Elias Vale','Chief engineer','Engines','drive',6],
 ['Nia Okafor','Flight director','Navigation','nav',0],
 ['Mara Ellis','Medical officer','Life support','air',4],
 ['Arun Desai','Weapons officer','Weapons','guns',16],
 ['Hana Park','Science officer','Survey','science',14],
 ['Jon Bell','Chief of security','Shield grid','field',16],
 ['Freya Byrne','Hangar chief','Shuttles','bay',15],
 ['Mateo Cruz','First officer','Hull','hull',0]
]
const women=new Set([1,2,4,6])
const strideSpeed={walk:1.34,run:2.36}      // metres per second the clips were captured at
const walkClip=speed=>speed>1.8?'run':'walk'

// Where everyone is. A post has a clip and a heading; a round has waypoints.
export const posts=[
 // deck, x, z, officer, {clip, yaw} or {round}
 [0,-1.62,22,4,{clip:'work',yaw:PI,sit:true}],
 [0,1.62,22,1,{clip:'work',yaw:PI,sit:true}],
 [0,6.84,24.08,3,{clip:'work',yaw:PI/2,sit:true}],
 [0,-6.84,19.72,7,{clip:'work',yaw:-PI/2,sit:true}],
 [0,-1,28.7,2,{round:[[-1.9,28.6],[-4.2,28.4],[-5.75,27.2],[-5.75,26],[-5.75,27.2],[-1.9,28.7],[.58,29.6],[.58,35],[-.6,35],[-.6,31.4]]}],
 [0,5.6,27.6,5,{round:[[2.2,28.6],[5.7,27.6],[5.75,26],[5.7,27.6],[2.2,28.6],[-1,28.8]]}],
 [1,1,11,6,{round:[[.82,15],[6,15],[8.75,15],[5,15],[.81,15],[.81,31],[6.4,31],[10.8,31],[.8,31],[.81,11]]}],
 [1,-.71,33,2,{round:[[-.7,31],[-9,31],[-4.5,31],[-.71,31],[-.71,9],[-.71,36]]}],
 [1,11,15,7,{round:[[13,15],[10,15],[8,14],[8,16],[10,15]]}],
 [1,8.8,27,4,{round:[[9.22,27],[9.22,35],[9.22,31],[12,31],[9.22,31]]}],
 [1,-9,29,1,{round:[[-9,25],[-9,34],[-9,31],[-13,31],[-9,31]]}],
 [2,1,27,0,{round:[[4.71,25],[6.47,21],[4,15],[0,14.53],[-4,15],[-6.49,21],[-4.9,25],[1,27],[.71,35],[.72,27]]}],
 [2,-3.56,24.45,5,{clip:'work',yaw:PI-.35}],
 [2,3.92,24.92,6,{clip:'work',yaw:PI+.42}],
 [0,30.4,37.77,3,{clip:'idle',yaw:-1.68}],
 [0,24,32,1,{round:[[23,35],[25,38],[29,38],[29,32],[24,32]]}],
 [0,23.5,36,5,{round:[[23.6,39],[23.6,32],[28,32],[23.5,32]]}]
]
const spine=[[.7,28],[1.94,24.4],[2.24,14.5],[-2.24,14.5],[-2.24,25],[-.7,28],[-.7,37],[.7,37]]
const aisle=[[8.23,25],[8.23,14],[8.23,20]]
for(const [deck,a,b] of [[3,4,1],[4,6,0],[5,3,5]]){
 posts.push([deck,1,34,a,{round:spine}],[deck,8.23,16.3,b,{round:aisle}])
}

// SkinnedMesh.clone keeps the original skeleton. Each copy needs its own bones to move alone.
function cloneRig(source){
 const copy=source.clone(true),twin=new Map(),from=[],to=[]
 source.traverse(o=>from.push(o));copy.traverse(o=>to.push(o))
 from.forEach((o,i)=>twin.set(o,to[i]))
 // Body, head and hair hang on the same bones, so they share one: it is worked out and sent once.
 const made=new Map(),bones=s=>made.get(s)||made.set(s,new T.Skeleton(s.bones.map(b=>twin.get(b)),s.boneInverses)).get(s)
 to.forEach((o,i)=>{if(o.isSkinnedMesh)o.bind(bones(from[i].skeleton),from[i].bindMatrix)})
 return copy
}
// The clips were captured on one skeleton. Scale the hip height so other people's feet stay down.
// Only that is a body's own: every turn of a joint is shared by the whole crew.
const gaits=new Map()
function gait(id,clips,ratio){
 if(!gaits.has(id))gaits.set(id,clips.map(c=>new T.AnimationClip(c.name,c.duration,c.tracks.map(t=>{
   if(!t.name.endsWith('.position'))return t
   const own=t.clone();own.values=own.values.map(v=>v*ratio);return own
 }))))
 return gaits.get(id)
}

// Residents wear their own clothes. Each piece of a uniform is one flat colour, so the dye finds
// it by how light it is, swaps in another and keeps the folds. Skin is warm and is left alone.
// How light the yoke is differs from uniform to uniform. The one of number 5 is so close to the rest
// of the jacket that its folds would change sides, so that jacket gets one colour.
const yokes=[.2,.62,.083,.2,.2,.083,.118,.62]
const cloth=[[0x5a3b2c,0x24272e],[0x37564a,0x2b2a28],[0x7a7466,0x1f2836],[0x6b2f33,0x2a2c33],[0x2f4a6b,0x3a3630],[0x8a6f45,0x22262b],[0x4a4656,0x1d1f24],[0xb4aa98,0x30363f],[0x43586a,0x4a4238],[0x6d5a6e,0x24262c]],worn=new Map()
function dyed(material,k,id){
 const key=material.uuid+k%cloth.length;if(worn.has(key))return worn.get(key)
 const m=material.clone(),[top,legs]=cloth[k%cloth.length].map(c=>new T.Color(c)),second=k%3||id===5?top:top.clone().lerp(new T.Color(0xd8d2c4),.55)
 m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{topC:{value:top},legC:{value:legs},twoC:{value:second},yoke:{value:yokes[id]}})
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 topC,legC,twoC;uniform float yoke;').replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.5,.2)),cloth=smoothstep(.012,-.004,c.r-c.b);
   float usual=mix(mix(mix(.016,.033,smoothstep(.017,.029,l)),yoke,smoothstep(.036,yoke*.9,l)),.62,smoothstep(min(yoke*1.5,.44),.45,l));
   vec3 dye=mix(mix(legC,topC,smoothstep(.0195,.0235,l)),twoC,smoothstep(.048,.06,l));
   diffuseColor.rgb=mix(c,clamp(dye*clamp(l/usual,.5,1.3),0.,.85),cloth);}`)}
 m.customProgramCacheKey=()=>'dyed';worn.set(key,m);return m
}
class Actor{
 constructor(level,[d,x,z,id,{clip='idle',yaw=0,round=null,sit=false,calls=null,civil=false,coat=0,y=0,name,says}],random){
   Object.assign(this,{d,id,path:round,duck:0,rest:clip,sit,i:0,wait:0,pace:0,turn:0,nod:0,adrift:0,name:roster[id][0],home:[x,z,yaw],calls,civil,coat,says,up:y,own:!!name});if(name)this.name=name
   // Stands on the deck wherever the deck happens to be; everything else is relative to that.
   this.stand=group(level,0,rise(x,z,d)+y,0);this.stand.userData.keep=true;this.g=group(this.stand,x,0,z);this.g.rotation.y=yaw
   this.g.scale.setScalar(.985+random()*.03)
   this.offset=random()*9
   // The bridge crew is met first, then whoever works on the smaller decks.
   const rank=d===0&&x<17?soon.bridge:d<FIRST?soon.near:soon.later,fetched=file=>model('assets/crew/'+file+'.glb',rank)
   Promise.all([fetched('crew-'+id),fetched('moves-'+(women.has(id)?'f':'m'))]).then(([body,moves])=>{this.dress(body.scene,moves);arrived.push([this.g,rank])}).catch(e=>console.warn('Crew model unavailable',e.message))
 }
 dress(scene,moves){
   const body=cloneRig(scene);body.scale.setScalar(.01)
   body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material.envMapIntensity=.6;if(this.civil&&o.material.name==='body')o.material=dyed(o.material,this.coat,this.id)}})
   const hip=o=>o.getObjectByName('Bip01').position.y||1
   const ratio=hip(scene)/hip(moves.scene)
   this.mixer=new T.AnimationMixer(body);this.clips={}
   for(const c of gait(this.id,moves.animations,ratio))this.clips[c.name]=this.mixer.clipAction(c)
   this.bones=Object.fromEntries(['Neck','Head','Spine1','L_UpperArm','R_UpperArm','L_Thigh','R_Thigh','L_Calf','R_Calf'].map(n=>[n,body.getObjectByName('Bip01_'+n)]))
   this.g.add(body);this.body=body
   this.play(this.rest,0);this.mixer.update(this.offset)
 }
 play(name,fade=.32){
   const next=this.clips[name];if(this.now===next)return
   next.reset().setEffectiveWeight(1).play()
   if(this.now&&fade)next.crossFadeFrom(this.now,fade,false);else this.now?.stop()
   this.now=next
 }
 // Move along the round. Returns the speed reached this frame.
 walk(dt,s,prox,near){
   if(this.duck>.35)return 0
   const at=this.g.position,[px,pz]=this.path[this.i],dx=px-at.x,dz=pz-at.z,r=Math.hypot(dx,dz)
   if(near&&prox<1.66&&!s.alert&&!this.leaving){this.wait=.23;return 0}
   if(this.wait>0){this.wait-=dt;return 0}
   if(r<.08){this.i=(this.i+1)%this.path.length;if(this.i%3===0&&!s.alert)this.wait=1.5+3*((this.offset*7+this.i*.37)%1);return 0}
   const speed=(s.alert&&!ashore(this.d)||this.leaving&&!s.hab.list[this.d]?.power?2.3:1.18)*(1-.49*s.hit*s.energy),step=Math.min(speed*dt,r)
   const swing=Math.atan2(dx,dz)-this.g.rotation.y
   this.g.rotation.y+=Math.atan2(Math.sin(swing),Math.cos(swing))*-Math.expm1(-dt*7)
   at.x+=dx/r*step;at.z+=dz/r*step
   return speed
 }
 // Turns a list of places to call at into a path round the furniture.
 survey(){
   const can=(x,z)=>open(x,z,this.d),path=[];let from=[this.g.position.x,this.g.position.z];this.search=2
   for(const to of [...this.calls.slice(1),this.calls[0]]){const leg=plan(can,...from,...to);if(!leg)continue;path.push(...leg);from=to}
   if(path.length>1)this.path=path;else this.calls=null
 }
 // Residents come and go with the ship's day and leave when there is trouble; anyone still on a
 // deck without air goes down. Returns true while they are somewhere else.
 settleIn(dt,s,p,prox){
   const deck=s.hab.list[this.d],at=this.g.position
   if(deck.air<24&&!this.down&&!this.adrift&&!this.air&&!this.away&&!this.gone){this.gasp=(this.gasp||0)+dt;if(this.gasp>1+this.offset*.6){this.drop(deck.air<12,(this.offset*.37)%1);this.gasp=0}return false}
   const want=this.own?!deck.clear:this.civil?deck.civil>(this.coat%7+.5)*3&&!deck.clear:deck.people>4&&!deck.clear
   if(this.gone){this.g.visible=false;if(want&&prox>9&&(this.gone+=dt)>4){this.gone=0;at.set(this.home[0],0,this.home[1]);this.g.rotation.y=this.home[2];this.sit=this.wasSit;this.path=this.wasPath||null;this.i=0}return true}
   if(!want&&!this.leaving&&!this.down&&!this.adrift&&!this.air){this.hurry=(this.hurry||0)+dt;if(this.hurry>this.offset*.7){this.hurry=0;const way=open(at.x,at.z,this.d)?[at.x,at.z]:[...Array(12)].map((_,i)=>[at.x+Math.sin(i*.52)*1.1,at.z+Math.cos(i*.52)*1.1]).find(q=>open(q[0],q[1],this.d))
     const out=way&&plan((a,b)=>open(a,b,this.d),...way,0,38.6);this.wasSit=this.sit;this.wasPath=this.path
     if(out){at.set(way[0],0,way[1]);this.sit=false;this.path=[...out,[0,41]];this.i=0;this.wait=0;this.leaving=true}else if(prox>9)this.gone=.01}}
   if(this.leaving&&(at.z>40.2||prox>26)){this.leaving=false;this.gone=.01}
   return false
 }
 // Folds a standing clip into a chair: the arms keep working while hips and knees bend.
 settle(){
   const {L_Thigh,R_Thigh,L_Calf,R_Calf}=this.bones
   L_Thigh.rotateZ(1.42);R_Thigh.rotateZ(1.42);L_Calf.rotateZ(-1.36);R_Calf.rotateZ(-1.36);this.body.position.y=-.4
 }
 // Turn the head toward the captain, and brace the body when the ship is hit.
 pose(dt,watch,turn,brace,t,duck=0){
   const k=-Math.expm1(-dt*5),{Neck,Head,Spine1}=this.bones
   this.turn+=((watch?clamp(turn,-1.1,1.1):0)-this.turn)*k
   // Bip bones point along X, so a yaw is a rotation about their local X axis.
   Neck.rotateX(-this.turn*.4);Head.rotateX(-this.turn*.55)
   if(brace>.01)Spine1.rotateZ(brace*(.24+.06*Math.sin(t*31)))
   // Close to a blast: down on bent knees with the head tucked in.
   if(duck>.01){
     const {L_Thigh,R_Thigh,L_Calf,R_Calf}=this.bones;if(!this.sit){L_Thigh.rotateZ(duck*.85);R_Thigh.rotateZ(duck*.6);L_Calf.rotateZ(-duck*1.3);R_Calf.rotateZ(-duck*1.1);this.body.position.y=-.16*duck}
     Spine1.rotateZ(duck*.5);Neck.rotateZ(duck*.3)
   }
 }
 // Weightless and pulled along: arms and legs trail and grasp.
 flail(t){
   const b=this.bones,k=this.air?.75:Math.min(1,this.adrift*3),w=t*(this.air?2.6:7)+this.offset
   b.L_UpperArm.rotateY(k*(.9+.5*Math.sin(w)));b.R_UpperArm.rotateY(-k*(.9+.5*Math.cos(w*1.1)))
   b.L_Thigh.rotateZ(k*(.5+.45*Math.sin(w*.8)));b.R_Thigh.rotateZ(k*(.2-.5*Math.sin(w*.9)))
   b.L_Calf.rotateZ(-k*(.6+.3*Math.cos(w)));b.R_Calf.rotateZ(-k*(.7+.3*Math.sin(w)))
 }
 // Taken by the air: across the room, through the hole and away from the ship.
 swept(dt){
   const h=this.hole,at=this.g.position,dx=h.x-at.x,dy=h.y-.9-at.y,dz=h.z-at.z,out=[-Math.sin(h.yaw),-Math.cos(h.yaw)],v=this.v,gone=this.through
   this.adrift+=dt
   if(!gone){
     // Heels drag at first; then the feet leave the deck.
     const far=Math.hypot(dx,dy,dz)||1,pull=Math.min(26,4+30/far)*Math.min(1,this.adrift*1.4)
     v.x+=dx/far*pull*dt;v.y+=(this.adrift>.35?dy/far*pull*1.3:0)*dt;v.z+=dz/far*pull*dt
     if(far<.75)this.through=true
   }else{v.x+=out[0]*dt*5;v.z+=out[1]*dt*5}
   at.addScaledVector(v,dt);if(at.y<0)at.y=0
   this.spin+=dt*(gone?1.2:Math.min(1,this.adrift)*2.4)
   this.g.rotation.set(this.spin*.8,this.yaw0+this.spin*.35,this.spin*.5)
   if(this.adrift>9)this.lost=true
 }
 // Knocked off their feet. Some get up again when help has come.
 drop(dead,k){this.down={t:0,dead,face:k<.5?-1:1,roll:(k*7%1-.5)*.7,rise:dead?1e9:26+k*30};this.pace=0}
 lie(dt){
   const o=this.down,u=clamp(o.t/.75,0,1),v=clamp((o.t-o.rise)/2.4,0,1),k=u*u*(3-2*u)*(1-v*v*(3-2*v)),b=this.bones;o.t+=dt
   this.g.rotation.set(k*o.face*PI/2,this.g.rotation.y,k*o.roll*.4,'YXZ');this.g.position.y=.15*k
   b.L_UpperArm.rotateY(k*(.7+o.roll));b.R_UpperArm.rotateY(-k*(.5-o.roll));b.L_Thigh.rotateZ(k*(.35+o.roll*.5));b.L_Calf.rotateZ(-k*(.5+o.roll*.6));b.R_Calf.rotateZ(-k*.15);b.Neck.rotateX(k*o.roll)
   if(v===1){this.down=null;this.g.rotation.set(0,this.g.rotation.y,0);this.g.position.y=0;if(this.sit)this.g.position.set(this.home[0],0,this.home[1])}
 }
 // Caught by a blast: thrown backward off their feet, away from it, to land where they land.
 toss(from,k,dead){
   const at=this.g.position,dx=at.x-from.x,dz=at.z-from.z,far=Math.hypot(dx,dz)||1,push=clamp(7.5-far*.7,2.6,6.4)
   this.air={v:V(dx/far*push,3+k*1.6,dz/far*push),pitch:0,spin:-(2.2+k*1.4),dead,k};this.g.rotation.y=Math.atan2(-dx,-dz);this.adrift=0;this.down=this.posed=null;this.pace=0
 }
 // In the air, with weight or without it. Coming down, they stay down for a while.
 fly(dt,g,free,t){
   const o=this.air,at=this.g.position,v=o.v
   if(g<.5){v.multiplyScalar(Math.exp(-dt*.35));v.y+=dt*(at.y<.5?.34:at.y>1.5?-.3:.04*Math.sin(t+this.offset));o.spin*=Math.exp(-dt*.2)}else v.y-=9.8*g*dt
   const x=at.x+v.x*dt,z=at.z+v.z*dt;if(free(x,at.z,this.d))at.x=x;else v.x*=-.3;if(free(at.x,z,this.d))at.z=z;else v.z*=-.3
   at.y=Math.min(2.1,at.y+v.y*dt);o.pitch=clamp(o.pitch+o.spin*dt,-1.5,1.5)
   if(at.y<=0&&v.y<0&&g>.5){at.y=0;this.air=null;this.drop(o.dead,o.k);const face=o.pitch<0?-1:1;Object.assign(this.down,{t:.75*clamp(Math.abs(o.pitch)/1.57,.25,1),face})}
   this.g.rotation.set(o.pitch,this.g.rotation.y,g<.5?.25*Math.sin(t*.5+this.offset):0,'YXZ')
 }
 update(dt,s,p,deck,seen){
   if(this.adrift&&!this.lost)this.swept(dt)
   const at=this.g.position,dx=p.x-at.x,dz=p.z-at.z,prox=Math.hypot(dx,dz)
   if(this.lost){this.g.visible=false;return}
   if(this.d>=FIRST&&!this.up)this.stand.position.y+=(rise(at.x,at.z,this.d)-this.stand.position.y)*Math.min(1,dt*9)
   if(this.calls&&!this.path&&!(this.search=(this.search||0)-dt>0?this.search-dt:0))this.survey()
   if(this.d>=FIRST&&!ashore(this.d)&&this.settleIn(dt,s,p,prox))return
   this.duck+=(clamp((p.trembling||0)*1.4-.15,0,1)-this.duck)*-Math.expm1(-dt*(p.trembling>.3?9:2.2))
   // Nobody sees who is behind a shut door. They go on with their round, but nothing is drawn or posed.
   const unseen=seen&&!seen.has(room(at.x,at.z,deck))&&!this.adrift&&!this.air
   this.g.visible=!unseen&&(prox>.62||this.adrift>0)
   let speed=0,near=false,turn=0
   if(!this.adrift&&!this.down&&!this.air){
     near=prox<3.5&&p.walk&&room(p.x,p.z,deck)===room(at.x,at.z,deck)
     const face=Math.atan2(dx,dz)-this.g.rotation.y
     turn=Math.atan2(Math.sin(face),Math.cos(face))
     if(this.path)speed=this.walk(dt,s,prox,near&&Math.abs(turn)<1.6)
   }
   if(!this.mixer||unseen&&!this.down)return
   const talking=p.menu==='officer'&&p.officer===this.id&&prox<4.5
   const name=this.adrift||this.down||this.air?'idle':speed>.05?walkClip(speed):talking?'talk':this.path?(near?'listen':'look'):s.alert&&this.rest==='idle'?'look':this.rest
   this.play(name)
   if(strideSpeed[name])this.now.timeScale=speed/strideSpeed[name]
   this.mixer.update(this.down?0:dt)
   if(this.down||this.air)this.body.position.y=0
   else if(this.sit&&!this.adrift)this.settle()
   if(this.adrift||this.air)this.flail(s.t)
   else if(this.down){if(this.posed)for(const [b,q] of this.posed)b.quaternion.copy(q);else this.posed=Object.values(this.bones).map(b=>[b,b.quaternion.clone()]);this.lie(dt);if(!this.down)this.posed=null}
   else this.pose(dt,near&&Math.abs(turn)<2.3,turn,s.hit*s.energy,s.t,this.duck)
 }
}

export function populate(levels){
 const random=rng(135),all=posts.map(post=>new Actor(levels[post[0]],post,random))
 const walkers=all.filter(a=>a.path)
 const figures=all.map(a=>a.g)
 return {all,walkers,figures,// The people of one of the larger decks, taken on when it is first opened.
 *staff(d){for(const post of company(d)){const a=new Actor(levels[d],post,random);if(d>=FIRST&&!post[4].name)a.name=nameOf(a.coat);all.push(a);if(a.calls)walkers.push(a);figures.push(a.g);yield}},
 // `n` people go out through a hole. Those in the compartment are taken first; if the captain
 // is there to see it and the room was empty, someone who was working by the wall is.
 sweep(hole,n,seen){
   const near=all.filter(a=>a.d===hole.deck&&!a.lost&&!a.adrift&&room(a.g.position.x,a.g.position.z,a.d)===hole.room).sort((a,b)=>a.g.position.distanceTo(hole)-b.g.position.distanceTo(hole))
   for(let i=0;i<n;i++){
     let a=near[i]
     if(!seen){if(a)a.lost=true;continue}
     if(!a||a.g.position.distanceTo(V(hole.x,0,hole.z))>7.5){
       const side=random()<.5?-1:1,far=2.2+random()*1.5,along=side*(1.2+random()*1.3)
       a=new Actor(levels[hole.deck],[hole.deck,hole.x+Math.sin(hole.yaw)*far+Math.cos(hole.yaw)*along,hole.z+Math.cos(hole.yaw)*far-Math.sin(hole.yaw)*along,Math.floor(random()*8),{yaw:hole.yaw+PI}],random);a.extra=true;all.push(a);figures.push(a.g)
     }
     Object.assign(a,{hole,adrift:.001+i*.001,through:false,spin:0,yaw0:a.g.rotation.y,v:V()})
   }
 },
 // A blast in some rooms: `n` people go down, `killed` of them for good. Where nobody happened
 // to be posted, people who were working there are found on the deck.
 fall(rooms,n,killed,free){
   const inRoom=(a,d,r)=>a.d===d&&room(a.g.position.x,a.g.position.z,a.d)===r,list=all.filter(a=>!a.lost&&!a.adrift&&!a.down&&!a.air&&rooms.some(([d,r])=>inRoom(a,d,r))).sort(()=>random()-.5)
   for(let i=0;i<Math.min(n,7);i++){
     let a=list[i];const k=random()
     if(!a){
       if(all.filter(o=>o.extra).length>=14)break
       const [d,r]=rooms[i%rooms.length]||[],v=volumes[r];if(!v)break
       let x,z,ok=false;for(let j=0;j<30&&!ok;j++){x=v.x[0]+(v.x[1]-v.x[0])*(.12+.76*random());z=v.z[0]+(v.z[1]-v.z[0])*(.1+.8*random());ok=free(x,z,d)&&free(x+.5,z,d)&&free(x-.5,z,d)}
       if(!ok)continue
       a=new Actor(levels[d],[d,x,z,Math.floor(random()*8),{yaw:random()*6.28}],random);a.extra=true;all.push(a);figures.push(a.g)
     }else if(a.sit){const y=a.g.rotation.y,x=a.g.position.x-Math.sin(y)*1.05,z=a.g.position.z-Math.cos(y)*1.05;if(free(x,z,a.d))a.g.position.set(x,0,z)}
     a.drop(i<killed,k)
   }
 },
 // A blast at `from` throws the `n` people nearest to it. Where nobody was posted close by,
 // whoever had come to help is.
 hurl(d,r,from,n,free){
   const near=all.filter(a=>a.d===d&&!a.lost&&!a.adrift&&!a.down&&!a.air&&a.g.position.distanceTo(from)<6.5&&room(a.g.position.x,a.g.position.z,d)===r).sort((a,b)=>a.g.position.distanceTo(from)-b.g.position.distanceTo(from))
   for(let i=0;i<n;i++){
     let a=near[i]
     if(!a){
       if(all.filter(o=>o.extra).length>=14)break
       for(let j=0;j<24&&!a;j++){const w=random()*6.28,far=1.1+random()*1.4,x=from.x+Math.sin(w)*far,z=from.z+Math.cos(w)*far
         if(room(x,z,d)===r&&free(x,z,d)&&free(x+.4,z,d)&&free(x,z+.4,d)){a=new Actor(levels[d],[d,x,z,Math.floor(random()*8),{yaw:random()*6.28}],random);a.extra=true;all.push(a);figures.push(a.g)}}
       if(!a)continue
     }else if(a.sit){const y=a.g.rotation.y,x=a.g.position.x-Math.sin(y)*1.05,z=a.g.position.z-Math.cos(y)*1.05;if(free(x,z,d))a.g.position.set(x,0,z)}
     a.toss(from,random(),random()<.3)
   }
 },
 // A wall of fire at `at` along an axis, moving in direction `dir`, takes whoever it reaches.
 engulf(d,r,axis,at,dir,free){
   for(const a of all){const g=a.g.position,gap=(g[axis]-at)*dir
     if(a.d===d&&!a.lost&&!a.adrift&&!a.down&&!a.air&&gap>-2.5&&gap<1.4&&room(g.x,g.z,d)===r)a.toss(V(axis==='x'?at-dir*1.5:g.x,0,axis==='z'?at-dir*1.5:g.z),random(),random()<.5)}
 },
 beside:(d,{x,z},far)=>all.some(a=>a.d===d&&!a.lost&&!a.adrift&&Math.hypot(a.g.position.x-x,a.g.position.z-z)<far),
 // Without weight everyone leaves the deck; when it comes back they all arrive at once.
 drift(d,g,dt,t,free){
   for(const a of all){
     if(a.air){a.fly(dt,g,free,t);continue}
     if(g>.5||a.d!==d||a.lost||a.adrift||a.down)continue
     a.air={v:V((random()-.5)*.5,.35+random()*.4,(random()-.5)*.5),pitch:0,spin:(random()-.5)*.5,k:random(),dead:false}
   }
 },
 // Back to a full crew, once the ship has been to port or everyone is on their feet.
 muster({missing,wounded}){
   if(missing)return
   for(let i=all.length-1;i>=0;i--){const a=all[i];if(a.air)continue;if(!a.lost&&!a.adrift&&!(a.down&&!wounded)&&!(a.extra&&!a.down&&!wounded))continue
     if(a.extra){a.stand.removeFromParent();all.splice(i,1);figures.splice(i,1)}
     else{a.lost=false;a.adrift=0;a.air=a.down=a.posed=null;a.i=0;a.g.position.set(a.home[0],0,a.home[1]);a.g.rotation.set(0,a.home[2],0)}}
 },
 closest(p,camera){
   if(!p.walk||p.ground||p.out||p.route||p.seat||p.lift)return null
   let best=null,score=99
   for(const a of all){
     if(!a.g.visible||a.d!==p.deck||a.adrift||a.down||a.air||a.gone)continue
     const {x,z}=a.g.position,dist=Math.hypot(x-p.x,z-p.z)
     if(dist>3.85||room(x,z,p.deck)!==room(p.x,p.z,p.deck))continue
     const at=V(x,p.levelY+a.stand.position.y+(a.sit?1.1:1.52)*a.g.scale.y,z).project(camera)
     if(at.z<0||at.z>=1||Math.abs(at.x)>.55||Math.abs(at.y)>.72)continue
     const rank=dist+Math.abs(at.x)*2
     if(rank<score){score=rank;best={action:a.d>=FIRST?'chat':'officer',who:a,id:room(x,z,p.deck),officer:a.id,name:'Talk to '+a.name.split(' ')[0],active:true,u:(at.x+1)*.5,v:(1-at.y)*.5}}
   }
   return best
 },update(deck,s,dt,p,seen){
   for(const a of all){
     if(a.d!==deck)continue
     // Haven's people are only there while the ship is alongside.
     if(a.d===0&&a.g.position.x>17&&!p.docked){a.g.visible=false;continue}
     a.update(dt,s,p,deck,seen)
   }
 }}
}
