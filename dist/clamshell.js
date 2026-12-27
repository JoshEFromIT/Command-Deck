// The helm below the fold. Its controls are those of the full view: they are carried over into the console,
// keep their names and their handlers, and go back to their places when the layout changes, so there is one
// of everything. The second display shows the ship's own instruments, whichever the moment calls for.
import {divide,snapped,pages,calls,pageOf} from './fold.js'
import {deckMap} from './deckmap.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id),page=document.documentElement,{max,min}=Math
// Which control sits where in the console, in the order in which they are read out.
const seats={deck:['stick','gauges','tools','bar','throttle'],notes:['panel','map','plan','leg','use','core','goto']}
const signs={flight:'nav',tactical:'aim',engine:'jump',damage:'hull',map:'map'}

// `station` has the instruments, `store` keeps where the captain has set the hinge, and `changed` is told
// when the page has to be divided anew.
export function clamshell({station,store,changed}){
 const deck=$('deck'),hinge=$('hinge'),glass=$('screen').firstElementChild,pen=glass.getContext('2d'),fingers=matchMedia('(pointer:coarse)'),homes=new Map()
 const chart=Object.assign(document.createElement('canvas'),{width:glass.width,height:glass.height}),plan=deckMap(chart,{near:true})
 let now={kind:''},pin=null,auto='',shown='',drawn=0,own={},parts=null
 try{own=JSON.parse(store?.getItem('meridian.hinge')||'{}')}catch{}
 $('tabs').innerHTML=Object.keys(pages).map(k=>'<button data-act="show-'+k+'" aria-pressed="false">'+icon(signs[k])+'<span>'+pages[k]+'</span></button>').join('')
 $('pad').firstElementChild.innerHTML=icon('view')

 // Each control leaves a mark where it stands in the full view, and finds its way back by it.
 function carry(down){
   for(const [seat,ids] of Object.entries(seats))for(const id of ids){
     const e=$(id);if(!homes.has(id)){const mark=document.createComment(id);e.before(mark);homes.set(id,mark)}
     down?$(seat).append(e):homes.get(id).after(e)
   }
 }
 // The screens of a folding phone differ in size, so each has a hinge of its own.
 const which=()=>Math.round(max(screen.width,screen.height))+'x'+innerWidth
 const posture=navigator.devicePosture
 posture?.addEventListener?.('change',()=>changed())
 function fit(wish){
   const fold=parseFloat(getComputedStyle(page).getPropertyValue('--fold'))||null
   const next=divide({wide:innerWidth,high:innerHeight,glass:fingers.matches?max(screen.width,screen.height):innerHeight,wish,folded:posture?.type==='folded',fold,own:own[which()]})
   if(!next.kind!==!now.kind){carry(!!next.kind);shown=''}
   // The parts are fetched as soon as the page could be divided, so that they are there when it is.
   if(next.can)parts??=['bezel','cap','dish','hinge','key','key-down','plate'].map(name=>Object.assign(new Image(),{src:'helm/'+name+'.webp'}))
   now=next
   for(const [k,on] of [['clam',!!now.kind],['console',now.kind==='console'],['slim',now.kind==='slim']])document.body.classList.toggle(k,on)
   for(const [k,v] of [['--view',now.view.high],['--low',now.low],['--bar',now.bar]])now.kind?page.style.setProperty(k,v+'px'):page.style.removeProperty(k)
   hinge.setAttribute('aria-valuenow',Math.round(100*now.view.high/innerHeight));deck.hidden=hinge.hidden=!now.kind;$('map').dataset.act=now.kind?'places':'deck'
   return now
 }

 // ---- The hinge can be drawn up and down. The picture follows when it is let go: it is made anew for every size.
 let held=null
 const put=line=>{own[which()]=Math.round(snapped(line,now.home));try{store?.setItem('meridian.hinge',JSON.stringify(own))}catch{};changed()}
 const line=()=>now.low+now.bar/2
 hinge.onpointerdown=e=>{held={id:e.pointerId,from:e.clientY,line:line(),to:line()};hinge.setPointerCapture(e.pointerId);hinge.classList.add('held')}
 hinge.onpointermove=e=>{if(e.pointerId!==held?.id)return;held.to=snapped(held.line+held.from-e.clientY,now.home);hinge.style.translate='0 '+(held.line-held.to).toFixed(0)+'px'}
 hinge.onlostpointercapture=()=>{if(!held)return;const {to,line}=held;held=null;hinge.classList.remove('held');hinge.style.translate='none';if(Math.abs(to-line)>2)put(to)}
 hinge.onkeydown=e=>{const by={ArrowUp:12,ArrowDown:-12}[e.code];if(!by&&e.code!=='Home')return;e.preventDefault();e.stopPropagation();put(by?line()+by:now.home)}

 return {fit,
   // Folding is something a page can hear of in few browsers. Only there can the layout follow it.
   follows:!!posture,
   show(k){pin={page:k,during:auto}},
   // What lies under a finger on the display: its page, and on the plan the place on the deck.
   under(x,y){
     const b=glass.getBoundingClientRect(),k=min(b.width/glass.width,b.height/glass.height)
     return {page:shown,at:shown==='map'?plan.place((x-b.x-b.width/2)/k+glass.width/2,(y-b.y-b.height/2)/k+glass.height/2):null}
   },
   update(s,p,inside){
     if(now.kind!=='console')return
     auto=calls(s,p);const k=pageOf(auto,pin),t=performance.now();if(pin?.page!==k)pin=null
     if(k===shown&&t-drawn<100)return
     if(k!==shown){
       for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.act==='show-'+k))
       if(shown&&!p.calm)glass.animate([{opacity:.1,transform:'scaleY(.97)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'})
       shown=k;glass.ariaLabel=pages[k]+' display'
     }
     drawn=t;if(k==='map')plan(s,p,inside,true)
     pen.clearRect(0,0,glass.width,glass.height);pen.drawImage(k==='map'?chart:station.page(k,s,p),0,0,glass.width,glass.height)
   }
 }
}
