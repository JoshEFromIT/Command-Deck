// Weapons over a planet: what they are pointed at, what is in the air, and what it hits. Pure
// state and arithmetic in the frame of the land; ruin.js works out what a hit does to the town,
// and siege.js draws all of it.
//
// There is one aim point. A tap sets it, the mouse carries it, a lock keeps it on a building,
// and with none of these it is the ground ahead of the bow. Everything is fired at that point,
// and hits whatever stands in the way first.
import {plan,trace,without,within,standing,roof,lotAt,outline,toTown,turn} from './capital.js'
import {ground} from './world.js'
import {sea} from './aero.js'
import {hardpoints} from './hullform.js'
import {hurt,blast,crater,souls} from './ruin.js'
import {used} from './tally.js'
const {min,max,hypot,sin,cos,abs,sign,sqrt,cbrt,exp,round}=Math

// `power` is in the units ruin.js measures buildings in, `reach` how far the blast carries,
// `size` about the radius of the fire, `pit` the crater it leaves in open ground.
export const arms={
 beam:{name:'Beams',rate:14,wide:.55,far:820,focus:2.6},
 missile:{name:'Missile',power:60,reach:7,speed:66,turn:3.4,size:2.7,pit:1.5,wait:.3,salvo:8,beat:.16},
 torpedo:{name:'Torpedo',power:260,reach:16,speed:88,turn:2,size:6.4,pit:4.4,wait:.7,yields:[1,2.3,4],load:2.1},
 rail:{name:'Rail gun',power:430,far:900,wait:3.2}
}
const words={stepped:'Stepped tower',glass:'Glass tower',drum:'Round tower',twin:'Twin towers',terraces:'Terrace tower',sail:'Sail tower',hexagon:'Hexagon tower',needle:'Needle',spire:'The Spire',plain:'City block',court:'Courtyard block',corner:'Corner block',gable:'Old houses',shed:'Works hall',tank:'Fuel tank',stack:'Works chimney',cooling:'Cooling tower',podium:'Podium tower',arcology:'Arcology',arena:'Arena',hall:'Market hall',block:'City block'}
export const nameOf=o=>o.kind==='fuel'?'Fuel tank':words[o.name]||'Building'
export const gunnery=()=>({armed:false,free:false,point:null,ray:null,lock:null,aim:null,on:null,range:0,trigger:false,beam:0,hit:null,rounds:[],part:.46,look:0,clear:true,focus:0,focusAt:null,rest:0,wait:0,debt:0,scorch:null,side:0,stock:0,counted:0,told:0})

const unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)},from=(a,b)=>b.map((v,i)=>v-a[i])
// A place on the ship, given in her own frame, as it stands over the land.
export function aboard(a,[x,y,z]){const c=cos(a.yaw),s=sin(a.yaw),k=cos(a.bank||0),n=sin(a.bank||0),X=x*k-y*n,Y=x*n+y*k;return [a.x+X*c+z*s,4.71+a.h+Y,a.z-X*s+z*c]}
export const forward=a=>[-sin(a.yaw),-cos(a.yaw)]
export const middle=o=>without(o,0,standing(o)*.46,0)

// ---- The first thing a line meets: a building, the ground or the water.
const level=(x,z)=>max(sea,ground(x,z))
export function strike(p,d,far=arms.beam.far){
 const wall=trace(p,d,far),end=wall?wall.t:far,gap=t=>p[1]+d[1]*t-level(p[0]+d[0]*t,p[2]+d[2]*t),at=t=>p.map((v,i)=>v+d[i]*t)
 let t=0,last=0
 for(let i=0;i<220&&t<end;i++){
   const g=gap(t)
   if(g<=.04){let a=last,b=t;for(let k=0;k<11;k++){const m=(a+b)/2;gap(m)>.04?a=m:b=m}
     const q=at(b),wet=ground(q[0],q[2])<sea-.05,e=.8,n=wet?[0,1,0]:unit([level(q[0]-e,q[2])-level(q[0]+e,q[2]),2*e,level(q[0],q[2]-e)-level(q[0],q[2]+e)])
     return {t:b,at:q,n,lot:null,water:wet}}
   last=t;t=min(end,t+max(.5,min(g*.6,16)));if(t>=end)break
 }
 return wall?{t:wall.t,at:at(wall.t),n:wall.n,lot:wall.lot,water:false}:null
}

// ---- Aiming
export const inTown=([x,,z])=>outline(...toTown(x,z))<14
// Where the bow points at the ground: further ahead the higher she is.
export function ahead(a){const [x,z]=forward(a),far=min(420,90+a.h*1.5),p=aboard(a,[0,-1,-12]),q=[a.x+x*far,level(a.x+x*far,a.z+z*far)+1.5,a.z+z*far];return unit(from(p,q))}
export function sight(g,a){
 const p=aboard(a,[0,-1,-12]);if(g.lock&&standing(g.lock)<Math.max(1,g.lock.h*.12))g.lock=null
 let h=null
 if(g.lock){
   // The guns shoot straight, so aim at a part of it that can be seen from here, and look again now and then.
   const o=g.lock,at=part=>without(o,0,standing(o)*part,0),seen=part=>strike(p,unit(from(p,at(part))))?.lot===o
   if(g.look--<=0){g.look=12;const part=[g.part,.46,.7,.9,.22].find(seen);g.clear=part!==undefined;g.part=part??.46}
   h={at:at(g.part),lot:o}
 }
 else if(g.ray)h=strike(...g.ray)
 else if(g.point)h={at:g.point,lot:g.on&&standing(g.on)>1?g.on:null}
 h??=strike(p,ahead(a));if(!h)return g.aim=null
 g.aim=h.at;g.on=h.lot||null;g.range=hypot(...from(p,h.at));return g.aim
}
// What stands out ahead of her: tall, close and near the middle of the view comes first.
export function targets(a,far=460,many=9){
 const [x,z]=forward(a),out=[]
 for(const o of plan().index.near(a.x+x*far*.5,a.z+z*far*.5,far*.62)){
   const h=standing(o);if(h<2.5||h<o.h*.25)continue;const dx=o.x-a.x,dz=o.z-a.z,d=hypot(dx,dz),k=(dx*x+dz*z)/max(1,d);if(k<.55||d>far)continue
   out.push({o,score:h*(o.kind==='landmark'?1.5:o.kind==='fuel'?3:1)*k**4/(60+d)})
 }
 return out.sort((p,q)=>q.score-p.score).slice(0,many).map(t=>t.o)
}
export function next(g,a){const p=aboard(a,[0,-1,-12]),open=o=>[.46,.9].some(part=>strike(p,unit(from(p,without(o,0,standing(o)*part,0))))?.lot===o),all=targets(a),list=[...all.filter(open),...all.filter(o=>!open(o))];g.look=0;g.part=.46;if(!list.length){g.lock=null;return null}g.point=g.ray=null;return g.lock=list[(list.indexOf(g.lock)+1)%list.length]}
export function point(g,hit){g.lock=null;g.ray=null;g.point=hit?.at||null;g.on=hit?.lot||null}

// ---- Permission. A place where people still are is not fired on without the captain's word.
export const people=(g,town)=>g.aim&&inTown(g.aim)&&town.fled<.85?souls(town):0
export const held=(g,town)=>!g.free&&people(g,town)>0

// ---- Firing
// The way over whatever stands between: the line from here to there, pulled tight over the roofs
// like a string. It gives the corners to fly round, and none when the way is clear.
export function route(p,aim,lot){
 const dx=aim[0]-p[0],dz=aim[2]-p[2],far=hypot(dx,dz);if(far<12)return []
 const n=min(100,max(6,round(far/4.5))),line=[[0,p[1]]]
 for(let i=1;i<n;i++){
   let top=-99;for(const e of [-4,0,4]){const x=p[0]+dx*i/n-dz/far*e,z=p[2]+dz*i/n+dx/far*e;top=max(top,roof(x,z,lot)??ground(x,z))}
   line.push([i/n*far,max(top,sea)+6])
 }
 line.push([far,aim[1]])
 const hull=[];for(const c of line){while(hull.length>1){const a=hull.at(-2),b=hull.at(-1);if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))break;hull.pop()}hull.push(c)}
 return hull.slice(1,-1).map(([d,y])=>[p[0]+dx*d/far,y,p[2]+dz*d/far])
}
// `aim` and `lot` send one round of a salvo somewhere else than the mark, and `power` is the size of the warhead.
export function launch(g,kind,a,{aim=g.aim,lot=g.lock||g.on,power=1}={}){
 const tube=hardpoints.tubes[g.side^=1],p=aboard(a,tube),[x,z]=forward(a),c=cos(a.yaw),s=sin(a.yaw),out=sign(tube[0]),up=kind==='missile'?5:-1
 g.wait=arms[kind].wait
 const r={kind,p,power,v:[x*(a.v+30)+c*(a.slip+out*9),(a.vh||0)+up,z*(a.v+30)-s*(a.slip+out*9)],aim:[...aim],lot,age:0,whirl:Math.random()*6.28}
 const to=unit([r.aim[0]-p[0],0,r.aim[2]-p[2]]);r.way=[to[0],to[2]];r.via=route(p,r.aim,r.lot);g.rounds.push(r);return r
}
// They turn toward the mark harder and harder, so that they leave straight and arrive on it.
function guide(r,dt){
 const R=arms[r.kind];r.age+=dt
 if(r.lot&&standing(r.lot)<r.aim[1]-r.lot.y)r.aim=standing(r.lot)>1?middle(r.lot):[r.lot.x,r.lot.y+.4,r.lot.z]
 while(r.via.length){const d=from(r.p,r.via[0]);if(hypot(d[0],d[2])>6&&d[0]*r.way[0]+d[2]*r.way[1]>0)break;r.via.shift()}
 const to=unit(from(r.p,r.via[0]||r.aim)),k=min(1,dt*R.turn*min(2.6,.35+r.age*1.7))
 if(r.kind==='missile'){const w=.34*exp(-r.age*.9),q=r.whirl+r.age*8;to[0]+=cos(q)*w*to[2];to[2]-=cos(q)*w*to[0];to[1]+=sin(q)*w}
 for(let i=0;i<3;i++)r.v[i]+=(to[i]*R.speed-r.v[i])*k
}
function burst(town,r,hit){
 const R=arms[r.kind],w=r.power,at=hit.at.map((v,i)=>v+hit.n[i]*.35)
 if(hit.water)blast(town,at,R.power*w*.4,R.reach*w**.36,r.kind)  // a quay close by still feels it
 else{blast(town,at,R.power*w,R.reach*w**.36,r.kind);if(!hit.lot)crater(town,hit.at,R.pit*w**.34,r.kind)}
 return {kind:'burst',by:r.kind,at,n:hit.n,lot:hit.lot,water:hit.water,size:R.size*w**.38,power:w}
}
// A salvo spreads: the mark first, then round it in a widening spiral, onto whatever stands there.
// A tall building takes every other round itself, up and down its height.
export function fan(g,k,rand=Math.random){
 const o=g.lock||g.on;if(!k)return {aim:g.aim,lot:o}
 if(o&&k%2&&standing(o)>7)return {aim:without(o,(rand()-.5)*o.w*.7,standing(o)*(.15+.75*rand()),(rand()-.5)*o.d*.7),lot:o}
 const a=k*2.4+g.told,r=4+3.1*sqrt(k),x=g.aim[0]+cos(a)*r,z=g.aim[2]+sin(a)*r,lot=lotAt(x,z)
 return {lot,aim:lot?without(lot,0,standing(lot)*.6,0):[x,level(x,z),z]}
}
// How far it is through a building from a place on its wall.
function through(o,at,d){
 const t=turn+o.turn,c=cos(t),s=sin(t),p=within(o,...at),v=[d[0]*c+d[2]*s,d[1],d[2]*c-d[0]*s],lo=[-o.w/2,0,-o.d/2],hi=[o.w/2,standing(o),o.d/2]
 let far=99;for(let k=0;k<3;k++)if(abs(v[k])>1e-9)far=min(far,((v[k]>0?hi[k]:lo[k])-p[k])/v[k]);return max(.1,far)
}
// The rail gun throws a slug that is there at once. It goes in at one wall and out at the other,
// and on through the next building, until its energy is spent or it meets the ground.
export function rail(g,town,a){
 const R=arms.rail,from0=aboard(a,[0,-1,-13.4]),d=unit(from(from0,g.aim)),out=[];let at=from0,left=R.power,gone=0
 for(let i=0;i<10&&left>25&&gone<R.far;i++){
   const h=strike(at,d,R.far-gone);if(!h){at=at.map((v,k)=>v+d[k]*(R.far-gone));break}
   if(!h.lot){const k=left/R.power;if(!h.water)crater(town,h.at,1+1.8*k,'rail');out.push({kind:'slug',at:h.at,n:h.n,lot:null,water:h.water,size:1.4+2.2*k});at=h.at;break}
   const o=h.lot,deep=through(o,h.at,d),exit=h.at.map((v,k)=>v+d[k]*deep),dose=min(left*.45,R.power*.42)
   hurt(town,o,within(o,...h.at),dose*.5,{wide:.15,heat:.5,dir:d,by:'rail'});hurt(town,o,within(o,...exit),dose*.5,{wide:.24,heat:.6,dir:d,by:'rail'})
   out.push({kind:'slug',at:h.at,n:h.n,lot:o,size:1.2},{kind:'slug',at:exit,n:d,lot:o,size:2,out:true})
   left-=dose*1.2+deep*1.5;gone+=h.t+deep;at=exit.map((v,k)=>v+d[k]*.06)
 }
 town.alarm=true;g.rest=R.wait;return [{kind:'rail',from:from0,to:at,at},...out]
}
// A tenth of a second of beam on whatever it touches.
function burn(g,town,h){
 const e={kind:'beam',at:h.at,n:h.n,lot:h.lot,water:h.water,power:1+1.5*g.focus};used(town,'beam',.1);if(h.water)return e
 if(h.lot){const q=within(h.lot,...h.at);hurt(town,h.lot,q,arms.beam.rate*.1*(1+1.8*g.focus),{wide:arms.beam.wide*(1-.2*g.focus),heat:1.5,by:'beam'});town.alarm=true;return e}
 const o=g.scorch;if(o&&hypot(...from(o.at,h.at))<1.3)o.t+=.1;else g.scorch={at:h.at,t:.1,cut:0}
 const s=g.scorch;if(s.t-s.cut>.5){s.cut=s.t;crater(town,s.at,min(2.6,.55+.4*cbrt(s.t)),'beam')}
 return e
}
// One frame. `able` says whether the guns have power. Returns what has happened.
export function work(g,town,a,dt,{able=true}={}){
 const out=[];g.wait=max(0,g.wait-dt);g.rest=max(0,g.rest-dt)
 const p=aboard(a,[0,-.4,-12]),on=g.armed&&g.trigger&&able&&!!g.aim&&!held(g,town);g.hit=null
 g.beam+=((on?1:0)-g.beam)*(1-exp(-dt*(on?16:10)))
 if(g.beam>.03&&g.aim){
   const h=strike(p,unit(from(p,g.aim)));g.hit=h
   // Held on one place the beams draw together and bite harder. Swept along, they stay wide.
   if(on&&h){const f=g.focusAt??=[...h.at],off=from(f,h.at),k=1-exp(-dt*3);for(let i=0;i<3;i++)f[i]+=off[i]*k;g.focus=hypot(...off)<.8?min(1,g.focus+dt/arms.beam.focus):g.focus*exp(-dt*2.2)}
   if(on&&h){g.debt=min(.35,g.debt+dt);while(g.debt>=.1){g.debt-=.1;out.push(burn(g,town,h))}}
 }
 if(!on){g.focus*=exp(-dt*3);if(g.focus<.02)g.focusAt=null}
 for(let i=g.rounds.length;i-->0;){
   const r=g.rounds[i];let left=min(dt,.25),hit=null
   while(left>1e-6&&!hit){
     const t=min(left,1/60);left-=t;guide(r,t);const v=hypot(...r.v),d=r.v.map(k=>k/v),h=strike(r.p,d,v*t+.2)
     if(h&&h.t<=v*t+.2)hit=h;else for(let k=0;k<3;k++)r.p[k]+=r.v[k]*t
   }
   if(hit)out.push(burst(town,r,hit))
   if(hit||r.age>12)g.rounds.splice(i,1)
 }
 return out
}
