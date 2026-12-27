// The ship's instruments. Each is a pure drawing of live state on a 768 x 384 canvas.
import {tone,display,pad} from './holo.js'
import {systems,decks,levels,number} from './ship.js'
import {ashore,ASHORE} from './floors.js'
import {altitude,speedLabel} from './aero.js'
import {kilometres} from './helm.js'
import {current} from './landing.js'
const {pale,ice,blue,dim,amber,red,faint,edge}=tone,PI=Math.PI,deg=180/PI
const grade=(v,warn=75,bad=40)=>v<bad?red:v<warn?amber:ice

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
 if(s.hp[k]<40)return red
 if(s.repair===k)return '#ffdf87'
 return s.hp[k]<99.95?amber:'#7cceff'
}
// Three traces side by side: output, core temperature and shield.
export function trace({text,rect,spark},s){
 [['Output',s.speedNow,'%',ice,100],['Core',s.heat,' °C',s.heat>85?red:amber,115],['Shield',s.shield,'%',blue,100]].forEach(([name,v,unit,color,top],i)=>{
   const x=6+i*254
   text(name,x,20,24,dim);text(Math.round(v)+unit,x+242,20,27,pale,'right',{weight:650})
   for(let k=0;k<5;k++)rect(x,41+k*27,242,1,faint)
   spark(s.history,row=>row[i]/top,x,41,242,108,color)
 })
}
export function section(){
 const screen=display(1024,512)
 const paths=Object.fromEntries(Object.entries(profile).map(([k,p])=>[k,new Path2D(p)])),lines=detail.map(p=>new Path2D(p))
 let last=-1
 const render=(k,s,flight)=>{
   const {a,text,title,line,rect,bar,frame,dot}=k
   frame(6,6,1012,500,{cut:30});title('Ship systems',42,42,24);text(s.alert?'Red alert':flight,984,42,25,s.alert?red:ice,'right',{weight:650})
   a.save();a.translate(8,65)
   for(let x=0;x<=700;x+=50)rect(x,30,1,232,faint)
   for(const [key,path] of Object.entries(paths)){
     a.fillStyle=a.strokeStyle=tint(s,key);a.lineWidth=2.5
     a.globalAlpha=s.repair===key?.45+.25*Math.sin(s.t*7):s.hp[key]<100?.6:.16
     a.fill(path);a.globalAlpha=1;a.stroke(path)
   }
   a.strokeStyle=edge;a.lineWidth=1.5;lines.forEach(l=>a.stroke(l))
   const scan=25+s.t*45%640;rect(scan,30,2,236,'rgba(238,248,255,.7)');rect(scan-34,30,34,236,'rgba(110,182,245,.09)')
   for(const [key,[x,y]] of Object.entries(markers))if(s.hp[key]<75){dot(x,y,7,red);line([[x,y],[x+26,y-40],[x+92,y-40]],red,2)}
   a.restore()
   Object.keys(systems).forEach((key,j)=>{
     const y=101+56*j,c=tint(s,key)
     text(systems[key],731,y,24,pale);text(Math.ceil(s.hp[key])+'%',995,y,25,c,'right',{weight:650});bar(731,y+15,264,s.hp[key]/100,c,{h:7})
   })
   a.save();a.translate(22,349);a.scale(1.28,1);trace(k,s);a.restore()
   if(s.repair)text('Repairing '+systems[s.repair].toLowerCase(),33,330,23,amber)
   else if(s.critical)text(s.breach?'Hull breach':Object.values(s.hazards)[0]||'Low oxygen',33,330,23,red)
 }
 return {material:screen.material,canvas:screen.canvas,update(s,flight){
   if(s.t-last<.17&&s.t>=last)return
   last=s.t;screen.draw(render,s,flight)
 }}
}
// Wraps a drawing in the frame and header that all instruments share.
function instrument(name,status,render){
 const screen=display(768,384)
 const face=(k,s,p)=>{
   const [word,color]=status(s,p)
   k.frame(3,3,762,378,{cut:24});k.dot(38,34,5+Math.sin(s.t*4)*1.4,color);k.title(name,56,35,22)
   k.text(word,740,35,24,color,'right',{weight:650});k.rect(26,60,716,1.5,edge)
   render(k,s,p)
 }
 return {canvas:screen.canvas,material:screen.material,update:(s,p)=>screen.draw(face,s,p)}
}
// Vertical tape with a moving scale: value, units per notch, notch spacing in pixels.
function ladder({a,text,line,rect},x,side,label,value,shown,notch){
 const y=212,half=92
 text(label,x,84,22,dim,'center')
 a.save();a.beginPath();a.rect(x-70,y-half,140,half*2);a.clip()
 const base=Math.floor(value/notch)
 for(let i=base-6;i<=base+6;i++){const yy=y+(value/notch-i)*17,long=i%5===0;line([[x+side*62,yy],[x+side*(long?40:50),yy]],long?ice:edge,2)}
 a.restore()
 rect(x-66,y-24,132,48,'rgba(8,34,62,.82)');line([[x-66,y-24],[x+66,y-24]],ice,3);line([[x-66,y+24],[x+66,y+24]],edge,2)
 text(shown,x,y+1,shown.length>7?22:shown.length>5?27:33,pale,'center',{weight:650})
}
// In the air the hologram shows the pilot's panel, with the way to the landing place beside it.
const pilot={panel:null}
function aloft(k,s,p){
 const {a,text,line,arc,rect}=k,f=p.air,g=pilot.guide(),x=612,y=186,r=76
 a.drawImage(pilot.panel,0,46,480,346,14,64,430,310);rect(470,76,1.5,284,edge)
 text('Course',496,84,20,dim);text(pad((-f.yaw*deg%360+360)%360)+'°',742,84,27,amber,'right',{weight:700})
 // Compass rose, bow up, with the bearing to the pad.
 arc(x,y+14,r,edge,2);for(let i=0;i<36;i++){const t=i*PI/18+f.yaw-PI/2,l=i%9?i%3?6:10:0;if(l)line([[x+Math.cos(t)*r,y+14+Math.sin(t)*r],[x+Math.cos(t)*(r-l),y+14+Math.sin(t)*(r-l)]],i%3?edge:ice,2);else text('NESW'[i/9],x+Math.cos(t)*(r-15),y+14+Math.sin(t)*(r-15),19,i?dim:pale,'center',{weight:700})}
 const t=-g.off-PI/2;a.fillStyle=amber;a.beginPath();for(const [q,d] of [[0,r-26],[2.6,14],[PI,6],[-2.6,14]])a.lineTo(x+Math.cos(t+q)*d,y+14+Math.sin(t+q)*d);a.fill()
 text(g.name,496,310,22,ice);text(g.r*6>9500?(g.r*.006).toFixed(1)+' km':Math.round(g.r*6)+' m',742,310,25,pale,'right',{weight:650})
 text(p.landing?'Landing':p.auto?'Autopilot':'Helm',496,346,22,dim);text(p.landing?current(p.landing).name:p.auto?p.auto.label:f.hover?'Lift jets':'By hand',742,346,23,p.auto?'#8ff0c4':pale,'right',{weight:600})
}
function flight(k,s,p){
 if(p.airborne&&!p.trip&&pilot.panel)return aloft(k,s,p)
 const {a,text,line,rect,arc,dot}=k,cx=384,cy=212,r=106,air=p.airborne,hdg=(s.bearing*deg%360+360)%360,bank=air?p.air.bank:p.motion?.bank||0
 // Heading tape.
 a.save();a.beginPath();a.rect(204,62,360,46);a.clip()
 for(let i=-22;i<=22;i++){const d=Math.round(hdg)+i,x=cx+(d-hdg)*9;line([[x,66],[x,d%5?74:81]],d%10?edge:ice,2);if(d%15===0&&Math.abs(d-hdg)>5)text(pad((d+360)%360),x,95,18,dim,'center')}
 a.restore();text(pad(hdg)+'°',cx,95,27,amber,'center',{weight:700})
 // Attitude: the horizon turns against the bank and slides with the nose.
 const nod=(s.pitch||0)*2.6
 a.save();a.beginPath();a.arc(cx,cy+16,r,0,2*PI);a.clip();a.translate(cx,cy+16);a.rotate(-bank)
 rect(-160,nod,320,320,'rgba(74,160,255,.17)');line([[-160,nod],[160,nod]],ice,3)
 for(let d=-60;d<=60;d+=10)if(d){const y=nod-d*2.6,w=d%20?26:44;line([[-w,y],[w,y]],edge,2);if(d%20===0)text(String(Math.abs(d)),w+18,y,16,dim,'center')}
 a.restore()
 arc(cx,cy+16,r,edge,2);for(let i=-3;i<=3;i++){const t=-PI/2+i*PI/12;line([[cx+Math.cos(t)*r,cy+16+Math.sin(t)*r],[cx+Math.cos(t)*(r-10),cy+16+Math.sin(t)*(r-10)]],ice,2)}
 line([[cx-58,cy+16],[cx-22,cy+16],[cx-11,cy+27],[cx,cy+16],[cx+11,cy+27],[cx+22,cy+16],[cx+58,cy+16]],amber,4)
 if(air){ladder(k,112,1,'Airspeed',p.air.v,speedLabel(p.air.v),2);ladder(k,656,-1,'Altitude',p.air.h,altitude(p.air.h),8)}
 else{ladder(k,112,1,'Thrust',s.speedNow,Math.round(s.speedNow)+'%',2);ladder(k,656,-1,p.landed?'Altitude':'Range',p.landed?0:p.nav?.range*100||0,p.landed?'0 m':p.docked?'Docked':kilometres(p.nav?.range??1).toLocaleString('en-US'),2)}
 const m=p.missions,y=352
 if(m?.active&&!s.running){
   const nav=m.order(p,s),on=m.tracking(p,s)
   text(m.leg.at,28,y,24,ice);text(on?m.course+' · '+Math.ceil(m.distance)+' m':nav.label,740,y,24,amber,'right')
   if(on){const e=m.bearing-s.bearing;dot(cx+172*Math.sin(e),66,7,amber)}
   return
 }
 text(p.docked?'Alongside '+(s.port||'Haven'):p.landed?'On the pad · '+p.planet:'Course for '+p.planet,28,y,24,ice)
 text(air?(p.air.gearDown?'Gear down':'Gear up')+' · '+(p.air.vh>=0?'▲ ':'▼ ')+Math.abs(Math.round(p.air.vh*6))+' m/s':'Pitch '+(s.pitch||0)+'°',740,y,24,pale,'right')
}
function engine({text,line,rect,bar,arc,dot,spark},s){
 const x=146,y=214,from=PI*.75,sweep=PI*1.5,hot=s.heat>=85?red:s.heat>69?amber:ice
 for(let i=0;i<=60;i++){const t=from+sweep*i/60,on=i/60<=s.speedNow/100;line([[x+Math.cos(t)*(i%6?104:98),y+Math.sin(t)*(i%6?104:98)],[x+Math.cos(t)*114,y+Math.sin(t)*114]],on?ice:faint,3)}
 arc(x,y,86,faint,9,from,from+sweep);if(s.speedNow>.5)arc(x,y,86,ice,9,from,from+sweep*Math.min(1,s.speedNow/100))
 // Commanded thrust sits on the scale until the engines catch up.
 const set=from+sweep*s.speed/100;line([[x+Math.cos(set)*76,y+Math.sin(set)*76],[x+Math.cos(set)*122,y+Math.sin(set)*122]],amber,5)
 // Plasma running round the injector ring at the rate the drive is turning.
 for(let i=0;i<9;i++){const t=i*PI*2/9+s.t*(.25+s.speedNow*.03);dot(x+Math.cos(t)*66,y+Math.sin(t)*66,2.6,i%3?edge:pale)}
 text(Math.round(s.speedNow)+'%',x,y-4,56,pale,'center',{weight:650});text('Thrust',x,y+34,22,dim,'center');text('Set '+Math.round(s.speed)+'%',x,352,23,amber,'center')
 text('Core',300,88,24,dim);text(Math.round(s.heat)+' °C',740,88,36,hot,'right',{weight:650})
 for(let i=0;i<4;i++)rect(300,112+i*26,440,1,faint)
 line([[300,112+78*(1-85/115)],[740,112+78*(1-85/115)]],'rgba(255,106,85,.6)',1.5);spark(s.history,r=>r[1]/115,300,112,440,78,hot)
 text('Drive integrity',300,222,24,dim);text(Math.floor(s.hp.drive)+'%',740,222,28,pale,'right',{weight:650});bar(300,241,440,s.hp.drive/100,grade(s.hp.drive))
 text('Coolant',300,284,24,dim);text(s.cooling?'Boosted':'Normal',740,284,25,s.cooling?amber:pale,'right')
 const run=s.t*(s.cooling?150:54)%28;for(let i=-1;i<16;i++){const q=300+i*28+run;if(q>=300&&q<722)rect(q,306,15,5,s.cooling?amber:ice)}
 text(s.derate?'Output limited':s.flushes+' purges',300,352,24,s.derate?red:pale);text(s.parts+' spares',740,352,24,pale,'right')
}
function tactical({a,text,line,arc,bar,dot,dial},s){
 const x=146,y=200,hostile=s.enemy>0
 for(const r of [44,82,116])arc(x,y,r,r===116?edge:faint,2)
 for(let i=0;i<36;i++){const t=i*PI/18;line([[x+Math.sin(t)*116,y-Math.cos(t)*116],[x+Math.sin(t)*(i%3?121:127),y-Math.cos(t)*(i%3?121:127)]],i%3?edge:ice,2)}
 const t=s.t*1.2;for(let i=0;i<26;i++)line([[x,y],[x+Math.sin(t-i*.026)*115,y-Math.cos(t-i*.026)*115]],'rgba(120,200,255,'+(.3-i*.0115)+')',4)
 // Own ship in plan, inside the shield, which thins and reddens as it drains.
 a.save();a.translate(x,y);a.scale(.95,.95)
 a.strokeStyle=grade(s.hp.hull);a.lineWidth=2.5;a.beginPath();a.ellipse(0,-7,19,16,0,0,2*PI);a.moveTo(9,-7);a.ellipse(0,-7,9,7,0,0,2*PI)
 for(const k of [-1,1]){a.moveTo(k*4,9);a.lineTo(k*15,18);a.moveTo(k*15,10);a.lineTo(k*15,31)}
 a.stroke();a.restore()
 const up=s.shield/100;if(up>.01)for(let i=0;i<4;i++)arc(x,y,37,up<.35?red:s.boost?amber:blue,1.5+4*up,i*PI/2+.09,i*PI/2+PI/2-.09)
 const shot=(f,color)=>dot(x+s.offset*100*f,y-f*Math.min(110,(hostile?s.distance:90)*.8),6,color)
 if(hostile||s.incoming){
   const ex=x+(hostile?s.offset*100:-11),ey=y-Math.min(110,(hostile?s.distance:110)*.8)
   line([[ex-10,ey+8],[ex,ey-11],[ex+10,ey+8],[ex-10,ey+8]],red,4);if(s.locked){arc(ex,ey,21,amber,3,s.t,s.t+1.1);arc(ex,ey,21,amber,3,s.t+PI,s.t+PI+1.1)}
 }
 if(s.torpedo)shot(s.torpedo.age/s.torpedo.duration,amber)
 if(s.incoming&&s.fired&&s.enemyGun!=='Lance')shot(s.eta/s.flightTime,red)
 for(let i=0;i<4;i++){const q=x-54+i*36;arc(q,352,11,i<s.tubes?ice:faint,3);if(i<s.tubes)dot(q,352,5,s.reload?amber:ice)}
 const range=hostile?Math.round(s.distance)+' m':s.incoming?s.eta.toFixed(1)+' s to impact':'Clear to 150 m'
 text(hostile?(s.battle?s.battle.current?.name||'Contact':s.duel?'Kestrel':'Raider '+s.wave+' of 3'):s.incoming?'Incoming fire':'No contacts',300,90,28,hostile||s.incoming?red:pale,'left',{weight:650});text(range,740,90,25,dim,'right')
 const rows=s.duel||s.battle?[['Their shield',s.enemyShield,amber],['Their hull',s.enemy,red],s.enemyDrive<100?['Their drive',s.enemyDrive,amber]:['Our shield',s.shield,blue]]:[['Shield',s.shield,s.boost?amber:blue],['Hull',s.hp.hull,grade(s.hp.hull)],['Weapons',s.hp.guns,grade(s.hp.guns)]]
 rows.forEach(([name,v,c],i)=>{const q=146+i*62;text(name,300,q,24,dim);text(Math.ceil(v)+'%',740,q,29,pale,'right',{weight:650});bar(300,q+20,440,v/100,c)})
 text(s.reload?'Tubes reload in '+s.tubeStatus:'Tubes ready',300,352,24,s.reload?amber:pale);text(s.missiles+' missiles',740,352,24,pale,'right')
}
function habitat({text,rect,bar,dial},s,p){
 dial(128,190,88,s.o2/100,s.o2<60?red:ice,12);text(Math.floor(s.o2)+'%',128,186,54,s.o2<60?red:pale,'center',{weight:650});text('Oxygen',128,226,22,dim,'center')
 text('Life support '+Math.ceil(s.hp.air)+'%',128,330,24,grade(s.hp.air),'center')
 ;[['Pressure',Math.round(1.013*s.pressure)+' kPa',s.pressure<80?red:pale],['Reserve air',s.reserve?s.reserve+' tanks':'Empty',s.reserve?pale:red],['Scrubbers',s.farm?Math.ceil(s.farm)+' s left':s.filters+' filters',pale],['Galley',s.t-p.coffee<2.4?'Brewing':s.caffeine?'Ready':'Standby',pale],['Shutters',s.shade?'Closed':'Open',pale]].forEach(([name,v,c],i)=>{
   const y=94+i*60;text(name,276,y,25,dim);text(v,740,y,28,c,'right',{weight:600});rect(276,y+28,464,1.5,faint)
 })
}
// What the panel offers: decks aboard, or the stops of the transit in the city and the way back.
const aboardStops=decks.map((name,i)=>({to:i,code:number(i),name})),cityStops=[...levels.slice(ASHORE).map((name,i)=>({to:ASHORE+i,code:'CDEFGH'[i],name})),{to:0,code:'07',name:'Meridian'}]
const stopsAt=p=>ashore(p.deck)?cityStops:aboardStops
const grid=n=>{const rows=Math.ceil(n/2);return {rows,step:300/rows}}
// The deck a touch on the lift panel lands on, or -1.
export function floorAt(uv,p){
 const list=stopsAt(p),{rows,step}=grid(list.length),x=uv.x*768,y=(1-uv.y)*384-72,row=Math.floor(y/step),i=row+(x>384?rows:0)
 return y>=0&&row<rows&&y%step<step-6&&i<list.length?list[i].to:-1
}
function elevator({text,title,rect,frame,dot},s,p){
 const list=stopsAt(p),{rows,step:h}=grid(list.length)
 list.forEach(({to,code,name},i)=>{
   const on=p.lift?p.lift.to===to:p.deck===to,x=i<rows?22:391,y=72+i%rows*h
   frame(x,y,355,h-6,{cut:10,fill:on?'rgba(74,160,255,.34)':'rgba(8,34,62,.4)'})
   title(code,x+18,y+h/2-3,20,on?pale:ice);text(name,x+78,y+h/2-3,24,on?pale:dim)
   if(p.lift?.to===to)dot(x+330,y+h/2-3,5+2*Math.sin(s.t*9),amber)
 })
}
export function displays(){
 const alert=(s,word,color=ice)=>s.alert?['Red alert',red]:[word,color]
 const panels={
   flight:instrument('Flight',(s,p)=>alert(s,p.trip?'In transit':p.landed?'On the ground':p.airborne?'Atmosphere':s.speedNow>.5?'Under way':'Holding orbit'),flight),
   engine:instrument('Drive',s=>s.derate?['Limited',red]:s.heat>=85?['Overheating',red]:[s.speedNow>.5?'Online':'Standby',ice],engine),
   tactical:instrument('Tactical',s=>s.enemy>0?[s.locked?'Target locked':'Tracking',s.locked?amber:red]:s.incoming?['Brace',red]:[s.boost?'Shield boost':'Clear',s.boost?amber:ice],tactical),
   habitat:instrument('Environment',s=>s.critical?['Check air',red]:['Normal',ice],habitat),
   lift:instrument('Lift',(s,p)=>[p.lift?'Moving':ashore(p.deck)?'Choose a stop':'Choose a deck',p.lift?amber:ice],elevator)
 }
 const damage=panels.damage=section()
 const screens=Object.fromEntries(Object.entries(panels).map(([k,v])=>[k,v.material]))
 let last=-1,mode='',failing=false;const fresh=new Set()
 function refresh(k,s,p){
   fresh.add(k)
   k==='damage'?damage.update(s,p.docked?'Docked':p.airborne?'Atmosphere':p.landed?'Grounded':s.speedNow>0?'Under way':'Orbit'):panels[k].update(s,p)
 }
 return {screens,panels,pilot,material:damage.material,pick(uv){
   const x=uv.x*1024-8,y=(1-uv.y)*512-65
   return x>714?Object.keys(systems)[Math.floor((y-5)/56)]:Object.keys(systems).find(k=>damage.canvas.getContext('2d').isPointInPath(new Path2D(profile[k]),x,y))
 },update(s,p){
   if(p.out||p.ground)return
   // Without power each screen fails in its own way: most go out, some come and go.
   const dark=p.dark||0;if(dark||failing){failing=dark>0;Object.values(screens).forEach((m,i)=>{const n=Math.sin(Math.floor(s.t*4+i*.4)*12.9898+i*78.2)*43758.5453,on=n-Math.floor(n)>.3+dark*.45;m.color?.setScalar(1-dark*(on?.25:.96))})}
   const key=[p.deck,p.walk,p.z>32,p.lift?.to,s.alert,s.repair].join()
   if(s.t-last<.1&&key===mode)return
   mode=key;last=s.t;fresh.clear()
   refresh('damage',s,p)
   if(p.deck===0||p.deck>=3){refresh('flight',s,p);refresh('tactical',s,p)}
   if(p.deck!==1)refresh('engine',s,p)
   if(p.deck===1)refresh('habitat',s,p)
   if(p.z>32)refresh('lift',s,p)
 },
 // One instrument for the display below the fold, up to date wherever the captain is.
 page(k,s,p){if(!fresh.has(k)||p.out||p.ground)refresh(k,s,p);return panels[k].canvas}}
}
