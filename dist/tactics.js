// The battle panel: contacts, what is inbound, and the orders the captain can give. Rows are
// built when the contacts change and only their values are touched after that.
import {sections} from './structure.js'
import {trouble,following,reachable} from './trouble.js'
import {aims,modes,weapons,scenarios} from './battle.js'
import {planCard,planSheet} from './hullplan.js'
const $=id=>document.getElementById(id)
const set=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
let layout='',drawn=-1
export function battleView(s,p){
 const b=s.battle,panel=$('battle');panel.hidden=!b||p.menu!==''
 const card=$('harm'),show=!p.menu&&!p.trip&&!p.ground&&(!!b||s.frame.wounds.length>0||s.frame.missing>0||Object.keys(s.frame.shed).length>0)
 const list=p.menu||p.trip||p.ground||s.perish?[]:reachable(trouble(s),p),next=following(list,p.watch?.key)
 card.hidden=!list.length&&!show&&!s.core;card.classList.toggle('quiet',!show)
 const core=$('core');core.hidden=!s.core||p.menu!=='';if(s.core){set(core.firstChild,s.core.armed?'Press again to eject':'Eject reactor');set(core.lastChild,'Fails in '+Math.ceil(s.core.left)+' s')}
 const go=$('goto');go.hidden=!list.length;go.classList.toggle('on',!!p.watch)
 if(next){const here=p.watch||next,word=p.walk&&!p.out?'Walk to damage':p.watch&&list.length>1?'Next damage':'Go to damage',where=(p.watch?here:next).name+' · '+(list.find(o=>o.key===here.key)||here).label
   if(go.firstChild.textContent!==word)go.firstChild.textContent=word;if(go.lastChild.textContent!==where)go.lastChild.textContent=where}
 if(show&&Math.abs(s.t-drawn)>.11){drawn=s.t;planCard($('plan').firstElementChild,s)}
 if(!b)return
 const contacts=b.live,key=contacts.map(h=>h.id).join()
 if(key!==layout){
   layout=key
   $('contacts').innerHTML=contacts.map(h=>'<button data-act="target-'+h.id+'"><b>'+h.name+'</b><small></small><i class="s"></i><i class="h"></i></button>').join('')
 }
 contacts.forEach((h,i)=>{
   const e=$('contacts').children[i];e.classList.toggle('on',h.id===b.target);e.classList.toggle('hot',h.mode==='siege'||h.kind==='pod')
   set(e.children[1],(h.mode==='siege'?'Siege lance '+Math.round(h.charge*100)+'%':modes[h.mode])+' · '+Math.round(Math.hypot(...h.r))+' m')
   e.children[2].style.setProperty('--v',(h.most.shield?100*h.shield/h.most.shield:0)+'%');e.children[3].style.setProperty('--v',100*h.hull/h.most.hull+'%')
 })
 set($('front'),scenarios[b.kind].name);set($('clock'),b.plan.relief?'Relief '+clock(Math.max(0,b.plan.relief-b.t)):clock(b.t))
 const o=b.threat,jam=b.jammer
 const line=b.boarders?'Boarders · '+sections[b.boarders.section].name:o?weapons[o.kind].name+' → '+sections[o.section].name+' · '+Math.max(0,o.duration-o.age).toFixed(1)+' s':b.clear>0?'Breaking contact':jam?'Interdictor is blocking the jump':'Hyperdrive clear to jump'
 set($('threat'),line);$('threat').classList.toggle('bad',!!b.boarders||!!o)
 set($('order-aim'),'Aim · '+aims[b.aim]);set($('order-decoy'),'Decoys · '+b.decoys);set($('order-arc'),'Shields · '+(b.favour||'even'))
 set($('order-security'),b.team>0?'Security engaged':b.rest>0?'Security '+Math.ceil(b.rest)+' s':'Send security')
 $('order-security').hidden=!b.boarders&&b.team<=0
 $('order-security').classList.toggle('urgent',!!b.boarders&&b.team<=0&&b.rest<=0);$('order-decoy').classList.toggle('urgent',!!o&&!!weapons[o.kind].guided&&b.decoys>0)
}
export const drawSheet=s=>{const c=$('sheet');if(c)planSheet(c,s)}
export const sheet='<canvas id="sheet" width="1100" height="640" aria-label="Structural plan of the ship"></canvas>'
const words={won:['Attack broken','The attackers are destroyed or driven off.'],relieved:['Relieved','You held until the relief force arrived.'],escaped:['Clear away','You broke contact and got the ship out.'],lost:['Ship lost','The attack could not be held.']}
export function debrief(s,{row,para,h}){
 const r=s.report,[title,text]=words[r.outcome],fact=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>'
 return [title,para(text)+'<div class="facts">'+fact('Duration',clock(r.time))+fact('Destroyed',r.destroyed)+fact('Driven off',r.driven)+fact('Crew aboard',r.crew)+fact('Lost',r.lost)+fact('Wounded',r.wounded)+fact('Hull lost',(r.hull*100).toFixed(1)+'%')+fact('Engines lost',r.shed.length)+'</div>'+
  sheet+h('Next')+row('close','Return to duty','','primary')+row('systems','Damage control','Repair systems')+row('battle-'+r.kind,'Fight it again',scenarios[r.kind].name)]
}
