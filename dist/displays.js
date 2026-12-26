import {T,paint,lit} from './art.js'
import {systems,decks} from './ship.js'
// The same profile drives the shipboard screens and the interactive cutaway.
export const profile={
 guns:'M16 138L54 123L133 117V161L35 155L16 149Z',
 field:'M133 117L161 110L173 96H203L227 110L347 123L377 145L257 141L133 137Z',
 air:'M133 137L272 141L325 155L379 176L323 194L258 175L211 160L133 161Z',
 hull:'M188 199L223 181L269 179L322 190L380 172L452 184L536 204L558 213L495 229L365 250L260 240L193 224Z',
 drive:'M362 180L464 108L381 106L352 92L354 69L399 47L521 49L650 63L681 79L674 99L520 105L439 184Z'
}
export const markers={guns:[87,140],field:[191,118],air:[280,161],hull:[360,218],drive:[520,78]}
export const detail=['M42 143H225L330 162','M224 214H504','M241 203H472','M288 229H452','M389 68H601L657 79H377','M394 93H652','M392 178L494 106','M181 108H202']
export function tint(s,k){
 if(s.hazards[k]&&s.repair!==k)return Math.cos(s.t*3)>0?'#ff6638':'#ffa06f'
 if(s.hit>.1&&s.lastHit===k)return '#ff6239'
 if(s.hp[k]<40)return '#ed5635'
 if(s.hp[k]<99.95&&s.repair!==k)return "#eea43e"
 if(s.repair===k)return '#ffdf87'
 return '#8dda91'
}
export function section(){
 const map=paint(1024,512,()=>{}),ctx=map.image.getContext('2d')
 const material=lit(0xffffff,{map})
 const paths=Object.fromEntries(Object.entries(profile).map(([k,p])=>[k,new Path2D(p)]))
 const lines=detail.map(p=>new Path2D(p))
 let last=-1
 function update(s,flight){
   if(s.t-last<.17&&s.t>=last)return
   last=s.t
   const a=ctx
   a.fillStyle='#07130c';a.fillRect(0,0,1024,512)
   a.fillStyle='#17331f'
   for(let i=12;i<1024;i+=24)for(let j=0;j<512;j+=24)a.fillRect(i,j,2,2)
   function label(st,x,y,size=23,c='#d9edcb'){
     a.fillStyle=c;a.font=size+'px Plex,monospace';a.fillText(st,x,y)
   }
   label('MERIDIAN   /   SHIP SYSTEMS',28,45,25)
   label(s.alert?'RED ALERT':flight.toUpperCase(),739,45,24,s.alert?'#ff977d':'#a0e798')
   a.save();a.translate(8,65)
   for(const [k,path] of Object.entries(paths)){
     a.fillStyle=tint(s,k);a.strokeStyle=tint(s,k);a.lineWidth=3
     a.globalAlpha=s.repair===k?.55+.3*Math.sin(s.t*7):s.hp[k]<100?.82:.47
     a.fill(path);a.globalAlpha=1;a.stroke(path)
   }
   a.strokeStyle='#17331f';a.lineWidth=3;lines.forEach(l=>a.stroke(l))
   a.fillStyle='#ffffff75';a.fillRect(25+s.t*45%640,37,2,232)
   a.restore()
   Object.keys(systems).forEach((k,j)=>{
     const y=101+56*j;label(systems[k].toUpperCase(),731,y,22);label(Math.ceil(s.hp[k])+'%',940,y,20,tint(s,k))
     a.fillStyle='#283f2c';a.fillRect(731,y+10,264,8);a.fillStyle=tint(s,k);a.fillRect(731,y+10,2.64*s.hp[k],8)
   })
   a.save();a.translate(22,349);a.scale(1.28,1.00)
   trace(a,s)
   a.restore()
   if(!s.repair&&s.critical)label((s.breach?'HULL BREACH':Object.values(s.hazards)[0]||'LOW OXYGEN').toUpperCase(),33,344,21,'#ff9c62')
   if(s.repair)label('REPAIR  /  '+systems[s.repair].toUpperCase(),33,344,21,'#ffbf69')
   map.needsUpdate=true
 }
 return {update,material,canvas:map.image}
}
export function trace(a,s){
 const labels=['OUTPUT','CORE','SHIELD'],values=[s.speedNow,s.heat,s.shield]
 for(let i=0;i<3;i++){
   const x=6+i*254,c=[green,s.heat>85?red:amber,teal][i],window=s.history
   a.fillStyle='#0f2117';a.fillRect(x,41,241,108)
   a.fillStyle=c;a.font='24px Plex,monospace';a.textAlign='left';a.textBaseline='middle'
   a.fillText(labels[i],x,22);a.textAlign='right';a.fillText(Math.round(values[i])+(i===1?'°C':'%'),x+242,22)
   for(let k=0;k<11;k++){a.fillStyle='#254030';a.fillRect(x+k*24,41,1,108)}
   for(let k=0;k<5;k++)a.fillRect(x,42+k*26,240,1)
   a.strokeStyle=c;a.lineWidth=3;a.beginPath()
   window.forEach((row,j)=>{
     let xx=x+240-2*(window.length-j),y=142-(i===1?row[i]*.82:row[i]*.94)
     if(j===0)a.moveTo(xx,y);else a.lineTo(xx,y)
   })
   a.stroke();a.fillStyle=c;a.fillRect(x+234,139-(i===1?values[i]*.82:values[i]*.94),7,7)
 }
 a.textAlign='left'
}
// The physical consoles and the pilot's touch glass use the same live canvases.
const frost='#eeebd3',green='#9cdd95',teal='#b8e6ba',amber='#f8ba72',red='#ff8875',muted='#9bb8a0'
const pad=(v,n=3)=>String(Math.round(v)).padStart(n,'0')
function instrument(name,code,render,w=768,h=384){
 const map=paint(w,h,()=>{}),a=map.image.getContext('2d')
 map.generateMipmaps=false;map.anisotropy=2
 const material=lit(0xffffff,{map});map.minFilter=T.LinearFilter
 const rect=(x,y,b,d,c)=>{a.fillStyle=c;a.fillRect(x,y,b,d)}
 const text=(str,x,y,size=28,c=frost,align='left')=>{
   a.fillStyle=c;a.textAlign=align;a.textBaseline='middle'
   a.font=size+'px Plex,monospace';a.fillText(str,x,y)
 }
 const line=(pts,c=green,width=2)=>{
   a.strokeStyle=c;a.lineWidth=width;a.beginPath()
   pts.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.stroke()
 }
 const arc=(x,y,r,c=green,width=2,start=0,end=2*Math.PI)=>{
   a.strokeStyle=c;a.lineWidth=width;a.beginPath();a.arc(x,y,r,start,end);a.stroke()
 }
 const bar=(x,y,width,f,c)=>{
   for(let i=0;i<30;i++)rect(x+i*width/30,y,width/30-3,17,i<Math.round(f*.3)?c:'#263c29')
 }
 function update(s,p){
   rect(0,0,w,h,'#09120c')
   for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32)rect(x,y,2,2,'#1e3e27')
   rect(0,0,w,57,'#192e1e');rect(0,0,8,57,s.alert?red:teal)
   text(name,25,30,28,frost);text(code,w-21,30,24,green,'right')
   render({a,text,line,arc,rect,bar},s,p)
   map.needsUpdate=true
 }
 return {material,update,canvas:map.image}
}
function flight({a,text,line,rect},s,p){
 const hdg=s.heading
 const mode=p.trip?'TRANSIT':p.landed?'SURFACE':s.speedNow>0?'UNDER WAY':'ORBIT'
 text(p.sector.toUpperCase(),24,93,27,teal);text(mode,742,93,25,amber,'right')
 for(let k=-20;k<=20;k++){
   const x=384+11*k,num=(hdg+k+360)%360
   line([[x,101],[x,num%5?94:83]],muted,2)
   if(num%10===0&&Math.abs(k)>4)text(pad(num),x,72,19,muted,'center')
 }
 rect(322,59,124,49,'#305434');text(pad(hdg)+'°',384,84,39,frost,'center')
 a.save();a.beginPath();a.rect(157,122,454,186);a.clip()
 const h=216+s.pitch*3.2
 rect(157,h-470,454,470,'#183c27');rect(157,h,454,470,'#332f22')
 for(let i=-80;i<=80;i+=10){
   const y=h-i*3.2
   for(let sign of [-1,1])line([[384+sign*45,y],[384+sign*(i===0?226:i%20?93:119),y]],i===0?teal:muted,i===0?4:2)
   if(i%20===0&&i)text(i,519,y,18,muted)
 }
 a.restore()
 line([[299,215],[352,215],[371,230],[384,214],[397,230],[416,215],[469,215]],amber,6)
 text('PITCH',80,176,23,muted,'center');text(s.pitch+'°',80,223,41,frost,'center')
 text('THR',688,176,23,muted,'center');text(Math.round(s.speedNow)+'%',688,223,41,frost,'center')
 const m=p.missions
 if(m?.active&&!s.running){
   const nav=m.order(p,s)
   text(m.leg.at.toUpperCase(),23,348,26,green)
   text(m.tracking(p,s)?m.course+' · '+Math.ceil(m.distance)+' M':nav.label.toUpperCase(),745,348,26,amber,'right')
   if(m.tracking(p,s)){
     const error=m.bearing-s.bearing
     const px=384+203*Math.sin(error)
     rect(px-4,132,8,23,amber)
   }
   return
 }
 text('NAV  /  '+p.planet.toUpperCase(),23,348,25,green);text((p.landed?'LANDING PAD':'HDG  '+pad(hdg)+'°'),745,348,27,frost,'right')
}
function engine({a,text,line,rect,bar,arc},s,p){
 const temp=Math.round(s.heat),col=temp>=85?red:temp>69?amber:teal
 for(let i=0;i<=40;i++){
   const t=Math.PI*(.75+1.5*i/40),r=i%5?125:116
   line([[173+Math.cos(t)*r,221+Math.sin(t)*r],[173+Math.cos(t)*137,221+Math.sin(t)*137]],i<=s.speedNow*.4?green:'#2d4b5c',4)
 }
 arc(173,221,107,'#1b3424',11,Math.PI*.75,Math.PI*2.25)
 arc(173,221,107,green,11,Math.PI*.75,Math.PI*(.75+.015*s.speedNow))
 text(Math.round(s.speedNow)+'%',173,211,65,frost,'center');text('OUTPUT',173,262,23,muted,'center')
 text('SET '+Math.round(s.speed)+'%',173,346,26,green,'center')
 text('CORE',350,106,27,muted);text(temp+' °C',741,105,40,col,'right')
 bar(350,144,392,s.heat/1.15,col)
 text('DRIVE',350,205,27,muted);text(Math.floor(s.hp.drive)+'%',741,205,36,frost,'right')
 bar(350,240,392,s.hp.drive,green)
 text('COOLANT',350,299,24,muted);text(s.cooling?'BOOST':'NORMAL',741,299,26,teal,'right')
 text(s.derate?'OUTPUT LIMITED':s.flushes+' PURGES  /  '+s.parts+' SPARES',350,348,24,s.derate?red:amber)
}
function tactical({a,text,line,rect,arc,bar},s,p){
 const x=172,y=215
 for(let r of [46,90,135])arc(x,y,r,'#376544',2)
 for(let i=0;i<24;i++){
   const t=i*Math.PI/12
   line([[x+Math.sin(t)*127,y+Math.cos(t)*127],[x+Math.sin(t)*139,y+Math.cos(t)*139]],muted,2)
 }
 const t=s.t*1.19
 for(let i=0;i<27;i++)line([[x,y],[x+Math.sin(t-i*.017)*134,y-Math.cos(t-i*.017)*134]],'rgba(111,231,91,'+(.19-i*.0067)+')',3)
 line([[x-15,y+13],[x,y-15],[x+15,y+13],[x,y+6],[x-15,y+13]],frost,4)
 if(s.enemy||s.incoming){
   let dx=x+(s.enemy?s.offset*100:-11),dy=y-(s.enemy?s.distance:88)*.85
   arc(dx,dy,10,red,6);if(s.locked)arc(dx,dy,19,amber,2)
 }
 text(s.duel&&s.enemy?'KESTREL':s.enemy?(s.locked?'TARGET LOCK':'TRACKING'):s.incoming?'INBOUND':'CLEAR',343,105,34,s.enemy||s.incoming?red:teal)
 text(s.enemy?Math.round(s.distance)+' m':s.incoming?s.eta.toFixed(1)+' s':'150 m',741,105,26,muted,'right')
 if(s.torpedo){
   const f=s.torpedo.age/s.torpedo.duration
   arc(x+s.offset*100*f,y-f*(s.enemy?s.distance:90)*.85,5,amber,6)
 }
 if(s.incoming&&s.fired&&s.enemyGun!=='Lance'){
   const f=s.eta/s.flightTime
   arc(x+s.offset*100*f,y-f*s.distance*.85,6,red,4)
 }
 rect(28,330,286,43,'#132716')
 text('TORP  '+s.tubeStatus.toUpperCase(),171,352,27,s.reload?amber:green,'center')
 const list=s.duel?[['FOE SHIELD',s.enemyShield,amber],['FOE HULL',s.enemy,red],s.enemyDrive<100?['FOE DRIVE',s.enemyDrive,amber]:['OUR SHIELD',s.shield,green]]:[['SHIELDS',s.shield,green],['HULL',s.hp.hull,frost],['GUNS',s.hp.guns,amber]]
 list.forEach(([k,v,c],i)=>{
   text(k,344,166+75*i,25,muted);text(Math.ceil(v)+'%',741,166+75*i,30,frost,'right')
   bar(344,190+75*i,398,v,v<40?red:c)
 })
}
function habitat({text,line,rect,bar},s,p){
 text('CABIN O₂',25,100,25,muted);text(Math.floor(s.o2)+'%',20,171,83,s.o2<60?red:frost)
 bar(24,234,261,s.o2,teal);text('LIFE SUPPORT',22,297,24,muted);text(Math.ceil(s.hp.air)+'%',24,340,32,green)
 ;[['RESERVE',s.reserve?'READY':'EMPTY'],['FILTERS',s.filters+' LEFT'],['SCRUBBER',s.farm?Math.ceil(s.farm)+' s':'STANDBY'],['GALLEY',s.t-p.coffee<2.4?'BREWING':s.caffeine?'READY':'STANDBY'],['SHUTTERS',s.shade?'CLOSED':'OPEN']].forEach(([k,v],i)=>{
   text(k,325,101+i*56,24,muted);text(v,741,101+i*56,28,teal,'right')
   rect(326,125+i*56,414,2,'#263b2b')
 })
}
function elevator({text,rect},s,p){
 ;decks.forEach((label,i)=>{
   const active=p.deck===i||p.lift?.to===i,y=66+i%3*102,x=i<3?12:389
   rect(x,y,365,92,active?'#325439':'#172d1d')
   text('0'+(i+1),x+18,y+46,39,active?teal:green)
   text(label,x+86,y+46,30)
 })
}
export function displays(){
 const damage=section()
 const panels={
   flight:instrument('FLIGHT DIRECTOR','NAV  01',flight),
   engine:instrument('PROPULSION','ENG  02',engine),
   tactical:instrument('TACTICAL','TAC  03',tactical),
   habitat:instrument('ENVIRONMENT','HAB  04',habitat),
   lift:instrument('TRANSIT','DECK CONTROL',elevator)
 }
 panels.damage=damage
 const screens=Object.fromEntries(Object.entries(panels).map(([k,v])=>[k,v.material]))
 screens.damage=damage.material
 let last=-1,mode=''
 return {screens,panels,material:damage.material,pick(uv){
   const x=uv.x*1024-8,y=(1-uv.y)*512-65
   return x>714?Object.keys(systems)[Math.floor((y-5)/56)]:Object.keys(systems).find(k=>damage.canvas.getContext('2d').isPointInPath(new Path2D(profile[k]),x,y))
 },update(s,p){
   if(p.out||p.ground)return
   const key=[p.deck,p.walk,p.z>32,p.lift?.to,s.alert,s.repair].join()
   if(s.t-last<.1&&key===mode)return
   mode=key;last=s.t
   damage.update(s,p.docked?'Docked':p.airborne?'Atmosphere':p.landed?'Grounded':s.speedNow>0?'Underway':'Orbit')
   if(p.deck===0||p.deck>=3){panels.flight.update(s,p);panels.tactical.update(s,p)}
   if(p.deck!==1)panels.engine.update(s,p)
   if(p.deck===1)panels.habitat.update(s,p)
   if(p.z>32)panels.lift.update(s,p)
 }}
}
