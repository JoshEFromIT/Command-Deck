// Holographic instruments that float ahead of the captain's chair. They show the same live
// canvases as the consoles in the room. Each can be dismissed to a tab that keeps one number.
import {altitude} from './aero.js'
import {pad} from './holo.js'
import {holograms} from './hud.js'
const $=id=>document.getElementById(id)
const make=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children);return e}
const keys=pairs=>pairs.map(([id,label])=>'<button data-act="'+id+'">'+label+'</button>').join('')
const names={engine:'Drive',flight:'Flight',tactical:'Tactical'}
const digest={
 engine:s=>[Math.round(s.speedNow)+'% · '+Math.round(s.heat)+'°C',s.heat>=85],
 flight:(s,p)=>[p.airborne?altitude(p.air.h):pad(s.heading)+'°',p.airborne&&p.air.stall>.4],
 tactical:s=>[s.enemy>0?Math.round(s.distance)+' m':s.incoming?s.eta.toFixed(1)+' s':'Clear',s.enemy>0||!!s.incoming]
}
export function installGlass(station){
 const base=make('section',{id:'glass',hidden:true,ariaLabel:'Bridge instruments'})
 for(const id of holograms){
   const canvas=station.panels[id].canvas;canvas.ariaLabel=names[id]+' display'
   const tab=make('button',{className:'tab',innerHTML:'<b>'+names[id]+'</b><span></span><i aria-hidden="true"></i>'})
   Object.assign(tab.dataset,{act:'fold-'+id,fold:id,title:names[id]+' display'})
   const face=make('div',{className:'face'},canvas)
   if(id==='engine'){const trend=station.panels.damage.canvas;trend.ariaLabel='Ship health and 24-second system trends';trend.hidden=true;face.append(trend)}
   face.append(make('div',{className:'switches'}));base.append(make('div',{id:'mfd-'+id,className:'holo'},tab,face))
 }
 $('hud').append(base)
}
let previous='',page=''
export function updateGlass(s,p,tucked){
 const seated=!p.out&&!p.walk&&!p.trip,map=p.walk&&!p.ground&&!p.out&&p.map
 if(page!==p.page){page=p.page;if(page)tucked.focus(page)}
 if(seated)for(const id of holograms){
   const tab=$('mfd-'+id).firstChild,[value,urgent]=digest[id](s,p)
   if(tab.children[1].textContent!==value)tab.children[1].textContent=value
   tab.classList.toggle('urgent',urgent)
 }
 const signature=[seated,p.diag,p.landed,s.boost,s.auto,s.locked,map,p.airborne,p.docked,p.air.gearDown,p.air.shieldUp].join()
 if(previous===signature)return
 previous=signature
 document.body.classList.toggle('pilot',seated)
 document.body.classList.toggle('mapping',map)
 $('glass').hidden=!seated
 if(!seated)return
 const row=(id,pairs)=>$('mfd-'+id).querySelector('.switches').innerHTML=keys(pairs)
 const [engine,trend]=$('mfd-engine').querySelectorAll('canvas')
 engine.hidden=!!p.diag;trend.hidden=!p.diag
 const toggle=['diag',p.diag?'Drive':'Trends']
 row('engine',p.landed||p.docked?[toggle]:[['minus','− 10'],toggle,['plus','+ 10']])
 row('flight',p.docked?[['service','Service'],['dock','Undock']]:p.airborne?['land','orbit'].includes(p.auto?.name)?[[p.auto.name==='land'?'land':'climb','Take over'],['skip','Finish']]:[['gear',p.air.gearDown?'Gear up':'Gear down'],p.air.hover?['hover','Fly on']:['heatshield',p.air.shieldUp?'Stow shield':'Heat shield'],['land','Autoland']]:p.landed?[['ground','Explore']]:[['nav','Nav'],['jump','Jump'],['cruise','Descend']])
 row('tactical',p.landed||p.docked||p.airborne?[['systems','Systems']]:[['lock',s.locked?'Locked':'Lock'],['boost',s.boost?'Boost on':'Boost'],['auto',s.auto?'Auto on':'Auto']])
}
