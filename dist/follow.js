// The camera that goes along with a shot. It rides behind a torpedo or a missile, stops at a place
// where the target can be seen, and stays there while whatever was hit comes down. Only state and
// arithmetic, in the frame of the land: game.js puts the lens where this says.
import {strike,middle} from './gunnery.js'
import {standing,roof,without} from './capital.js'
import {ground} from './world.js'
import {sea} from './aero.js'
import {pose} from './ruin.js'
const {min,max,hypot,sin,cos,atan2,abs,exp}=Math

export const modes=['Torpedoes','Every shot','Off']
// `phase` is '' while the lens is with the ship, then ride, stand and watch.
export const chaser=(mode=modes[0])=>({mode,phase:'',round:null,lot:null,t:0,quiet:0,aim:[0,0,0],dir:[0,0,-1],eye:[0,0,0],look:[0,0,0],fov:50,pace:1})

const from=(a,b)=>b.map((v,i)=>v-a[i]),along=(a,d,k)=>a.map((v,i)=>v+d[i]*k),unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)}
const open=(x,z)=>max(sea+1,ground(x,z),roof(x,z)??-99)
// A place to stand with a clear view: a little to one side of the way the shot comes in and low
// down, if that can be had, and higher, further round or closer in if buildings are in the way.
// It looks at one place at a time, so the search can be spread over the flight of a torpedo.
function* search(at,way,far,lot){
 const back=atan2(-way[1],-way[0]),tall=lot?standing(lot):0,half=lot?max(lot.w,lot.d)*.46:0;let best=null,most=0
 for(const near of [1,.68,1.4])for(const lift of [.2,.38,.62,.95])for(const turn of [.75,-.75,1.25,-1.25,.3,-.3,1.8,-1.8]){
   const r=far*near*cos(lift),c=cos(back+turn),s=sin(back+turn),x=at[0]+c*r,z=at[2]+s*r,p=[x,max(at[1]-tall*.2+far*near*sin(lift),open(x,z)+2.5),z]
   // The middle, the top, the foot and both edges of what will be hit.
   const mid=lot?without(lot,0,tall*.45,0):at,marks=lot?[at,without(lot,0,tall*.9,0),without(lot,0,tall*.2,0),[mid[0]-s*half,mid[1],mid[2]+c*half],[mid[0]+s*half,mid[1],mid[2]-c*half]]:[at,[at[0],at[1]+5,at[2]]]
   const seen=marks.filter(m=>{const d=from(p,m),l=hypot(...d),h=strike(p,d.map(v=>v/l),l-1);return !h||lot&&h.lot===lot}).length/marks.length
   if(seen===1)return p
   const score=seen-lift*.09-abs(turn)*.02-abs(near-1)*.1;if(seen&&score>most){most=score;best=p}
   yield best
 }
 return best||[at[0]-way[0]*far*.4,max(at[1],open(at[0],at[2]))+far*.9,at[2]-way[1]*far*.4]
}
export function vantage(at,way,far,lot=null){const s=search(at,way,far,lot);let q;do q=s.next();while(!q.done);return q.value}
const distance=(lot,size,aspect)=>max(24,(lot?standing(lot)*.95+max(lot.w,lot.d)*.8:0)+size*2.2)*max(1,1/aspect)**.7
const near=(town,at)=>[...town.live].filter(b=>(b.doom||b.fall&&!b.fall.lies)&&hypot(b.o.x-at[0],b.o.z-at[2])<80)
function stand(c,at,way,lot,size,aspect){
 let q=null;if(c.scout)do q=c.scout.next();while(!q.done);const eye=q?.value||c.spot||vantage(at,way,distance(lot,size,aspect),lot),tall=lot?standing(lot):0
 // As long a lens as takes all of it in, whatever the distance came to.
 Object.assign(c,{phase:'stand',lot,scout:null,spot:null,aim:[...at],eye,look:[...at],fov:lot?min(66,max(40,110*atan2(tall*.62+4,hypot(...from(eye,at))))):48,t:0,quiet:0,pace:1})
}
export function leave(c){if(c.round)c.round.near=false;c.phase='';c.scout=null;c.round=null;c.pace=1}
// One frame, in real seconds: it does not slow down with the picture. Answers whether the lens is
// away from the ship. `moved` says that the captain wants it back.
export function chase(c,{armed=true,rounds=[],shots=[],town,dt,aspect=1.6,moved=false,calm=false}){
 if(moved||!town){for(const r of rounds)r.told=true;if(c.phase)leave(c);return false}
 const fresh=rounds.find(r=>!r.told&&r.age>.3&&(r.kind==='torpedo'||c.mode==='Every shot')),slug=c.mode==='Every shot'&&shots.find(e=>e.kind==='rail')
 if(armed&&c.mode!=='Off'&&(!c.phase||c.phase==='watch'&&c.t>1.6)){
   if(fresh){for(const r of rounds)r.told=true;Object.assign(c,{phase:'ride',round:fresh,lot:fresh.lot,t:0,pace:1,dir:unit(fresh.v),fov:60});fresh.near=true;c.look=along(fresh.p,c.dir,12);const at=fresh.lot?middle(fresh.lot):fresh.aim,to=from(fresh.p,at);c.scout=search(at,[to[0],to[2]],distance(fresh.lot,fresh.kind==='torpedo'?6*fresh.power**.4:3,aspect),fresh.lot)}
   else if(slug){const end=shots.filter(e=>e.kind==='slug').at(-1)||slug;stand(c,end.at,[slug.to[0]-slug.from[0],slug.to[2]-slug.from[2]],end.lot||null,3,aspect);c.phase='watch'}
 }
 if(!c.phase)return false
 c.t+=dt
 if(c.phase==='ride'){
   const r=c.round,d=unit(r.v),k=1-exp(-dt*6),gap=from(r.p,r.aim),heavy=r.kind==='torpedo'
   if(!rounds.includes(r)){leave(c);return false}
   // A few places a frame, until one will do.
   for(let i=0;c.scout&&i<3;i++){const q=c.scout.next();if(q.done){c.scout=null;c.spot=q.value}}
   c.dir=unit(c.dir.map((v,i)=>v+(d[i]-v)*k));c.eye=along(r.p,c.dir,heavy?-9:-4.6);c.eye[1]=max(c.eye[1]+(heavy?2.7:1.3),open(c.eye[0],c.eye[2])+1)
   const to=along(r.p,c.dir,16);c.look=c.look.map((v,i)=>v+(to[i]-v)*(1-exp(-dt*9)))
   if(!r.via.length&&hypot(...gap)/hypot(...r.v)<.95)stand(c,r.lot?middle(r.lot):r.aim,[gap[0],gap[2]],r.lot,heavy?6*r.power**.4:3,aspect)
 }else{
   if(c.phase==='stand'){
     if(c.round&&!rounds.includes(c.round)){c.phase='watch';c.t=0;const hit=shots.find(e=>e.kind==='burst');if(hit)c.aim=[...hit.at]}
     else if(c.t>4){leave(c);return false}
   }else{
     // Time runs slowly while the blast opens, then comes back up to speed.
     c.pace=calm?1:min(1,.3+.7*max(0,(c.t-1)/.8))
     const down=near(town,c.aim);let to=c.aim
     if(down.length){let sum=[0,0,0],weight=0;for(const b of down){const q=b.fall?pose(b,[0,b.fall.at+b.fall.len*.45,0]):middle(b.o),w=b.fall?b.fall.len:1;sum=sum.map((v,i)=>v+q[i]*w);weight+=w}to=sum.map(v=>v/weight)}
     c.quiet=down.length||rounds.length||town.pending.some(q=>hypot(q.at[0]-c.aim[0],q.at[2]-c.aim[2])<70)?0:c.quiet+dt
     c.look=c.look.map((v,i)=>v+(to[i]-v)*(1-exp(-dt*1.6)))
     if(c.quiet>3.2||c.t>17){leave(c);return false}
   }
   // It is never quite still: a slow drift outward and up, and round to one side.
   const away=unit([c.eye[0]-c.aim[0],0,c.eye[2]-c.aim[2]]);c.eye=[c.eye[0]+(away[0]*.55-away[2]*.7)*dt,c.eye[1]+.32*dt,c.eye[2]+(away[2]*.55+away[0]*.7)*dt]
 }
 return true
}
