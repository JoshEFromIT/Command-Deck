// The main viewer: live instrument graphics drawn over the real view of space, and a wire
// model of the ship built from the same surfaces as her hull. In quiet flight it is a clear
// window. A panel fades in at either end only while the situation calls for it: hud.js decides
// which, and each is drawn here by one function.
import {T,group,handheld} from './art.js'
import {tone,display,pad} from './holo.js'
import {ring,deck,belly,truss,crown,drum,pod,strut,mirrored,hardpoints} from './hullform.js'
import {systems,stores} from './ship.js'
import {kilometres} from './helm.js'
import {overlays} from './hud.js'
import {drawPlan,losses} from './hullplan.js'
import {aims} from './battle.js'

const ground={fill:'rgba(5,17,31,.64)'}
const W=2304,H=496,{pale,ice,blue,dim,amber,red,faint,edge}=tone,top=96,tall=376
// Rows of [label, value, fraction 0..1 or null, colour].
const readings={
 // The enemy is marked on the enemy. This panel is about her own weapons.
 combat:s=>['Weapons',s.battle?'Aim · '+aims[s.battle.aim]:s.locked?'Target locked':'No lock',[
   ['Torpedo tubes',s.tubeStatus,s.reload?1-s.reload/5.4:s.tubes?1:0,s.reload||!s.tubes?amber:ice],['Missiles',s.missiles,s.missiles/stores.missiles,s.missiles<6?red:ice],
   ['Gun batteries',Math.ceil(s.hp.guns)+'%',s.hp.guns/100,s.hp.guns<50?red:ice],['Core temperature',Math.round(s.heat)+' °C',s.heat/115,s.heat>84?red:amber],
   s.battle?['Decoys',s.battle.decoys,s.battle.decoys/3,ice]:['Shields',Math.ceil(s.shield)+'%',s.shield/100,ice]]],
 jump:(s,p)=>['Hyperdrive',p.trip?'In transit':'Field forming',[
   ['Field strength',Math.round((p.trip?1:p.nav.spool)*100)+'%',p.trip?1:p.nav.spool,ice],['From',p.trip?.from||p.sector,null,ice],['To',p.dest,null,amber],['Core temperature',Math.round(s.heat)+' °C',s.heat/115,s.heat>84?red:amber],['Engines',Math.ceil(s.hp.drive)+'%',s.hp.drive/100,ice]]],
 nav:(s,p)=>['Navigation',p.docked?s.port:p.planet,[
   ['Range',p.docked?'Alongside':kilometres(p.nav.range).toLocaleString('en-US')+' km',p.docked?0:p.nav.range,ice],['Closing',Math.round(Math.max(0,-(p.nav.rate||0))*3880)+' km/s',Math.min(1,-(p.nav.rate||0)*8),ice],['Thrust',Math.round(s.speedNow)+'%',s.speedNow/100,ice],['Core temperature',Math.round(s.heat)+' °C',s.heat/115,s.heat>84?red:amber],['Cabin oxygen',Math.floor(s.o2)+'%',s.o2/100,s.o2<60?red:ice]]]
}
function table({text,title,rect,bar,frame},page,s,p){
 const x=34,w=566,[head,sub,rows]=readings[page](s,p)
 frame(x,top,w,tall,ground);title(head,x+30,top+36,26);text(sub,x+w-30,top+36,24,amber,'right',{weight:650});rect(x+30,top+66,w-60,2,edge)
 rows.forEach(([k,v,f,c],i)=>{
   const y=top+100+i*56;text(k,x+30,y,23,dim);text(v,x+w-30,y,27,pale,'right',{weight:650})
   if(f===null)rect(x+30,y+20,w-60,2,faint);else bar(x+30,y+18,w-60,f,c,{h:7,n:42})
 })
}
// The pilot's panel, the same one that follows the flight outside.
function pilot(d,s,p,panel){
 if(!panel)return
 d.frame(34,top,494,tall,ground);d.a.drawImage(panel,44,top+8,474,387*.92)
}
// Her own state: systems to the left, the wire model over the rest.
function ship({text,title,frame,dial},s){
 const w=640,x=W-34-w,worst=Object.keys(systems).reduce((a,b)=>s.hp[a]<s.hp[b]?a:b),bad=s.hp[worst]<75
 frame(x,top,w,tall,ground);title('Meridian',x+30,top+36,26);text(bad?systems[worst]+' damaged':'All systems sound',x+w-30,top+36,24,bad?red:amber,'right',{weight:650})
 Object.keys(systems).forEach((k,i)=>{
   const v=s.hp[k]/100,cy=top+94+i*58,c=v<.4?red:v<.75?amber:ice
   dial(x+54,cy,19,v,c);text(systems[k],x+88,cy-10,21,dim);text(Math.ceil(s.hp[k])+'%'+(s.repair===k?' · Repairing':''),x+88,cy+13,22,s.repair===k?amber:pale,'left',{weight:650})
 })
}
// The hull from above with its four shield arcs, for a battle.
function plan(d,s){
 const w=560,x=W-34-w,[whole,,crew]=losses(s)
 d.frame(x,top,w,tall,ground);drawPlan(d,s,{x:x+w/2,y:top+168,scale:11})
 d.text('Structure',x+30,top+tall-46,20,dim);d.text(whole,x+30,top+tall-22,25,pale,'left',{weight:650});d.text('Crew',x+w-30,top+tall-46,20,dim,'right');d.text(crew,x+w-30,top+tall-22,25,s.frame.missing?red:pale,'right',{weight:650})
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
// Where the bow points. In the air it grows wings that stay level while she banks.
function reticle({a,line,arc,dot},s,p,full){
 const x=W/2,y=292,ink='rgba(238,248,255,.62)'
 arc(x,y,9,ink,2);for(const [u,v] of [[1,0],[-1,0],[0,1]])line([[x+u*16,y+v*16],[x+u*30,y+v*30]],ink,2)
 if(p.airborne||full){
   const nod=(s.pitch||0)*2.4
   a.save();a.translate(x,y);a.rotate(-(p.motion?.bank||0))
   for(const side of [-1,1]){line([[side*250,nod],[side*120,nod],[side*108,nod+12]],'rgba(169,226,255,.7)',2.5);for(const k of [-1,1])line([[side*170,nod+k*46],[side*206,nod+k*46]],'rgba(169,226,255,.32)',2)}
   a.restore()
 }
 if(!full)return
 const thrust=s.speedNow/100
 for(let i=0;i<=40;i++){const t=Math.PI*(1.12+.76*i/40);dot(x+Math.cos(t)*168,y+Math.sin(t)*168,i%5?2.4:4,i%5?'rgba(242,186,101,.6)':amber)}
 arc(x,y,150,faint,7,Math.PI*.2,Math.PI*.8);arc(x,y,150,ice,7,Math.PI*(.8-.6*thrust),Math.PI*.8)
}
// Two minutes of thrust, heat and shield as fine traces.
function strip({line},s){
 const x0=650,x1=W-720,w=x1-x0,y=468,rows=s.history
 line([[x0,y],[x0+40,y],[x0+58,y-14],[x1-58,y-14],[x1-40,y],[x1,y]],edge,2);if(rows.length<2)return
 for(const [k,c] of [[0,ice],[1,amber],[2,blue]])line(rows.map((r,i)=>[x0+80+(w-160)*i/Math.max(1,rows.length-1),y-20-r[k]*.34]),c,2)
}
export function viewer(){
 const screen=display(W,H,{glass:true}),{material}=screen;material.color.setScalar(1.3)
 // What stands at each end, and how far it has faded in. The old panel leaves before the new one comes.
 const ends=[{page:'',mix:0},{page:'',mix:0}]
 const render=(d,s,p)=>{
   const full=p.display==='full'
   if(full){ruler(d,s);strip(d,s)}
   reticle(d,s,p,full)
   const paint={air:()=>pilot(d,s,p,p.panel),ship:()=>ship(d,s),plan:()=>plan(d,s)}
   for(const {page,mix} of ends)if(page&&mix>.02){d.a.globalAlpha=mix;d.a.save();(paint[page]||(()=>table(d,page,s,p)))();d.a.restore();d.a.globalAlpha=1}
 }
 let last=-1
 return {material,aspect:W/H,get ship(){return ends[1].page==='ship'?ends[1].mix:0},update(s,p){
   const dt=s.t-last;if(dt>=0&&dt<(handheld?.1:.066))return
   last=s.t
   overlays(s,p).forEach((page,i)=>{const e=ends[i];if(e.page!==page&&e.mix<.02)e.page=page;const goal=e.page===page&&page?1:0;e.mix+=Math.max(-1,Math.min(1,goal-e.mix))*Math.min(1,Math.max(0,dt)*6)})
   screen.draw(render,s,p)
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
 return {g,lines,update(s,dt,mix=1){
   g.rotation.y=.62+Math.sin(s.t*.16)*.5;g.rotation.x=.5
   lines.material.color.set(s.alert?0xff8a6a:0x4fb4ff);lines.material.opacity=(.42+.06*Math.sin(s.t*9))*mix
   for(const [k,list] of Object.entries(zones)){const hurt=1-s.hp[k]/100;list.forEach((m,i)=>{m.visible=hurt>.04;m.scale.setScalar(.35+hurt*.9);m.rotation.y=s.t*.7+i;m.material.opacity=(.35+.3*Math.sin(s.t*6))*Math.min(1,.4+hurt)*mix})}
 }}
}
