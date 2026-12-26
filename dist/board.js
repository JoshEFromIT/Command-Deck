// The damage board: what tally.js has in its books, put on the screen. A small one stands at the
// edge of the picture while there is something to count and can be put away; pressing it opens the
// full report. Nothing is worked out here but how fast a figure rolls.
import {report,count,money,percent} from './tally.js'
const $=id=>document.getElementById(id),{exp,max,min,round}=Math

// Figures roll up to where they should be, the way a counter does. A loss is bright while it moves.
const rolling=new Map();let last=0,dt=0
const tick=still=>{const now=performance.now();dt=still?0:min(.1,(now-last)/1000);last=now}
function roll(key,to){
 const r=rolling.get(key);if(!r||to<r.v||!dt){rolling.set(key,{v:to,lit:0});return to}
 const gap=to-r.v;if(gap>1e-9)r.lit=1;r.v=gap<max(1e-4,to*4e-4)?to:r.v+gap*(1-exp(-dt*3.4));r.lit*=exp(-dt*1.6);return r.v
}
const lit=key=>(rolling.get(key)?.lit||0)>.2
// Written to the page only when it has changed.
const said=new WeakMap()
const write=(e,text,on=false)=>{const was=said.get(e);if(was?.text!==text)e.textContent=text;if(was?.on!==on)e.classList.toggle('lit',on);said.set(e,{text,on})}

// ---- The small board
const lines=[
 {name:'Lives lost',lived:true,loss:true,value:r=>r.people.dead,say:count},
 {name:'Evacuated',lived:true,value:r=>r.people.all?r.people.away/r.people.all:0,say:percent},
 {name:'Buildings lost',loss:true,value:r=>r.down,say:count},
 {name:'Damaged',lived:false,loss:true,value:r=>r.hurt,say:count},
 {name:'Property',lived:true,loss:true,value:r=>r.value,say:v=>money(v)+' cr'}
]
let town=null,told=null,wait=0,where=null
// Which town the figures are for. A new one starts its own count.
function look(t){if(t!==town){town=t;told=null;wait=0;rolling.clear()}wait-=dt;if(!told||wait<=0){wait=.12;told=report(t)}return told}
export function installBoard(){
 $('toll').innerHTML='<b></b>'+lines.map(l=>'<span class="line"><span>'+l.name+'</span><b></b></span>').join('')
}
export function drawBoard(t,on){
 if(where!==on)$('tally').hidden=!(where=on);if(!on||!t)return
 tick();const r=look(t),e=$('toll').children;write(e[0],r.name)
 lines.forEach((l,i)=>{const row=e[i+1],use=l.lived===undefined||l.lived===r.lived;if(row.hidden===use)row.hidden=!use;if(use)write(row.lastElementChild,l.say(roll(i,l.value(r))),!!l.loss&&lit(i))})
}

// ---- The full report
const cell=(key,name)=>'<div class="tile"><span>'+name+'</span><b data-n="'+key+'"></b><em data-n="'+key+'-more"></em></div>'
const folk=[['away','Safe outside the city'],['here','Still in the city'],['injured','Injured'],['dead','Lives lost']]
const table=(id,names)=>'<div class="ledger" id="'+id+'" role="table"><div role="row" class="top">'+names.map(n=>'<span role="columnheader">'+n+'</span>').join('')+'</div></div>'
export function boardView(t,p,{row,h,para}){
 if(!t||t.toll.since===null&&!Object.keys(t.toll.by).length)return ['Damage report',para('Nothing has been hit here.')+row('close','Resume','','primary'),'']
 const lived=t.life>0
 return [t.name,
  '<div class="tiles">'+(lived?cell('dead','Lives lost')+cell('away','Evacuated'):'')+cell('down','Buildings lost')+(lived?cell('value','Property lost'):cell('hurt','Damaged'))+'</div>'+
  (lived?'<div class="folk" role="img"><i></i><i></i><i></i><i></i></div><div class="key">'+folk.map(([k,name])=>'<span class="'+k+'">'+name+' <b data-n="folk-'+k+'"></b></span>').join('')+'</div>':para('Nobody has lived here for many years.'))+
  '<div class="books">'+'<section>'+h('What was lost')+table('lost',['','Lost','Damaged',lived?'Value':''])+'</section><section>'+h('What did it')+table('did',['','Fired','Lost',lived?'Value':''])+'</section></div>'+
  '<div class="also"></div>'+
  '<div class="sub">'+row('tallyboard','Small board',p.board?'On screen · Tap to hide':'Hidden · Tap to show')+row('mend','Rebuild the city','As it was')+'</div>'+row('close','Resume','','primary'),
  'Whatever follows from a shot is counted to that shot: falling walls, fires and the buildings they reach']
}
// The rows of a table are made anew only when there are new names in it.
const known=new WeakMap()
function fill(box,rows,most){
 const names=rows.map(r=>r.key).join()
 if(known.get(box)!==names){known.set(box,names);box.querySelectorAll('.entry').forEach(e=>e.remove());box.insertAdjacentHTML('beforeend',rows.map(r=>'<div role="row" class="entry"><span role="rowheader">'+r.name+'</span><b role="cell"></b><b role="cell"></b><b role="cell"></b><i></i></div>').join(''))}
 const all=box.querySelectorAll('.entry');rows.forEach((r,i)=>{r.say.forEach((v,k)=>write(all[i].children[k+1],v));const w=(most?100*r.size/most:0).toFixed(1)+'%',bar=all[i].lastElementChild;if(bar.style.getPropertyValue('--v')!==w)bar.style.setProperty('--v',w)})
}
// `still` puts the figures there at once, for a page that has just been opened.
export function drawReport(t,still=false){
 const box=document.querySelector('.tiles');if(!box||!t)return
 tick(still);const r=look(t),{people:P}=r,set=(key,text,on)=>{const e=document.querySelector('[data-n="'+key+'"]');if(e)write(e,text,on)},big=(key,v,say)=>set(key,say(roll('big-'+key,v)),key!=='away'&&lit('big-'+key))
 big('dead',P.dead,count);big('away',P.away,count);big('down',r.down,count);big('hurt',r.hurt,count);big('value',r.value,money)
 set('dead-more',count(P.injured)+' injured');set('away-more',P.all?percent(P.away/P.all)+' of '+count(P.all):'');set('down-more',(r.lived?count(r.hurt)+' damaged · ':'of ')+count(r.of)+(r.lived?' in all':''));set('hurt-more',count(r.fires)+' on fire');set('value-more','credits · '+percent(r.share)+' of the city')
 const bar=document.querySelector('.folk');if(bar)folk.forEach(([k,name],i)=>{set('folk-'+k,count(P[k]));const w=(P[k]/P.all*100).toFixed(2);if(said.get(bar.children[i])!==w){said.set(bar.children[i],w);bar.children[i].style.flexGrow=w;bar.children[i].hidden=P[k]<.5;bar.setAttribute('aria-label',folk.map(([q,n])=>n+' '+count(P[q])).join(', '))}})
 const worth=v=>r.lived?money(v):'',size=k=>r.lived?k.value:k.down+k.hurt*.2,most=l=>max(0,...l.map(size)),kinds=r.kinds.slice(0,7),causes=[...r.causes].sort((a,b)=>size(b)-size(a))
 fill($('lost'),kinds.map(k=>({key:k.key,name:k.name,size:size(k),say:k.key==='street'?[count(k.cars),'',worth(k.value)]:[count(k.down),count(k.hurt),worth(k.value)]})),most(kinds))
 fill($('did'),causes.map(c=>({key:c.key,name:c.name,size:size(c),say:[c.key==='beam'?round(c.used)+' s':c.used?count(c.used):'',count(c.down),worth(c.value)]})),most(causes))
 const facts=[['Buildings on fire',count(r.fires)],...r.lived?[['People without a home',count(r.homes)],['Vehicles lost',count(r.cars)]]:[],['Craters',count(r.pits)],...r.own.blows?[['Own hull lost',percent(min(1,r.own.hull/100))],['Own casualties',count(r.own.crew)]]:[]].map(([name,n])=>'<span>'+name+' <b>'+n+'</b></span>').join(''),also=document.querySelector('.also')
 if(said.get(also)!==facts){said.set(also,facts);also.innerHTML=facts}
}
