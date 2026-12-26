// Compartments: every deck at a glance, and the orders the captain can give each one.
// The markup is written once when the menu opens; after that only the values change.
import {quarters,orders} from './habitat.js'
import {sections} from './structure.js'
import {decks,number} from './ship.js'
const $=id=>document.getElementById(id)
const set=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value}
const condition=(s,i)=>{const d=s.hab.list[i];return d.gone||s.frame.shed[quarters[i].part]?['Gone',2]:d.vent?['Open to space',2]:d.air<55?['Air '+Math.round(d.air)+'%',2]:!d.power?['Dark',1]:!d.supply?['No air supply',1]:d.sealed?['Sealed',1]:d.clear?['Evacuated',1]:['Normal',0]}
const loose=s=>Object.keys(sections).filter(k=>k!=='bridge'&&k!=='engineering')
const sum=s=>{const h=s.hab;return [Math.round(s.frame.crew)+' crew · '+Math.round(h.civil)+' residents',Math.round(h.load)+'% load · '+(h.spare>.005?'+'+Math.round(h.spare*100)+'% to shields and engines':'No spare power'),'Morale '+Math.round(h.morale)+'%',h.dead+s.frame.missing?h.dead+s.frame.missing+' lost':'No losses']}
export function wardsView(s,p,{row,para,h}){
 const i=p.ward??=Math.min(p.deck,decks.length-1),q=quarters[i]
 return '<div class="wards"><div class="stack">'+decks.map((name,j)=>'<button data-act="ward-'+j+'" class="ward'+(i===j?' on':'')+'" id="ward'+j+'"><b>'+number(j)+'</b><em>'+name+'</em><i class="air"></i><small></small></button>').join('')+'</div><div class="rows">'+
  h('Deck '+number(i)+' · '+decks[i])+'<div class="facts" id="wardfacts">'+['Crew','Residents','Air','Temperature'].map(n=>'<div><small>'+n+'</small><b></b></div>').join('')+'</div>'+
  Object.entries(orders).map(([k,o])=>'<button data-act="deckorder-'+k+'" id="order-'+k+'"><div>'+o.off+'<em>'+o.note+'</em></div><span></span></button>').join('')+
  row('room-first-'+i,'Go to this deck',q.vital?q.vital+' depends on it':'By lift')+'</div></div>'+
  h('Whole ship')+'<div class="facts" id="shipfacts">'+sum(s).map(()=>'<div><b></b></div>').join('')+'</div>'+
  h('Jettison a section')+para('Explosive bolts part it from the hull. It cannot be brought back, and anyone still inside goes with it. Evacuate its decks first.')+
  '<div class="sub wrap">'+loose(s).map(k=>'<button data-act="jettison-'+k+'" id="shed-'+k+'"><div>'+sections[k].name+'<em></em></div></button>').join('')+'</div><p id="wardnews" role="status"></p>'
}
export function drawWards(s,p){
 if(!$('wardfacts'))return
 const i=p.ward,h=s.hab,d=h.list[i],gone=d.gone||s.frame.shed[quarters[i].part]
 for(let j=0;j<decks.length;j++){const b=$('ward'+j),[word,grade]=condition(s,j);set(b.lastChild,word==='Normal'?h.people(j)+' people':word);b.dataset.grade=grade;b.children[2].style.setProperty('--v',h.list[j].air+'%')}
 ;[Math.round(d.people),Math.round(d.civil),Math.round(d.air)+'%',Math.round(d.heat)+' °C'].forEach((v,k)=>set($('wardfacts').children[k].lastChild,String(v)))
 sum(s).forEach((v,k)=>set($('shipfacts').children[k].firstChild,v))
 for(const [k,o] of Object.entries(orders)){
   const b=$('order-'+k),on={power:d.power,air:d.supply,seal:!d.sealed,vent:!d.vent,clear:!d.clear}[k],sure=s.sure?.key===i+k&&s.t<s.sure.until,title=sure?'Press again to confirm':on?o.off:o.on
   if(b.firstChild.firstChild.textContent!==title)b.firstChild.firstChild.textContent=title
   b.classList.toggle('danger',!!sure||k==='vent'&&on);b.classList.toggle('primary',!on);b.classList.toggle('spent',!!gone)
   set(b.lastChild,{power:d.power?'On':'Off',air:d.supply?'Open':'Closed',seal:d.sealed?'Sealed':'Open',vent:d.vent?'Open':'Closed',clear:d.clear?h.people(i)?h.people(i)+' to go':'Empty':'Occupied'}[k])
 }
 for(const k of loose(s)){const b=$('shed-'+k),n=quarters.reduce((t,q,j)=>t+(q.part===k?h.people(j):0),0),sure=s.sure?.key===k&&s.t<s.sure.until;b.classList.toggle('spent',!!s.frame.shed[k]);b.classList.toggle('danger',!!sure);set(b.firstChild.lastChild,s.frame.shed[k]?'Gone':sure?'Press again to let it go':n?n+' people inside':'Nobody inside')}
 set($('wardnews'),s.t<s.until?s.message:'')
}
export const logView=(s,{para})=>'<div class="log">'+(s.log.length?s.log.map(e=>'<p><time>'+String(Math.floor(e.h)).padStart(2,'0')+':'+String(Math.floor(e.h%1*60)).padStart(2,'0')+'</time>'+e.text+'</p>').join(''):para('Nothing to report yet.'))+'</div>'
export const noticesView=(s,{h})=>s.hab.notices().map(([a,b])=>'<div class="notice"><b>'+a+'</b><em>'+b+'</em></div>').join('')
