import {trace,detail,profile,tint,markers} from './displays.js'
import {kit} from './holo.js'
import {systems,sites,limit} from './ship.js'
const keys=Object.keys(systems)
const $=s=>document.querySelector(s)
function text(q,v){let node=$(q);if(node&&node.textContent!==v)node.textContent=v}
export function consoleView(s,p,row,col){
 const plot='<div class="plot"><div class="cyline"><span>ESV–07   /   LONGITUDINAL</span><b>● LIVE</b></div>'+
 '<svg viewBox="0 0 700 285" aria-label="Select a section to diagnose it">'+
 '<path d="M0 151H700 M350 0V285" stroke="#5592aa60" stroke-dasharray="5 9"/>'+
 Object.entries(profile).map(([k,path])=>'<path data-zone="'+k+'" d="'+path+'"/>').join('')+
 '<path class="drawing" d="'+detail.join(' ')+'" fill="none" stroke="#13202a" stroke-width="3"/>'+
 keys.map((k,i)=>'<g data-zone="'+k+'" transform="translate('+markers[k].join(' ')+')"><circle r="34" fill="transparent"/><circle class="mark" r="19" fill="#0e1922" stroke="#aae3f8" stroke-width="2"/><text y="9" text-anchor="middle" font-size="25" fill="white">'+(i+1)+'</text></g>').join('')+
 '</svg><canvas id="trace" width="768" height="156" aria-label="24-second system history"></canvas><div class="telemetry"><span>PRESS <b id="pressure"></b></span><span>O₂ <b id="airNow"></b></span><span>HEAT <b id="heat"></b></span></div></div>'
 const rows='<div class="channels">'+keys.map((k,i)=>'<button data-act="select-'+k+'"><i>0'+(i+1)+'</i>'+systems[k]+'<span></span><em><b></b></em></button>').join('')+'</div>'
 const storage='<div class="stock">'+[['parts','Spares','08'],['reserve','O₂ tanks','02'],['cells','Shield energy','120'],['missiles','Missiles','24'],['tubes','Torpedoes','04'],['berth','Depot packs','02']].map(([k,label,num])=>'<div><label>'+label+'</label><strong id="bin-'+k+'"></strong><em> / '+num+'</em></div>').join('')+'</div>'
 const repair='<div class="workorder"><div class="cyline"><span id="unit"></span><b id="condition"></b></div>'+
    '<div id="casualty"></div><p id="prediction"></p><div class="jobbar"><i></i><b></b></div>'+
    col(row('authorize','Repair','1 spare','primary'),...(!p.airborne?[row('local','Walk to panel','Locate')]:[]))+
    '<div id="feedback" role="status"></div></div>'
 return storage+'<div class="sysgrid">'+plot+rows+'</div>'+repair+
    col(row('reserve','Release oxygen','+28%'),row('assist','Auto repair',s.assist?'On':'Off'))+
    col(row('boost','Shield boost',s.boost?'On':'Off'),row('auto','Auto fire',s.auto?'On':'Off'))+
    (p.docked?row('service',(s.port||'Haven')+' supplies','Open manifest'):'')+
    (s.running?row('drill','End drill','Keep damage'):'')+row('close','Return to duty','Close')
}
export function drawConsole(s,p){
 const id=p.channel||'air'
 if(!$('#unit'))return
 const history=$('#trace').getContext('2d')
 history.clearRect(0,0,768,156);trace(kit(history),s)
 text('#casualty',s.records.slice(0,3).map(r=>r.kind==='Shields'?'Shield intercept':r.kind+' → '+systems[r.zone]).join('   /   '))
 for(let k of keys){
   const b=$('[data-act="select-'+k+'"]'),h=s.hp[k],c=tint(s,k)
   b.classList.toggle('armed',id===k)
   text('[data-act="select-'+k+'"] span',Math.round(h)+'%')
   b.style.setProperty('--signal',c)
   b.querySelector('em b').style.width=h+'%'
   for(const zone of document.querySelectorAll('[data-zone="'+k+'"]')){
     zone.classList.toggle('armed',id===k)
     zone.style.setProperty('--signal',c)
   }
 }
 for(const k of ['parts','reserve','cells','missiles','tubes','berth']){
   const n=Math.floor(s[k]+.0001)
   text('#bin-'+k,String(n).padStart(2,'0'))
   $('#bin-'+k).classList.toggle('warn',n<1)
 }
 const job=s.estimate(id),local=s.estimate(id,true)
 const h=s.hp[id],working=s.job?.id===id,goal=working?h+s.job.left:job.to
 const location='Deck 0'+(sites[id][6]+1)
 const cond=working?'Repairing':s.isolated[id]?'Isolated':s.hazards[id]?s.hazards[id]:h>=99.999?'Nominal':h<50?'Critical':h>=limit[id]?'Stable':'Degraded'
 text('#pressure',Math.round(1.013*s.pressure)+' kPa');text('#airNow',Math.round(s.o2)+'%');text('#heat',Math.round(s.heat)+' °C')
 text('#unit',systems[id].toUpperCase()+'   /   '+location.toUpperCase());text('#condition',cond.toUpperCase())
 const duration=working?s.job.left/s.job.rate:job.points/job.rate
 const eta=Math.ceil(duration*4)+' s here · '+Math.ceil(duration)+' s at full speed'
 text('#prediction',working?'Repairing to '+Math.round(goal)+'% · '+eta:
    job.points<.01?(local.points>0&&s.parts?'Team limit reached. On site you can reach '+Math.round(local.to)+'% with 1 spare.':h<97&&s.berth?'Field limit reached. '+(s.port||'Haven')+' can repair to 97%.':'Within operating limits. No repair needed.'):
    !s.parts?'No spares aboard. '+(s.berth?'Dock at '+(s.port||'Haven')+' to resupply.':'Station supplies exhausted.'):
    'Team repair   '+Math.round(h)+'% → '+Math.round(goal)+'%   ·   '+eta+'   ·   limit '+job.max+'%')
 $('.jobbar i').style.width=h+'%';$('.jobbar b').style.left=h+'%';$('.jobbar b').style.width=Math.max(0,goal-h)+'%'
 const b=$('[data-act="authorize"]')
 b.classList.toggle('unavailable',!!job.blocked)
 b.setAttribute('aria-disabled',String(!!job.blocked))
 text('[data-act="authorize"] span',working?'Active':h>=99.999?'Nominal':job.blocked||'1 spare')
 text('[data-act="local"] span',!s.job&&local.points>0&&s.parts?'1 spare → '+Math.round(local.to)+'%':location)
 const need=Math.min(28,s.pressure-s.o2)
 text('[data-act="reserve"] span',!s.reserve?'Empty':need<1?s.leak?'Seal hull':'At capacity':'1 tank → +'+Math.round(need)+'%')
 text('[data-act="boost"] span',!s.cells?'Battery empty':s.boost?'On':'Off')
 $('#condition').style.color=h<50?'#ff8d6a':h>=limit[id]&&!working?'#93d9f3':'#ffc577'
 text('#feedback',s.t<s.until&&s.message?s.message:s.repair?'Repair active · '+systems[s.repair]:s.assist?'Auto repair spends one spare below 55%':'Select a channel or tap the ship diagram')
}
