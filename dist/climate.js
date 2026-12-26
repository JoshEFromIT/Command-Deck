// The weather of a world and the hour of its day. Each kind of weather is one row of numbers, and
// the sky moves from row to row over some fifteen seconds. Light, cloud, rain, wind, wet streets
// and sound all read the same row, so they change together. The dice, and the place a bolt goes
// for, are handed in: the tests can live through a storm in a moment, and always the same one.
//
// cover  cloud over and above what the world always has      fall   what comes down, from 0 to 1
// gloom  how much of the sun that cloud keeps to itself      wind   1 is a breeze of 5 m/s
// haze   how many times thicker the air is                   bolts  strokes of lightning a minute
import {clamp} from './ship.js'
const {sin,cos,exp,max,min}=Math
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const ease=(a,b,rate,dt)=>a+(b-a)*(1-exp(-rate*dt))

const calm={cover:0,gloom:0,fall:0,wind:1,haze:1,bolts:0},kind=(name,last,row={})=>({name,last,...calm,...row})
export const kinds={
 fair:kind('Clear',[90,150]),
 cloud:kind('Overcast',[45,80],{cover:.26,gloom:.5,wind:1.7,haze:1.4}),
 rain:kind('Rain',[70,120],{cover:.4,gloom:.72,fall:.55,wind:2.3,haze:2.3}),
 storm:kind('Thunderstorm',[80,130],{cover:.5,gloom:.93,fall:1,wind:4.2,haze:3,bolts:11}),
 squall:kind('Squall',[60,100],{cover:.24,gloom:.62,fall:.75,wind:3.4,haze:2.2,bolts:2}),
 tempest:kind('Tropical storm',[80,130],{cover:.4,gloom:.96,fall:1,wind:5.4,haze:3.4,bolts:14}),
 snow:kind('Snow',[70,120],{cover:.3,gloom:.42,fall:.5,wind:1.5,haze:2.8}),
 blizzard:kind('Blizzard',[70,110],{cover:.42,gloom:.66,fall:1,wind:5.6,haze:8}),
 cinders:kind('Ash fall',[80,130],{cover:.12,gloom:.25,fall:.4,wind:1.2,haze:1.5}),
 eruption:kind('Ash storm',[80,120],{cover:.44,gloom:.78,fall:1,wind:3.2,haze:3.6,bolts:12}),
 static:kind('Dry lightning',[80,130],{cover:.42,gloom:.6,fall:.7,wind:2.6,haze:1.8,bolts:15}),
 blown:kind('Blowing sand',[60,100],{cover:0,gloom:.22,fall:.45,wind:2.8,haze:3}),
 dune:kind('Dust storm',[70,110],{cover:.2,gloom:.6,fall:1,wind:5.8,haze:9})
}
// What each world has in store, from its best day to its worst. `stuff` is what comes down there,
// and `tone` the colour of the light under its cloud, as it looks on screen.
export const skies={
 Vesper:{steps:['fair','cloud','rain','storm'],stuff:'rain',tone:[.47,.51,.56]},
 Lyra:{steps:['fair','snow','blizzard'],stuff:'snow',tone:[.68,.72,.77]},
 Cinder:{steps:['cinders','eruption'],stuff:'ash',tone:[.3,.21,.17]},
 Halcyon:{steps:['fair','squall','tempest'],stuff:'rain',tone:[.44,.52,.55]},
 Morrow:{steps:['fair','static'],stuff:'motes',tone:[.33,.27,.44]},
 Harrow:{steps:['fair','blown','dune'],stuff:'sand',tone:[.66,.47,.31]}
}
// The light of an hour: how much of the sun is left and its colour, how bright the sky is and how
// it is tinted, the glow round the sun, and how far lamps and stars come out.
export const hours={
 Day:{sun:1,hue:[1,1,1],sky:1,high:[1,1,1],low:[1,1,1],glow:[1,.85,.68,.55],lamps:0,stars:0},
 Dusk:{sun:.62,hue:[1.12,.66,.36],sky:.5,high:[.62,.5,.56],low:[.8,.56,.46],glow:[1.1,.5,.2,1],lamps:.62,stars:.08},
 Night:{sun:.05,hue:[.62,.8,1.2],sky:.085,high:[.07,.075,.11],low:[.095,.11,.15],glow:[.3,.36,.5,.18],lamps:1,stars:.92}
}
export const choices=['Changing','Clear','Unsettled','Storm']
const flat=h=>[h.sun,...h.hue,h.sky,...h.high,...h.low,...h.glow,h.lamps,h.stars],light0=v=>({sun:v[0],hue:v.slice(1,4),sky:v[4],high:v.slice(5,8),low:v.slice(8,11),glow:v.slice(11,15),lamps:v[15],stars:v[16]})

export const climate=()=>({world:null,step:0,left:0,t:0,now:{...calm},wet:0,pall:0,run:0,next:6,strokes:[],flash:0,push:[0,0,0],way:.44,hour:flat(hours.Day)})
export const skyOf=c=>skies[c.world]||skies.Vesper
export const weatherOf=c=>kinds[skyOf(c).steps[c.step]]
const between=([a,b],rand)=>a+(b-a)*rand()
// A flash is three or four strokes down the same path, each dying away in a twentieth of a second.
export const lit=q=>q.beats.reduce((sum,[t,k])=>q.t<t?sum:sum+k*exp(-(q.t-t)*17),0)
export const breeze=c=>Math.round(5*c.now.wind)

// One step of the weather over the world she is at. Returns what has happened: {kind:'turn'} when
// the weather changes, {kind:'bolt'} when lightning strikes.
// `here` is where the ship is and which way the eye looks: most lightning falls where it can be seen.
// `aim` may name something for it to strike: {at:[x,y,z], what}.
export function weathering(c,world,dt,{choice='Changing',hour='Day',rand=Math.random,aim=()=>null,here=[0,0,0],smoke=0}={}){
 const events=[]
 if(c.world!==world){
   // A new world is always met on a good day, unless the captain has asked for something else.
   Object.assign(c,climate(),{world,hour:flat(hours[hour]),left:between([70,110],rand)})
   c.step=want(c,choice);c.now=row(weatherOf(c));c.wet=skyOf(c).stuff==='rain'?c.now.fall:0
 }
 c.t+=dt;c.left-=dt
 const steps=skyOf(c).steps,was=c.step
 if(choice!=='Changing')c.step=want(c,choice)
 else if(c.left<=0){
   // It gets worse or better by one step at a time: no storm without rain before it.
   c.step=c.step===0?1:c.step===steps.length-1?c.step-1:c.step+(rand()<.68-.13*c.step?1:-1);c.left=between(weatherOf(c).last,rand)
 }
 if(c.step!==was){if(choice!=='Changing')c.left=0;events.push({kind:'turn',name:weatherOf(c).name,worse:c.step>was})}
 // Cloud gathers first and what it brings comes after; it stops raining before the sky clears.
 const goal=weatherOf(c),near=smooth(.55,.85,1-Math.abs(goal.gloom-c.now.gloom))
 for(const k in calm){const rising=goal[k]>c.now[k];c.now[k]=ease(c.now[k],goal[k],(k==='fall'||k==='bolts')?rising?.2*near:.3:rising?.17:.11,dt)}
 c.wet=skyOf(c).stuff==='rain'?clamp(c.wet+(c.now.fall>.04?c.now.fall*.075:-.012)*dt,0,1):0
 const goalHour=flat(hours[hour]);c.hour=c.hour.map((v,i)=>ease(v,goalHour[i],.32,dt))
 // Smoke gathers over a burning land quickly, and is a long time clearing.
 c.pall=ease(c.pall,smoke*(1-.5*c.now.fall),smoke>c.pall?.09:.025,dt)
 // The wind backs and veers, and comes in gusts. What it carries has travelled `run` so far.
 // The crew lean her into the steady part of it; what she feels are the gusts, which come and go.
 const {wind}=c.now,gust=.3*sin(c.t*.83)+.2*sin(c.t*2.1+1.3)+.12*sin(c.t*4.7+.4);c.way=.44+.3*sin(c.t*.021);c.run+=dt*.8*wind**.75
 const force=.42*max(0,wind-1);c.push=[cos(c.way)*force*gust,sin(c.way)*force*gust,force*.3*sin(c.t*1.9+2*sin(c.t*.37))]
 // Lightning.
 c.next-=dt*c.now.bolts/60
 if(c.now.bolts>.6&&c.next<=0){
   c.next=.25+1.5*rand();const to=rand()<.62?aim(rand):null,way=here[2]+(rand()-.5)*(rand()<.7?1.2:6.28),far=130+760*rand()
   const at=to?to.at:[here[0]+cos(way)*far,215,here[1]+sin(way)*far],beats=[[0,1],[.06+.05*rand(),.45+.3*rand()],[.17+.09*rand(),.9]];if(rand()<.5)beats.push([.34+.12*rand(),.6])
   const q={t:0,at,what:to?.what||'cloud',power:.6+.4*rand(),beats,seed:rand()*1e4};c.strokes.push(q);events.push({kind:'bolt',...q})
 }else if(c.now.bolts<=.6)c.next=max(c.next,.3)
 for(const q of c.strokes)q.t+=dt
 c.strokes=c.strokes.filter(q=>q.t<.95);c.flash=min(1.2,c.strokes.reduce((sum,q)=>sum+lit(q)*q.power,0))
 return events
}
const row=({name,last,...k})=>({...k})
const want=(c,choice)=>{const n=skyOf(c).steps.length-1;return choice==='Storm'?n:choice==='Unsettled'?max(1,Math.ceil(n/2)):0}

// How it looks from a height: all of the gloom under the cloud, none of it above, where the sun
// always shines and only the hour counts. `sun` and `sky` multiply the light of a clear day.
export function lightAt(c,h){
 const hour=light0(c.hour),under=1-smooth(150,330,h),pall=c.pall*(1-smooth(110,300,h)),g=1-(1-c.now.gloom*under)*(1-.68*pall)
 hour.hue=hour.hue.map((v,i)=>v*(1-pall*[-.08,.22,.5][i]));hour.low=hour.low.map((v,i)=>v*(1-pall*[.06,.2,.34][i]))
 return {...hour,pall,day:hour.sun,gloom:g,sun:hour.sun*(1-.94*g),sky:hour.sky*(1-.2*g),lamps:max(hour.lamps,smooth(.45,1,g)*.8),stars:hour.stars*(1-g),flash:c.flash*(.35+.65*under),under}
}
// How much of what falls reaches a height: it forms in the cloud, and above that there is none.
export const falling=(c,h)=>c.now.fall*(1-smooth(150,230,h))
// What is in the air round the eye, and how much of it. Over a burning city that is ash, unless the
// weather has something heavier to offer.
export function around(c,h){
 const own=falling(c,h),ash=.6*smooth(.16,.8,c.pall)*(1-smooth(60,170,h))
 return ash>own&&c.now.fall<.08?{stuff:'ash',amount:ash}:{stuff:skyOf(c).stuff,amount:own}
}
// The colour of the light under the cloud, once there is smoke in it.
export const toneOf=c=>{const {tone}=skyOf(c),k=.92*c.pall/(c.pall+c.now.gloom+.01);return tone.map((v,i)=>v+([.36,.29,.235][i]-v)*k)}
// Something to say when the weather turns, for a captain who is down in it.
export const forecast=(c,{name,worse})=>name+' · '+(worse?'Wind '+breeze({now:weatherOf(c)})+' m/s':'Conditions improving')
