// Who is where on the larger decks. Posts come from the deck plan itself: a chair with a console
// in front of it wants an operator, a bench wants someone to sit on it. Plain data, no renderer.
import {plan,rooms,FIRST,ashore} from './floors.js'
import {residents} from './homes.js'
const {sin,cos,PI,hypot,round}=Math
// The most people drawn on one deck. The rest of the ship's company is counted, not drawn.
export const CROWD=14
// Loops people walk, as places to call at in turn; the way between them is found on the deck.
const rounds={
 6:[[[0,24],[-9.2,16],[-8.9,24.6],[0,19.4]],[[4.4,18.6],[9.2,14],[9.2,23.4],[2,24]],[[-.8,36],[-.8,31],[5,33],[-.8,36]]],
 7:[[[1.4,30],[1.6,22],[4.8,13],[1.4,2],[-4.8,12.4]],[[-1.6,30.4],[-7.6,18],[-7.4,3],[-1.4,-3.6],[1.6,20]],[[-10.6,28],[-10.5,0],[-10.6,14]],[[11,29],[10.6,5],[10.7,18]],[[7.6,28],[7,8],[2.4,10],[6.8,21]],[[-6,35.6],[-8,36.6],[-4.4,36]]],
 8:[[[0,28],[.4,12],[-.2,1],[.4,20]],[[1.6,20.6],[12.6,16],[14.3,8],[5.6,1.1]],[[-5,14],[-11.6,6],[-9.8,0],[-.2,2.6]],[[-5.4,33],[-5.2,37]]],
 9:[[[.8,37],[.8,1],[-.8,1],[-.8,37]],[[-.7,20],[-.7,4],[.9,16]]],
 10:[[[-4.4,30],[-8.2,27],[-13,33],[-8,33]],[[-.7,37],[-.7,11],[.7,11],[.7,36]],[[4.6,30],[10,27],[15,30],[10,33]],[[4.6,15],[9,13],[9,17]]],
 11:[[[-7.4,12],[-7.4,-10],[7.4,-12],[7.4,12]],[[-5,27],[-12,29],[-7,24]],[[.7,37],[.7,19],[-.7,19],[-.7,37]]],
 12:[[[0,30],[0,-14],[4,-6],[5,24]],[[-9,28],[-14,24],[-14,-17],[-9,-12]],[[16.6,30],[17.6,-5],[17.6,20]],[[-5,36.6],[-9,36]]],
 13:[[[0,26],[-6,24],[-7,8],[7,8],[6,24]],[[-14,18],[-14,1],[0,-3.4],[14,1],[14,18]],[[5,34],[8.6,34]],[[-4.4,34],[-8.6,33]]]
}
const seats=/^(bench|armchair|couch|settee|cafe|stalls|lounger)$/
// Everyone on a deck: [deck, x, z, body, {clip, yaw, sit, calls, civil, coat, name, says}].
export function company(deck){
 const d=plan[deck-FIRST],out=[],turn=(yaw,x,z)=>[x*cos(yaw)+z*sin(yaw),z*cos(yaw)-x*sin(yaw)];let n=deck*3
 const add=(x,z,more)=>{const i=n++;out.push([deck,x,z,more.body??(i*5+deck)%8,{clip:'idle',yaw:0,coat:i,...more}])}
 for(const [i,calls] of (d.rounds||rounds[deck]||[]).entries()){const [x,z]=calls[0];add(x,z,{calls,civil:!!d.civil&&i!==2})}
 // Those who live here are at home, and nobody else sits on their chairs.
 for(const r of rooms)if(r.deck===deck&&r.home!=null)for(const {x,z,...who} of residents(r.home,r.x[0]<0?-1:1,r.z[0]))add(x,z,{...who,civil:true})
 let sat=0
 for(const [kind,x,z,yaw=0,o={}] of d.fit){
   if(o.home!=null)continue
   if(kind==='seat'){if(sat++%2===0)add(x,z,{clip:'work',yaw:yaw+PI,sit:true});continue}
   if(kind==='desk'&&!d.fit.some(f=>f[0]==='seat'&&hypot(f[1]-x,f[2]-z)<2.4)){const [a,b]=turn(yaw,0,1.2);if(sat++%2===0)add(x+a,z+b,{clip:'work',yaw:yaw+PI});continue}
   if(kind==='treadmill'){add(x,z,{clip:'run',yaw:yaw+PI,y:.24,civil:true});continue}
   if(['helpdesk','kiosk','counter','bar','stall','island','workbench','bench-lab','optable','cargodesk','growrack'].includes(kind)){const behind=['helpdesk','kiosk','counter','bar','stall'].includes(kind),[a,b]=turn(yaw,.6*(kind==='bench-lab'),behind?-.98:kind==='optable'?0:1);const s=kind==='optable'?turn(yaw,1.1,.2):[a,b];if(kind!=='bar'||!behind)if(sat++%3!==1)add(x+s[0],z+s[1],{clip:behind?'talk':'work',yaw:behind?yaw:kind==='optable'?yaw-PI/2:yaw+PI});continue}
   if(seats.test(kind)&&out.length<(d.crowd||CROWD)+6&&(round(x*7+z*3)%3)){
     const bench=kind==='bench',a=kind==='cafe'?.4:0,[dx,dz]=turn(yaw,bench?.45:kind==='stalls'?.72:sin(a)*.78,kind==='cafe'?cos(a)*.78:kind==='stalls'?.05:0)
     if(kind!=='lounger')add(x+dx,z+dz,{clip:'idle',yaw:bench?yaw:yaw+a+PI,sit:true,civil:!!d.civil})
   }
 }
 // Keep the walkers, then a fair share of everyone else.
 const walkers=out.filter(p=>p[4].calls||p[4].name),still=out.filter(p=>!p[4].calls&&!p[4].name),room=(d.crowd||CROWD)-walkers.length,step=Math.max(1,still.length/room)
 return [...walkers,...still.filter((_,i)=>Math.floor(i/step)!==Math.floor((i-1)/step)).slice(0,room)]
}
const first=['Ilse','Tomas','Priya','Kofi','Lena','Rafael','Yuna','Marcus','Amara','Pavel','Ines','Samir','Greta','Oren','Nadia','Theo','Zuri','Anton','Mei','Caleb'],last=['Ward','Novak','Rao','Mensah','Brandt','Silva','Seo','Reid','Diallo','Orlov','Costa','Haddad','Lund','Katz','Petrova','Marsh','Nkosi','Weiss','Lin','Boone']
export const nameOf=i=>first[(i*7)%20]+' '+last[(i*11+3)%20]
// What someone says when you stop to talk: the most pressing thing first.
export function line(who,s,deck){
 if(ashore(deck))return greeting(who,s,deck)
 const h=s.hab,d=h.list[deck],k=who.coat%4
 if(d.air<60)return 'The air is thin in here. We should go, now.'
 if(!d.power)return who.civil?'Is somebody going to put the lights back on?':'Power is out on this deck. Waiting on your word, Captain.'
 if(s.alert)return who.civil?['Is it safe to stay here?','They told us deck 10. I’m going.','I can hear it through the deck plates.','Just get us through this.'][k]:['At my post, Captain.','Damage teams are standing by.','We’re ready.','Holding together down here.'][k]
 if(h.dead>4)return who.civil?['I knew some of them.','People are frightened, Captain.','The arboretum has candles by the pond. You should see it.','How many more?'][k]:['We’ll carry on. We have to.','The memorial is at 18:00.','Half my watch is gone.','It’s quiet down here now.'][k]
 if(h.morale<45)return ['We’ve had better weeks.','A show would help. Anything would.','Nobody tells us what is going on.','Do you have good news?'][k]
 if(who.says){who.told=(who.told??who.coat)+1;return who.says[who.told%who.says.length]}
 const day=h.hour<6?'Couldn’t sleep either?':h.hour<11?'Morning, Captain.':h.hour>20?'Good evening, Captain.':'Good to see you down here.'
 if(who.civil)return day+' '+[['The bakery does a rye on Tuesdays.','They water the oaks at four. It smells like rain.','I’ve lived aboard six years. Still not used to the view.','The pool is warmest after midnight.'],['Have you seen Tidal Light yet?','My shop is the one with the blue awning.','Best coffee is up on the terrace.','I teach here. Navigation, mostly.']][deck%2][k]
 return [['Everything is in the green.','Core is running sweet at '+Math.round(s.heat)+' degrees.','We could use a spare or two next time we dock.','Shift change in an hour.'],['Nothing to report. I like it that way.','Stores are at '+Math.round(h.food)+' per cent on food.','Replaced two relays this morning.','She’s a good ship, Captain.']][deck%2][k]
}
// People of the city. They know the harbour, and they can see the state of the ship from here.
const local={
 'Harbour Concourse':['The Aurelia leaves for Halcyon at one. I can’t wait to see an ocean.','First time here? Look up. Everyone does.','Lost? The guide by the armchairs knows every line.','I’ve cleaned these windows nine years. The view still wins.'],
 'Fleet Command':['The council wants eyes on Harrow, Captain.','New relief contracts are on the board.','We track every ship you can see on that map.','Your crew list is with Personnel.'],
 'Foundry Yard':['She launches in spring. Fast little thing.','Mind the yellow lines. The arms don’t look.','Bring her round and we’ll make her whole.','Those welds will outlast all of us.'],
 'Asclepia Medical':['The garden does half our work.','Visiting hours are always, here.','Bring us your wounded, we have the beds.','Slow day. We like those.'],
 'Observatory Heights':['Cinder is due another flare. She always is.','The mirror took eleven years to polish.','Hand in your logs, please. Every pass helps.','That one? That’s Orison. Look at the rings.'],
 'Lumen Park':['The pears are from Halcyon. Try one.','You can’t tell you’re in a station at all, can you?','They turn the lamps down at ten, for the owls.','My daughter wants to fly on a ship like yours.']
}
function greeting(who,s,deck){
 const k=who.coat%4;if(s.frame.integrity<70&&k===1)return 'We saw what came in at berth seven. Are your people all right?'
 return local[plan[deck-FIRST].name]?.[k]||'Welcome to Concord.'
}
