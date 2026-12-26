
const $=id=>document.getElementById(id)
const keys=(pairs)=>pairs.map(([id,label])=>'<button data-act="'+id+'">'+label+'</button>').join('')
const ids=['engine','flight','tactical']
export function installGlass(station){
 const base=document.createElement('section')
 base.id='glass';base.hidden=true;base.ariaLabel='Bridge instruments'
 const tabs=document.createElement('div');tabs.id='pages'
 tabs.innerHTML=keys([['page-engine','Drive'],['page-flight','Flight'],['page-tactical','Tactical']])
 base.append(tabs)
 for(let id of ids){
   const part=document.createElement('div');part.id='mfd-'+id
   const canvas=station.panels[id].canvas
   part.className='mfd';canvas.ariaLabel=id+' display';part.append(canvas)
   if(id==='engine'){
     const diag=station.panels.damage.canvas
     diag.ariaLabel='Ship health and 24-second system trends';diag.hidden=true;part.append(diag)
   }
   const footer=document.createElement('div');footer.className='switches'
   part.append(footer);base.append(part)
 }
 $('hud').append(base)
}
let previous=''
export function updateGlass(s,p){
 const seated=!p.out&&!p.walk&&!p.trip
 const map=p.walk&&!p.ground&&!p.out&&p.map
 const signature=[seated,p.page,p.diag,p.landed,s.boost,s.auto,s.locked,map,p.airborne,p.docked,p.air.gearDown,p.air.shieldUp].join()
 if(previous===signature)return
 previous=signature
 document.body.classList.toggle('pilot',seated)
 document.body.classList.toggle('mapping',map)
 $('glass').hidden=!seated
 if(!seated)return
 ids.forEach((id,i)=>{
   $('mfd-'+id).classList.toggle('current',p.page===id)
   $('pages').children[i].setAttribute('aria-pressed',String(p.page===id))
 })
 const row=(id,pairs)=>$('mfd-'+id).lastElementChild.innerHTML=keys(pairs)
 const [engine,diagnostics]=$('mfd-engine').querySelectorAll('canvas')
 engine.hidden=!!p.diag;diagnostics.hidden=!p.diag
 const toggle=['diag',p.diag?'Drive':'Trends']
 row('engine',p.landed||p.docked?[toggle]:[['minus','− 10'],toggle,['plus','+ 10']])
 row('flight',p.docked?[['service','Service'],['dock','Undock']]:p.airborne?[['gear',p.air.gearDown?'Gear up':'Gear down'],['heatshield',p.air.shieldUp?'Stow shield':'Heat shield'],['land','Autoland']]:p.landed?[['ground','Explore']]:[['nav','Nav'],['jump','Jump'],['cruise','Descend']])
 row('tactical',p.landed||p.docked||p.airborne?[['systems','Systems']]:[['lock',s.locked?'Locked':'Lock'],['boost',s.boost?'Boost on':'Boost'],['auto',s.auto?'Auto on':'Auto']])
}
