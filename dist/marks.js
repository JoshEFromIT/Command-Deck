// Marks over things in the world: the planet and the city to steer for, the place a mission wants
// her set down, the ships in a fight, and where the hull is really heading. Each frame the list
// of marks is worked out afresh from the state, and one function makes the page match the list.
import {V} from './art.js'
import {kilometres} from './helm.js'
import {distance,harbour} from './harbourmaster.js'
import {modes} from './battle.js'

const size={kestrel:[13,6],shrike:[30,15],pod:[5,5]},{abs,hypot,cos,sin,max,min,round}=Math
const metres=m=>m>9500?(m/1000).toFixed(1)+' km':round(m).toLocaleString('en-US')+' m'

// `at` finds each thing in the frame of the world. The game hands these in, so nothing here has
// to know how the sky or the ships are built.
export function marks(root,{cam,hull,at}){
 let pane=null
 const nodes=new Map(),vector=document.createElement('div');vector.id='vector';root.append(vector)
 function foes(s,list){
   if(s.battle){
     for(const h of s.battle.live){
       const lead=h.id===s.battle.target,siege=h.mode==='siege',hot=siege||h.kind==='pod'
       list.push({key:'foe-'+h.id,kind:'foe',lead,hot,act:'target-'+h.id,at:at.foe(h),size:size[h.kind],
         name:lead||hot?h.name:'',note:lead||hot?(siege?'Siege lance '+round(h.charge*100)+'%':modes[h.mode])+' · '+round(hypot(...h.r))+' m':'',
         bars:lead?[h.most.shield?h.shield/h.most.shield:0,h.hull/h.most.hull]:null})
     }
   }else if(s.enemy>0)list.push({key:'foe',kind:'foe',lead:true,at:at.hostile(),size:size.kestrel,name:s.duel?'Kestrel':'Raider '+s.wave+' of 3',
     note:round(s.distance)+' m'+(s.locked?' · Locked':''),bars:[(s.enemyShield||0)/100,s.enemy/100]})
 }
 // The two places to go from open space. Whichever is nearer the bow is spelled out.
 function places(s,p,list){
   const n=p.nav,city=harbour(p)&&at.cityShown(),far=n.aligned,near=city?n.city.aligned:-2,cue=lined=>lined?s.speedNow>4?'Closing':'On course · Add thrust':''
   list.push({key:'planet',kind:'place',lead:far>=near,lined:far>.93,at:at.planet(),name:p.planet,note:(kilometres(n.range).toLocaleString('en-US')+' km')+(far>.93?' · '+cue(true):'')})
   if(city)list.push({key:'city',kind:'place port',lead:near>far,lined:near>.93,at:at.city(),name:'Concord',note:(distance(n.city.range)*.006).toFixed(1)+' km'+(near>.93?' · '+cue(true):'')})
 }
 function site(s,p,{x,z,h,name},list){
   const a=p.air,dx=x-a.x,dz=z-a.z,c=cos(a.yaw),k=sin(a.yaw),range=hypot(dx,dz),side=dx*c-dz*k,ahead=dx*k+dz*c,lined=abs(Math.atan2(side,-ahead))<.12
   list.push({key:'site',kind:'place',lead:true,lined,at:V(side,p.out?h:h-a.h,ahead+(p.out?0:26)),name,note:metres(range*6)+(range<60?a.h>h+20?' · Descend':' · In position':'')})
 }
 function wanted(s,p){
   const list=[],target=p.missions.target(p)
   if(at.fighting())foes(s,list)
   const r=p.guns?.armed&&p.airborne&&!p.trip?at.reading():null
   if(r)list.push({key:'aim',kind:'aim',lead:true,hot:p.guns.beam>.3,at:at.sight(),name:r.name,note:r.note,bars:r.left===null?null:[r.left]})
   if(target&&!p.trip)site(s,p,target,list)
   else if(!p.trip&&!p.landed&&!p.docked&&!p.airborne&&!s.running&&!p.missions.tracking(p,s))places(s,p,list)
   return list
 }
 function make(m){
   const e=document.createElement(m.act?'button':'div');e.className='mark';if(m.act)e.dataset.act=m.act
   e.innerHTML='<i></i><div><b></b><span></span><u></u><u></u></div>';root.append(e)
   return {e,box:e.firstChild,name:e.querySelector('b'),note:e.querySelector('span'),bars:e.querySelectorAll('u'),said:{}}
 }
 // Writes to the page only when the value is new.
 const put=(o,k,v,write)=>{if(o.said[k]!==v){o.said[k]=v;write(v)}}
 function pin(o,m,p){
   const {x:u,y:v,z}=m.at.project(cam),behind=z>1;let x=behind?-u:u,y=behind?-v:v
   // Inside the part of the screen that is free: clear of the lever and the buttons, and on the
   // bridge within the main viewer. What lies beyond is an arrow on that edge.
   const {wide,high,low}=pane,mid=(high+low)/2,half=(high-low)/2,inside=!behind&&abs(x)<wide&&y<high&&y>low
   if(!inside){const k=max(abs(x)/wide,abs(y-mid)/half)||1;x/=k;y=mid+(y-mid)/k}
   o.e.style.transform='translate('+((1+x)*innerWidth/2).toFixed(1)+'px,'+((1-y)*innerHeight/2).toFixed(1)+'px)'
   put(o,'side',!inside&&abs(x)>wide-.01?x>0?'right':'left':y<low+half*.3?'low':'',s=>o.e.dataset.side=s)
   if(!inside)put(o,'turn',Math.atan2(-(y-mid)*innerHeight,x*innerWidth).toFixed(2),t=>o.box.style.rotate=t+'rad')
   else put(o,'turn','0',()=>o.box.style.rotate='none')
   return inside
 }
 function show(m,p){
   const o=nodes.get(m.key)||make(m);nodes.set(m.key,o);o.e.hidden=false
   const near=m.size&&m.lead?cam.projectionMatrix.elements[5]*innerHeight/(2*max(1,m.at.distanceTo(cam.position))):0,inside=pin(o,m,p)
   put(o,'cls','mark '+m.kind+(m.lead?' lead':'')+(m.hot?' hot':'')+(m.lined?' lined':'')+(inside?'':' edge'),v=>o.e.className=v)
   put(o,'name',m.name,v=>o.name.textContent=v);put(o,'note',m.note,v=>o.note.textContent=v)
   put(o,'w',near&&inside?round(min(innerWidth*.6,max(46,near*m.size[0])))+'px':'',v=>o.e.style.setProperty('--w',v||'34px'))
   put(o,'h',near&&inside?round(min(innerHeight*.4,max(30,near*m.size[1])))+'px':'',v=>o.e.style.setProperty('--h',v||'34px'))
   o.bars.forEach((e,i)=>{put(o,'bar'+i,m.bars?.[i]>=0?round(m.bars[i]*100)+'%':'',v=>{e.hidden=!v;e.style.setProperty('--v',v)})})
 }
 // Where she is really going, which is not always where the nose points.
 const seen=V()
 function heading(s,p){
   const a=p.air,on=p.airborne&&!p.trip&&!a.hover&&a.sub<1&&a.v>13;vector.hidden=!on;if(!on)return
   const k=130/hypot(a.v,a.vh,a.slip),run=min(a.v,42+max(0,a.v-42)*.14)/a.v
   seen.set(a.slip*k,p.out?hull.position.y+a.vh*k/run:cam.position.y+a.vh*k/run,-a.v*k+(p.out?0:cam.position.z)).project(cam)
   vector.hidden=seen.z>1||abs(seen.x)>.9||abs(seen.y)>.9
   vector.style.transform='translate('+((1+seen.x)*innerWidth/2).toFixed(1)+'px,'+((1-seen.y)*innerHeight/2).toFixed(1)+'px)'
   vector.classList.toggle('low',a.vh<-1&&a.agl/-a.vh<4.5&&a.gear<.5)
 }
 return {
 // Where on the screen a place over the land is, or null when it is behind.
 place(v){const q=at.sight(v)?.project(cam);return q&&q.z<1?[(1+q.x)*innerWidth/2,(1-q.y)*innerHeight/2]:null},
 update(s,p,on){
   root.hidden=!on;if(!on)return
   pane=p.out?{wide:innerWidth<innerHeight?.74:.84,high:.72,low:-.56}:at.window()
   const list=wanted(s,p),keys=new Set(list.map(m=>m.key))
   for(const m of list)show(m,p)
   for(const [k,o] of nodes)if(!keys.has(k)){if(k.startsWith('foe-')){o.e.remove();nodes.delete(k)}else o.e.hidden=true}
   heading(s,p)
 }}
}
