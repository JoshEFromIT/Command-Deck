// The ship as a structure: eight sections, the holes torn in them, and what follows from each.
// Pure state and arithmetic. The renderer draws `wounds`, the ship reads `leak` and `thrust`,
// and `events` carries one-off moments (a breach opening, a pod tearing free) to sound and sight.
import {hardpoints,lifted,frame,ring,ringAt,truss,drum,strut,pod,mirrored} from './hullform.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// zone: the ship system a hit here also harms. crew: people normally in the compartment.
// area: its plating in square units, measured from the hull surfaces.
// tears: seconds from structural failure until the section breaks away, if it can.
export const sections={
 bow:{name:'Forward saucer',tears:14,zone:'guns',crew:54,area:64},
 port:{name:'Port saucer',tears:14,zone:'hull',crew:110,area:161},
 starboard:{name:'Starboard saucer',tears:14,zone:'air',crew:58,area:161},
 bridge:{name:'Bridge module',zone:'field',crew:54,area:236},
 engineering:{name:'Engineering hull',zone:'drive',crew:152,area:378},
 spine:{name:'Engine struts',zone:'hull',crew:0,area:67},
 portPod:{name:'Port engine',zone:'drive',crew:0,area:111,sheds:-1,tears:9},
 starboardPod:{name:'Starboard engine',zone:'drive',crew:0,area:111,sheds:1,tears:9}
}
// How badly a hit can hurt her. One row decides everything that follows from a blow, so the
// battles, the damage trial and the drawing all agree on what a level means.
// blow: share of the force that counts. hole: widest opening. toll: people caught by it.
// dead: share of those who do not survive. chain: blasts that run on through the section.
// hold: how much longer containment takes. core: whether the reactor can be lost.
export const severities={
 Standard:{blow:1,hole:1.25,toll:1,dead:.25,chain:0,hold:1,core:false,note:'One hit, one hole'},
 Severe:{blow:1.3,hole:1.7,toll:1.6,dead:.35,chain:2,hold:1.5,core:false,note:'Secondary explosions · Heavier losses'},
 Catastrophic:{blow:1.7,hole:2.4,toll:2.6,dead:.45,chain:5,hold:2.2,core:true,note:'Decks torn open · Chain blasts · Reactor can go'}
}
// What a trial strike can be: name, force on the scale that `hit` takes, and a level of its own.
export const strikes=[['Light',24],['Heavy',58],['Devastating',95],['Catastrophic',100,'Catastrophic']]
// Where a chain of explosions runs to once a section has nothing left to burn.
const joins={bow:['port','starboard'],port:['bow','spine'],starboard:['bow','spine'],bridge:['engineering','bow'],engineering:['bridge','spine'],spine:['portPod','starboardPod','engineering'],portPod:['spine'],starboardPod:['spine']}
export const capacity=14                 // wounds shown at once
const plating=Object.values(sections).reduce((sum,v)=>sum+v.area,0)
const fieldDelay=4.6,bulkheadDelay=11    // seconds before an opening is closed off

// Which section a point on the hull belongs to, in the ship's own frame (bow is -z).
export function sectionAt([x,y,z]){
 const side=Math.abs(x)
 if(side>5.9&&y>1.1&&z>.7)return x<0?'portPod':'starboardPod'
 const across=(z+6.05)/.83,radius=Math.hypot(x,across)
 if(radius<9.8&&(side>2.45||z<-11.6))return Math.abs(Math.atan2(x,-across))<.72?'bow':x<0?'port':'starboard'
 if(side>2.5)return 'spine'
 return y>.15&&z<3.6?'bridge':'engineering'
}
// The skin that belongs to each section, as a surface and the ranges of u and v that are safe
// to aim at: the inverse of sectionAt.
const arc=(a,b)=>[ringAt(a,0)[0],ringAt(b,0)[0]]
const targets={
 bow:[ring,arc(-.55,.55),[.09,.23]],port:[ring,arc(-2,-1),[.14,.36]],starboard:[ring,arc(1,2),[.14,.36]],
 bridge:[truss,[.3,.62],[.14,.36]],engineering:[drum,[.3,.72],[.52,.98]],spine:[strut,[.42,.62],[.16,.32]],
 portPod:[mirrored(pod),[.3,.72],[.1,.4]],starboardPod:[pod,[.3,.72],[.1,.4]]
}
// A point and outward normal on a section, from two numbers between 0 and 1.
export function spotOn(section,a,b){
 const [s,u,v]=targets[section],at=[u[0]+(u[1]-u[0])*a,v[0]+(v[1]-v[0])*b]
 return {p:lifted(s,...at),n:frame(s,...at).n}
}
// Curvature across the ship's length, so torn plates can follow the hull they came from.
export const bend={bow:.015,port:.015,starboard:.015,bridge:.3,engineering:.24,spine:.2,portPod:.4,starboardPod:.4}

export class Structure{
 // `outside` is the pressure of the air she flies in, against that of the cabin: 0 in space, 1 at sea level.
 constructor(){this.sequence=0;this.level='Standard';this.outside=0;this.restore()}
 get rule(){return severities[this.level]}
 restore(){
   this.hp=Object.fromEntries(Object.keys(sections).map(k=>[k,100]))
   this.wounds=[];this.events=[];this.shed={};this.spent=false;this.failing={};this.dying=0;this.ended=false;this.pulse=0;this.missing=0;this.wounded=0;this.away=0;this.ferry=0;this.chains=[];this.care=0;this.t=0
   this.aboard=Object.fromEntries(Object.entries(sections).map(([k,v])=>[k,v.crew]))
 }
 // The yard makes the hull whole; it cannot bring anybody back. Personnel can only send new people.
 rebuild(){const {aboard,missing,wounded}=this;this.restore();Object.assign(this,{aboard,missing,wounded})}
 enlist(){const n=this.missing;this.missing=0;this.aboard=Object.fromEntries(Object.entries(sections).map(([k,v])=>[k,v.crew]));return n}
 emit(kind,wound,more){this.events.push({id:++this.sequence,t:this.t,kind,wound,section:wound?.section,...more});if(this.events.length>24)this.events.shift()}
 // `force` runs from 0 (a graze) to 100 (a heavy torpedo).
 // `level` overrides the ship's own damage level; a blast that is part of a chain starts no other.
 // What scrapes along her leaves a gash: `along` is its direction and `long` its length in widths.
 hit({p,n,force,section=sectionAt(p),level=this.level,chained=false,along=null,long=1,cost=1}){
   if(this.shed[section])return null
   const rule=severities[level],people=force;if(!chained)force*=rule.blow
   this.hp[section]=clamp(this.hp[section]-force*cost*(sections[section].sheds?.55:.42),0,100)
   const r=clamp(.16+force*.0115,.2,chained?1.05:rule.hole),through=force>=38||this.hp[section]<45&&force>14
   // A second hit in the same place opens the first hole wider.
   let w=this.wounds.find(o=>Math.hypot(...o.p.map((v,i)=>v-p[i]))<(o.r+r)*.62)
   if(w){w.r=Math.min(Math.max(1.7,w.r,rule.hole*!chained),Math.hypot(w.r,r*.8));w.heat=1;w.sealed='';w.open=0;if(along&&long>w.long){w.along=along;w.long=long}if(through&&!w.deep){w.deep=true;this.emit('breach',w)}}
   else{
     w={id:++this.sequence,section,p:[...p],n:[...n],r,along,long,deep:through,heat:1,open:0,sealed:'',born:this.t}
     this.wounds.push(w);if(this.wounds.length>capacity)this.wounds.splice(this.wounds.indexOf([...this.wounds].sort((a,b)=>a.deep-b.deep||a.r-b.r)[0]),1)
     this.emit(through?'breach':'scorch',w)
   }
   this.hurt(section,people,chained?severities.Standard:rule,w)
   if(through&&!chained&&rule.chain)this.chains.push({section,level,at:[...p],left:rule.chain,next:.9})
   // Nothing breaks at once. A spent section groans, blows out and burns before it lets go.
   if(this.hp[section]<=0&&sections[section].tears&&!this.failing[section]){this.failing[section]={t:0,next:.5};this.emit('failing',w)}
   if(section==='engineering'&&this.hp[section]<=0&&rule.core)this.emit('critical',w)
   return w
 }
 // Blast injures people before any air is lost. Medical returns them to duty in time.
 hurt(section,force,rule=this.rule,wound=null){
   const n=Math.min(this.aboard[section],Math.max(0,Math.floor((force-26)/24*rule.toll*4+4*((this.sequence*.618)%1)-1)))
   if(n>0){
     const killed=Math.min(n,Math.floor(n*rule.dead+(this.sequence*.382)%1))
     this.aboard[section]-=n;this.wounded+=n-killed;this.missing+=killed;this.emit('hurt',wound,{section,n,killed})
   }
   return n
 }
 lose(section,n=1,wound=null){
   n=Math.min(n,this.aboard[section]);if(n<=0)return 0
   this.aboard[section]-=n;this.missing+=n;this.emit('lost',wound,{section,n});return n
 }
 // Lifeboats: people leave a section that is about to go, a few at a time.
 abandon(section,n=12){
   n=Math.min(n,this.aboard[section]);if(n<=0)return 0
   this.aboard[section]-=n;this.away+=n;this.ferry=-14
   const at=spotOn(section,this.noise(.754),.92);this.emit('lifeboat',null,{section,n,p:at.p,out:at.n});return n
 }
 // Combat and flying report a system, not a place. Each one has a home on the hull.
 strike(zone,force){
   const {s,u,v}=hardpoints.plates[zone]||hardpoints.plates.hull,k=this.sequence*2.399,reach=Math.min(.03,.006*(1+this.sequence%4))
   const a=u+Math.cos(k)*reach,b=v+Math.sin(k)*reach
   return this.hit({p:lifted(s,a,b),n:frame(s,a,b).n,force})
 }
 tear(section){
   this.lose(section,this.aboard[section])
   this.shed[section]=this.t+.001;delete this.failing[section];this.hp[section]=0
   // Holes stay on a ring quarter that drifts off; an engine takes its own with it.
   if(sections[section].sheds)this.wounds=this.wounds.filter(w=>w.section!==section)
   else for(const w of this.wounds)if(w.section===section)w.sealed='gone'
   this.emit('torn',null,{section,side:sections[section].sheds})
 }
 // The ship is lost: every section that can break away does so in turn over about ten seconds.
 collapse(){
   this.dying=.001
   for(const [k,after] of Object.entries({starboardPod:2.6,portPod:4.2,port:5.4,starboard:7,bow:8.4}))if(!this.shed[k])this.failing[k]={t:sections[k].tears-after,next:.2}
 }
 // She has hit the ground: what was still holding lets go at once.
 end(){
   this.ended=true;this.dying=Math.max(this.dying,10.401)
   for(const k of ['portPod','starboardPod','port','starboard','bow'])if(!this.shed[k])this.tear(k)
 }
 noise(k){return (this.sequence*k)%1}
 blast(section,scale=1){
   const a=this.noise(.618),b=this.noise(.382),at=spotOn(section,a,b)
   this.emit('blast',null,{section,p:at.p,n:at.n,scale});return at
 }
 // Explosions that run through the ship after a heavy blow. Each goes off near the last, and
 // when a section is spent the chain finds its way into the next.
 spread(dt){
   for(const c of this.chains){
     if((c.next-=dt)>0)continue
     c.left--;c.next=.8+.9*this.noise(.53)
     if(this.shed[c.section]||this.hp[c.section]<=0&&this.noise(.29)>.45)c.section=joins[c.section].find(k=>!this.shed[k])||c.section
     let best,far=1e9;for(let i=0;i<5;i++){const at=spotOn(c.section,this.noise(.618+i*.137),this.noise(.382+i*.211)),d=Math.abs(Math.hypot(...at.p.map((v,j)=>v-c.at[j]))-2.6);if(d<far){far=d;best=at}}
     c.at=best.p;this.emit('blast',null,{section:c.section,p:best.p,n:best.n,scale:1+.5*this.noise(.71)})
     this.hit({...best,force:34+16*this.noise(.44),section:c.section,level:c.level,chained:true})
   }
   this.chains=this.chains.filter(c=>c.left>0)
 }
 unravel(dt){
   for(const [k,f] of Object.entries(this.failing)){
     f.t+=dt;f.next-=dt
     if(f.next<=0){
       // Blasts come faster as the end approaches; every third one opens another hole.
       f.next=.35+1.5*(1-f.t/sections[k].tears);f.n=(f.n||0)+1
       const at=this.blast(k,.7+.5*this.noise(.71));if(f.n%3===1)this.hit({...at,force:42,section:k})
     }
     // There is time to get most of them out, if they go early.
     if(f.t>sections[k].tears*.3&&this.aboard[k]&&(f.boat=(f.boat??0)-dt)<=0){f.boat=1.5;this.abandon(k)}
     if(f.t>=sections[k].tears)this.tear(k)
   }
   if(!this.dying)return
   this.dying+=dt;this.pulse-=dt
   if(this.dying>1.5&&this.dying<10&&(this.boat=(this.boat??0)-dt)<=0){this.boat=.5;const k=Object.keys(this.aboard).filter(k=>this.aboard[k]&&!this.shed[k]).sort((a,b)=>this.aboard[b]-this.aboard[a])[0];if(k)this.abandon(k)}
   if(this.pulse<=0&&this.dying<11){this.pulse=.55;this.blast(this.sequence%2?'bridge':'engineering',.9);}
   if(this.dying>10.4&&!this.spent){this.spent=true;for(const k of ['engineering','bridge'])this.blast(k,3.2)}
 }
 // `power` is whether the containment emitters have anything to work with.
 update(dt,power=true){
   this.t+=dt
   this.spread(dt);this.unravel(dt)
   for(const w of this.wounds){
     w.heat=Math.max(0,w.heat-dt*(w.r>1.35?.028:.045))
     if(!w.deep||w.sealed)continue
     const before=w.open;w.open+=dt
     // Whoever was in the compartment has moments. Fewer are lost each second as it empties.
     if(Math.floor(before/1.3)!==Math.floor(w.open/1.3)&&w.r>.38&&w.open<4.2&&this.outside<.6)this.lose(w.section,Math.ceil(w.r*(w.r>1.35?5:3)),w)
     if(w.open>(power?fieldDelay:bulkheadDelay)*(w.r>1.3?this.rule.hold:1)){w.sealed=power?'field':'bulkhead';this.emit('sealed',w)}
   }
   if(this.wounded&&(this.care+=dt/22)>=1){
     this.care=0;const n=Math.ceil(this.wounded/10);this.wounded-=n;for(let i=0;i<n;i++)this.post()
   }
   // Lifeboats come back once it is quiet and the ship is no longer coming apart.
   if(this.away&&!this.dying&&!Object.keys(this.failing).length&&!this.chains.length&&(this.ferry+=dt)>3){this.ferry=0;const n=Math.min(this.away,6);this.away-=n;for(let i=0;i<n;i++)this.post()}
   // A field holds only while it has power.
   if(!power)for(const w of this.wounds)if(w.sealed==='field'){w.sealed='';w.open=0;this.emit('breach',w)}
 }
 // Someone fit for duty goes where they are needed most, among the sections still there.
 post(){
   const share=k=>this.aboard[k]/sections[k].crew
   this.aboard[Object.keys(sections).filter(k=>sections[k].crew&&!this.shed[k]).sort((a,b)=>share(a)-share(b))[0]||'engineering']++
 }
 get venting(){return this.wounds.filter(w=>w.deep&&!w.sealed)}
 // The more holes there are, the less each one adds: doors shut between them. Sections nobody
 // lives in are not part of the cabin, so holes there cost structure and not air.
 get leak(){const sum=this.venting.reduce((t,w)=>t+(sections[w.section].crew?w.r*w.r*2:0),0);return sum/(1+sum*.14)}
 get crew(){return Object.values(this.aboard).reduce((a,b)=>a+b,0)+this.wounded}
 get integrity(){return Object.values(this.hp).reduce((a,b)=>a+b,0)/Object.keys(sections).length}
 // Share of the hull plating that is no longer there.
 get lost(){
   const holes=this.wounds.reduce((sum,w)=>sum+(w.deep||w.sealed==='field'?Math.PI*w.r*w.r:0),0)
   return (holes+Object.keys(this.shed).reduce((sum,k)=>sum+sections[k].area,0))/plating
 }
 // Share of the engines still attached.
 get thrust(){return 1-.5*(!!this.shed.portPod+!!this.shed.starboardPod)}
 // Pressure doors shut round the damage in the sections that belong to a system.
 close(zone){for(const w of this.wounds)if(w.deep&&!w.sealed&&sections[w.section].zone===zone){w.sealed='bulkhead';this.emit('sealed',w)}}
 plate(w){w.deep=false;w.sealed='plate';w.r*=.82;w.heat=0;if(!this.shed[w.section]){this.hp[w.section]=Math.max(this.hp[w.section],60);delete this.failing[w.section]}}
 // Plates are welded over the holes in the sections a repair team has worked on.
 patch(zone){
   for(const w of this.wounds)if(sections[w.section].zone===zone){w.deep=false;w.sealed='plate';w.r*=.82;w.heat=0}
   for(const k in sections)if(sections[k].zone===zone&&!this.shed[k]){this.hp[k]=Math.max(this.hp[k],72);delete this.failing[k]}
 }
}
