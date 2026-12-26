// What happens when the ship meets something solid. Pure state and arithmetic, stepped together
// with the flight model at its fixed rate, so a crash plays out the same at any frame rate and in
// the tests.
//
// A building can be crushed: it pushes back for as long as she forces her way in, and what that
// costs is taken from her speed and from the building alike. So she can bury her bow in a tower
// and stop there, tear a gash along a wall, plough through a row of houses, or go right through
// and bring the whole thing down. Rock and paving do not give, so there she is thrown off instead.
import {ring,deck,belly,truss,crown,drum,fairing,pod,strut,mirrored,frame} from './hullform.js'
import {plan,turn,standing,reach,street} from './capital.js'
import {strength,hurt,topple,pose} from './ruin.js'
import {sweep} from './tally.js'
import {keel,sea} from './aero.js'
const {min,max,abs,hypot,sin,cos,sqrt,sign,floor}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x))

// ---- Her shape, for touching things: for every square of the plan the lowest and the highest
// plating, taken from the surfaces she is drawn with. From that come the points round her edge
// and under her keel that can run into something. `skin` gives a place on the plating itself.
const cell=.75,X0=-9.75,Z0=-14.25,NX=27,NZ=40
let shape=null
export function hull(){
 if(shape)return shape
 const low=new Float32Array(NX*NZ).fill(1e9),high=new Float32Array(NX*NZ).fill(-1e9),under0=[],over0=[]
 const put=(s,nu,nv)=>{for(let i=0;i<=nu;i++)for(let j=0;j<nv;j++){const [x,y,z]=s.point(i/nu,j/nv),k=floor((z-Z0)/cell)*NX+floor((x-X0)/cell);if(y<low[k]){low[k]=y;under0[k]=[s,i/nu,j/nv]}if(y>high[k]){high[k]=y;over0[k]=[s,i/nu,j/nv]}}}
 for(const [s,u,v] of [[ring,96,40],[deck,64,18],[belly,64,18],[truss,40,20],[crown,30,14],[drum,44,24],[fairing,34,16]])put(s,u,v)
 for(const s of [pod,mirrored(pod)])put(s,36,20);for(const s of [strut,mirrored(strut)])put(s,26,14)
 const full=(i,j)=>i>=0&&j>=0&&i<NX&&j<NZ&&high[j*NX+i]>-1e8,rim=[],under=[]
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
   if(!full(i,j))continue
   const k=j*NX+i,x=X0+(i+.5)*cell,z=Z0+(j+.5)*cell,nx=!full(i-1,j)*-1+!full(i+1,j),nz=!full(i,j-1)*-1+!full(i,j+1),edge=!full(i-1,j)||!full(i+1,j)||!full(i,j-1)||!full(i,j+1)
   if(edge&&(i+j)%2===0){const l=hypot(nx,nz)||1;rim.push([x,(low[k]+high[k])/2,z,nx/l,0,nz/l,low[k]])}
   else if(!edge&&i%3===1&&j%3===1)under.push([x,low[k],z,0,-1,0,low[k]])
 }
 const at=(x,z)=>{const i=floor((x-X0)/cell),j=floor((z-Z0)/cell);return full(i,j)?[low[j*NX+i],high[j*NX+i]]:null}
 // The plating nearest to a place in the plan, from above or from below, and which way it faces.
 const skin=(x,z,above)=>{
   let best=0,near=1e9;for(let k=0;k<NX*NZ;k++)if(high[k]>-1e8){const d=(X0+(k%NX+.5)*cell-x)**2+(Z0+(floor(k/NX)+.5)*cell-z)**2;if(d<near){near=d;best=k}}
   const [s,u,v]=(above?over0:under0)[best],f=frame(s,u,v);return {p:s.point(u,v),n:f.n}
 }
 return shape={points:[...rim,...under],rim:rim.length,at,skin}
}
// Where she first touches ground that is not level under her: bow, rim, engines, keel and tail.
const feelers=[[0,.55,-13.8],[-6.6,.5,-11.6],[6.6,.5,-11.6],[-9.3,.6,-6],[9.3,.6,-6],[-6.5,.5,-.4],[6.5,.5,-.4],[-7.42,1.45,3.4],[7.42,1.45,3.4],[-7.42,1.95,14.2],[7.42,1.95,14.2],[0,-2.5,-5.2],[0,-3.05,.8],[0,-2.1,7.4],[0,-1.28,10.2]]
const legs=[[-4,-4.71,-5],[4,-4.71,-5],[-4,-4.71,5],[4,-4.71,5]]

// How much a push at the end of an arm turns her: the square of her radius of gyration, in units.
const swing={yaw:58,pitch:52,roll:34}
const creep=.9
const heft=1.2                    // energy is half of this times the square of her speed, in the units of ruin.js
export const energy=v=>heft/2*v*v
const slow=v=>min(v,42+max(0,v-42)*.14),fast=v=>v>42?42+(v-42)/.14:v        // see `run` in aero.js

export const blows=()=>({near:[],from:[1e9,1e9],met:new Map(),sore:[],pick:0,hitBy:new Set(),t:0,seen:0,slide:0,down:0,grind:0})      // `grind`: how hard she is scraping, 0 to 1

// One fixed step. `town` is the city as ruin.js keeps it, `heel` how she is still rocking.
export function collide(a,{town=null,ground,heel=null},dt){
 const c=a.blows??=blows();c.t+=dt;c.grind*=1-5*dt
 // Her attitude as it is drawn, and how she moves over the land.
 const p=clamp(a.pitch*.8+a.vh*.0012,-.55,.55)+(heel?.x||0)*.5,b=a.bank+(heel?.z||0),w=a.yaw+a.bank*.19
 const sp=sin(p),cp=cos(p),sb=sin(b),cb=cos(b),sw=sin(w),cw=cos(w)
 const R=[cw*cb+sw*sp*sb,sw*sp*cb-cw*sb,sw*cp,cp*sb,cp*cb,-sp,cw*sp*sb-sw*cb,sw*sb+cw*sp*cb,cw*cp]
 const turned=([x,y,z])=>[R[0]*x+R[1]*y+R[2]*z,R[3]*x+R[4]*y+R[5]*z,R[6]*x+R[7]*y+R[8]*z],back=([x,y,z])=>[R[0]*x+R[3]*y+R[6]*z,R[1]*x+R[4]*y+R[7]*z,R[2]*x+R[5]*y+R[8]*z]
 const sy=sin(a.yaw),cy=cos(a.yaw),mid=[a.x,keel+a.h,a.z],run=slow(a.v),u=[cy*a.slip-sy*run,a.vh,-(cy*run+sy*a.slip)],start=[...u]
 // A change of speed given at a point: it moves her, and turns her about her middle.
 const push=(d,r)=>{
   for(let i=0;i<3;i++)u[i]+=d[i]
   const tx=r[1]*d[2]-r[2]*d[1],ty=r[2]*d[0]-r[0]*d[2],tz=r[0]*d[1]-r[1]*d[0]
   a.spin+=clamp(ty/swing.yaw,-.5,.5);a.nod+=clamp((tx*cy-tz*sy)/swing.pitch,-.4,.4);a.roll+=clamp((tx*sy+tz*cy)/swing.roll,-.7,.7)
 }
 if(town){if(a.h<125)city(a,c,town,{R,back,mid,u,push},dt);debris(a,c,town,{back,mid,push})}
 if(a.agl<45)land(a,c,town,{turned,back,mid,u,push,ground},dt)
 if(a.sub>0||c.wet>0)water(a,c,{turned,mid,u},dt)
 sores(a,c)
 if(u[0]!==start[0]||u[1]!==start[1]||u[2]!==start[2]){
   const f=-u[0]*sy-u[2]*cy;a.v=a.hover?clamp(f,-9,34):fast(max(0,f))
   a.slip=u[0]*cy-u[2]*sy;a.vh=u[1]
 }
}

// ---- Buildings
const buf=new Float32Array(600)
function city(a,c,town,{R,back,mid,u,push},dt){
 const {points,rim}=hull(),{index}=plan()
 if(hypot(a.x-c.from[0],a.z-c.from[1])>3){c.from=[a.x,a.z];c.near=index.near(a.x,a.z,21)}
 // Nothing stands as high as her keel: the usual case, and then this costs nothing.
 const least=mid[1]-(a.gear>.3?4.9:3.6)-9.5*abs(R[3])-14*abs(R[5]);let tall=false;for(const o of c.near)if(o.y+standing(o)>least){tall=true;break}
 for(const [id,m] of c.met)if(c.t-m.last>.6)c.met.delete(id)
 if(!tall)return
 const list=a.gear>.5?[...points,...legs.map(([x,y,z])=>[x,y+(1-a.gear)*1.7,z,0,-1,0,y])]:points,n=list.length
 for(let i=0;i<n;i++){const q=list[i],y=i<rim?q[6]:q[1];buf[i*3]=mid[0]+R[0]*q[0]+R[1]*y+R[2]*q[2];buf[i*3+1]=mid[1]+R[3]*q[0]+R[4]*y+R[5]*q[2];buf[i*3+2]=mid[2]+R[6]*q[0]+R[7]*y+R[8]*q[2]}
 for(const o of c.near){
   const top=standing(o);if(o.y+top<=least)continue
   const t=turn+o.turn,cs=cos(t),sn=sin(t),hw=o.w/2,hd=o.d/2
   const luck=(c.pick*.618034)%1;let k=0,sx=0,sY=0,sz=0,low=1e9,own=null,far=-1,l0=1e9,l1=-1e9,m0=1e9,m1=-1e9,crown0=-1e9
   for(let i=0;i<n;i++){
     const x=buf[i*3]-o.x,z=buf[i*3+2]-o.z,A=x*cs+z*sn;if(A>=hw||A<=-hw)continue
     const B=z*cs-x*sn;if(B>=hd||B<=-hd)continue
     const y=buf[i*3+1]-o.y,h=o.cut?reach(o,A,B):top;if(y>=h)continue
     k++;sx+=x;sY+=y;sz+=z;const q=list[i],turnUp=(luck+k*.618034)%1;if(turnUp>far){far=turnUp;own=q}low=min(low,y);l0=min(l0,A);l1=max(l1,A);m0=min(m0,B);m1=max(m1,B);crown0=max(crown0,h-y)
   }
   if(!k)continue
   const at=[o.x+sx/k,o.y+sY/k,o.z+sz/k],r=at.map((v,i)=>v-mid[i])
   // How the hull moves there: along with her, and round with her turn.
   const spin=a.turn+a.spin,U=[u[0]+spin*r[2],u[1],u[2]-spin*r[0]],v=hypot(...U)
   let m=c.met.get(o.id);const state=town.of.get(o.id)
   if(v<1e-4){if(m)m.last=c.t;continue}
   const way=U.map(q=>q/v)
   if(!m){const full=strength(o);c.met.set(o.id,m={way,need:state?state.fall||state.gone?full*.1:state.hp*.8+full*.12:full*.92,spent:0,owed:0,told:c.t,last:c.t,first:c.t,through:false})}
   m.last=c.t
   if(m.through){grit(a,m,{at,way,v,o,n:way.map(q=>-q),e:0},c.t);continue}
   // The harder she is into it, the more of her front it holds. Coming out again is easier.
   const inward=way[0]*m.way[0]+way[1]*m.way[1]+way[2]*m.way[2],share=clamp(k/10,.1,1)*(inward>-.2?1:.04)
   const wa=abs(way[0]*cs+way[2]*sn),wb=abs(way[2]*cs-way[0]*sn),deep=max(1.2,1/max(wa/o.w,wb/o.d,abs(way[1])/clamp(top*.5,1.2,6)))
   // Under the lift field she can always shoulder her way on, slowly, so nothing holds her for good.
   let cost=min(m.need/deep*share*v*dt,energy(v)+.02);const lost=min(max(0,v-(a.hover?creep:0)),cost/(heft*v))
   // A wall she runs along turns her aside: the push comes from its nearest face.
   const A=(sx*cs+sz*sn)/k,B=(sz*cs-sx*sn)/k,da=hw-abs(A),db=hd-abs(B),dy=crown0,out=dy<min(da,db)*.6?[0,1,0]:da<db?[sign(A)*cs,0,sign(A)*sn]:[-sign(B)*sn,0,sign(B)*cs],into=-(U[0]*out[0]+U[1]*out[1]+U[2]*out[2])
   const aside=min(max(0,into)+.4*dt,lost*.45)
   push(way.map((q,i)=>-q*lost+out[i]*aside),r)
   m.spent+=cost;m.owed+=cost;c.grind=min(1,c.grind+dt*(2+v*.6));m.wide=max(m.wide||0,max(l1-l0,m1-m0)*.5+.5);m.at=at;m.low=low
   if(inward>.3)m.way=way
   if(v>1.6)sore(c,own,back(way),cost,o,v)
   if(m.owed>max(.6,m.need*.03)&&c.t-(m.dealt||0)>.05){
     hurt(town,o,[A,clamp(at[1]-o.y,.2,top-.1),B].map((q,i)=>i===1?q:clamp(q,-[hw,0,hd][i],[hw,0,hd][i])),m.owed,{heat:.2,cut:min(m.wide,1.1+.22*sqrt(m.spent)),dir:way,by:'ship'});m.dealt=c.t
     grit(a,m,{at,way,v,o,n:out,e:m.owed},c.t);m.owed=0;town.alarm=true
   }
   // Nothing left to hold her: whatever stood above comes down behind her.
   if(m.spent>=m.need){const flat=abs(way[1])>.7;m.through=true;topple(town,o,flat?top*.25:low-.5,flat?null:way);a.events.push({kind:'through',at,way,v,o,size:top})}
 }
}
// What flies off, a little at a time, for the eye and the ear.
function grit(a,m,{at,way,v,o,n,e},t){if(t-m.told<.045||v<.8)return;m.told=t;a.events.push({kind:'bite',at,way,n,v,o,e:e||1.5})}

// Falling parts of a building, and blasts, can reach her too.
// `hitBy` remembers which, so that each strikes her once.
function debris(a,c,town,{back,mid,push}){
 if(c.hitBy.size>40)c.hitBy.clear()
 const {at}=hull()
 for(const b of town.live){
   const f=b.fall;if(!f||f.lies||f.kind==='sink'||c.hitBy.has(f)||hypot(b.o.x-a.x,b.o.z-a.z)>f.len+26)continue
   for(let i=0;i<=6;i++){
     const p=pose(b,[0,f.at+f.len*i/6,0]),r=p.map((v,k)=>v-mid[k]),q=back(r),here=at(q[0],q[2]);if(!here||q[1]<here[0]-1||q[1]>here[1]+2.4)continue
     c.hitBy.add(f);const force=clamp(16+f.len*1.3+b.full*.06,18,88),down=min(5.5,1+force*.05)
     push([0,-down,0],r);a.events.push({kind:'struck',at:p,p:[q[0],here[1],q[2]],n:[0,1,0],force,o:b.o});break
   }
 }
 for(const q of town.blasts||[]){
   if(q.id<=c.seen)continue;c.seen=q.id
   const r=q.at.map((v,k)=>v-mid[k]),d=max(0,hypot(...r)-9),far=q.reach+7;if(d>=far)continue
   const dose=q.power*(1-d/far)**1.6,l=hypot(...r)||1,way=r.map(v=>-v/l),near=back(r.map(v=>v/l)),force=clamp(dose*.3,0,90);if(force<3)continue
   push(way.map(v=>v*min(7,dose*.028)),r.map(v=>v/l*7));a.events.push({kind:'struck',blast:true,at:q.at,p:[near[0]*8,clamp(near[1]*3,-2.6,1.8),near[2]*(near[2]>0?11:12)-1],n:near,force})
 }
}

// ---- Ground. It does not give: she is thrown off it, slides along it, and what it takes shows on the hull.
const grade=(ground,x,z,e=1.4)=>[(ground(x+e,z)-ground(x-e,z))/(2*e),(ground(x,z+e)-ground(x,z-e))/(2*e)]
function land(a,c,town,{turned,back,mid,u,push,ground},dt){
 let touching=false,worst=null
 for(const q of feelers){
   const r=turned(q),x=mid[0]+r[0],y=mid[1]+r[1],z=mid[2]+r[2],g=ground(x,z);if(y>=g||g<sea-.5&&y<sea)continue
   const [gx,gz]=grade(ground,x,z),l=hypot(gx,1,gz),n=[-gx/l,1/l,-gz/l],spin=a.turn+a.spin,U=[u[0]+spin*r[2],u[1],u[2]-spin*r[0]],into=-(U[0]*n[0]+U[1]*n[1]+U[2]*n[2]);touching=true
   a.h+=min(g-y,.5)*.35/l;if(into<=.02)continue
   // The further out along her it touches, the more of it goes into turning her.
   const arm=[r[1]*n[2]-r[2]*n[1],r[2]*n[0]-r[0]*n[2],r[0]*n[1]-r[1]*n[0]],give=1/(1+arm[1]**2/swing.yaw+(arm[0]**2+arm[2]**2)/44),j=into*(into>3?1.16:1)*give,rub=min(.5,into*.12)
   const along=U.map((v,i)=>v+n[i]*into),s=hypot(...along)||1;push(n.map((v,i)=>v*j-along[i]/s*min(s*.4,rub*give*into)),r)
   if(into>3){sore(c,q,back(along.map(v=>v/s)),energy(into)*give*1.4,null,into,s);if(!worst||into>worst.v)worst={kind:'dig',q,at:[x,g,z],n,v:into,way:along.map(v=>v/s),speed:s,damage:max(0,into-6.5)*4.5*min(1,.35+give)}}
 }
 // Several points can touch at once. It is one blow, and the hardest of them says how bad.
 if(worst&&(c.t-(c.dug??-9)>.25||worst.v>c.deepest*1.2)){
   c.dug=c.t;c.deepest=worst.v;const {q,way,v,speed}=worst;delete worst.q;a.events.push(worst)
   // A hard one drives rock along more of her than the place that touched first.
   for(let k=1;k<=min(5,worst.damage/13);k++){const t=k*2.4+c.pick,r=4.6+k*1.5;sore(c,[clamp(q[0]*.7+sin(t)*r,-9,9),q[1],clamp(q[2]+4+cos(t)*r,-13,13)],back(way),energy(v)*(.62-.09*k),null,v,speed)}
 }
 c.down=touching?c.down+dt:0
 if(touching&&!a.contact&&hypot(u[0],u[2])<1.6&&abs(u[1])<1.5){a.contact='ground';a.rest=max(a.rest,c.down)}
 // Sliding on her belly.
 const s=hypot(u[0],u[2]);if((a.contact==='ground'&&a.gear<.6||touching)&&s>1.5){
   c.grind=min(1,c.grind+dt*(1+s*.5));c.slide+=dt;if(c.slide>.05){c.slide=0;const r=turned([0,-3.05,1]),x=mid[0]+r[0],z=mid[2]+r[2],built=street(x,z)!==null;a.events.push({kind:'slide',at:[x,ground(x,z),z],way:[u[0]/s,0,u[2]/s],v:s,built});c.worn=(c.worn||0)+s*.06;if(town&&built)sweep(town,[x,0,z],5.5,'ship')}
   // The ground wears through her keel, a plate at a time.
   if(c.worn>9){a.events.push({kind:'crunch',...gash([c.t*37%5-2.5,0,c.t*53%16-9],back([u[0]/s,0,u[2]/s]),false,3.8*sqrt(c.worn),s*.5),v:s});c.worn=0}}
}

// ---- Water. The flight model bears her up in it; this is what there is to see of it: her wake for as
// long as she breaks the surface, and the sea running off her for a while after she has left it.
const runs=2.6
function water(a,c,{turned,mid,u},dt){
 c.wet=a.sub>0?runs:c.wet-dt;c.flow=(c.flow||0)+dt;if(c.flow<.05)return;c.flow=0
 const s=hypot(u[0],u[2])
 if(a.sub>0){if(a.depth<1.5&&s>1.2)a.events.push({kind:'wade',at:[mid[0],sea,mid[2]],way:[u[0]/s,0,u[2]/s],v:s,sub:a.sub})}
 else{const {points}=hull(),list=[];for(let i=0;i<9;i++){const q=points[floor((c.pour=((c.pour||0)+.618034)%1)*points.length)],r=turned([q[0],q[6]??q[1],q[2]]);list.push(r.map((v,k)=>v+mid[k]))}a.events.push({kind:'pour',list,v:[...u],left:max(0,c.wet/runs)})}
}

// ---- What it does to the hull. Blows that follow one another on the same thing count as one.
// It is entered at one of the places that touch, so that a long crash marks all of her that went in.
const settle=.17
function sore(c,p,way,e,o,v,along=v){
 let q=c.sore.find(w=>o?w.o===o:!w.o&&hypot(w.p[0]-p[0],w.p[2]-p[2])<4.5);if(!q){c.sore.push(q={p:[...p],way,e:0,v:0,run:0,first:c.t,o});c.pick++}
 q.e+=e;q.v=max(q.v,v);q.run=max(q.run,along);q.last=c.t
}
// A tear along the plating, the way she was going: as long as what she covered in that time.
function gash(at,way,above,force,run){
 const {p,n}=hull().skin(at[0],at[2],above),d=way[0]*n[0]+way[1]*n[1]+way[2]*n[2],flat=way.map((v,i)=>v-n[i]*d),l=hypot(...flat),wide=.32+.023*force
 return {p,n,force,along:l>.25?flat.map(v=>v/l):null,long:l>.25?clamp(1+run*settle*l/wide,1.3,6):1}
}
function sores(a,c){
 for(let i=c.sore.length;i-->0;){
   const q=c.sore[i];if(c.t-q.first<settle&&c.t-q.last<.04)continue
   c.sore.splice(i,1);const force=min(100,3.8*sqrt(q.e));if(force>5)a.events.push({kind:'crunch',...gash(q.p,q.way,!!q.o&&(c.pick*.414)%1<.62,force,q.run),v:q.v,o:q.o})
 }
}
