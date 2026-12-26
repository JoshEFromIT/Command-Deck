// The star chart: a drawn map of the charted systems, the course through them, and what is
// known about each. Reads stars.js; the only state it touches is the ship's plotted course.
import {stars,charted,linked,lightYears,plot,reach} from './stars.js'
const pairs=list=>list.length?[list.slice(0,2),...pairs(list.slice(2))]:[]
const X=x=>190+x*9.6,Y=y=>104+y*9.2
const hue=n=>'#'+n.toString(16).padStart(6,'0'),danger={flare:'Stellar flares',veil:'Nebula · Shields recharge slowly',raiders:'Raiders'}
export function chartView(s,p,{row,col,para}){
 const here=p.sector,goal=p.course||p.dest,path=plot(here,goal),route=[here,...path],known=k=>p.visited.has(k),t=stars[goal]
 const line=(a,b,c)=>`<line class="${c}" x1="${X(stars[a].at[0])}" y1="${Y(stars[a].at[1])}" x2="${X(stars[b].at[0])}" y2="${Y(stars[b].at[1])}"/>`
 let map=''
 charted.forEach((a,i)=>charted.slice(i+1).forEach(b=>{if(linked(a,b))map+=line(a,b,'link')}))
 for(let i=1;i<route.length;i++)map+=line(route[i-1],route[i],'leg')
 map+=`<circle class="reach" cx="${X(stars[here].at[0])}" cy="${Y(stars[here].at[1])}" r="${reach*9.4}"/>`
 for(const k of charted){
   const q=stars[k],x=X(q.at[0]),y=Y(q.at[1]),r=2.6+1.5*Math.min(3,q.sky.size),left=q.at[0]>9
   map+=`<g class="star${k===here?' here':''}${k===goal?' goal':''}" data-act="dest-${k}"><circle class="glow" cx="${x}" cy="${y}" r="${r*2.6}" fill="${hue(q.sky.hue)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${hue(q.sky.hue)}"/>${k===here?`<circle class="pulse" cx="${x}" cy="${y}" r="13"/>`:''}${q.port?`<path class="port" d="M${x-3} ${y-r-7}h6l-3 -5z"/>`:''}<circle class="hit" cx="${x}" cy="${y}" r="17"/><text x="${left?x-r-7:x+r+7}" y="${y+4}" text-anchor="${left?'end':'start'}">${k}</text></g>`
 }
 const jumps=path.length,ly=path.reduce((n,k,i)=>n+lightYears(route[i],k),0)
 const html=`<svg class="starmap" viewBox="0 0 400 208" role="img" aria-label="Star chart">${map}</svg>`+
  `<div class="bound"><b>${goal}</b><span>${t.class} · ${t.star}</span>${goal===here?'<i>You are here</i>':`<i>${ly.toFixed(1)} light years · ${jumps} ${jumps===1?'jump':'jumps'}${jumps>1?' via '+path.slice(0,-1).join(', '):''}</i>`}</div>`+
  para((known(goal)?'':'Unvisited. ')+t.note)+
  `<dl class="known"><div><dt>World</dt><dd>${t.planet} · ${t.type}</dd></div><div><dt>Port</dt><dd>${t.port?(goal==='Vesper'?p.harbour:'Haven')+' · Repair and resupply':'None'}</dd></div><div><dt>Hazard</dt><dd class="${t.hazard?'warn':''}">${danger[t.hazard]||'None charted'}</dd></div></dl>`+
  (goal===here?'':row('engage','Jump to '+path[0],p.nav.charging?'Spooling':jumps>1?'First of '+jumps:'Hyperdrive','primary'))+
  pairs(charted.filter(k=>k!==here).map(k=>row('dest-'+k,k,plot(here,k).length>1?plot(here,k).length+' jumps':lightYears(here,k).toFixed(1)+' ly'))).map(q=>col(...q)).join('')+row('close','Close')
 return {html,hint:p.visited.size+' of '+charted.length+' systems visited · The drive crosses '+reach+' light years at a time'}
}
