// Live plan of the hull, traced from the same surfaces the ship is built from, with every wound
// drawn where it really is. One drawing serves the small card on the HUD and the full view.
import {ring,belly,saucerAt,truss,crown,drum,strut,pod,mirrored} from './hullform.js'
import {sections} from './structure.js'
import {arcs} from './battle.js'
import {tone,kit} from './holo.js'
const {pale,ice,blue,dim,amber,red,faint}=tone,tau=Math.PI*2

// Outline of one or more surfaces seen along an axis: the widest reach at each station.
function silhouette(list,across,n=44){
 const pts=[];for(const s of list)for(let i=0;i<=90;i++)for(let j=0;j<40;j++){const p=s.point(i/90,j/40);pts.push([p[2],p[across]])}
 const a=Math.min(...pts.map(p=>p[0])),b=Math.max(...pts.map(p=>p[0])),lo=Array(n+1).fill(1e9),hi=Array(n+1).fill(-1e9)
 for(const [z,v] of pts){const i=Math.round((z-a)/(b-a)*n);lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v)}
 const at=i=>a+(b-a)*i/n,ok=[...lo.keys()].filter(i=>hi[i]>-1e8)
 return [...ok.map(i=>[at(i),hi[i]]),...ok.reverse().map(i=>[at(i),lo[i]])]
}
// The saucer in quarters, as it breaks: arcs of the rim closed along the spine.
const rimArc=(a,b,n=30)=>Array.from({length:n+1},(_,i)=>saucerAt(a+(b-a)*i/n,9.42)),spine=2.45,front=-11.6,root=-8.37
const flank=e=>[...rimArc(e*.72,e*2.87),[e*spine,1.4],[e*spine,root]].map(([x,z])=>[z,x])
const bow=[...rimArc(-.72,.72),[spine,root],[spine,front],[-spine,front],[-spine,root]].map(([x,z])=>[z,x])
const core=[[front,-spine],[1.4,-spine],[1.4,spine],[front,spine]]
let shapes
// Built on first use. Top: seen from above. Side: seen from port. Points are [station, across].
const outlines=()=>shapes??={
 top:{engineering:silhouette([drum],0),spine:silhouette([strut,mirrored(strut)],0,30),port:flank(-1),starboard:flank(1),bow,bridge:core,spire:silhouette([truss,crown],0),portPod:silhouette([mirrored(pod)],0),starboardPod:silhouette([pod],0)},
 side:{engineering:silhouette([drum],1),spine:silhouette([strut],1,20),port:silhouette([ring,belly],1),bridge:silhouette([truss,crown],1),portPod:silhouette([pod],1)}
}
// The struts leave a hollow between them, so they are drawn as two bars, not one outline.
const bars=k=>[[2.6,1.8*k],[7.2,2.9*k],[10,7.2*k],[7.6,7.2*k],[2.2,2.2*k]]
export const grade=v=>v<35?red:v<70?amber:ice
export function drawPlan({a,line,arc,dot,text},s,{x,y,scale,side=0,labels=false}){
 const f=s.frame,base=a.globalAlpha,shapes=outlines(),across=side?1:0,sx=z=>x+(z-1.2)*scale,sy=v=>y-v*scale*(side?1:1)
 const trace=pts=>{a.beginPath();pts.forEach(([z,v],i)=>i?a.lineTo(sx(z),sy(v)):a.moveTo(sx(z),sy(v)));a.closePath()}
 const paint=(k,pts)=>{
   const c=grade(f.hp[k]),gone=f.shed[k]
   trace(pts);a.setLineDash(gone?[5,6]:[])
   if(!gone){a.fillStyle='rgba(5,14,26,.72)';a.fill();a.globalAlpha=base*(f.hp[k]>99?.14:.16+.3*(1-f.hp[k]/100));a.fillStyle=c;a.fill();a.globalAlpha=base}
   a.strokeStyle=gone?'rgba(240,96,106,.7)':c;a.lineWidth=labels?2:1.6;a.stroke();a.setLineDash([])
 }
 for(const [k,pts] of Object.entries(shapes[side?'side':'top'])){if(k==='spire')paint('bridge',pts)
   else if(k==='spine'&&!side){paint(k,bars(1));paint(k,bars(-1))}else paint(k,pts)}
 // Wounds: soot, open and venting, held by a field, or closed by bulkheads and plate.
 for(const w of f.wounds){
   if(side&&w.p[0]>1.5)continue
   const px=sx(w.p[2]),py=sy(w.p[across]),r=Math.max(labels?5:2.6,w.r*scale)
   if(w.deep&&!w.sealed){
     const beat=.5+.5*Math.sin(s.t*7+w.id)
     dot(px,py,r,red);dot(px,py,r*.55,'#1a0508');a.globalAlpha=base*(.8-.7*beat);arc(px,py,r*(1.3+beat*1.5),red,2);a.globalAlpha=base
     const [nx,ny]=[w.n[2],-w.n[across]];for(let i=0;i<3;i++){const t=(s.t*1.3+i/3)%1,q=r*(1.2+t*3.2);dot(px+nx*q+Math.sin(i*4+w.id)*r*.5,py+ny*q+Math.cos(i*4+w.id)*r*.5,1.6*(1-t)+.6,'rgba(214,236,255,'+(1-t)*.9+')')}
   }else if(w.sealed==='field'){dot(px,py,r,'#081422');arc(px,py,r,blue,2.5)}
   else if(w.sealed){dot(px,py,r,'rgba(162,178,196,.55)');line([[px-r*.6,py-r*.6],[px+r*.6,py+r*.6]],'#0b1826',1.5);line([[px+r*.6,py-r*.6],[px-r*.6,py+r*.6]],'#0b1826',1.5)}
   else{a.globalAlpha=base*(.65);dot(px,py,r*.8,'#8a5a34');a.globalAlpha=base}
 }
 // In a battle the four shield arcs stand round the ship and fade as they are beaten down.
 if(s.battle&&!side){
   const mid={fore:Math.PI,starboard:-Math.PI/2,aft:0,port:Math.PI/2},rx=17.6*scale,ry=12.6*scale
   for(const k of arcs){
     const v=s.battle.arc[k]/100;a.beginPath();a.ellipse(sx(1),y,rx,ry,0,mid[k]-.68,mid[k]+.68);a.strokeStyle=v<.05?red:v<.35?amber:ice;a.globalAlpha=base*(v<.05?.35+.3*Math.sin(s.t*8):.3+.7*v);a.lineWidth=1.5+5*v*(labels?1.4:1);a.stroke();a.globalAlpha=base
     if(k===s.battle.favour){a.beginPath();a.ellipse(sx(1),y,rx+6,ry+6,0,mid[k]-.2,mid[k]+.2);a.strokeStyle=pale;a.lineWidth=2;a.stroke()}
   }
 }
 if(s.battle?.boarders){const {section}=s.battle.boarders,pts=shapes[side?'side':'top'][section];if(pts&&Math.sin(s.t*9)>-.2){trace(pts);a.strokeStyle='#ffcf5a';a.lineWidth=3.5;a.stroke()}}
}
export const losses=s=>[Math.round(s.frame.integrity)+'%',(s.frame.lost*100).toFixed(1)+'%',s.frame.crew+' / '+Object.values(sections).reduce((n,v)=>n+v.crew,0)]
// The small card under the gauges: 380 x 250.
export function planCard(canvas,s){
 const a=canvas.getContext('2d'),k=kit(a),f=s.frame,open=f.venting.length
 a.clearRect(0,0,380,250)
 drawPlan(k,s,{x:190,y:107,scale:7.5})
 k.text(open?open+(open>1?' breaches open':' breach open'):f.missing?'Holding':'Hull sound',6,14,19,open?red:pale,'left',{weight:650})
 const [whole,gone,crew]=losses(s)
 ;[['Structure',whole,grade(f.integrity)],['Hull lost',gone,f.lost>.001?amber:pale],['Crew',crew,f.missing?red:pale]].forEach(([n,v,c],i)=>{const x=6+i*128;k.text(n,x,219,16,dim);k.text(v,x,239,20,c,'left',{weight:650})})
}
// The full view: plan, elevation and a row for each section. 1100 x 640.
export function planSheet(canvas,s){
 const a=canvas.getContext('2d'),k=kit(a),f=s.frame,{text,title,rect,bar,frame}=k
 a.clearRect(0,0,1100,640)
 for(let i=0;i<=17;i++)rect(20+i*40,16,1,600,'rgba(81,157,224,.1)');for(let i=0;i<=15;i++)rect(20,16+i*40,680,1,'rgba(81,157,224,.1)')
 drawPlan(k,s,{x:360,y:206,scale:17.6,labels:true});drawPlan(k,s,{x:360,y:512,scale:17.6,side:1,labels:true})
 title('FROM ABOVE',30,34,13,dim);title('FROM PORT',30,428,13,dim);text('Bow',30,210,17,dim);text('Aft',690,210,17,dim,'right')
 frame(728,8,364,624,{cut:20})
 const [whole,gone,crew]=losses(s)
 ;[['Structural integrity',whole,grade(f.integrity)],['Hull plating lost',gone,f.lost>.001?amber:pale],['Cabin pressure',Math.round(s.pressure)+'%',s.pressure<75?red:pale],['Crew aboard',crew,pale],['Wounded',f.wounded,f.wounded?amber:pale],['In lifeboats',f.away,f.away?blue:pale],['Lost',f.missing,f.missing?red:pale]].forEach(([n,v,c],i)=>{
   const y=36+i*27;text(n,752,y,19,dim);text(v,1068,y,21,c,'right',{weight:650})
 })
 rect(752,218,316,1.5,faint)
 Object.entries(sections).forEach(([id,v],i)=>{
   const y=243+i*48,c=grade(f.hp[id]),open=f.wounds.some(w=>w.section===id&&w.deep&&!w.sealed),held=f.wounds.some(w=>w.section===id&&w.sealed==='field')
   const state=f.shed[id]?'Torn away':s.battle?.boarders?.section===id?'Boarders':open?'Venting':held?'Field holding':v.crew?f.aboard[id]+' of '+v.crew+' aboard':'Unmanned'
   text(v.name,752,y,19,pale);text(state,1068,y,17,f.shed[id]||open||state==='Boarders'?red:held?blue:dim,'right',{weight:600});bar(752,y+14,316,f.shed[id]?0:f.hp[id]/100,c,{h:7,n:36})
 })
}
