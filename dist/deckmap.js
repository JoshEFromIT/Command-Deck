// The deck plan in the corner of the view. Rooms, doors and fittings come from the same tables
// the decks are built from, so every level has a true plan and none has to be drawn by hand.
import {rooms,deckOf,blockers,points,FIRST,ashore} from './floors.js'
import {room,sites,places,where} from './ship.js'
import {volumes,torn} from './rooms.js'
const {min,max,PI,sin}=Math
// Rooms of the six original decks, which are built by hand, by room number.
const original=[[0,7],[1,2,3,4,5],[6,8],[14,17],[15,18],[16,19]]
export function outline(deck,docked=false){
 const list=deck>=FIRST?rooms.filter(r=>r.deck===deck).map(r=>({id:r.id,name:r.name,x:r.x,z:r.z,passage:r.passage})):[...original[deck],...(deck===0&&docked?[11,12]:[])].map(id=>({id,name:places[id],x:id===1?[-2.75,2.75]:volumes[id].x,z:volumes[id].z,passage:[1,7,8,11,17,18,19].includes(id)}))
 list.push({id:9,name:'Lift',x:[-2.75,2.75],z:[39,44],passage:true})
 return {list,low:[min(...list.map(r=>r.x[0])),min(...list.map(r=>r.z[0]))],high:[max(...list.map(r=>r.x[1])),max(...list.map(r=>r.z[1]))]}
}
const calm=new Set(['sofa','drink'])
// The part of a deck that is shown: how many pixels to the metre, and what lies in the middle. The small plan has
// all of the deck. `near` has the rooms round the captain, large enough for their names, and stops where the deck does.
export function framed({low,high},[w,h],near=null){
 const scale=near?16:min(w/(high[0]-low[0]+3),h/(high[1]-low[1]+3)),half=[w/2/scale-1.5,h/2/scale-1.5]
 return {scale,mid:[0,1].map(i=>near&&high[i]-low[i]>2*half[i]?min(high[i]-half[i],max(low[i]+half[i],near[i])):(low[i]+high[i])/2)}
}
export function deckMap(canvas,{near=false}={}){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;let last=-1,plan=null,key='',view=null
 function names(list,here,edge){
   c.textAlign='center';c.textBaseline='middle'
   for(const r of list)if(!r.passage||r.id===here){
     const words=r.name.split(' '),long=r.name.length*11>(r.x[1]-r.x[0])*view.scale-20&&words.length>1,cut=Math.ceil(words.length/2),lines=long?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[r.name]
     c.save();c.translate((r.x[0]+r.x[1])/2,(r.z[0]+r.z[1])/2);c.scale(1/view.scale,1/view.scale);c.font='600 21px "Inter Tight",sans-serif';c.fillStyle=edge+(r.id===here?'1)':'.82)')
     lines.forEach((t,i)=>c.fillText(t,0,(i-(lines.length-1)/2)*24));c.restore()
   }
 }
 function draw(s,p,inside,on){
   canvas.hidden=!on
   if(canvas.hidden||s.t-last<.08&&s.t>=last)return
   last=s.t;const now=p.deck+'/'+!!p.docked;if(now!==key){key=now;plan=outline(p.deck,p.docked)}
   const {list,low,high}=plan,{scale,mid}=view=framed(plan,[w,h],near&&[p.x,p.z]),here=room(p.x,p.z,p.deck),city=ashore(p.deck),px=n=>n/scale
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-mid[0],-mid[1])
   const alert=s.alert&&!city,edge=alert?'rgba(255,138,110,':'rgba(142,198,240,'
   for(const r of list){const on=r.id===here;c.fillStyle=on?edge+'.24)':edge+(r.passage?'.05)':'.09)');c.strokeStyle=edge+(on?'.95)':'.5)');c.lineWidth=px(on?3:1.8);c.beginPath();c.roundRect(r.x[0]+.12,r.z[0]+.12,r.x[1]-r.x[0]-.24,r.z[1]-r.z[0]-.24,r.passage?.3:.9);c.fill();c.stroke()}
   // Terraces, then whatever stands on the floor.
   if(p.deck>=FIRST)for(const r of deckOf(p.deck).rises||[]){c.fillStyle=edge+'.1)';c.fillRect(r.x[0],r.z[0],r.x[1]-r.x[0],r.z[1]-r.z[0])}
   c.fillStyle=edge+'.24)';for(const [d,x,z,a,b] of p.deck>=FIRST?blockers:inside.blockers)if(d===p.deck&&x<high[0]&&x>low[0]){c.beginPath();c.roundRect(x-a+.24,z-b+.24,max(.3,2*a-.48),max(.3,2*b-.48),min(a,b,.5));c.fill()}
   for(const d of inside.doors)if(d.d===p.deck&&d.x<=high[0]&&(!d.station||p.docked)){c.fillStyle=d.berth&&!p.docked?'#ff7d6a':d.open>.3?'#fff':'#8fd4ff';const w=d.home===undefined?2.4:1.2;d.turned?c.fillRect(d.x-px(3),d.z-w/2,px(6),w):c.fillRect(d.x-w/2,d.z-px(3),w,px(6))}
   for(const o of points)if(o.deck===p.deck&&!calm.has(o.action)){c.fillStyle='#ffca7a';c.beginPath();c.arc(o.x,o.z,px(5.5),0,7);c.fill()}
   if(!city){
     for(const [k,at] of Object.entries(sites))if(at[6]===p.deck&&s.hp[k]<100){c.fillStyle=s.repair===k?'#7fe8ff':'#ff6b52';c.beginPath();c.arc(at[1],at[2],px(8+2*sin(s.t*5)),0,7);c.fill()}
     for(const [at,wound] of torn(s.frame))if(at.deck===p.deck&&wound.deep){c.strokeStyle='#ff4b3a';c.lineWidth=px(4);c.beginPath();c.arc(at.x,at.z,px(12+6*sin(s.t*6)),0,7);c.stroke()}
   }
   if(p.route){c.strokeStyle='#ffd38d';c.lineWidth=px(4);c.lineJoin='round';c.setLineDash([px(11),px(8)]);c.lineDashOffset=-s.t*px(30);c.beginPath();c.moveTo(p.x,p.z);for(const [x,z] of p.route.pts)c.lineTo(x,z);c.stroke();c.setLineDash([])}
   for(const o of inside.people.walkers)if(o.d===p.deck&&!o.gone&&!o.lost){c.fillStyle=o.down?'#ff6b52':'rgba(228,241,255,.75)';c.beginPath();c.arc(o.g.position.x,o.g.position.z,px(4.6),0,7);c.fill()}
   if(near)names(list,here,edge)
   // The captain, with the cone of what is in view.
   c.translate(p.x,p.z);c.rotate(-p.look);const cone=c.createRadialGradient(0,0,0,0,0,px(86));cone.addColorStop(0,'rgba(160,220,255,.5)');cone.addColorStop(1,'rgba(160,220,255,0)');c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,px(86),-PI/2-.55,-PI/2+.55);c.closePath();c.fill()
   c.fillStyle='#fff';c.strokeStyle='#0b1c30';c.lineWidth=px(2.5);const k=px(13);c.beginPath();c.moveTo(0,-k);c.lineTo(k*.72,k*.74);c.lineTo(0,k*.4);c.lineTo(-k*.72,k*.74);c.closePath();c.fill();c.stroke()
   if(!near)return
   c.setTransform(1,0,0,1,0,0);const title=where(p.deck);c.font='600 23px "Inter Tight",sans-serif';c.textAlign='left';c.textBaseline='middle'
   c.fillStyle='rgba(5,14,25,.78)';c.beginPath();c.roundRect(12,12,c.measureText(title).width+28,40,8);c.fill();c.fillStyle=alert?'#ffb3a0':'#dceaf4';c.fillText(title,26,33)
 }
 // The place on the deck that a pixel of the plan shows.
 return Object.assign(draw,{place:(u,v)=>view&&[view.mid[0]+(u-w/2)/view.scale,view.mid[1]+(v-h/2)/view.scale]})
}
