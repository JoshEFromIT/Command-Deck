// Displays for the larger decks. Each is a pure drawing of live state, like those in displays.js,
// and only the boards on the deck you are standing on are redrawn.
import {tone,display,pad} from './holo.js'
import {drawPlan} from './hullplan.js'
import {decks,number} from './ship.js'
import {sections} from './structure.js'
import {stars,charted,linked,plot} from './stars.js'
import {hoops,discs,hoop,core,gate,R,frameOf,add,berth} from './concord.js'
import {districts} from './districts.js'
import {ASHORE} from './floors.js'
const {pale,ice,blue,dim,amber,red,faint,edge}=tone,PI=Math.PI,tau=PI*2,{sin,cos,min,max,floor,round}=Math
const grade=(v,warn=70,bad=35)=>v<bad?red:v<warn?amber:ice
export const clock=h=>pad(floor(h),2)+':'+pad(floor(h%1*60),2)
const board=(w,h,name,note,render)=>{
 const d=display(w,h)
 const face=(k,s,p)=>{
   k.frame(4,4,w-8,h-8,{cut:28});k.title(name,40,44,25);const [word,color]=note(s,p);k.text(word,w-36,44,27,color,'right',{weight:650});k.rect(26,72,w-52,1.5,edge)
   render(k,s,p,w,h)
 }
 return {material:d.material,canvas:d.canvas,update:(s,p)=>d.draw(face,s,p)}
}
const alert=(s,word,color=ice)=>s.alert?['Red alert',red]:[word,color]

// Every deck on one sheet: who is on it, its air, and whether it is powered, sealed or open to space.
function status({text,rect,bar,dot,line},s,p,w){
 const col=(w-52)/2,n=Math.ceil(decks.length/2)
 decks.forEach((name,i)=>{
   const d=s.hab.list[i],x=30+(i>=n?col+14:0),y=104+i%n*52,here=p.walk&&!p.out&&p.deck===i,bad=d.vent?red:d.air<45?red:!d.power||d.sealed?amber:ice
   if(here)rect(x-6,y-22,col-10,46,'rgba(74,160,255,.2)')
   dot(x+8,y,5+(d.vent?2*sin(s.t*8):0),bad);text(number(i),x+28,y,24,dim);text(name,x+66,y,25,pale)
   text(d.gone?'Gone':d.vent?'Open to space':!d.power?'No power':d.sealed?'Sealed':round(d.people)+' aboard',x+col-116,y,22,bad===ice?dim:bad,'right');bar(x+col-104,y-4,84,d.air/100,grade(d.air),{h:8,n:9})
 })
 const y=486
 rect(26,y-30,w-52,1.5,edge);[['Crew',s.frame.crew,pale],['Residents',s.hab.civil,pale],['Morale',round(s.hab.morale)+'%',grade(s.hab.morale)],['Air',floor(s.o2)+'%',grade(s.o2)],['Power',round(s.hab.load)+'%',ice],['Ship time',clock(s.hab.hour),pale]].forEach(([k,v,c],i)=>{const x=40+i*(w-70)/6;text(k,x,y-6,20,dim);text(String(v),x,y+24,31,c,'left',{weight:650})})
}
function hull(k,s,p,w){
 drawPlan(k,s,{x:270,y:300,scale:15.4});drawPlan(k,s,{x:744,y:196,scale:11,side:1})
 Object.entries(sections).slice(0,6).forEach(([id,v],i)=>{const x=530+(i%2)*230,y=342+floor(i/2)*58,h=max(0,s.frame.hp[id]);k.text(v.name.replace(' saucer',''),x,y,22,dim);k.text(s.frame.shed[id]?'Lost':round(h)+'%',x+206,y,24,s.frame.shed[id]?red:grade(h),'right',{weight:650});k.bar(x,y+17,206,h/100,grade(h),{h:7})})
}
function medical({text,rect,dial,line,arc,dot},s,p,w){
 dial(150,214,98,s.frame.care?1-min(1,s.frame.care/60):1,s.frame.wounded?amber:ice,13);text(String(s.frame.wounded),150,206,72,s.frame.wounded?amber:pale,'center',{weight:650});text('In care',150,254,23,dim,'center')
 for(let r=0;r<4;r++){const y=112+r*66,hurt=r<s.frame.wounded,rate=hurt?96+r*7:62+r*4;rect(300,y-24,w-340,1,faint);text('Bed '+(r+1),300,y,22,dim)
   const pts=[];for(let i=0;i<150;i++){const u=(i/50+s.t*rate/60)%1;pts.push([392+i*2.6,y-(u<.06?sin(u/.06*PI)*6:u>.12&&u<.15?-6:u>.15&&u<.2?26*sin((u-.15)/.05*PI):u>.34&&u<.5?8*sin((u-.34)/.16*PI):0)])}
   line(pts,hurt?amber:ice,2.4);text(String(rate),w-40,y,29,hurt?amber:pale,'right',{weight:650})}
 text('Lost',56,372,23,dim);text(String(s.frame.missing),240,372,29,s.frame.missing?red:pale,'right',{weight:650});text('Residents treated',300,372,23,dim);text(String(s.hab.ill),w-40,372,29,s.hab.ill?amber:pale,'right',{weight:650})
}
function reactor({text,rect,bar,dial,arc,dot,line,spark},s,p,w){
 const x=190,y=226,hot=s.core?red:s.heat>84?red:s.heat>69?amber:ice
 for(let i=0;i<4;i++)arc(x,y,54+i*24,i===3?edge:faint,2)
 for(let i=0;i<14;i++){const a=i/14*tau+s.t*(.3+s.speedNow*.02),r=54+(i%4)*24;dot(x+cos(a)*r,y+sin(a)*r,4,i%3?ice:pale)}
 dot(x,y,34+3*sin(s.t*5),s.ejected?faint:hot);text(s.ejected?'Ejected':s.core?Math.ceil(s.core.left)+' s':round(s.heat)+' °C',x,352,33,hot,'center',{weight:650})
 ;[['Output',s.speedNow,'%',ice],['Drive',s.hp.drive,'%',grade(s.hp.drive)],['Deck load',s.hab.load,'%',blue],['Containment',s.core?s.core.left/45*100:100,'%',s.core?red:ice]].forEach(([n,v,u,c],i)=>{const q=112+i*56;text(n,380,q,23,dim);text(round(v)+u,w-40,q,27,pale,'right',{weight:650});bar(380,q+18,w-420,v/100,c)})
 spark(s.history,r=>r[1]/115,380,330,w-420,48,hot)
}
function cargo({text,rect,bar},s,p,w){
 [['Spare parts',s.parts,8],['Missiles',s.missiles,24],['Fuel cells',s.cells,120],['Food',s.hab.food,100],['Medical stores',s.hab.meds,100]].forEach(([n,v,m],i)=>{const y=112+i*54;text(n,40,y,25,dim);text(round(v)+' / '+m,w-40,y,27,v<m*.25?amber:pale,'right',{weight:650});bar(40,y+19,w-80,v/m,v<m*.25?amber:ice)})
}
function notices({text,line,rect},s,p,w,h){
 const list=s.hab.notices();text(clock(s.hab.hour),40,126,66,pale,'left',{weight:650});text(s.alert?'Go to your shelter':s.hab.hour<6||s.hab.hour>21?'Night lighting':'Good day, Meridian',40,186,26,s.alert?red:ice)
 list.forEach(([a,b],i)=>{const y=262+i*96;rect(40,y-44,w-80,1.5,faint);text(a,40,y-14,27,pale,'left',{weight:650});text(b,40,y+20,22,dim)})
}
// What the theatre is showing: an abstract piece in light that follows the ship's own day.
function show({a,text},s,p,w,h){
 const t=s.t*.25;a.globalCompositeOperation='lighter'
 for(let i=0;i<46;i++){const u=i/46;a.beginPath();for(let x=0;x<=w;x+=24){const y=h*(.5+.36*sin(x*.004+t+u*5)*cos(t*.7+u*3.1)+.05*sin(x*.017-t*2+i));x?a.lineTo(x,y):a.moveTo(x,y)}a.strokeStyle='hsla('+(205+70*sin(t*.4+u*2.4))+',85%,'+(46+22*u)+'%,.34)';a.lineWidth=2+5*u;a.stroke()}
 a.globalCompositeOperation='source-over'
}
function seeds({text,rect,bar},s,p,w){
 [['Leaf greens',.92],['Beans',.71],['Rice',.48],['Strawberries',.83]].forEach(([n,v],i)=>{const g=min(1,(v+s.hab.harvest*.09+s.t*.0007)%1.01),y=112+i*68;text(n,40,y,25,pale);text(g>.9?'Ready':round(g*100)+'%',w-40,y,25,g>.9?ice:dim,'right');bar(40,y+22,w-80,g,g>.9?ice:blue)})
}
// Who else calls at Concord: berth, ship, trade, where bound, hour of arrival, hours alongside.
const callers=[['Berth 02','Aurelia','Liner','Halcyon',7.2,6],['Berth 03','Long Patience','Carrier','Lyra',9.4,9],['Berth 05','Corvid','Courier','Harrow',10.8,2.5],['Berth 09','Saint Elmo','Survey','Morrow',13.1,5],['Berth 11','Halfpenny','Freighter','Cinder',15.6,8],['Berth 12','Meadowlark','Liner','Lyra',18.2,7]]
function berths({text,rect,dot},s,p,w){
 const cols=[40,210,470,640,w-40],y0=112,row=(y,cells,c,here)=>{if(here)rect(26,y-27,w-52,54,'rgba(242,186,101,.14)');dot(cols[0]+8,y,6,c);text(cells[0],cols[0]+28,y,25,dim);text(cells[1],cols[1],y,27,pale);text(cells[2],cols[2],y,24,dim);text(cells[3],cols[3],y,24,dim);text(cells[4],cols[4],y,25,c,'right')}
 const whole=round(s.frame.integrity);row(y0,['Berth 07','Meridian','Command ship',p.course||p.dest||'—',s.frame.shed&&Object.values(s.frame.shed).some(Boolean)?'Needs the yard':'Alongside · '+whole+'%'],amber,true)
 callers.forEach(([b,name,kind,to,at,stay],i)=>{const age=(s.hab.hour-at+24)%24,due=24-age,[word,c]=due<1?['Arriving '+clock(at),amber]:age<stay-.5?['Alongside',ice]:age<stay?['Boarding · '+to,amber]:['Due '+clock(at),dim];row(y0+58*(i+1),[b,name,kind,to,word],c)})
}
// The city turning in space, with the ship at her berth and the reader's own place marked.
function plan3({a,text,line,dot,arc},s,p,w,h){
 const t=.5+s.t*.09,cx=w*.36,cy=h*.55,k=h*.4/R,C=cos(t),S=sin(t),tilt=.38,see=([x,y,z])=>{const X=x*C+z*S,Z=z*C-x*S;return [cx+X*k,cy-(y*cos(tilt)-Z*sin(tilt))*k,Z*cos(tilt)+y*sin(tilt)]}
 const loop=(at,u,v,r,c,lw,n=48)=>{for(const back of [true,false]){a.globalAlpha=back?.3:1;a.strokeStyle=c;a.lineWidth=lw;a.beginPath();let on=false;for(let i=0;i<=n;i++){const q=see(add(add(at,u,r*cos(i/n*tau)),v,r*sin(i/n*tau)));if(q[2]<0===back){on?a.lineTo(q[0],q[1]):a.moveTo(q[0],q[1]);on=true}else on=false}a.stroke()}a.globalAlpha=1}
 arc(cx,cy,R*k,edge,2);for(const o of hoops)for(const e of [-1,1])loop(o.axis.map(v=>v*hoop.half*e),o.a,o.b,hoop.r,blue,2.4,72);for(const d of discs){const f=frameOf(d.up);loop(d.at,f.right,f.fwd,d.r,ice,2.2,30)}loop([0,0,gate.z],[1,0,0],[0,1,0],gate.outer,pale,3,30);{const q=see([0,0,0]);arc(q[0],q[1],core.r*k,ice,2)}
 districts.forEach((d,i)=>{const here=p.deck===ASHORE+i,q=see(d.site.at),y=134+i*64,x=w*.71;dot(q[0],q[1],here?9+2*sin(s.t*5):6,here?amber:ice);line([[q[0],q[1]],[x-26,y]],here?'rgba(242,186,101,.5)':faint,1.6);text(d.name,x,y,26,here?amber:pale);text(here?'You are here':d.note.split(',')[0].split(' and ')[0],x,y+26,19,dim)})
 const q=see(berth);dot(q[0],q[1],7,red);text('Meridian',q[0]+16,q[1]-14,20,pale)
}
// The charted systems with their hazards, and the course from here.
function systems({text,line,dot,arc},s,p,w,h){
 const at=k=>[w*.5+(stars[k].at[0]-.5)*w*.0262,h*.55+(stars[k].at[1]+2)*h*.041],go=p.dest&&p.dest!==p.sector?[p.sector,...plot(p.sector,p.course||p.dest)]:[]
 charted.forEach((m,i)=>charted.slice(i+1).forEach(n=>{if(linked(m,n))line([at(m),at(n)],faint,2)}));for(let i=1;i<go.length;i++)line([at(go[i-1]),at(go[i])],amber,3.5)
 for(const k of charted){const [x,y]=at(k),here=k===p.sector,c=stars[k].hazard?'#ff9a6a':ice;dot(x,y,here?11:8,here?amber:c);if(here)arc(x,y,22+3*sin(s.t*4),amber,2.5);text(k,x,y-36,25,pale,'center',{weight:650});text(stars[k].hazard?{flare:'Flares',veil:'Nebula',raiders:'Raiders'}[stars[k].hazard]:stars[k].port?'Port':'Open',x,y+34,19,stars[k].hazard?c:dim,'center')}
}
function forecast({text,rect,bar,line},s,p,w){
 const w0=p.sky||{},odd=charted.filter(k=>stars[k].hazard);odd.forEach((k,i)=>{const y=126+i*112,here=k===p.sector,kind=stars[k].hazard,v=here?kind==='flare'?max(w0.flare||0,w0.due<8?.6:.2):kind==='veil'?1:w0.lurk<30?.8:.4:.35+.3*sin(s.hab.hour*.6+i*2.1)**2
  rect(40,y-46,w-80,1.5,faint);text(k,40,y-14,29,pale,'left',{weight:650});text({flare:'Stellar flares',veil:'Shield-draining nebula',raiders:'Raider activity'}[kind],40,y+18,21,dim);text(v>.75?'High':v>.45?'Moderate':'Low',w-40,y-14,26,v>.75?red:v>.45?amber:ice,'right');bar(w-300,y+12,260,v,v>.75?red:v>.45?amber:ice)})
 const y=126+odd.length*112;rect(40,y-46,w-80,1.5,faint);text('Vesper · Solar wind',40,y-14,22,dim);const pts=[];for(let i=0;i<90;i++)pts.push([w-420+i*4.2,y-8-14*sin(i*.21+s.t*.6)*sin(i*.047+s.t*.13)]);line(pts,ice,2.4)
}
export function boards(){
 const list={
   status:board(1024,540,'Ship status',s=>alert(s,s.hab.list.some(d=>d.vent)?'Deck open to space':'All decks',s.hab.list.some(d=>d.vent)?red:ice),status),
   hull:board(1024,520,'Hull and crew',s=>[round(s.frame.integrity)+'% intact',grade(s.frame.integrity)],hull),
   medical:board(860,420,'Patients',s=>s.frame.wounded?[s.frame.wounded+' wounded',amber]:['Quiet',ice],medical),
   reactor:board(860,420,'Reactor',s=>s.ejected?['No core',red]:s.core?['Losing containment',red]:s.heat>84?['Hot',red]:['Stable',ice],reactor),
   cargo:board(640,400,'Stores',()=>['',ice],cargo),
   notices:board(560,860,'Meridian',s=>[s.alert?'Red alert':'Deck 08',s.alert?red:ice],notices),
   berths:board(1100,600,'Harbour traffic',s=>[clock(s.hab.hour),ice],berths),
   city:board(1024,640,'Concord',()=>['41 million aboard',ice],plan3),
   systems:board(1000,600,'Charted systems',(s,p)=>[p.sector,amber],systems),
   forecast:board(860,520,'Star weather',()=>['Next seven days',ice],forecast),
   seeds:board(560,400,'Seedlings',()=>['',ice],seeds)
 }
 const d=display(1024,460);list.show={material:d.material,canvas:d.canvas,update:(s,p)=>d.draw(show,s,p,1024,460)}
 return list
}
