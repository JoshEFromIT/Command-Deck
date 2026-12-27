// The pilot's panel. One instrument that changes with the phase of flight: an entry corridor up
// high, attitude and glide path in the air, a landing scope in the hover, a sounding at sea.
// Every mark on it is measured from the state the physics uses, or from the same formulas.
import {kit,tone,pad} from './holo.js'
import {clamp} from './ship.js'
import {altitude,speedLabel,heating,shielded,slowest,top,crushDepth,sea,phaseOf} from './aero.js'
import {guide,slope,pace} from './glide.js'
import {ground} from './world.js'
import {progress} from './landing.js'
const {pale,ice,blue,dim,amber,red,faint,edge}=tone,{sin,cos,max,min,abs,round,hypot,PI}=Math
const good='#8ff0c4',W=480,H=392
const rate=v=>{const m=abs(v)<.0083?0:v*6;return (m>0?'+':m<0?'−':'')+(abs(m)<9.95?abs(m).toFixed(1):round(abs(m)))+' m/s'}
const tint=(v,warn,bad)=>v>=bad?red:v>=warn?amber:ice
function gauge({text,bar},x,y,w,label,value,f,color){text(label,x,y,21,dim);text(value,x+w,y,23,pale,'right',{weight:650});bar(x,y+16,w,f,color,{h:7,n:14})}

// ---- Entry: height against speed. Left of the lower line she falls; right of the upper lines she burns.
const X=v=>26+v/136*(W-52),Y=h=>286-h/top*186
const wall=share=>{const out=[];for(let v=56;v<=134;v+=3){let lo=-60,hi=top*1.3;for(let i=0;i<22;i++){const m=(lo+hi)/2;heating(m,v)*share>1?lo=m:hi=m}if(lo>0)out.push([v,min(top,lo)])}return out}
const hot=wall(1),burn=wall(shielded),falls=Array.from({length:31},(_,i)=>[slowest(i*30),i*30]),ideal=[1500,1150,900,700,500,350,220,150,90,40].map(r=>[pace(r),slope(r)])
const path=(a,points)=>{a.beginPath();points.forEach(([v,h],i)=>i?a.lineTo(X(v),Y(h)):a.moveTo(X(v),Y(h)))}
function entry(k,s,p,trail){
 const {a,text,line,dot,rect}=k,f=p.air
 a.save();a.beginPath();a.rect(26,100,W-52,186);a.clip()
 const zone=(points,close,fill)=>{path(a,points);close.forEach(([v,h])=>a.lineTo(X(v),Y(h)));a.closePath();a.fillStyle=fill;a.fill()}
 zone(hot,[[136,top],[136,0],[hot[0][0],0]],'rgba(242,150,80,.17)');zone(burn,[[136,burn.at(-1)[1]],[136,0],[burn[0][0],0]],'rgba(240,70,90,.26)');zone(falls,[[0,top],[0,0]],'rgba(120,140,170,.15)')
 for(const h of [300,600])line([[26,Y(h)],[W-26,Y(h)]],faint,1.5)
 path(a,hot);a.strokeStyle=amber;a.lineWidth=2.5;a.stroke();path(a,burn);a.strokeStyle=red;a.stroke();path(a,falls);a.strokeStyle=dim;a.lineWidth=2;a.stroke()
 a.setLineDash([7,8]);path(a,ideal);a.strokeStyle='rgba(143,240,196,.75)';a.lineWidth=2.5;a.stroke();a.setLineDash([])
 if(trail.length>1){path(a,trail);a.strokeStyle='rgba(131,216,245,.75)';a.lineWidth=3;a.stroke()}
 const later=[f.v+(f.v-(trail.at(-6)?.[0]??f.v))*2,f.h+f.vh*5];line([[X(f.v),Y(f.h)],[X(later[0]),Y(later[1])]],pale,2)
 a.restore();rect(26,286,W-52,1.5,edge);rect(26,100,1.5,186,edge)
 dot(X(f.v),Y(f.h),8+1.5*sin(s.t*7),f.heat>1?red:f.stall>.35?amber:pale);k.arc(X(f.v),Y(f.h),15,ice,1.5)
 text('Too hot',W-34,Y(40),18,'#ffb08c','right');text('Too slow',34,Y(845),18,dim)
 gauge(k,26,318,126,'Hull',round(f.heat*100)+'%',f.heat,tint(f.heat,.6,1));gauge(k,177,318,126,'Shield',round(f.guard)+'%',f.guard/100,f.guard<25?red:f.guard<50?amber:ice);gauge(k,328,318,126,'Load',f.g.toFixed(1)+' g',f.g/5,tint(f.g,2.5,4))
}
// ---- In the air: attitude, height and speed, and the way down to the landing place.
function air(k,s,p,g){
 const {a,text,line,dot,arc}=k,f=p.air,x=W/2,y=190,r=84,scale=150
 a.save();a.beginPath();a.arc(x,y,r,0,PI*2);a.clip();a.translate(x,y);a.rotate(f.bank);const n=clamp(f.pitch+f.vh/max(30,f.v)*.25,-.8,.8)*scale
 a.fillStyle='rgba(81,157,224,.3)';a.fillRect(-160,-300,320,300+n);a.fillStyle='rgba(18,34,46,.62)';a.fillRect(-160,n,320,300)
 line([[-160,n],[160,n]],pale,3);for(const d of [-30,-20,-10,10,20,30]){const q=n-d*PI/180*scale,w=d%20?16:28;line([[-w,q],[w,q]],'rgba(244,247,250,.55)',2)}
 a.restore();arc(x,y,r,edge,2.5);for(const d of [-60,-45,-30,0,30,45,60]){const t=-PI/2+d*PI/180;line([[x+cos(t)*r,y+sin(t)*r],[x+cos(t)*(r+(d%45?8:12)),y+sin(t)*(r+(d%45?8:12))]],dim,2)}
 {const t=-PI/2+f.bank;a.fillStyle=amber;a.beginPath();a.moveTo(x+cos(t)*(r-3),y+sin(t)*(r-3));a.lineTo(x+cos(t-.09)*(r-18),y+sin(t-.09)*(r-18));a.lineTo(x+cos(t+.09)*(r-18),y+sin(t+.09)*(r-18));a.fill()}
 line([[x-52,y],[x-18,y],[x-9,y+9],[x,y],[x+9,y+9],[x+18,y],[x+52,y]],amber,3.5)
 const low=f.agl<60,fast=f.v>g.pace*1.35+6
 text('Speed',26,122,20,dim);text(speedLabel(f.v),26,150,27,fast&&g.r<700?amber:pale,'left',{weight:650});text('Climb',26,196,20,dim);text(rate(f.vh),26,224,27,f.vh<-14&&low?red:pale,'left',{weight:650});text('Load',26,264,20,dim);text(f.g.toFixed(1)+' g',26,290,25,tint(f.g,2.5,4)===ice?pale:amber)
 text('Ground',W-26,122,20,dim,'right');text(altitude(f.agl),W-26,150,27,low?amber:pale,'right',{weight:650});text('Heading',W-26,196,20,dim,'right');text(pad((-f.yaw*180/PI%360+360)%360)+'°',W-26,224,27,pale,'right',{weight:650});text('Air hold',W-26,264,20,dim,'right');text(f.stall>.35?'Falling':round(100*(1-f.stall))+'%',W-26,290,25,f.stall>.35?red:pale,'right')
 // Glide path and course to the pad, as two needles over their scales.
 const cx=x,cy=340;line([[cx-120,cy],[cx+120,cy]],faint,2);for(let i=-2;i<=2;i++)dot(cx+i*52,cy,3,dim);const lined=abs(g.wide)<.25&&abs(g.high)<.4
 k.rect(cx-1.5,cy-9,3,18,dim);const nx=cx+clamp(g.wide,-1.1,1.1)*104;diamond(a,nx,cy,9,lined?good:ice)
 const vx=x+r+26;line([[vx,y-64],[vx,y+64]],faint,2);for(let i=-2;i<=2;i++)dot(vx,y+i*30,3,dim);diamond(a,vx,y+clamp(g.high,-1.1,1.1)*58,9,lined?good:abs(g.high)>.9?amber:ice)
 text(g.name,26,342,21,dim);text((g.r*6>9500?(g.r*.006).toFixed(1)+' km':round(g.r*6)+' m'),W-26,342,25,lined?good:pale,'right',{weight:650})
 text(abs(g.off)>1.6?'Behind you':g.high>.9?'High':g.high<-.9?'Low':lined?'On the path':'',cx,372,20,lined?good:amber,'center')
}
function diamond(a,x,y,r,c){a.fillStyle=c;a.beginPath();a.moveTo(x,y-r);a.lineTo(x+r,y);a.lineTo(x,y+r);a.lineTo(x-r,y);a.fill()}
// ---- Hover: the ground from above, bow up. The arrow is where she will drift in two seconds.
let zoom=3
function hover(k,s,p,g){
 const {a,text,line,dot,arc,rect}=k,f=p.air,x=176,y=228,r=138,span=g.r>70?130:g.r>26?62:34;zoom+=(r/span-zoom)*.18
 const z=zoom,at=(side,forth)=>[x+side*z,y-forth*z],speed=hypot(f.v,f.slip),over=g.r<g.size-9&&g.r<16,level=speed<.9
 a.save();a.beginPath();a.arc(x,y,r,0,PI*2);a.clip();a.fillStyle='rgba(8,28,48,.5)';a.fillRect(x-r,y-r,2*r,2*r)
 {const step=10,c=cos(f.yaw),q=sin(f.yaw);a.strokeStyle='rgba(81,157,224,.13)';a.lineWidth=1.5;a.save();a.translate(x,y);a.rotate(f.yaw);const ox=(-f.x%step)*z,oz=(-f.z%step)*z;for(let i=-16;i<=16;i++){a.beginPath();a.moveTo(i*step*z+ox,-300);a.lineTo(i*step*z+ox,300);a.moveTo(-300,i*step*z+oz);a.lineTo(300,i*step*z+oz);a.stroke()}a.restore()}
 const [px,py]=at(g.side,g.forth);arc(px,py,g.size*z,over?good:amber,3);arc(px,py,7*z,over?good:'rgba(242,186,101,.7)',2);for(let i=0;i<12;i++){const t=i*PI/6;dot(px+cos(t)*g.size*z,py+sin(t)*g.size*z,3.5,i%3?amber:pale)}
 dot(px,py,4,over?good:amber)
 // Her own outline to scale: saucer, engineering hull, pylons and nacelles.
 a.fillStyle='rgba(131,216,245,.2)';a.strokeStyle=ice;a.lineWidth=2
 const oval=(cx,cz,rx,rz)=>{const [u,v]=at(cx,cz);a.beginPath();a.ellipse(u,v,rx*z,rz*z,0,0,PI*2);a.fill();a.stroke()}
 oval(0,5.4,9.6,9.4);oval(0,-6,1.9,7.4);for(const side of [-1,1]){oval(side*6.6,-11,1.1,8.2);line([at(side*1.6,-7),at(side*6,-9.5)],ice,2)}
 const [dx,dy]=at(f.slip*2,f.v*2);if(speed>.25){line([[x,y],[dx,dy]],level?good:amber,4);dot(dx,dy,6,level?good:amber)}
 a.restore();arc(x,y,r,edge,2.5);line([[x,y-r-8],[x,y-r+8]],pale,3)
 if(g.r*z>r){const t=Math.atan2(g.side,g.forth);diamond(a,x+sin(t)*(r-12),y-cos(t)*(r-12),10,amber)}
 // Radar height, and the rate of climb beside a band that marks a soft landing.
 const m=max(0,f.agl)*6;text('Ground',W-26,100,20,dim,'right');text((m<10?m.toFixed(1):round(m))+' m',W-26,136,40,m<40&&f.vh<-1?amber:pale,'right',{weight:650})
 // Landing by steps: one mark for each, the name of this one and the height it is flown to.
 if(p.landing){
   const {at,of,step}=progress(p.landing);for(let i=0;i<of;i++)rect(W-26-(of-i)*26+4,58,22,6,i<at-1?good:i<at?p.landing.go?ice:amber:faint)
   text(step.name,26,72,25,p.landing.go?ice:amber,'left',{weight:650})
   if(step.to)text('to '+round(step.to*6)+' m',W-26,162,19,good,'right')
 }
 const bx=372,by=236,bh=62;rect(bx,by-bh,10,bh*2,faint);rect(bx,by,10,bh*.36,'rgba(143,240,196,.55)');line([[bx-8,by],[bx+18,by]],dim,2);const v=clamp(-f.vh*6/8,-1,1);diamond(a,bx+5,by+v*bh,11,f.vh*6<-4.5&&f.agl<14?red:f.vh*6<-2.6&&f.agl<14?amber:good)
 text(rate(f.vh),W-26,by-14,23,pale,'right',{weight:650});text('climb',W-26,by+12,18,dim,'right')
 for(let i=0;i<3;i++)dot(356+i*17,332,5.5,f.gear>.98?good:f.gear>.02?(sin(s.t*12)>0?amber:faint):faint);text('Gear',W-26,332,20,f.gear>.98?good:dim,'right')
 text('Field',356,366,20,dim);text(round(s.hp.drive*clamp((170-f.agl)/60,0,1))+'%',W-26,366,22,s.hp.drive<60?red:pale,'right')
}
// ---- At sea: depth against the hull's rating, and a sounding of the bed ahead.
function water(k,s,p){
 const {a,text,line,dot,rect}=k,f=p.air,deep=max(0,f.depth),x0=150,x1=W-26,y0=112,y1=300,full=170,yy=d=>y0+clamp(d/full,0,1)*(y1-y0),n=30
 text('Depth',26,116,20,dim);text(f.sub>=1?round(deep*6)+' m':'Afloat',26,146,deep?34:26,deep>crushDepth*.82?red:pale,'left',{weight:650});text('Speed',26,196,20,dim);text(speedLabel(f.v),26,222,25,pale);text('Climb',26,262,20,dim);text(rate(f.vh),26,288,25,pale)
 a.beginPath();a.moveTo(x0,y1);const dx=-sin(f.yaw),dz=-cos(f.yaw),pts=[];for(let i=0;i<=n;i++){const u=i/n*330,b=-(ground(f.x+dx*u,f.z+dz*u)-sea);pts.push([x0+(x1-x0)*i/n,yy(max(0,b))])}
 pts.forEach(q=>a.lineTo(...q));a.lineTo(x1,y1);a.closePath();a.fillStyle='rgba(98,201,178,.22)';a.fill();line(pts,'#62c9b2',3);line([[x0,y0],[x1,y0]],ice,2)
 a.setLineDash([8,8]);line([[x0,yy(crushDepth)],[x1,yy(crushDepth)]],red,2);a.setLineDash([]);text('Hull limit 770 m',x1,yy(crushDepth)-14,17,'#ff9aa0','right')
 const sweep=(s.t*.55)%1;line([[x0+(x1-x0)*sweep,y0],[x0+(x1-x0)*sweep,y1]],'rgba(131,216,245,'+(.5-.4*sweep)+')',2)
 dot(x0+9,yy(deep),8,amber)
 gauge(k,26,330,200,'Ballast',round(f.ballast*100)+'%',f.ballast,ice);gauge(k,254,330,200,'Under the keel',round(max(0,f.agl)*6)+' m',f.agl/60,f.agl<6?amber:ice)
}
// ---- Down: how well it was done.
function down(k,s,p){
 const {text,dial}=k,t=p.touchdown,c=t.points>=82?good:t.points>=64?ice:t.points>=40?amber:red
 dial(112,214,74,t.points/100*clamp((s.t-t.t)*1.2,0,1),c,13);text(String(t.points),112,206,50,pale,'center',{weight:650});text('of 100',112,246,19,dim,'center')
 text(t.word,214,120,40,c,'left',{weight:650});if(t.best)text('Your best landing',214,154,20,good)
 ;[['Touchdown',t.speed.toFixed(1)+' m/s'],['Drift',t.slide.toFixed(1)+' m/s'],['From centre',t.onPad?t.wide.toFixed(0)+' m':'Open ground'],['Flown by',t.flown?'You':'Autopilot']].forEach(([n,v],i)=>{const y=196+i*42;text(n,214,y,21,dim);text(v,W-26,y,24,pale,'right',{weight:650})})
}
const titles={entry:'Entry',air:'Flight',hover:'Landing',sea:'At sea',down:'Touchdown'}
export function flightDeck(canvas){
 canvas.width=W;canvas.height=H;const k=kit(canvas.getContext('2d')),trail=[];let last=-1,sampled=-1
 return {phase:phaseOf,update(s,p,site){
   const a=p.air,phase=phaseOf(p)
   if(!p.airborne)trail.length=0
   else if(s.t-sampled>.4){sampled=s.t;trail.push([a.v,a.h]);if(trail.length>90)trail.shift()}
   if(!phase||phase==='down'&&(!p.touchdown||s.t-p.touchdown.t>11)||s.t-last<.055&&s.t>=last)return
   last=s.t;k.a.clearRect(0,0,W,H)
   k.title(titles[phase],26,34,20);k.text(p.auto?p.auto.label:phase==='down'?p.onPad?'Pad 07':p.planet:p.planet,W-62,34,21,p.auto?good:ice,'right',{weight:650})
   if(phase!=='down'){k.text(phase==='sea'||p.landing?'':altitude(a.h),26,72,phase==='hover'?26:36,phase==='hover'?dim:pale,'left',{weight:650});if(phase==='entry')k.text(speedLabel(a.v),W-26,72,29,pale,'right',{weight:650})}
   const g={...guide(a,site),name:site.name,size:site.r}
   ;({entry:()=>entry(k,s,p,trail),air:()=>air(k,s,p,g),hover:()=>hover(k,s,p,g),sea:()=>water(k,s,p),down:()=>down(k,s,p)})[phase]()
 }}
}
