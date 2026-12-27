// Marks over things in the world: the planet and the city to steer for, the place a mission wants
// her set down, the ships in a fight, and where the hull is really heading. Each frame the list
// of marks is worked out afresh from the state, and one function makes the page match the list.
import {kilometres} from './helm.js'
import {distance,harbour} from './harbourmaster.js'
import {modes} from './battle.js'

const size={kestrel:[13,6],shrike:[30,15],pod:[5,5]},{abs,hypot,cos,sin,max,min,round}=Math
// The instruments stand in front of the world. A mark that would lie behind one of them moves out
// the shortest way, past the next one too if they stand close together, so no name is read through
// a button and no ship is chosen by pressing one. `blocks` are their outlines, `w` and `h` half the
// room a mark needs, all in points on the screen.
export function aside(x,y,blocks,[wide,high],w=44,h=20){
 const under=([x,y])=>blocks.find(b=>x>b.left-w&&x<b.right+w&&y>b.top-h&&y<b.bottom+h)
 const out=q=>{const b=under(q);return [[b.left-w,q[1]],[b.right+w,q[1]],[q[0],b.top-h],[q[0],b.bottom+h]].filter(([u,v])=>u>=w&&u<=wide-w&&v>=h&&v<=high-h)}
 if(!under([x,y]))return [x,y]
 let tried=[[min(wide-w,max(w,x)),min(high-h,max(h,y))]]
 for(let i=0;i<4&&tried.length;i++){
   const free=tried.filter(q=>!under(q))
   if(free.length)return free.reduce((a,c)=>hypot(c[0]-x,c[1]-y)<hypot(a[0]-x,a[1]-y)?c:a)
   tried=tried.flatMap(out)
 }
 return [x,y]
}

// `at` finds each thing in the frame of the world. The game hands these in, so nothing here has
// to know how the sky or the ships are built.
export function marks(root,{cam,at}){
 let pane=null,blocks=[],due=0,seen=''
 const furniture=['where','leg','gauges','map','panel','plan','core','goto','tools','tally','stick','throttle','event','use','bar'].map(id=>document.getElementById(id)).filter(Boolean)
 // Where the instruments are. They come and go slowly, so a look now and then is enough.
 function survey(){
   const t=performance.now(),now=innerWidth+'x'+innerHeight;if(t<due&&now===seen)return
   due=t+350;seen=now;blocks=furniture.filter(e=>!e.hidden).map(e=>e.getBoundingClientRect()).filter(r=>r.width>4&&r.height>4)
 }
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
   list.push({key:'site',kind:'place',lead:true,lined,at:at.sight([x,h,z]),name,note:metres(range*6)+(range<60?a.h>h+20?' · Descend':' · In position':'')})
 }
 function wanted(s,p){
   const list=[],target=p.missions.target(p)
   if(at.fighting())foes(s,list)
   const r=p.guns?.armed&&p.airborne&&!p.trip?at.reading():null
   if(r)list.push({key:'aim',kind:'aim',lead:true,hot:p.guns.beam>.3,at:at.sight(),name:r.name,note:r.note,load:p.guns.load,bars:r.left===null?null:[r.left]})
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
 function pin(o,m,tall){
   const {x:u,y:v,z}=m.at.project(cam),W=innerWidth,H=innerHeight,behind=z>1;let x=behind?-u:u,y=behind?-v:v,turn=0
   // Inside the part of the screen that is free: clear of the lever and the buttons, and on the
   // bridge within the main viewer. What lies beyond is an arrow on that edge.
   const {wide,high,low}=pane,mid=(high+low)/2,half=(high-low)/2;let inside=!behind&&abs(x)<wide&&y<high&&y>low
   if(!inside){const k=max(abs(x)/wide,abs(y-mid)/half)||1;x/=k;y=mid+(y-mid)/k;turn=Math.atan2(-(y-mid)*H,x*W)}
   let px=(1+x)*W/2,py=(1-y)*H/2,under=y<low+half*.3
   const end=inside||abs(x)<wide-.01?'':x>0?'right':'left'
   // The sight of the guns stays where it aims. Anything else keeps clear of the instruments, and points to where it belongs.
   if(m.kind!=='aim'||!inside){
     const [i,j]=aside(px,py,blocks,[W,H])
     if(i!==px||j!==py){if(inside)turn=Math.atan2(py-j,px-i);inside=false;px=i;py=j}
     // The name hangs below, or stands above where something is in its way.
     const from=py+(inside?tall/2+5:14);under||=blocks.some(b=>px>b.left-44&&px<b.right+44&&from+34>b.top&&from<b.bottom)
   }
   o.e.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px)'
   put(o,'side',end||(under?'low':''),s=>o.e.dataset.side=s)
   put(o,'turn',inside?'none':turn.toFixed(2)+'rad',t=>o.box.style.rotate=t)
   return inside
 }
 function show(m,p){
   const o=nodes.get(m.key)||make(m);nodes.set(m.key,o);o.e.hidden=false
   const near=m.size&&m.lead?cam.projectionMatrix.elements[5]*innerHeight/(2*max(1,m.at.distanceTo(cam.position))):0
   const high=near?round(min(innerHeight*.4,max(30,near*m.size[1]))):34,inside=pin(o,m,high)
   put(o,'cls','mark '+m.kind+(m.lead?' lead':'')+(m.hot?' hot':'')+(m.lined?' lined':'')+(inside?'':' edge'),v=>o.e.className=v)
   put(o,'name',m.name,v=>o.name.textContent=v);put(o,'note',m.note,v=>o.note.textContent=v)
   put(o,'w',near&&inside?round(min(innerWidth*.6,max(46,near*m.size[0])))+'px':'',v=>o.e.style.setProperty('--w',v||'34px'))
   put(o,'h',near&&inside?high+'px':'',v=>o.e.style.setProperty('--h',v||'34px'))
   if(m.kind==='aim')put(o,'load',(m.load||0).toFixed(2),v=>o.e.style.setProperty('--load',v))
   o.bars.forEach((e,i)=>{put(o,'bar'+i,m.bars?.[i]>=0?round(m.bars[i]*100)+'%':'',v=>{e.hidden=!v;e.style.setProperty('--v',v)})})
 }
 // Where she is really going, which is not always where the nose points.
 function heading(s,p){
   const a=p.air,on=p.airborne&&!p.trip&&!a.hover&&a.sub<1&&a.v>13;vector.hidden=!on;if(!on)return
   const k=130/hypot(a.v,a.vh,a.slip),run=min(a.v,42+max(0,a.v-42)*.14)/a.v
   const seen=at.way(a.slip*k,a.vh*k/run,-a.v*k).project(cam)
   // On the bridge the main viewer is the window: past its edge there is a wall, not the sky.
   vector.hidden=seen.z>1||abs(seen.x)>.9||abs(seen.y)>.9||!p.out&&(abs(seen.x)>pane.wide||seen.y>pane.high||seen.y<pane.low)
   vector.style.transform='translate('+((1+seen.x)*innerWidth/2).toFixed(1)+'px,'+((1-seen.y)*innerHeight/2).toFixed(1)+'px)'
   vector.classList.toggle('low',a.vh<-1&&a.agl/-a.vh<4.5&&a.gear<.5)
 }
 return {
 // Where on the screen a place over the land is, or null when it is behind.
 place(v){const q=at.sight(v)?.project(cam);return q&&q.z<1?[(1+q.x)*innerWidth/2,(1-q.y)*innerHeight/2]:null},
 update(s,p,on){
   root.hidden=!on;if(!on)return
   survey()
   pane=p.out?{wide:innerWidth<innerHeight?.74:.84,high:.72,low:-.56}:at.window()
   const list=wanted(s,p),keys=new Set(list.map(m=>m.key))
   for(const m of list)show(m,p)
   for(const [k,o] of nodes)if(!keys.has(k)){if(k.startsWith('foe-')){o.e.remove();nodes.delete(k)}else o.e.hidden=true}
   heading(s,p)
 }}
}
