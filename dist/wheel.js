// The orders wheel: eight orders round a hub, on four pages, while time runs at a quarter speed.
// Only the drawing and the pointing are here. What an order is, and whether it can be given,
// comes from orders.js.
import {pages,slots,shortcut} from './orders.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id),names=Object.keys(pages),step=Math.PI/4,inner=116,outer=270,middle=199
const at=(r,a)=>(Math.sin(a)*r).toFixed(1)+' '+(-Math.cos(a)*r).toFixed(1)
const wedge=i=>{const gap=.02,a=(i-.5)*step+gap,b=(i+.5)*step-gap;return 'M'+at(inner,a)+'A'+inner+' '+inner+' 0 0 1 '+at(inner,b)+'L'+at(outer,b)+'A'+outer+' '+outer+' 0 0 0 '+at(outer,a)+'Z'}
const rim=i=>'M'+at(outer+7,(i-.5)*step+.03)+'A'+(outer+7)+' '+(outer+7)+' 0 0 1 '+at(outer+7,(i+.5)*step-.03)
let list=[],drawn='',said=''

export function installWheel(){
 $('wheel').innerHTML='<div class="pages" role="tablist">'+names.map(k=>'<button role="tab" data-act="page-'+k+'">'+pages[k].name+'</button>').join('')+'</div>'+
  '<div class="disc"><svg viewBox="-284 -284 568 568">'+Array.from({length:8},(_,i)=>'<g data-slot="'+i+'"><path class="wedge" d="'+wedge(i)+'"/><path class="rim" d="'+rim(i)+'"/></g>').join('')+'</svg>'+
  Array.from({length:8},(_,i)=>'<div class="order" style="left:'+(50+Math.sin(i*step)*middle/5.68).toFixed(2)+'%;top:'+(50-Math.cos(i*step)*middle/5.68).toFixed(2)+'%"></div>').join('')+
  '<div class="hub"><small></small><b></b><span></span></div></div><p class="how"></p>'
 // A mouse points by direction, so the whole wedge answers and so does the space outside it.
 $('wheel').addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)point.at?.(...toward(e.clientX,e.clientY))})
}
const toward=(x,y)=>{const b=$('wheel').querySelector('.disc').getBoundingClientRect(),r=b.width/2;return [(x-b.left-r)/r,(y-b.top-r)/r]}
// What lies under a finger. An order there is lit up; the middle and the space outside let go of it.
export function reach(p,x,y){
 const [u,v]=toward(x,y),r=Math.hypot(u,v),where=r<.41?'hub':r>1.1?'outside':'order';p.wheel.at=-1
 if(where==='order')point(p,u,v,.41)
 return where
}
// Turns a direction into a slot. A resting stick leaves the choice where it was.
export function point(p,x,y,least=.45){
 const r=Math.hypot(x,y);if(r<least)return
 const i=((Math.round(Math.atan2(x,-y)/step)%8)+8)%8
 if(list[i])p.wheel.at=i
}
export function turnPage(p,by){p.wheel.page=typeof by==='string'?by:names[(names.indexOf(p.wheel.page)+by+names.length)%names.length];p.wheel.at=-1}
export const chosen=(p,i=p.wheel.at)=>list[i]||null

export function drawWheel(s,p){
 const root=$('wheel'),open=p.menu==='orders';root.hidden=!open;if(!open){drawn='';return}
 const w=p.wheel;list=slots(s,p,w.page);point.at=(x,y)=>point(p,x,y,.41)
 const key=JSON.stringify([w,p.pad,list])
 if(key===drawn)return;drawn=key
 root.querySelectorAll('.pages button').forEach((b,i)=>b.setAttribute('aria-selected',String(names[i]===w.page)))
 const rings=root.querySelectorAll('[data-slot]'),labels=root.querySelectorAll('.order')
 list.forEach((o,i)=>{
   const g=rings[i],e=labels[i];g.classList.toggle('empty',!o);e.hidden=!o
   if(!o)return
   for(const [k,v] of [['on',o.on],['no',!!o.why],['at',w.at===i],['hot',o.hot&&!o.why]]){g.classList.toggle(k,v);e.classList.toggle(k,v)}
   e.innerHTML=icon(o.icon)+'<b>'+o.label+'</b>'+(p.pad?'':'<i>'+(i+1)+'</i>')
 })
 const o=list[w.at],hub=root.querySelector('.hub'),cap=o&&!(p.fingers&&!p.pad)&&shortcut(o.id,p.pad)
 hub.children[0].textContent=o?(o.why?'Not now':cap?(p.pad?'Button ':'Key ')+cap:pages[w.page].name):pages[w.page].name
 hub.children[1].textContent=o?o.label:'Orders'
 hub.children[2].textContent=o?o.why||o.note:'Time runs at a quarter speed'
 hub.classList.toggle('no',!!o?.why)
 const how=p.pad?'Point with a stick · A gives the order · LB RB pages · B closes':p.fingers?'Tap an order, or slide to it and let go · Tap outside to close':'1–8 or point and click · Q R pages · Tab closes'
 if(said!==how)root.querySelector('.how').textContent=said=how
}
