// The structural plan in the menus, and the report after a battle.
import {scenarios} from './battle.js'
import {planSheet} from './hullplan.js'
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export const drawSheet=s=>{const c=document.getElementById('sheet');if(c)planSheet(c,s)}
export const sheet='<canvas id="sheet" width="1100" height="640" aria-label="Structural plan of the ship"></canvas>'
const words={won:['Attack broken','The attackers are destroyed or driven off.'],relieved:['Relieved','You held until the relief force arrived.'],escaped:['Clear away','You broke contact and got the ship out.'],lost:['Ship lost','The attack could not be held.']}
export function debrief(s,{row,para,h}){
 const r=s.report,[title,text]=words[r.outcome],fact=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>'
 return [title,para(text)+'<div class="facts">'+fact('Duration',clock(r.time))+fact('Destroyed',r.destroyed)+fact('Driven off',r.driven)+fact('Crew aboard',r.crew)+fact('Lost',r.lost)+fact('Wounded',r.wounded)+fact('Hull lost',(r.hull*100).toFixed(1)+'%')+fact('Engines lost',r.shed.length)+'</div>'+
  sheet+h('Next')+row('close','Return to duty','','primary')+row('systems','Damage control','Repair systems')+row('battle-'+r.kind,'Fight it again',scenarios[r.kind].name)]
}
