// Life aboard, deck by deck: air, power, bulkheads, and the residents who are not crew.
// Pure state and arithmetic. Orders change a deck; `update` works out what follows from them,
// and `news` carries one-off moments for the ship to announce.
const {min,max,floor,round}=Math,clamp=(v,a=0,b=100)=>max(a,min(b,v))
export const RESIDENTS=236
// Which part of the hull a deck lies in, how many crew work there, how many residents it can
// shelter, and what running it costs the reactor.
export const quarters=[
 {part:'bridge',crew:26,room:20,draw:9,vital:'Command'},
 {part:'port',crew:40,room:120,draw:8},
 {part:'engineering',crew:44,room:0,draw:6,vital:'Engines'},
 {part:'bow',crew:16,room:20,draw:6},
 {part:'engineering',crew:24,room:40,draw:6},
 {part:'bow',crew:26,room:0,draw:7,vital:'Weapons'},
 {part:'bridge',crew:28,room:10,draw:8},
 {part:'starboard',crew:14,room:170,draw:9,haunt:[9,22]},
 {part:'port',crew:10,room:120,draw:9,haunt:[7,20]},
 {part:'port',crew:60,room:200,draw:7,haunt:[21,8]},
 {part:'starboard',crew:44,room:60,draw:9},
 {part:'bow',crew:12,room:120,draw:8,haunt:[6,23]},
 {part:'engineering',crew:36,room:0,draw:6},
 {part:'engineering',crew:48,room:0,draw:8,vital:'Reactor'}
]
// The orders a deck can be given. `grave` ones ask for a second confirmation, with the reason.
export const orders={
 power:{on:'Restore power',off:'Shut down power',note:'Lights, heat and air circulation stop. Shields and engines gain what it used.'},
 air:{on:'Open air supply',off:'Close air supply',note:'Whoever is there breathes what is left.',grave:'The air on this deck will run out.'},
 seal:{on:'Open bulkheads',off:'Seal bulkheads',note:'Nothing passes: not fire, not air, not people.'},
 vent:{on:'Close vents',off:'Open to space',note:'Puts out any fire in seconds. Kills anyone still inside.',grave:'Everyone still on this deck will die.'},
 clear:{on:'Stand down',off:'Evacuate',note:'People leave for other decks. Takes about fifteen seconds.'}
}
const share=(h,[a,b])=>{const on=a<b?h>=a&&h<b:h>=a||h<b;return on?1:.12}

export class Habitat{
 constructor(){this.sequence=0;this.restore()}
 restore(){
   this.list=quarters.map((q,i)=>({id:i,air:100,power:true,supply:true,sealed:false,vent:false,clear:false,gone:false,people:q.crew,civil:0,heat:21,toll:0}))
   this.civil=RESIDENTS;this.dead=0;this.ill=0;this.morale=84;this.hour=10.2;this.food=88;this.meds=80;this.harvest=0;this.lift=0;this.news=[];this.t=0;this.boost=0
   this.settle(1e3)
 }
 say(text,grave=false){this.news.push({id:++this.sequence,text,grave});if(this.news.length>12)this.news.shift()}
 // Where the residents would be at this hour, if every deck were open to them.
 wish(){
   const weight=quarters.map((q,i)=>{const d=this.list[i];return !q.room||d.gone||d.vent||d.clear||d.sealed||d.air<55?0:q.room*(this.shelter?i===9||i===1?1:.05:q.haunt?share(this.hour,q.haunt):.05)}),sum=weight.reduce((a,b)=>a+b,0)||1
   return weight.map(w=>w/sum)
 }
 // People drift toward where they want to be, or hurry when they are told to leave.
 settle(dt){
   const wish=this.wish(),open=d=>!d.gone&&!d.sealed&&!d.vent;let pool=0
   this.list.forEach((d,i)=>{const want=wish[i]*this.civil,rate=d.clear||d.vent?9*dt:want<d.civil?1.4*dt:0;if(open(d)||d.vent&&!d.sealed){const n=min(max(0,d.civil-want),rate);d.civil-=n;pool+=n}})
   pool+=max(0,this.civil-this.list.reduce((s,d)=>s+d.civil,0)-pool)
   const need=this.list.map((d,i)=>open(d)?max(0,wish[i]*this.civil-d.civil):0),all=need.reduce((a,b)=>a+b,0)
   if(all>0)this.list.forEach((d,i)=>d.civil+=pool*need[i]/all)
   else{const spare=this.list.filter((d,i)=>open(d)&&quarters[i].room)||[];const to=spare.length?spare:this.list.filter(open);to.forEach(d=>d.civil+=pool/to.length)}
 }
 // `key` is one of `orders`. Returns what to tell the captain.
 order(i,key){
   const d=this.list[i],q=quarters[i];if(!d||d.gone)return 'That deck is gone'
   if(key==='power'){d.power=!d.power;return d.power?'Power restored':'Power off'+(q.vital?' · '+q.vital+' offline':'')}
   if(key==='air'){d.supply=!d.supply;return d.supply?'Air supply open':'Air supply closed'}
   if(key==='seal'){if(d.vent)return 'Close the vents first';d.sealed=!d.sealed;return d.sealed?'Bulkheads sealed':'Bulkheads open'}
   if(key==='clear'){if(d.sealed)return 'Open the bulkheads first';d.clear=!d.clear;return d.clear?'Evacuating':'All clear'}
   if(key==='vent'){d.vent=!d.vent;if(d.vent)d.sealed=true;else{d.sealed=false}return d.vent?'Deck open to space':'Vents closed · Refilling'}
 }
 // Give residents something: a meal, a show, a harvest. It wears off if repeated at once.
 // Every deck back in service, with its people. New residents take the places of those who died.
 reopen(){this.list.forEach((d,i)=>Object.assign(d,{air:100,power:true,supply:true,sealed:false,vent:false,clear:false,gone:false,people:quarters[i].crew,heat:21,toll:0}))}
 welcome(){const n=this.dead;this.dead=0;this.civil+=n;return n}
 cheer(n){this.morale=clamp(this.morale+n*max(.15,1-this.boost));this.boost=min(1,this.boost+.35)}
 update(dt,{alert=false,crew=()=>1,scale=1,docked=false}={}){
   this.t+=dt;this.hour=(this.hour+dt/75)%24;this.shelter=alert;this.boost=max(0,this.boost-dt/90)
   this.settle(dt)
   let dark=0
   for(const [i,d] of this.list.entries()){
     if(d.gone)continue
     const q=quarters[i],here=d.people+d.civil
     d.people=d.clear||d.vent?max(d.vent?0:q.vital?q.crew*.25:0,d.people-dt*(d.vent?0:2.4)):d.people+(q.crew*crew(q.part)-d.people)*min(1,dt*.25)
     if(d.vent)d.air=max(0,d.air-dt*max(4,d.air*.22))
     else if(!d.supply||!d.power)d.air=max(0,d.air-dt*(.12+here*.0045)*(d.supply?.55:1))
     else d.air=min(100,d.air+dt*5.5)
     d.heat+=((d.vent?-60:d.power?21:-8)-d.heat)*min(1,dt*(d.vent?.2:.006))
     if(!d.power)dark++
     // Below a third of an atmosphere people collapse; below a tenth they do not get up.
     if(d.air<34&&here>=.5){
       d.toll+=dt*here*(d.air<11?.16:d.air<22?.05:.012)
       const n=d.air<6&&here<4?Math.ceil(here):min(floor(d.toll),Math.ceil(here));if(n>=1){d.toll-=n;this.lose(i,n)}
     }else d.toll=0
   }
   const bad=this.list.filter(d=>!d.gone&&d.air<55).length,base=clamp(86-dark*3.4-bad*8-(alert?16:0)-this.dead*.5-(this.food<20?20:0)+(docked?8:0))
   this.morale+=(base-this.morale)*min(1,dt*(base<this.morale?.03:.009))
   this.food=clamp(this.food-dt*.004);if(this.ill>0&&this.meds>0&&(this.lift+=dt)>9){this.lift=0;this.ill--;this.meds=max(0,this.meds-.4)}
 }
 // Losses fall on whoever is there, crew and residents in proportion.
 lose(i,n){
   const d=this.list[i],all=d.people+d.civil||1;let civil=min(round(n*d.civil/all),round(d.civil)),crew=n-civil
   crew=min(crew,round(d.people));d.civil-=min(d.civil,civil);d.people-=min(d.people,crew);if(d.civil<.6&&d.air<6)d.civil=0;if(d.people<.6&&d.air<6)d.people=0;this.civil=max(0,this.civil-civil);this.dead+=civil;this.morale=clamp(this.morale-n*.7)
   if(crew+civil>0)this.news.push({id:++this.sequence,deck:i,lost:crew,civil})
   return {crew,civil}
 }
 // A blow to a part of the ship hurts residents there too.
 struck(part,n){let left=n;for(const [i,d] of this.list.entries())if(quarters[i].part===part&&left>0&&d.civil>1){const k=min(left,round(d.civil*.3));d.civil-=k;this.civil-=k;this.dead+=k;left-=k}const lost=n-left;if(lost){this.morale=clamp(this.morale-lost*1.2)}return lost}
 // Everything in a part of the hull that has broken away, or been let go.
 cut(part){let crew=0,civil=0;for(const [i,d] of this.list.entries())if(quarters[i].part===part&&!d.gone){crew+=round(d.people);civil+=round(d.civil);this.civil-=round(d.civil);this.dead+=round(d.civil);Object.assign(d,{gone:i>5,people:0,civil:0})}if(civil)this.morale=clamp(this.morale-civil*.8);return {crew,civil}}
 people(i){const d=this.list[i];return round(d.people+d.civil)}
 get aboard(){return this.list.reduce((s,d)=>s+d.people+d.civil,0)}
 get load(){const all=quarters.reduce((s,q)=>s+q.draw,0);return this.list.reduce((s,d,i)=>s+(d.power&&!d.gone?quarters[i].draw:0),0)/all*100}
 // Power freed by dark decks, 0 to about .5: it goes to the shield and the engines.
 get spare(){return (100-this.load)/100}
 // What the news board on the promenade says.
 notices(){
   const h=this.hour,next=(at)=>at>h?at-h:at+24-h,when=at=>{const n=next(at);return n<1?'In '+max(1,round(n*60))+' minutes':'At '+String(at).padStart(2,'0')+':00'}
   const out=[]
   if(this.shelter)out.push(['Shelter in quarters','Deck 10 is open. Follow the floor lights.'])
   const shut=this.list.filter(d=>!d.gone&&(!d.power||d.vent||d.sealed)).map(d=>d.id+1);if(shut.length)out.push(['Closed: deck '+shut.slice(0,4).join(', '),'Use another lift stop'])
   if(this.ill)out.push(['Clinic hours extended',this.ill+' people being treated'])
   out.push(['Tonight in the theatre','Tidal Light · '+when(20)],['Arboretum walk','Meet by the pond · '+when(16)],['Evening swim','Pool open late · '+when(21)],['Market day','Fresh from hydroponics · '+when(11)],['Repair volunteers','Ask on deck 13'])
   return out.slice(0,6)
 }
}
