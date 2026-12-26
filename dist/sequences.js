// Disasters inside the ship, written as cue sheets. Each sequence is a list of beats: a time in
// seconds, a verb and its arguments. The director below keeps time and calls the cues; what a
// verb looks and sounds like is up to the stage it is given. So a new disaster is a new row,
// and the timing can be checked without drawing anything.
// at: where to stand to see it, as [deck, x, z, heading]. rooms: where it can happen by itself.
// harm: force of the blow to the section, on the scale that a hull strike uses.
export const sequences={
 overload:{name:'Console overload',note:'Arcs jump between stations, then they blow',at:[0,0,29.6,0],harm:62,beats:[
  [0,'sound','powerdown',.7],[0,'dim',.55,3],[.1,'say','Power surge · Stand clear of the consoles'],[.25,'arcs',2.7],[.9,'shake',.25],[2.1,'sound','groan',.5],
  [2.9,'slow',.32,.55],[2.95,'burst',0,1.15],[2.98,'throw',0,2],[3.02,'sound','glass',.8],[3.1,'shake',.9],[3.3,'knock'],
  [4.2,'burst',1,.9],[4.24,'throw',1,1],[4.4,'dark',4.5],[4.5,'sound','powerdown',1],[5.6,'arcs',1.6],[6.1,'burst',2,1],[6.2,'tiles',5],[6.3,'shake',.6],[7.2,'say','Stations down · Medical to the bridge'],[7.6,'fires',18],[11,'vent',3.4],[11.1,'say','Fire suppression running']],length:16},
 collapse:{name:'Overhead collapse',note:'The structure lets go above you',at:[1,0,34.6,0],harm:70,beats:[
  [0,'sound','groan',1],[.1,'say','The overhead is giving way · Get back'],[.2,'shake',.2],[.5,'grit',2.2],[1.5,'tiles',3],[1.9,'shake',.35],[2.2,'arcs',1.4],[2.6,'slow',.35,.7],[2.65,'beam',0],[3.5,'throw',0,1],
  [3.9,'dark',3.4],[4.3,'tiles',4],[4.7,'beam',1],[5.6,'burst',1,.8],[5.7,'knock'],[6.4,'sound','groan',.8],[7.1,'beam',2],[8.2,'fires',20],[9.4,'say','Deck cut off · Rescue party on its way'],[12.5,'vent',2.6]],length:17},
 firestorm:{name:'Fire front',note:'Flame down the passage, blast doors closing',at:[1,0,36.2,0],harm:66,beats:[
  [0,'sound','blast',.45],[.05,'shake',.4],[.2,'say','Explosion forward · Fire in the passage'],[.4,'dark',7],[.9,'sound','groan',.6],[1.2,'front',3.6],[1.25,'sound','firefront',1],[1.3,'throw',2,2],[2.9,'shake',.5],
  [3.5,'slow',.3,.8],[3.6,'shut',9],[3.65,'sound','crash',.8],[4.2,'knock'],[4.3,'shake',1],[5.2,'fires',24],[6.2,'arcs',1.5],[7,'say','Blast doors holding'],[8.6,'vent',4.2],[8.7,'say','Flooding the passage with suppressant']],length:15},
 weightless:{name:'Gravity failure',note:'Everything floats, then falls',at:[1,6.8,20.6,-.95],harm:58,beats:[
  [0,'sound','powerdown',1],[0,'dim',.22,10],[.1,'say','Gravity plating is failing · Hold on to something'],[.3,'shake',.3],[.6,'float',8.4],[.8,'loose',46],[2.2,'arcs',1.2],[3.4,'sound','groan',.8],[4.6,'burst',0,.55],[6.2,'say','Gravity returning · Brace'],[8.3,'shake',.3],
  [9,'sound','crash',1],[9,'shake',1.1],[9.05,'knock'],[9.1,'tiles',4],[9.2,'grit',2],[10.4,'say','Gravity restored · Check for injuries']],length:15},
 rupture:{name:'Explosive decompression',note:'The wall cracks, then goes',at:[1,-6.4,19.5,1.2],outer:true,harm:0,beats:[
  [0,'sound','groan',1],[.05,'say','Hull stress critical · Clear the outer wall'],[.1,'shake',.25],[.3,'crack',3.3],[1.6,'sound','groan',1],[1.7,'shake',.45],[2.5,'sound','glass',.6],[2.9,'loose',30],
  [3.4,'slow',.28,.9],[3.5,'tear'],[3.5,'sound','blast',1],[3.55,'shake',1.2],[3.7,'throw',0,2],[4.1,'dark',5],[4.6,'knock'],[6.2,'say','Hold on · Containment is charging'],[7,'arcs',1.6]],length:14},
 surge:{name:'Reactor surge',note:'The core arcs to the walls and blows',at:[2,0,27.6,0],reactor:true,harm:84,beats:[
  [0,'sound','powerdown',.6],[0,'dim',.4,2],[.1,'say','Reactor surge · Clear the core'],[.4,'pulse',7.4],[.6,'arcs',6.6,'core'],[1.6,'vent',4,'steam'],[2.4,'sound','groan',.9],[3,'shake',.4],[3.4,'burst',1,.8],[3.5,'throw',1,1],[4.8,'say','It is not holding'],[5.2,'tiles',4],[5.8,'shake',.7],[6.6,'burst',2,.9],
  [7.6,'slow',.25,1.1],[7.7,'core'],[7.7,'sound','blast',1.2],[7.72,'shake',1.5],[7.8,'throw',0,4],[8.1,'knock'],[8.2,'dark',8],[8.8,'beam',0],[9.6,'fires',26],[10.6,'beam',1],[12,'vent',4],[12.2,'say','Containment is damaged']],length:18},
 // Not on any menu: what the last moments of a lost ship are like from inside her.
 doom:{name:'Last moments',hidden:true,harm:0,beats:[
  [0,'sound','blast',1],[0,'shake',1.2],[.05,'dark',9],[.1,'knock'],[.5,'arcs',3.5],[.8,'beam',0],[1.4,'burst',0,1.1],[1.5,'tiles',6],[1.9,'float',2.6],[2,'loose',40],[2.6,'front',2.4],[2.7,'sound','firefront',1],[3.2,'burst',1,1.3],[3.4,'sound','groan',1],[4.3,'burst',2,1.6],[4.6,'white',1]],length:5.4}
}
export const verbs=['sound','say','dim','dark','arcs','shake','slow','burst','throw','knock','tiles','fires','vent','grit','beam','front','shut','float','loose','crack','tear','pulse','core','white']

const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
// Keeps time, and holds the conditions that last: slow time, gravity, darkness, shaking.
export class Director{
 constructor(){this.name='';this.t=0;this.next=0;this.rest=0;this.trauma=0;this.clear()}
 clear(){this.held={slow:null,float:null,dark:null,dim:null,shut:null,pulse:null}}
 get active(){return !!this.name}
 start(name){
   if(!sequences[name])return false
   this.name=name;this.t=0;this.next=0;this.clear();return true
 }
 stop(){this.name='';this.rest=0;this.clear()}
 hold(kind,value,seconds){this.held[kind]={value,from:this.t,to:this.t+seconds}}
 // How far a held condition is in force, from 0 to 1, with a ramp at each end.
 level(kind,rise=.3,fall=.6){const h=this.held[kind];return h?ease((this.t-h.from)/rise)*ease((h.to-this.t)/fall):0}
 get pace(){const h=this.held.slow;return h?1-(1-h.value)*this.level('slow',.05,.5):1}
 get gravity(){return 1-this.level('float',.9,.25)}
 get darkness(){return Math.max(this.level('dark',.08,1.6),(this.held.dim?.value||0)*this.level('dim',.4,1.2))}
 get shut(){return this.level('shut',.12,.8)>.5}
 // `cue(verb, ...args)` is called once for each beat, in order. Returns false when it is over.
 update(dt,cue){
   this.trauma=Math.max(0,this.trauma-dt*.75);this.rest+=dt
   if(!this.name)return false
   const {beats,length}=sequences[this.name];this.t+=dt
   while(this.next<beats.length&&beats[this.next][0]<=this.t){
     const [,verb,...args]=beats[this.next++]
     if(verb==='slow')this.hold('slow',args[0],args[1])
     else if(verb==='float')this.hold('float',1,args[0])
     else if(verb==='dark')this.hold('dark',1,args[0])
     else if(verb==='dim')this.hold('dim',args[0],args[1])
     else if(verb==='shut')this.hold('shut',1,args[0])
     else if(verb==='pulse')this.hold('pulse',1,args[0])
     else if(verb==='shake')this.trauma=Math.min(1.5,this.trauma+args[0])
     cue(verb,...args)
     if(!this.name)return false
   }
   if(this.t>=length){this.stop();return false}
   return true
 }
}
// Which disaster a blow brings on, given where the captain is. `roll` is a number from 0 to 1.
export function fitting({kind,reactor,passage,bridge,outer,wrecked},roll){
 if(kind==='critical')return reactor?'surge':'collapse'
 if(kind==='breach'&&outer)return ''            // the hole itself is the show; see faults.js
 if(wrecked&&roll<.4)return 'weightless'
 if(reactor)return roll<.45?'surge':'collapse'
 if(bridge)return roll<.62?'overload':'collapse'
 if(passage)return roll<.68?'firestorm':'collapse'
 return roll<.6?'collapse':'weightless'
}
