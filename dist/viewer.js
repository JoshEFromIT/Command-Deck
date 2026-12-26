// The main viewer: live instrument graphics drawn over the real view of space, and a wire
// model of the ship built from the same surfaces as her hull. What it shows follows what the
// ship is doing: navigation, flight in air, combat, or a damage plan.
import {T,group} from './art.js'
import {tone,display,pad} from './holo.js'
import {ring,deck,belly,truss,crown,drum,pod,strut,mirrored,hardpoints} from './hullform.js'
import {systems} from './ship.js'
import {kilometres} from './helm.js'
import {altitude,speedLabel} from './aero.js'

const W=2304,H=496,{pale,ice,blue,dim,amber,red,faint,edge}=tone

export function pageFor(s,p){
 if(p.trip?.type==='jump'||p.nav?.charging)return 'jump'
 if(s.enemy>0||s.incoming)return 'combat'
 if(p.airborne||p.landed)return 'air'
 return Object.keys(systems).some(k=>s.hp[k]<75||s.hazards[k])?'damage':'nav'
}
// Rows of [label, value, fraction 0..1 or null, colour] for the panel on the left.
export function readings(s,p){
 const page=pageFor(s,p),a=p.air
 if(page==='combat')return ['TACTICAL',s.enemy>0?(s.locked?'TARGET LOCKED':'TRACKING CONTACT'):'INBOUND ORDNANCE',[
   ['Range',Math.round(s.distance)+' m',s.distance/190,ice],['Contact hull',Math.ceil(s.enemy)+'%',s.enemy/100,red],['Contact shield',Math.ceil(s.enemyShield||0)+'%',(s.enemyShield||0)/100,amber],['Own shield',Math.ceil(s.shield)+'%',s.shield/100,ice],['Torpedo tubes',s.tubeStatus,null,s.reload?amber:ice]]]
 if(page==='air')return ['ATMOSPHERIC FLIGHT',p.planet.toUpperCase(),[
   ['Altitude',p.landed?'Grounded':altitude(a.h),Math.min(1,a.h/900),ice],['Airspeed',speedLabel(a.v||0),Math.min(1,(a.v||0)/118),ice],['Hull temperature',Math.round(20+(a.heat||0)*1180)+' °C',Math.min(1,a.heat||0),a.heat>.6?red:amber],['Heat shield',Math.round((a.shield??1)*(a.shield>1?1:100))+'%',Math.min(1,a.shield>1?a.shield/100:a.shield??1),ice],['Landing gear',a.gearDown?'Down':'Up',null,ice]]]
 if(page==='jump')return ['HYPERDRIVE',p.trip?'IN TRANSIT':'FIELD SPOOLING',[
   ['Field strength',Math.round((p.trip?1:p.nav.spool)*100)+'%',p.trip?1:p.nav.spool,ice],['Origin',p.sector,null,ice],['Destination',p.sector==='Lyra'?'Vesper':'Lyra',null,amber],['Core temperature',Math.round(s.heat)+' °C',s.heat/115,s.heat>84?red:amber],['Drive integrity',Math.ceil(s.hp.drive)+'%',s.hp.drive/100,ice]]]
 return [page==='damage'?'DAMAGE CONTROL':'NAVIGATION',(p.docked?'HAVEN':p.planet).toUpperCase(),[
   ['Range',p.docked?'Alongside':kilometres(p.nav.range).toLocaleString('en-US')+' km',p.docked?0:p.nav.range,ice],['Closing',Math.round(Math.max(0,-(p.nav.rate||0))*3880)+' km/s',Math.min(1,-(p.nav.rate||0)*8),ice],['Thrust',Math.round(s.speedNow)+'%',s.speedNow/100,ice],['Core temperature',Math.round(s.heat)+' °C',s.heat/115,s.heat>84?red:amber],['Cabin oxygen',Math.floor(s.o2)+'%',s.o2/100,s.o2<60?red:ice]]]
}
function ruler({text,title,line,rect,dot},s){
 const mid=W/2,y=52,span=690
 line([[mid-span-60,y-16],[mid-span-20,y-16],[mid-span,y+4],[mid+span,y+4],[mid+span+20,y-16],[mid+span+60,y-16]],amber,3)
 rect(mid-span*.62,y-13,span*1.24,8,amber)
 for(let k=-46;k<=46;k++){
   const deg=Math.round(s.heading)+k,x=mid+(k-(s.heading-Math.round(s.heading)))*15
   line([[x,y+8],[x,y+(deg%5?14:22)]],'rgba(242,186,101,'+(.9-Math.abs(k)/60)+')',2)
   if(deg%15===0&&Math.abs(k)>4)text(pad((deg+360)%360),x,y+38,19,'rgba(255,222,180,'+(1-Math.abs(k)/60)+')','center')
 }
 dot(mid,y-9,15,amber);title(pad(s.heading)+'°',mid,y+42,30,'#ffe9cd','center')
}
function reticle({a,line,arc,dot},s,p){
 const x=W/2,y=292,bank=p.motion?.bank||0
 for(let i=0;i<=40;i++){const t=Math.PI*(1.12+.76*i/40);dot(x+Math.cos(t)*168,y+Math.sin(t)*168,i%5?2.4:4,i%5?'rgba(242,186,101,.6)':amber)}
 a.save();a.translate(x,y);a.rotate(-bank)
 const nod=(s.pitch||0)*2.4
 for(const side of [-1,1]){line([[side*250,nod],[side*120,nod],[side*108,nod+12]],'rgba(169,226,255,.75)',2.5);for(const k of [-1,1])line([[side*170,nod+k*46],[side*206,nod+k*46]],'rgba(169,226,255,.35)',2)}
 a.restore()
 arc(x,y,9,'rgba(238,248,255,.8)',2);for(const [u,v] of [[1,0],[-1,0],[0,1]])line([[x+u*16,y+v*16],[x+u*32,y+v*32]],'rgba(238,248,255,.8)',2)
 const thrust=s.speedNow/100
 arc(x,y,150,faint,7,Math.PI*.2,Math.PI*.8);arc(x,y,150,ice,7,Math.PI*(.8-.6*thrust),Math.PI*.8)
}
function left(d,s,p){
 const {text,title,rect,bar,frame}=d,x=34,y=96,w=566,[head,sub,rows]=readings(s,p)
 frame(x,y,w,376);title(head,x+30,y+34,27);text(sub,x+30,y+67,21,s.enemy>0||s.incoming?red:amber,'left',{weight:650})
 rect(x+30,y+88,w-60,2,edge)
 rows.forEach(([k,v,f,c],i)=>{
   const v0=y+120+i*53
   text(k,x+30,v0,22,dim);text(v,x+w-30,v0,26,pale,'right',{weight:650})
   if(f===null){rect(x+30,v0+19,w-60,2,faint);return}
   bar(x+30,v0+17,w-60,f,c,{h:7,n:42})
 })
}
function right(d,s,p){
 const {text,title,frame,dial}=d,w=640,x=W-34-w,y=96
 frame(x,y,w,376);title('MERIDIAN',x+30,y+34,27)
 const worst=Object.keys(systems).reduce((a,b)=>s.hp[a]<s.hp[b]?a:b),bad=s.hp[worst]<75
 text(s.alert?'RED ALERT':bad?systems[worst].toUpperCase()+' DAMAGED':'ALL DECKS NOMINAL',x+w-30,y+34,20,s.alert||bad?red:amber,'right',{weight:650})
 // Gauges for the five systems stand to the left; the wire model floats over the rest.
 Object.keys(systems).forEach((k,i)=>{
   const v=s.hp[k]/100,cy=y+92+i*58,c=v<.4?red:v<.75?amber:ice
   dial(x+54,cy,19,v,c)
   text(systems[k],x+88,cy-9,19,dim);text(Math.ceil(s.hp[k])+'%'+(s.repair===k?'  repairing':''),x+88,cy+13,20,s.repair===k?amber:pale,'left',{weight:650})
 })
}
function strip(d,s){
 const {line}=d,x0=650,x1=W-720,w=x1-x0,y=468
 line([[x0,y],[x0+40,y],[x0+58,y-14],[x1-58,y-14],[x1-40,y],[x1,y]],edge,2)
 // Two minutes of thrust, heat and shield as fine traces.
 ;[[0,ice],[1,amber],[2,blue]].forEach(([k,c])=>{const rows=s.history;if(rows.length<2)return;line(rows.map((r,i)=>[x0+80+(w-160)*i/Math.max(1,rows.length-1),y-20-r[k]*.34]),c,2)})
}
export function viewer(){
 const screen=display(W,H,{glass:true}),{material}=screen;material.color.setScalar(1.3)
 const render=(d,s,p)=>{ruler(d,s);reticle(d,s,p);left(d,s,p);right(d,s,p);strip(d,s)}
 let last=-1
 return {material,aspect:W/H,update(s,p){
   if(Math.abs(s.t-last)<.1)return
   last=s.t;screen.draw(render,s,p)
 }}
}
// Wire model: contour lines of each hull surface, sampled once. Zones light up when hurt.
export function wireShip(parent){
 const g=group(parent),pts=[]
 const run=(s,fixed,at,n,along)=>{for(let i=0;i<n;i++){const q=[i/n,(i+1)/n];for(const t of q)pts.push(...(along==='u'?s.point(t,at):s.point(at,t)))}}
 for(const v of [0,.07,.2,.34,.47,.62,.8,.95])run(ring,0,v,96,'u');for(let i=0;i<24;i++){run(ring,0,i/24,14,'v');if(i%2)for(const s of [deck,belly])run(s,0,i/24,8,'v')}
 for(const v of [.12,.5])run(deck,0,v,72,'u');for(const v of [.5,.84])run(belly,0,v,72,'u')
 for(const s of [truss,crown,drum]){for(let i=0;i<8;i++)run(s,0,i/8,26,'u');for(let i=1;i<8;i++)run(s,0,i/8,22,'v')}
 for(const s of [pod,mirrored(pod)]){for(let i=0;i<8;i++)run(s,0,i/8,22,'u');for(let i=1;i<8;i++)run(s,0,i/8,20,'v')}
 for(const s of [strut,mirrored(strut)]){for(const v of [0,.25,.5,.75])run(s,0,v,14,'u');for(let i=1;i<5;i++)run(s,0,i/5,16,'v')}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const glow=color=>new T.LineBasicMaterial({color,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const lines=new T.LineSegments(geo,glow(0x4fb4ff));g.add(lines)
 const burst=new T.IcosahedronGeometry(1.5,1),zones={}
 for(const [k,at] of Object.entries(hardpoints.plates||{})){
   const spots=(Array.isArray(at)?at:[at]).map(o=>{const m=new T.LineSegments(new T.WireframeGeometry(burst),glow(0xff4a36));m.position.set(...o.p);g.add(m);return m})
   zones[k]=spots
 }
 return {g,lines,update(s,dt){
   g.rotation.y=.62+Math.sin(s.t*.16)*.5;g.rotation.x=.5
   lines.material.color.set(s.alert?0xff8a6a:0x4fb4ff);lines.material.opacity=.42+.06*Math.sin(s.t*9)
   for(const [k,list] of Object.entries(zones)){const hurt=1-s.hp[k]/100;list.forEach((m,i)=>{m.visible=hurt>.04;m.scale.setScalar(.35+hurt*.9);m.rotation.y=s.t*.7+i;m.material.opacity=(.35+.3*Math.sin(s.t*6))*Math.min(1,.4+hurt)})}
 }}
}
