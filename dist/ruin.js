// What has happened to the city. Pure state and arithmetic: which buildings are holed, burning or
// coming down, and what that leads to next. The renderer draws it and the tests run it.
//
// Everything that hurts a building goes through `hurt`: a blast, a beam, the ship, or another
// building falling on it. When too little is left to carry what is above, `doom` starts a short
// countdown, and then the part above the break falls: straight down, or over like a tree.
//
// A building is described in its own frame: [across, up, along] in units, from the middle of its
// foot. `top` is how high it still stands, `ragged` how uneven the break is, `burn` how black it
// is, `hot` how much of it is on fire, and each hole is [across, up, along, radius]. Where one
// side has come away, `slant` is the slope it left: how it falls across and along, and its height
// in the middle. What each loss comes to is written down in tally.js, and `by` says who began it.
import {plan,dice,turn,within,without,standing,street,trace,avenue,storey,deck,offPort,port} from './capital.js'
import {ledger,struck,fell,assess,caught,sweep,pit,there,loss} from './tally.js'
const {min,max,floor,hypot,sin,cos,abs,sign,sqrt,cbrt,PI,round,exp}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))

export const pull=1.9                       // how fast things fall, in units per second squared
// What a building can take, in the same units as the weapons: a missile is 60, a torpedo 260.
const tough={old:.62,villa:.55,works:.75,fuel:.32,park:.5,homes:.9,mid:1,core:1.12,landmark:1.35}
export const strength=o=>6*(o.w*o.d*o.h)**.42*(tough[o.kind]||1)
export const none=[0,0,0,0]

// ---- The state of a town
export function ruins({name='',life=0,wreck=0}={},burnt=.3){
 const town={name,life,t:0,of:new Map(),live:new Set(),pending:[],events:[],changed:new Set(),scars:[],alarm:false,fled:0,toll:ledger(),rand:dice(5501),debt:0,blasts:[],boom:0}
 if(wreck)for(const [id,b] of aged(wreck,burnt)){const o=plan().lots[id],full=strength(o);const was={...sound(o),...b,full,hp:full*.5*b.top/o.h,old:true};was.booked=loss(was);town.of.set(id,was)}
 return town
}
const sound=o=>{const full=strength(o);return {o,full,hp:full,top:o.h,ragged:0,burn:0,hot:0,fire:0,holes:[],doom:0,fall:null,lost:0}}
const look=(town,o)=>town.of.get(o.id)||(town.of.set(o.id,sound(o)),town.of.get(o.id))
// The plan is shared by every world; this puts one world's damage on it.
export function occupy(town){for(const o of plan().lots){const b=town.of.get(o.id);if(b&&b.top<o.h)o.top=b.top;else delete o.top;if(b?.slant)o.cut=b.slant;else delete o.cut}}
// A city left to itself for years: some of it down, some of it open to the sky, all of it dark.
// The shapes that are a plain box, so that a cut through them can be drawn.
const boxy=new Set(['plain','block','podium'])
// The slope from a height on one side up to the top. `keep` is how far past the middle the roof still reaches.
const slope=(o,side,at,tall,keep)=>{const half=side[0]?o.w/2:o.d/2,m=(tall+.4-at)/(half*(1+keep));return [-m*side[0],at+half*m,-m*side[1]]}
export function aged(share,burnt=.3){
 const rand=dice(9173),out=new Map()
 for(const o of plan().lots){
   if(rand()>share)continue
   const cut=rand()<.7,top=cut?o.h*(.22+.7*rand()):o.h,holes=[]
   for(let i=floor(rand()*3)+(cut?0:1);i>0;i--){const side=floor(rand()*4),along=(rand()-.5)*.8,x=side<2?(side?1:-1)*o.w/2:along*o.w,z=side<2?along*o.d:(side===2?1:-1)*o.d/2;holes.push([x,top*(.15+.7*rand()),z,min(3.6,(.5+rand())*min(o.w,o.d)*.24)])}
   // Of the plain blocks, some have lost a side instead of the top.
   const split=boxy.has(o.name)&&o.h>4&&rand()<.4,side=[[1,0],[-1,0],[0,1],[0,-1]][floor(rand()*4)],low=o.h*(.05+.3*rand())
   if(split){out.set(o.id,{top:o.h,ragged:.5,burn:burnt*(.5+.8*rand()),hot:0,holes:[],slant:slope(o,side,low,o.h,.5*rand())});continue}
   out.set(o.id,{top,ragged:cut?min(2.4,.3+o.h*.05)*(.6+.8*rand()):0,burn:burnt*(.5+.8*rand()),hot:0,holes})
 }
 return out
}
// The numbers the shader takes for one building, and for the part of it that is falling.
// A cut made by the ship is told from a blast by a hundred added to its width.
const sent=h=>h?[h[0],h[1],h[2],h[4]?100+h[3]:h[3]]:none
export const harmOf=(o,b)=>({harm:[b.top>=o.h?o.h+9:b.top,max(.001,b.ragged),b.burn,b.hot],woundA:sent(b.holes[0]),woundB:sent(b.holes[1]),woundC:b.slant?[...b.slant,-1]:sent(b.holes[2])})
export const fallingOf=(o,b)=>{const f=b.fall,all=harmOf(o,b);if(f.kind==='shear')return {...all,harm:[f.at+f.len/2-f.h-.1,-.3,b.burn,b.hot],woundC:[...b.slant,-2]};return {...all,harm:[f.kind==='sink'?max(f.at,f.drop+f.heap-.3):f.at,-max(.3,b.ragged),b.burn,b.hot]}}

// ---- Damage
const said=(town,kind,at,more)=>town.events.push({kind,at,...more})
// The nearest place on a building to a point, in the building's frame, and how far off it is.
export function nearest(o,[x,y,z]){
 const q=within(o,x,y,z),p=[clamp(q[0],-o.w/2,o.w/2),clamp(q[1],0,standing(o)),clamp(q[2],-o.d/2,o.d/2)]
 return {p,d:hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])}
}
// Holes grow into each other. Only three are kept, so a fourth joins the one nearest to it.
// What the ship cuts is a flat slot, as wide as she is there: a fifth number says how flat.
export const slot=2.3
function puncture(b,p,r,cut=false){
 const {o,holes}=b,most=cut?min(11,.64*max(o.w,o.d,3)):max(1.2,.62*max(min(o.w,o.d),min(o.h,8)))
 let best=-1,near=9e9;holes.forEach((h,i)=>{const d=hypot(h[0]-p[0],h[1]-p[1],h[2]-p[2])-h[3];if(d<near){near=d;best=i}})
 if(best<0||near>r*.35&&holes.length<3){holes.push(cut?[...p,min(most,r),slot]:[...p,min(most,r)]);return}
 if(cut){
   // The smallest that holds both: a cut gets longer as she goes on, but not wider than she is.
   const h=holes[best],d=near+h[3],R=max(h[3],r,(d+h[3]+r)/2),k=r>=d+h[3]?1:d>1e-3?(R-h[3])/d:0
   for(let i=0;i<3;i++)h[i]+=(p[i]-h[i])*k;if(r>h[3]*.7)h[4]=slot;h[3]=min(most,R);return
 }
 const h=holes[best],k=r**3/(r**3+h[3]**3);for(let i=0;i<3;i++)h[i]+=(p[i]-h[i])*k;h[3]=min(most,max(cbrt(r**3+h[3]**3),near>0?(near+h[3]+r)*.5:0))
}
// How much of the section is gone at a height, 0 to 1.
export function gap(b,y){
 const {w,d}=b.o;let gone=0
 for(const [a,h,c,r,flat=.82] of b.holes){const q=r*r-((y-h)*flat)**2;if(q<=0)continue;const s=sqrt(q),span=(m,half)=>max(0,min(m+s,half)-max(m-s,-half));gone+=min(span(a,w/2)*span(c,d/2),PI*q)*.85}
 return min(1,gone/(w*d))
}
// `dose` is how much of a blow this building takes at `p`. `wide` sets how large a hole it leaves,
// `heat` how likely it is to burn, `dir` which way it is being pushed, and `by` what is doing it.
export function hurt(town,o,p,dose,{heat=1,wide=.26,dir=null,by,cut=0}={}){
 if(!(dose>.5)||standing(o)<.4)return null
 const b=look(town,o);if(b.fall||b.gone)return b
 if(by)b.by=by;struck(town,b)
 b.hp-=dose;b.old=false;town.live.add(b);town.changed.add(o.id)
 const r=cut||wide*sqrt(dose);if(r>.22)puncture(b,p,r,cut>0)
 b.burn=min(.92,b.burn+min(.34,dose/b.full*.36*heat));caught(town,b,min(.5,dose/b.full*.3),'struck');assess(town,b)
 if(o.kind!=='park'&&town.rand()<dose/b.full*2.4*heat){if(!b.fire)said(town,'ignite',without(o,...p),{size:r});b.fire=max(b.fire,(o.kind==='fuel'?70:26)+66*town.rand())}
 if(b.doom)return b
 const weak=b.holes.find(h=>h[1]<b.top*.92&&gap(b,h[1])>.6)
 if(b.hp<=0||weak)doom(town,b,weak&&b.hp>0?weak[1]:null,dir)
 return b
}
// A blast in the open air. Whatever stands in front takes most of it.
export function blast(town,at,power,reach,by){
 const found=[];for(const o of plan().index.near(at[0],at[2],reach)){if(standing(o)<.4)continue;const {p,d}=nearest(o,at);if(d<reach)found.push({o,p,d})}
 let most=0,panes=0;for(const {o,p,d} of found.sort((a,b)=>a.d-b.d)){
   let cover=1;if(d>1.5){const to=without(o,...p),way=to.map((v,i)=>(v-at[i])/d),first=trace(at,way,d-.05);if(first&&first.lot!==o)cover=.35}
   const dose=power*(1-d/reach)**1.5*cover;most=max(most,dose);hurt(town,o,p,dose,{by})
   // The front of the blast takes the windows as it passes.
   if(dose>3&&o.style<4&&panes++<9){const to=without(o,...p);said(town,'shatter',to,{wait:d/57,size:min(3,.5+dose/40),n:to.map((v,i)=>(at[i]-v)/(d+.4))})}
 }
 // Anything flying close by feels it as well.
 town.blasts.push({id:++town.boom,at:[...at],power,reach});if(town.blasts.length>8)town.blasts.shift()
 said(town,'stain',at,{r:reach*.8,soot:min(1,power/170)});if(power>=200)mains(town,at,by);if(at[1]-reach<(street(at[0],at[2])??-99))sweep(town,at,reach*.56*min(1,power/60),by);town.alarm=true;return most
}
// Gas runs under the streets. A heavy blast close to one can run along it, one cover after another.
function mains(town,[x,,z],by){
 const {rand}=town,{at,way,off}=avenue(x,z);if(off>13||rand()>.6)return
 const s=rand()<.5?-1:1;let t=town.t+.55,far=3
 for(let i=2+floor(rand()*4);i>=0;i--){t+=.2+.24*rand();far+=5+4*rand();const p=at.map((v,k)=>v+way[k]*s*far),y=street(...p);if(y===null)return;town.pending.push({t,at:[p[0],y+.2,p[1]],power:26,reach:6,gas:true,by})}
}
// The ship has gone right through a building at some height: what stood above that comes down.
export function topple(town,o,height,dir){
 const b=look(town,o);if(b.fall||b.gone)return
 b.by='ship';b.push=dir;b.hp=min(b.hp,0);if(!b.doom)doom(town,b,height,dir)
 b.doom=.05;b.at=clamp(height,.2,standing(o)*.92)
}
// A bowl in open ground. Only so many are kept; the oldest and smallest fill in first.
export const craters=24
export function crater(town,[x,y,z],r,by){
 // The landing deck is steel, and the causeway to the quay stands on piles.
 const far=hypot(x,z);if(far<deck||far<port.r0&&offPort(x,z)<r)return null
 const old=town.scars.find(c=>hypot(c.x-x,c.z-z)<max(c.r,r)*.55)
 if(old){old.r=min(9,cbrt(old.r**3+r**3));old.t=town.t}else{if(town.scars.length>=craters)town.scars.splice(town.scars.reduce((m,c,i,l)=>c.r+c.t*.01<l[m].r+l[m].t*.01?i:m,0),1);town.scars.push({x,y,z,r,t:town.t})}
 pit(town,[x,y,z],old?r*.5:r,by);said(town,'crater',[x,y,z],{r});return old||town.scars.at(-1)
}

// ---- Coming down
function doom(town,b,height,dir){
 const {o}=b,tall=b.top,worst=b.holes.reduce((m,h)=>h[3]>m[3]?h:m,[0,tall*.2,0,0])
 b.at=height??clamp(worst[1],0,tall);b.worst=worst;b.over=-b.hp/b.full;b.push??=dir
 b.doom=o.kind==='fuel'?.05:tall<6?.12:.5+min(1.9,tall*.03)*(.5+town.rand())
 if(tall>7)said(town,'groan',without(o,0,b.at,0),{size:tall})
 // Stored fuel goes up a moment later, and takes its neighbours with it.
 if(o.kind==='fuel')town.pending.push({t:town.t+.1+town.rand()*.55,at:without(o,0,min(2,tall/2),0),power:150+60*town.rand(),reach:13,fuel:true,by:b.by})
}
function give(town,b){
 const {o,worst}=b,{rand}=town,tall=b.top,slim=tall/min(o.w,o.d),high=b.at>tall*.35,t=turn+o.turn
 // It falls to the side that has lost its support, unless something is pushing it.
 let side=b.push?[b.push[0]*cos(t)+b.push[2]*sin(t),b.push[2]*cos(t)-b.push[0]*sin(t)]:[worst[0]/o.w,worst[2]/o.d]
 const lopsided=b.push?1:2*max(abs(side[0]),abs(side[1])),over=tall>6&&(high?lopsided>.35:slim>2.1&&(b.push||rand()<.6)&&lopsided>.2)
 side=abs(side[0])>=abs(side[1])?[sign(side[0])||1,0]:[0,sign(side[1])||1]
 // One side of a plain block comes away and slides into the street. The rest stays up, cut open.
 if(boxy.has(o.name)&&!b.slant&&!b.push&&tall>4&&lopsided>.5&&b.over<.8&&rand()<.8){
   const half=side[0]?o.w/2:o.d/2,at=clamp(worst[1]*.55,.4,tall*.4);b.slant=o.cut=slope(o,side,at,tall,-.15+.55*rand())
   b.fall={kind:'shear',at,len:tall-at,heap:clamp(.05*tall+.006*o.w*o.d,.35,2),t:0,side,half,angle:0,spin:.012,free:true,s:0,h:(at+tall)/2,vs:0,vh:0}
   b.ragged=max(b.ragged,.45);b.doom=0;b.hp=b.full*.3;b.fire=max(b.fire,12);b.holes=b.holes.filter(h=>h[1]<b.slant[1]+b.slant[0]*h[0]+b.slant[2]*h[2]).slice(0,2)
   caught(town,b,.45,'fallen');fell(town,b);assess(town,b);town.changed.add(o.id);said(town,'break',without(o,side[0]*half,at,side[1]*half),{size:tall-at,how:'shear',b});return
 }
 const at=clamp(high?b.at:b.at*.7,min(.7,tall*.3),tall*.94),len=tall-at,heap=clamp(.09*tall+.012*o.w*o.d,.35,3)
 b.fall={kind:over?'topple':'sink',at,len,heap,t:0,drop:0,v:0,side,half:side[0]?o.w/2:o.d/2,angle:.02,spin:b.push?.16:.03,slip:at>4?.72+rand()*.35:9,free:false,s:0,h:at+len/2,vs:0,vh:0}
 b.top=o.top=at;b.ragged=min(2.4,.35+.05*min(o.w,o.d)+.02*tall)*(.7+.6*rand());b.doom=0;b.hp=b.full*max(.1,.55*at/o.h);b.fire=max(b.fire,over||at>3?14:0)
 caught(town,b,over?len/tall:1,'fallen');fell(town,b);assess(town,b);town.changed.add(o.id);said(town,'break',without(o,0,at,0),{size:len,how:b.fall.kind,b})
}
// Where a point of the falling part is now, in the world. In the plane it turns in, `s` runs the
// way it falls and `h` is height; the third direction does not change.
export function pose(b,[a,y,c]){
 const {o,fall:f}=b;if(f.kind==='sink')return without(o,a,y-f.drop,c)
 const s=a*f.side[0]+c*f.side[1],q=a*f.side[1]-c*f.side[0],k=cos(f.angle),n=sin(f.angle),mid=f.at+f.len/2,S=f.s+s*k+(y-mid)*n,H=f.h-s*n+(y-mid)*k
 return without(o,S*f.side[0]+q*f.side[1],H,S*f.side[1]-q*f.side[0])
}
// While it still hangs on its edge, that edge is where it turns.
function hinge(f){const k=cos(f.angle),n=sin(f.angle),m=f.len/2;f.s=f.half-f.half*k+m*n;f.h=f.at+f.half*n+m*k}
const floorAt=(o,x,z)=>street(x,z)??o.y
function drop(town,b,dt){
 const {o,fall:f}=b;f.t+=dt
 if(f.kind==='sink'){
   // It holds for a moment, then goes, crushing what is under it as it comes.
   f.v+=pull*(1-.8*exp(-f.t*1.5))*.94*dt;f.drop+=f.v*dt
   const n=floor(f.drop/storey);if(n>(f.n||0)){f.n=n;f.v*=.975;said(town,'floor',without(o,0,max(.4,b.top),0),{b,n})}
   b.top=o.top=min(b.top,max(f.heap,f.at-f.drop));town.changed.add(o.id)
   if(f.drop>=f.at+f.len-f.heap)land(town,b)
   return
 }
 if(f.lies){f.settle=min(1,f.settle+dt/1.6);return}
 if(f.kind==='shear'){
   // It tears loose from the top down, leans out and slides, and breaks up where it meets the street.
   f.vh-=pull*(1-.85*exp(-f.t*1.1))*dt;f.vs+=(.5-.3*f.vs)*dt;f.spin+=.035*dt;f.angle+=f.spin*dt;f.s+=f.vs*dt;f.h+=f.vh*dt;town.changed.add(o.id)
   if(f.at+f.len/2-f.h>f.at+f.len*.74)land(town,b)
   return
 }
 // It creaks as it leans, and sheds its glass.
 if(!f.free&&f.angle<.7&&(f.creak=(f.creak??.3)-dt)<=0){f.creak=.4+.7*town.rand();said(town,'creak',without(o,f.side[0]*f.half,f.at,f.side[1]*f.half),{b,size:f.len})}
 f.spin+=1.5*pull/f.len*1.3*sin(f.angle+.05)*(f.free?0:1)*dt;f.angle+=f.spin*dt
 if(!f.free){
   hinge(f)
   if(f.angle>f.slip){const k=cos(f.angle),n=sin(f.angle),m=f.len/2;f.free=true;f.vs=(f.half*n+m*k)*f.spin;f.vh=(f.half*k-m*n)*f.spin}
 }else{f.vh-=pull*dt;f.s+=f.vs*dt;f.h+=f.vh*dt}
 // Does any corner of it touch the street, or a roof on the way?
 const {w,d}=o,side=f.side[0]?d/2:w/2;let hit=false
 for(const y of [f.at,f.at+f.len*.5,f.at+f.len])for(const s of [-f.half,f.half]){
   const [x,h,z]=pose(b,[s*f.side[0],y,s*f.side[1]]);if(!f.free&&y===f.at)continue
   if(h<floorAt(o,x,z)+.15)hit=true
   else for(const n of plan().index.at(x,z)){if(n===o)continue;const q=within(n,x,h,z),m=town.of.get(n.id);if(m?.fall||abs(q[0])>n.w/2||abs(q[2])>n.d/2||q[1]>standing(n))continue
     // It meets a neighbour: that one takes the blow, and it is held up a little.
     if((f.met??=new Set()).has(n.id))continue;f.met.add(n.id);const force=b.full*(.1+f.len*.0036);hurt(town,n,nearest(n,[x,h,z]).p,force,{heat:.3,dir:way(o,f),by:b.by});said(town,'slam',[x,h,z],{size:side,from:[x,h,z]});f.spin*=.72;if(f.free)f.vh*=.6}
 }
 if(hit)land(town,b)
}
const way=(o,f)=>{const [x,,z]=without(o,0,0,0),[a,,c]=without(o,f.side[0],0,f.side[1]);return [a-x,0,c-z]}
function land(town,b){
 const {o,fall:f}=b
 if(f.kind==='sink'){
   b.top=o.top=f.heap;b.fall=null;b.holes=[];b.gone=true;b.slant=null;delete o.cut;b.fire=b.fire>0?20:0
   said(town,'heap',without(o,0,0,0),{w:o.w,d:o.d,h:f.heap,turn:o.turn,size:f.at+f.len,b});said(town,'stain',without(o,0,0,0),{r:max(o.w,o.d)*.9+4,soot:.12,dust:1})
   for(const n of plan().index.near(o.x,o.z,max(o.w,o.d)/2+4)){if(n===o)continue;const {p,d}=nearest(n,without(o,0,1.5,0)),reach=max(o.w,o.d)/2+4;if(d<reach)hurt(town,n,p,min(46,b.full*.16)*(1-d/reach),{heat:.15,by:b.by})}
   sweep(town,without(o,0,0,0),max(o.w,o.d)*.62+1,b.by);assess(town,b);town.changed.add(o.id);return
 }
 if(f.kind==='shear'){
   const far=f.half*.8+f.s,wide=f.half*1.1+3,at=without(o,f.side[0]*far,0,f.side[1]*far),w=f.side[0]?wide:o.w,d=f.side[0]?o.d:wide
   b.fall=null;b.push=null;at[1]=floorAt(o,at[0],at[2]);said(town,'heap',at,{w,d,h:f.heap,turn:o.turn,size:f.len,b});said(town,'stain',at,{r:max(w,d)*.8+3,soot:.1,dust:1});town.changed.add(o.id)
   for(const n of plan().index.near(at[0],at[2],wide)){if(n===o)continue;const {p,d}=nearest(n,[at[0],at[1]+1.5,at[2]]);if(d<wide)hurt(town,n,p,min(40,b.full*.1)*(1-d/wide),{heat:.15,by:b.by})}
   sweep(town,at,wide*.7,b.by)
   return
 }
 // Along its whole length it comes down on whatever is there.
 const from=pose(b,[0,f.at,0]),to=pose(b,[0,f.at+f.len,0]),wide=(f.side[0]?o.d:o.w)/2,dir=way(o,f),n=max(2,round(f.len/4)),speed=f.free?hypot(f.vs,f.vh)+f.spin*f.len/2:f.spin*f.len
 const met=new Set();for(let i=0;i<=n;i++){const k=i/n,x=from[0]+(to[0]-from[0])*k,z=from[2]+(to[2]-from[2])*k
   for(const q of plan().index.near(x,z,wide+1)){if(q===o||met.has(q.id)||f.met?.has(q.id))continue;const at=[x,floorAt(o,x,z)+2,z],{p,d}=nearest(q,at);if(d<wide+1){met.add(q.id);hurt(town,q,[p[0],standing(q)*.7,p[2]],b.full*(.08+.0022*f.len)*(.5+speed/14)*(1-.4*d/(wide+1)),{heat:.3,dir,by:b.by})}}
   sweep(town,[x,0,z],wide+.6,b.by)}
 said(town,'slam',[(from[0]+to[0])/2,min(from[1],to[1]),(from[2]+to[2])/2],{from,to,size:wide,speed,long:f.len,b})
 for(let i=0;i<=2;i++)said(town,'stain',[from[0]+(to[0]-from[0])*i/2,0,from[2]+(to[2]-from[2])*i/2],{r:wide+f.len/6+2,soot:.1,dust:1})
 // A tower that went over at its foot lies where it fell. What fell from high up is only rubble.
 if(!f.free&&f.at<6){f.lies=true;f.settle=0;f.spin=0;b.holes=b.holes.slice(0,3)}
 else{b.fall=null;b.push=null;b.holes=b.holes.filter(h=>h[1]<b.top*.92);said(town,'heap',[(from[0]+to[0])/2,floorAt(o,(from[0]+to[0])/2,(from[2]+to[2])/2),(from[2]+to[2])/2],{w:wide*2,d:f.len*.8,h:min(2.6,.5+wide*.25),turn:Math.atan2(to[2]-from[2],to[0]-from[0])-turn+PI/2,size:f.len,b})}
 town.changed.add(o.id)
}

// ---- Time passes
const slice=1/60
export function step(town,dt){
 town.debt+=min(dt,.5);while(town.debt>=slice-1e-9){tick(town,slice);town.debt-=slice}
 return town.events.splice(0)
}
function tick(town,dt){
 const beat=floor(town.t*4);town.t+=dt;const pulse=floor(town.t*4)!==beat
 if(town.alarm)town.fled+=(.94-town.fled)*dt/38
 for(let i=town.pending.length;i-->0;){const q=town.pending[i];if(q.t>town.t)continue;town.pending.splice(i,1);said(town,q.gas?'gas':'blast',q.at,{power:q.power,reach:q.reach,fuel:q.fuel});if(q.gas&&town.rand()<.5)crater(town,[q.at[0],q.at[1]-.2,q.at[2]],.8+.5*town.rand(),q.by);blast(town,q.at,q.power,q.reach,q.by)}
 for(const b of town.live){
   const {o}=b
   if(b.doom&&(b.doom-=dt)<=0)give(town,b)
   if(b.fall)drop(town,b,dt)
   if(b.fire>0){
     b.fire-=dt;b.hot+=(min(1,.3+b.fire/36)-b.hot)*dt*.5;b.burn=min(.92,b.burn+.007*b.hot*dt)
     if(!b.fall&&!b.doom&&!b.gone){b.hp-=b.full*.0032*b.hot*dt;if(b.hp<=0)doom(town,b,null,null)}
     // Old streets burn from house to house.
     if(pulse&&(o.kind==='old'||o.kind==='villa')&&b.hot>.5&&town.rand()<.012){const next=plan().index.near(o.x,o.z,4).filter(n=>n!==o&&!town.of.get(n.id)?.fire&&standing(n)>1);if(next.length){const n=next[floor(town.rand()*next.length)];hurt(town,n,nearest(n,without(o,0,1.5,0)).p,3,{heat:0,by:b.by});const c=look(town,n);c.fire=40+50*town.rand()}}
   }else if(b.hot)b.hot=b.hot<.02?0:b.hot*(1-dt*.25)
   if(pulse&&(b.hot||b.fire>0)){town.changed.add(o.id);if(b.hot>.2&&!b.gone)caught(town,b,.0014*b.hot,'burning');assess(town,b)}
   if(!b.doom&&!(b.fire>0)&&!b.hot&&(!b.fall||b.fall.lies&&b.fall.settle>=1))town.live.delete(b)
 }
}
// Where it is burning, for the smoke: the fire comes out of the holes and off the top.
export function* fires(town){
 for(const b of town.live)if(b.hot>.05&&!(b.fall&&!b.fall.lies)){
   const {o}=b,h=b.holes.length&&!b.gone?b.holes[floor(b.o.seed*97)%b.holes.length]:null
   yield {b,at:h&&h[1]<b.top?without(o,h[0],h[1],h[2]):without(o,0,b.top*.95,0),size:h?h[3]:min(o.w,o.d)*.4,heat:b.hot}
 }
}
export const souls=town=>round(there(town))
