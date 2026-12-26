import {entries,places,room,sites,clamp} from './ship.js'

// Plan against the same clearance checks as manual walking. The quarter-metre
// grid fits the aisle between the reactor and the maintenance consoles.
export function plan(can,x,z,tx,tz){
 if(!can(tx,tz))return null
 function clear(a,b){
   const len=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.105)
   for(let i=1;i<=len;i++)if(!can(a[0]+(b[0]-a[0])*i/len,a[1]+(b[1]-a[1])*i/len))return false
   return true
 }
 let from=[x,z],to=[tx,tz]
 if(clear(from,to))return [to]
 let queue=[],found=null,seen=new Set()
 function add(x,z,prev){
   const key=x*500+z
   if(seen.has(key))return
   seen.add(key)
   if(!can(x,z))return
   queue.push({point:[x,z],prev})
 }
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   let a=(Math.round(x*4)+dx)/4,b=(Math.round(z*4)+dz)/4
   if(clear(from,[a,b]))add(a,b,null)
 }
 for(let i=0;i<queue.length&&i<45000;i++){
   const q=queue[i],[a,b]=q.point
   if(Math.hypot(a-tx,b-tz)<.74&&clear(q.point,to)){found=q;break}
   add(a+.25,b,q);add(a-.25,b,q);add(a,b+.25,q);add(a,b-.25,q)
 }
 if(!found)return null
 const raw=[to]
 while(found){raw.unshift(found.point);found=found.prev}
 const smooth=[]
 for(let i=0;i<raw.length;){
   let n=raw.length-1
   while(n>i&&!clear(from,raw[n]))n--
   if(!clear(from,raw[n]))return null
   from=raw[n];smooth.push(from);i=n+1
 }
 return smooth
}
export function route(p,inside,dest){
 const [x,z,look,d]=dest.point
 const lift=d!==p.deck
 const goal=lift?[0,41.5]:[x,z]
 const pts=plan((a,b)=>inside.canMove(a,b,p.deck,p.docked),p.x,p.z,...goal)
 if(!pts)return null
 return {dest,pts,lift,look}
}
export function endpoint(id,d){
 if(id===9)return {point:[0,41.5,0,d],name:'Lift'}
 return {point:entries[id],name:places[id]}
}
export function approachAngle(from,to,k){
 const diff=to-from
 return from+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-k))
}
export function distance(p){
 let a=p.x,b=p.z,total=0
 for(let [x,z] of p.route.pts){total+=Math.hypot(x-a,z-b);a=x;b=z}
 return Math.ceil(total)
}
export function floorMap(canvas){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 let last=-1
 return (s,p,inside)=>{
   canvas.hidden=!p.map||!!p.stand||!p.walk||p.out||p.ground||p.lift!=null
   if(canvas.hidden||s.t-last<.077)return
   last=s.t
   let wide=p.docked&&p.deck===0
   const cx=wide?11:0,cz=[29.5,25.5][p.deck]??28,scale=Math.min(w/(wide?51:36),h/([32,40][p.deck]??35))
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
   c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-cx,-cz)
   function zone(x,z,w,h,lit=false){
     c.fillStyle=lit?'#366244':'#182e1e'
     c.strokeStyle='#96ad84';c.lineWidth=.18;c.fillRect(x,z,w,h);c.strokeRect(x,z,w,h)
   }
   const a=room(p.x,p.z,p.deck)
   if(p.deck===1){
     zone(-2.75,7,5.5,32,a===1)
     for(let k=2;k<=5;k++)zone(k%2?2.75:-15,k<4?7:23,12.25,16,a===k)
   }else if(!p.deck){
     zone(-9,15,18,16,a===0);zone(-2.75,31,5.5,8,a===7)
     if(wide){zone(2.75,33,15.25,4,a===11);zone(18,26,16,18,a===12)}
   }else{zone(-10,12,20,17,a===6||a>=14&&a<=16);zone(-2.75,29,5.5,10,a===8||a>=17)}
   zone(-2.75,39,5.5,5,a===9)
   c.fillStyle='#ffc584';c.font='bold 3px sans-serif';c.textAlign='center';c.fillText('L',0,42.66)
   for(const [d,x,z,w,h] of inside.blockers){
     if(d!==p.deck||(!wide&&x>17))continue
     c.fillStyle='#041108aa';c.fillRect(x-w,z-h,w*2,h*2)
   }
   for(const [deck,x,z] of [[0,0,26.5],[1,-5.8,21.67],[1,6,10],[1,-9,23.3],[1,9,23.3],[2,-5,23.54],[2,5,23.54],[2,0,22.4],[3,0,19.35],[4,0,21.74],[5,0,21.41]])if(deck===p.deck){
     c.fillStyle='#ffbf69';c.fillRect(x-.52,z-.52,1.04,1.04)
   }
   for(const door of inside.doors)if(door.d===p.deck){
     c.fillStyle=door.berth&&!p.docked?'#e78268':'#9ae9ac'
     c.fillRect(door.x-.46,door.z-.48,1,1)
   }
   for(const [k,pt] of Object.entries(sites))if(pt[6]===p.deck&&s.hp[k]<100){
     c.fillStyle=s.repair===k?'#79f4ff':'#ff734b'
     c.beginPath();c.arc(pt[1],pt[2],1.05+.12*Math.sin(s.t*4),0,7);c.fill()
   }
   if(p.route){
     c.beginPath();c.strokeStyle='#ffd38d';c.lineWidth=.46;c.moveTo(p.x,p.z)
     for(const [x,z] of p.route.pts)c.lineTo(x,z)
     c.stroke()
   }
   for(let a of inside.people.walkers)if(a.d===p.deck&&a.g.visible){
     c.fillStyle='#fff9';c.beginPath();c.arc(a.g.position.x,a.g.position.z,.41,0,7);c.fill()
   }
   c.translate(p.x,p.z);c.rotate(-p.look)
   c.fillStyle='#adff89';c.strokeStyle='#0d2414';c.lineWidth=.26;c.beginPath()
   c.moveTo(0,-1.96);c.lineTo(1.34,1.32);c.lineTo(0,.85);c.lineTo(-1.34,1.32);c.closePath();c.fill();c.stroke()
 }
}
