// Homes aboard: the units every cabin is fitted with, the things people bring along, and the
// lowered ceilings, lined walls and curtains that make a home of a compartment. Like everything on
// the larger decks, a unit is drawn at the origin with its front toward +z; seats and desks face -z.
import {T,PI,tau,group,mesh,box,rounded,cyl,ring,pipe,oval,panel,paint,tile,finish,ivory,ink,rim,trim,silver,creased,rng} from './art.js'
import {furnish} from './dress.js'
import {hide,bulb} from './materials.js'
import {walnut,pearl,ash,gloss,glowLine,lightStrip,shadow,shadowMat} from './joinery.js'
import {lathe,curve,brass,glass,rubber,steel,linen} from './props.js'
import {dyed,loose,stuffed,over,berth,settee,drapes,rug,drumShade,floorlamp,arclamp,tablelamp,downlight,lightline} from './soft.js'
import {garment,picture,painting} from './gallery.js'
import {bed,soil} from './flora.js'
import {bookrow,bookpile} from './books.js'
import {homes,planOf,onto,DEPTH} from './homes.js'
const {sin,cos,abs,max,min,round,floor}=Math,q=PI/2

// ---- What things are made of.
// The same scan of walnut, bleached. A light wood for rooms that want one.
const oak=finish(new T.Color(1.6,2.02,2.2),.02,.62,{map:tile('walnut_veneer-Diffuse',true),normalMap:tile('walnut_veneer-nor_gl'),normalScale:new T.Vector2(.4,.4),roughnessMap:tile('walnut_veneer-arm')})
const grain=[oak,walnut,walnut,oak,oak,walnut,oak,walnut]
export const marble=finish(0xffffff,0,.24,{map:paint(1024,512,(a,w,h)=>{
 const r=rng(23);a.fillStyle='#e6e3dd';a.fillRect(0,0,w,h)
 for(let i=0;i<70;i++){const x=r()*w,y=r()*h,s=60+r()*170,g=a.createRadialGradient(x,y,0,x,y,s),v=r()<.5?'255,253,248':'178,176,174';g.addColorStop(0,'rgba('+v+',.22)');g.addColorStop(1,'rgba('+v+',0)');a.fillStyle=g;a.fillRect(0,0,w,h)}
 const vein=(x,y,t,wide,left)=>{while(left-->0&&x>-40&&x<w+40&&y>-40&&y<h+40){const n=t+(r()-.5)*.9,X=x+cos(n)*14,Y=y+sin(n)*14;a.strokeStyle='rgba(98,92,88,'+(.1+.32*r())*min(1,wide)+')';a.lineWidth=wide*(.5+r());a.beginPath();a.moveTo(x,y);a.lineTo(X,Y);a.stroke();x=X;y=Y;t+=(r()-.5)*.24;if(r()<.05&&wide>.6)vein(x,y,t+(r()-.5)*1.5,wide*.5,30)}}
 for(let i=0;i<13;i++)vein(r()*w,-20,1.1+r()*.9,.7+r()*2.1,60)
})})
marble.map.wrapS=marble.map.wrapT=T.RepeatWrapping
const varnish=finish(new T.Color(1.12,.5,.24),.02,.2,{map:tile('walnut_veneer-Diffuse',true)}),spruce=finish(new T.Color(3,1.55,.62),.02,.22,{map:tile('walnut_veneer-Diffuse',true)})
const white=finish(0xe9edf0,.04,.3),plaster=finish(0xf3f3f1,0,.82),joint=finish(0x4b4f54,0,.9),china=finish(0xe6e2d8,0,.22),glaze=[0x4e6c7c,0xb0583e,0x596b4e,0xc9a869,0x2e3a48].map(c=>finish(c,.02,.3)),leather=hide(0x5a3a26,3),sole=finish(0x17191c,0,.8),paper=finish(0xe9e4d6,0,.95),loaf=finish(0xa8672c,0,.8),fruit=[0xb5402c,0xd58a2e,0x87a03a,0xc9ac3a].map(c=>finish(c,0,.45)),cool=bulb(0xbfeaff,7),flame=bulb(0xffc27a,14)
// Things seen through frosted glass: drawn tiny and stretched, which blurs them.
const frost=(()=>{let m;return ()=>m??=bulb(0x8d9896,6,{map:paint(256,320,(a,w,h)=>{
 const c=document.createElement('canvas');c.width=12;c.height=15;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,15);l.addColorStop(0,'#fff6e6');l.addColorStop(.35,'#e9e6dc');l.addColorStop(1,'#8f9a9a');g.fillStyle=l;g.fillRect(0,0,12,15)
 g.fillStyle='#fffaf0';g.beginPath();g.arc(4,5,2,0,7);g.fill();g.fillStyle='rgba(116,120,112,.75)';g.fillRect(1,9,6,4);g.fillStyle='rgba(108,126,104,.7)';g.fillRect(8.4,7.4,2.2,3);g.fillStyle='rgba(140,112,90,.7)';g.fillRect(9,10,1.4,2)
 a.imageSmoothingEnabled=true;a.imageSmoothingQuality='high';a.drawImage(c,0,0,w,h);for(let x=0;x<w;x+=6){a.fillStyle='rgba(255,255,255,.07)';a.fillRect(x,0,2,h);a.fillStyle='rgba(20,34,40,.07)';a.fillRect(x+3,0,2,h)}})})})()
const look=o=>{const h=homes[o.home??7];return {...h,wood:grain[o.home??7],cloth:dyed(h.fabric),spot:dyed(h.accent)}}

// ---- Small things.
const mug=(p,x,y,z,m=china)=>{cyl(p,m,x,y+.045,z,.038,.032,.09,18);ring(p,m,x+.045,y+.048,z,.022,.006,0,tau,16)}
const plate=(p,x,y,z,r=.13)=>lathe(p,china,[[0,0],[r*.6,0],[r,.016],[r,.02],[r*.6,.006],[0,.006]],x,y,z,28)
const candle=(p,x,y,z)=>{cyl(p,paper,x,y+.05,z,.026,.026,.1,14);oval(p,flame,x,y+.118,z,.007,.016,.007)}
const bowl=(p,x,y,z,k=0,r=.15)=>{lathe(p,glaze[k%5],[[0,0],[r*.45,0],[r*.82,r*.3],[r,r*.62],[r*.95,r*.62],[r*.76,r*.32],[0,r*.1]],x,y,z,32);for(let i=0;i<6;i++){const a=i*1.1;oval(p,fruit[(i+k)%4],x+cos(a)*r*.46*(i<5),y+r*(i<5?.52:.86),z+sin(a)*r*.46*(i<5),r*.27,r*.26,r*.27)}}
const boot=(p,x,z,yaw)=>{const g=group(p,x,0,z);g.rotation.y=yaw;rounded(g,sole,0,.015,.02,.1,.03,.28,.01);rounded(g,leather,0,.07,.03,.092,.1,.25,.04);cyl(g,leather,0,.17,-.05,.052,.046,.2,16)}
const tablet=(p,m,x,y,z,yaw)=>{const g=group(p,x,y,z);g.rotation.y=yaw;rounded(g,gloss,0,.005,0,.2,.01,.28,.004);const s=panel(g,m,0,.0112,0,.25,.17,-q);s.rotation.z=q}
// A chair for the table: a bent back of plywood on turned legs, with a pad on the seat. It faces -z.
const bent=new T.CylinderGeometry(.235,.225,.2,22,1,true,-1.05,2.1),bentIn=new T.CylinderGeometry(.223,.213,.2,22,1,true,-1.05,2.1).scale(-1,1,1)
function diner(p,wood,fabric,x,z,yaw){
 const g=group(p,x,0,z);g.rotation.y=yaw;stuffed(g,fabric,.44,.055,.42,{y:.465,z:-.01,e:5,seam:null});rounded(g,wood,0,.43,-.01,.43,.022,.41,.01)
 for(const s of [-1,1]){pipe(g,wood,[s*.16,.43,-.16],[s*.2,.005,-.21],.018,.011);pipe(g,wood,[s*.165,.43,.15],[s*.205,.005,.23],.018,.011);pipe(g,wood,[s*.165,.4,.15],[s*.185,.74,.2],.014)}
 mesh(g,bent,wood,0,.76,.02);mesh(g,bentIn,wood,0,.76,.02);for(const y of [.66,.86])curve(g,wood,Array.from({length:9},(_,i)=>{const a=-1.05+i*.2625;return [sin(a)*(.229+(y-.76)*.05),y,.02+cos(a)*(.229+(y-.76)*.05)]}),.007,20)
 shadow(g,0,0,.75,.75,shadowMat)
}
// The ship in small, on a stand: saucer, neck, hull and engines from turned pieces.
export function shipmodel(p,x,y,z,k=.4,yaw=.6){
 const g=group(p,x,y,z);g.rotation.y=yaw;g.scale.setScalar(k);lathe(g,rim,[[0,0],[.42,0],[.42,.05],[.1,.08],[0,.08]],0,0,.1,40);pipe(g,brass,[0,.05,.1],[0,.62,.16],.018)
 const hull=rim;lathe(g,hull,[[0,.86],[.16,.86],[.3,.83],[.62,.79],[.8,.765],[.82,.752],[.8,.74],[.5,.71],[.2,.68],[0,.67]],0,0,-.5,56).scale.set(1,1,1.06);lathe(g,pearl,[[0,.9],[.1,.885],[.14,.855],[0,.85]],0,0,-.42,24)
 const body=mesh(g,new T.CapsuleGeometry(.13,.86,6,24).rotateX(q),hull,0,.6,.5);body.scale.set(1,.82,1);for(const s of [-1,1]){const n=mesh(g,new T.CapsuleGeometry(.072,.92,6,20).rotateX(q),hull,s*.56,.84,.92);void n;oval(g,glowLine,s*.56,.84,.4,.062,.062,.05);box(g,cool,s*.6,.84,.95,.05,.02,.6);const b=box(g,hull,s*.33,.7,.68,.58,.026,.2);b.rotation.z=s*.5}
 return g
}
function monitor(p,m,x,y,z,yaw=0,w=.72){const g=group(p,x,y,z);g.rotation.y=yaw;cyl(g,rim,0,.008,0,.11,.12,.016,28);pipe(g,rim,[0,.01,-.02],[0,.2,-.04],.012);const s=group(g,0,.2+w*.3,0);s.rotation.x=-.06;rounded(s,gloss,0,0,-.012,w+.03,w*.56+.03,.022,.009);panel(s,m,0,0,.0005,w,w*.56);return g}

// ---- Fitted units.
export const homeFit={
 berth(p,o){const h=look(o);berth(p,{w:o.w,cover:h.cover,accent:h.spot,head:dyed(h.head),wood:h.wood,seed:o.home??3})},
 settee(p,o){const h=look(o);settee(p,{long:o.long,fabric:h.cloth,accent:h.spot,chaise:(o.chaise||0)*(o.out||1),seed:(o.home??3)+1})},
 solid(){},floorlamp(p){floorlamp(p)},arclamp(p){arclamp(p)},
 // The washroom comes as one unit, closed on all sides, its light showing through frosted glass.
 washroom(p,o){
  const {wood}=look(o),W=2.88,H=2.79,z=1.4,g=o.out||1,door=-g*.5
  const clad=(q,w,h,x,y)=>{const n=max(1,round(w/.46));for(let i=0;i<n;i++)rounded(q,wood,x+((i+.5)/n-.5)*w,y,0,w/n-.006,h,.024,.006)}
  box(p,ink,0,H/2,z-.03,W-.02,H-.02,.02);box(p,ink,g*(W/2-.03),H/2,0,.02,H-.02,2.8);box(p,ink,0,.05,0,W-.06,.1,2.74)
  const a=group(p,0,0,z),l=door-.47+W/2,r=W/2-door-.47;clad(a,l,H-.12,-W/2+l/2,H/2+.05);clad(a,r,H-.12,W/2-r/2,H/2+.05);clad(a,.92,H-2.24,door,(H+2.2)/2)
  rounded(a,pearl,door,1.13,.004,.88,2.1,.034,.01);box(a,ink,door+g*.36,1.02,.026,.05,.16,.012);curve(a,brass,[[door+g*.36,1.02,.03],[door+g*.36,1.02,.07],[door+g*.25,1.02,.075]],.009);box(a,cool,door+g*.36,1.128,.0325,.022,.005,.003)
  const b=group(p,g*W/2,0,0);b.rotation.y=g*q;clad(b,.5,H-.12,g*-1.14,H/2+.05);clad(b,.5,H-.12,g*1.14,H/2+.05);clad(b,1.78,H-2.44,0,(H+2.4)/2);rounded(b,rim,0,1.26,0,1.8,2.3,.03,.01);for(const s of [-1,1])panel(b,frost(),s*.425,1.26,.017,.83,2.2)
  rounded(p,wood,g*(W/2-.012),H/2+.05,z-.012,.05,H-.12,.05,.02)
 },
 closet(p,o){
  const {wood,home,accent,fabric}={...look(o),home:o.home??1},L=o.long,H=2.72,n=round(L/.6),w=L/n,open=(home*5+1)%n,front=home%3===1?ash:pearl
  box(p,ink,0,.04,-.02,L-.04,.08,.54);box(p,wood,0,H/2,-.3,L,H,.02);for(let i=0;i<=n;i++)box(p,wood,-L/2+.012+i*(L-.024)/n,H/2+.04,0,.024,H-.08,.6);for(const y of [H-.015,.095])box(p,wood,0,y,0,L,.03,.6)
  for(let i=0;i<n;i++){
    const x=-L/2+(i+.5)*w
    if(i!==open){rounded(p,front,x,H/2+.03,.312,w-.006,H-.13,.022,.006);box(p,brass,x+(i%2?-1:1)*(w/2-.055),1.16,.328,.012,.46,.014);continue}
    box(p,wood,x,2.2,0,w-.03,.022,.56);pipe(p,brass,[x-w/2+.02,2.08,0],[x+w/2-.02,2.08,0],.01);const wear=[fabric,0x2b323c,accent,0x5d6d7c,0x8d7f6c]
    for(let k=0;k<6;k++){const g=group(p,x-w/2+.07+k*(w-.14)/5,2.02,0);g.rotation.y=.1*sin(k*4+home);garment(g,dyed(wear[(k*2+home)%5]),k);pipe(g,brass,[0,0,0],[0,.07,0],.004)}
    for(const [k,y] of [[0,.24],[1,.52]]){rounded(p,wood,x,y,.02,w-.034,.26,.54,.01);box(p,brass,x,y+.05,.296,.14,.012,.012)}
    for(let k=0;k<3;k++)stuffed(p,dyed(wear[(k+home)%5]),.34,.06,.3,{x:x-.06,y:2.245+k*.055,e:7,seed:k,seam:null});downlight(p,x,2.186,.14,0,w*.5)
  }
 },
 // Somewhere to sit and take your boots off.
 hooks(p,o){
  const {wood,spot,accent,fabric}=look(o);rounded(p,wood,0,1.72,-.155,.9,.17,.022,.006);for(let i=0;i<4;i++)cyl(p,brass,-.33+i*.22,1.72,-.11,.013,.011,.08,14,q)
  garment(group(p,-.33,1.68,-.09),dyed([fabric,0x2b323c,0x54606c][(o.home??0)%3]),1).rotation.y=0;over(p,loose(accent),[[0,.02],[.016,.3],[.02,.72]].map(([x,y])=>[x,-y]),.17,{x:.12,y:1.71,z:-.09,yaw:-q,ripple:.012,seed:3})
  const bag=group(p,.35,1.3,-.08);stuffed(bag,leather,.3,.12,.26,{rx:q,e:4.5,seam:null});curve(bag,leather,[[-.1,.12,0],[-.07,.36,-.02],[0,.42,-.04],[.07,.36,-.02],[.1,.12,0]],.008)
  rounded(p,wood,0,.43,-.0,.92,.04,.36,.012);for(const x of [-.4,.4])rounded(p,wood,x,.21,0,.03,.42,.32,.008);stuffed(p,spot,.86,.06,.32,{y:.475,e:8,seam:null});boot(p,-.22,.0,.06);boot(p,-.08,.02,-.1)
 },
 galley(p,o){
  const {wood,home}={...look(o),home:o.home??3},L=o.long,n=round(L/.6),w=L/n,e=o.out||1,r=rng(home*17+5)
  box(p,ink,0,.05,-.03,L-.04,.1,.52);box(p,ink,0,.48,-.02,L-.01,.78,.6);for(let i=0;i<n;i++)rounded(p,home%2?pearl:wood,-L/2+(i+.5)*w,.465,.29,w-.006,.7,.022,.006);box(p,brass,0,.845,.284,L-.02,.012,.012)
  rounded(p,marble,0,.893,0,L+.012,.036,.655,.008);box(p,marble,0,1.18,-.32,L,.54,.016)
  // Cupboards above, an open shelf below them, and light on the worktop.
  for(let i=0;i<n;i++)rounded(p,pearl,-L/2+(i+.5)*w,2.4,-.15,w-.006,.76,.34,.01);box(p,wood,0,2.005,-.15,L,.024,.36);rounded(p,wood,0,1.47,-.2,L,.03,.25,.008);for(let i=0;i<n;i++)if((i+home)%2===0||n<5)downlight(p,-L/2+(i+.5)*w,1.452,-.16,0,w*.62)
  for(let x=-L/2+.16,i=0;x<L/2-.12;i++){const t=floor(r()*4);if(abs(x-e*(L/2-.36))<.34){x+=.1;continue}
    if(t===0){for(let k=0;k<3;k++)mug(p,x+k*.1,1.485,-.2,glaze[(home+k)%5]);x+=.34}else if(t===1){for(let k=0;k<6;k++)plate(p,x+.1,1.487+k*.013,-.2,.12);x+=.3}else if(t===2){for(let k=0;k<3;k++){lathe(p,glass,[[0,0],[.045,0],[.045,.13],[.036,.15]],x+k*.11,1.487,-.2,18);cyl(p,[loaf,fruit[2],paper][k],x+k*.11,1.54,-.2,.04,.04,.1,14);cyl(p,wood,x+k*.11,1.65,-.2,.038,.038,.024,16)}x+=.38}else{furnish(p,'herb',x+.12,-.2,i,.7,1.487);x+=.3}}
  // The provisioner: what the galley deck sends up arrives behind this glass.
  const u=group(p,e*(L/2-.34),1.23,-.12);rounded(u,gloss,0,.02,0,.56,.58,.38,.03);box(u,ink,0,-.05,.13,.42,.36,.16);const lamp=box(u,cool,0,.125,.2,.36,.01,.05);void lamp;panel(u,cool,0,-.05,.2101,.4,.005);mug(u,.02,-.228,.2);for(let i=0;i<4;i++)box(u,i?glowLine:cool,-.12+i*.08,.22,.191,.045,.007,.004)
  // Sink and hob.
  const s=-e*(L/2-.62);rounded(p,silver,s,.9125,.02,.5,.004,.4,.002);box(p,ink,s,.9125,.02,.45,.0065,.35);curve(p,silver,[[s,.91,-.21],[s,1.16,-.21],[s,1.25,-.14],[s,1.2,-.03],[s,1.15,-.02]],.012);cyl(p,silver,s+.1,.94,-.21,.014,.014,.06,12)
  const hob=e*(L*.5-1.02);rounded(p,gloss,hob,.914,.01,.54,.006,.46,.002);for(const [a,b,c] of [[-.13,-.09,.08],[.13,.06,.1]])ring(p,trim,hob+a,.9175,b+.01,c,.0016,q,tau,40);lathe(p,glaze[(home+1)%5],[[0,0],[.085,0],[.1,.05],[.085,.12],[.04,.15],[0,.155]],hob-.13,.917,-.08,28);curve(p,rim,[[hob-.19,1.03,-.08],[hob-.13,1.15,-.08],[hob-.07,1.03,-.08]],.006)
  const b=s+e*.62;if(L>2.8){rounded(p,wood,b,.922,.08,.4,.022,.26,.008,.12);stuffed(p,loaf,.26,.11,.12,{x:b-.03,y:.98,z:.07,ry:.2,e:3,seam:null})}bowl(p,b+(L>2.8?.0:.0),.912,-.17,home,.12)
 },
 dining(p,o){
  const {wood,cloth,home}={...look(o),home:o.home??2},R=o.seats>2?.64:.46;lathe(p,wood,[[0,.715],[R-.03,.715],[R,.728],[R-.005,.745],[0,.745]],0,0,0,56);lathe(p,wood,[[.26,0],[.25,.025],[.09,.07],[.05,.22],[.05,.6],[.12,.71]],0,0,0,36)
  for(let i=0;i<o.seats;i++){const a=i*tau/o.seats+q;diner(p,wood,cloth,sin(a)*(R+.24),cos(a)*(R+.24),a+.16*sin(i*3+home));plate(p,sin(a)*R*.62,.746,cos(a)*R*.62,.12);mug(p,sin(a+.5)*R*.66,.746,cos(a+.5)*R*.66,glaze[(home+i)%5])}
  bowl(p,.02,.746,.02,home+2,.13);candle(p,-.17,.746,.12);const y=1.86;pipe(p,rim,[0,y+.18,0],[0,o.lid||4.4,0],.004);cyl(p,brass,0,(o.lid||4.4)-.008,0,.05,.05,.016,20);if(home%2)drumShade(p,0,y,0,.24,.2);else{lathe(p,brass,[[.02,.2],[.05,.19],[.13,.1],[.2,.0],[.194,-.004],[.12,.09]],0,y-.06,0,36);oval(p,flame,0,y-.01,0,.045,.045,.045)}
  shadow(p,0,0,3,3,shadowMat)
 },
 // Something to see past: slats, reeded glass, or shelves that are full on both sides.
 screen(p,o,c){
  const {wood,home}={...look(o),home:o.home??2},L=o.long,H=2.6
  if(o.as==='slats'){rounded(p,wood,0,.05,0,L,.1,.15,.01);for(let i=0,n=round(L/.115);i<n;i++)rounded(p,wood,-L/2+.03+i*(L-.06)/(n-1),H/2+.05,0,.03,H,.12,.008);return}
  if(o.as==='glass'){for(let i=0;i<4;i++){const w=L/4,x=(i-1.5)*w;for(const s of [-1,1])box(p,rim,x+s*(w/2-.012),H/2,0,.024,H,.05);for(const y of [.015,.92,H-.012])box(p,rim,x,y,0,w,.024,.05);panel(p,reeded,x,H/2,0,w-.04,H-.04)}return}
  const cells=4,w=L/cells,r=rng(home*13+1),D=.36;for(let i=0;i<=cells;i++)box(p,wood,-L/2+.014+i*(L-.028)/cells,1.1,0,.028,2.2,D);for(let k=0;k<6;k++)box(p,wood,0,.05+k*.43,0,L,.026,D)
  for(let i=0;i<cells;i++)for(let k=0;k<5;k++){const x=-L/2+(i+.5)*w,y=.064+k*.43,t=(i*3+k*5+home)%7
    if(t<3){for(const s of [-1,1])bookrow(p,x-s*(w/2-.03),y,s*.165,w-.06-(t===1?.2:0),{seed:i*5+k*11+home+s,high:.4,deep:.155,yaw:s>0?0:PI});if(t===1)oval(p,brass,x+w/2-.12,y+.07,0,.06,.07,.06)}
    else if(t===3){lathe(p,glaze[(i+k)%5],[[0,0],[.06,0],[.1,.08],[.06,.2],[.03,.25],[.04,.27]],x-.08,y,0,26);bookpile(p,x+.12,y,0,3,{seed:i+k})}
    else if(t===4)furnish(p,'herb',x,0,i+k,.9,y)
    else if(t===5){rounded(p,linen,x,y+.13,0,w-.12,.24,.3,.03)}
    else if(k>2)shipmodel(p,x,y,0,.19,1.2);else bookpile(p,x,y,.02,5,{seed:i*3+k})}
  box(p,lightStrip,0,2.225,0,L-.1,.012,.04)
 },
 bureau(p,o,c){
  const {wood,home}={...look(o),home:o.home??2},L=o.long;rounded(p,wood,0,.735,0,L,.036,.7,.01);rounded(p,home%2?ash:pearl,-L/2+.27,.41,-.02,.5,.6,.62,.012);for(let k=0;k<3;k++){box(p,ink,-L/2+.27,.29+k*.2,.292,.49,.005,.006);box(p,brass,-L/2+.27,.36+k*.2,.296,.14,.011,.012)}for(const z of [-.28,.28])box(p,rim,L/2-.06,.36,z,.04,.72,.04);box(p,rim,L/2-.06,.03,0,.04,.03,.6)
  monitor(p,c.pick(),.05,.753,-.12,.0,.78);tablelamp(p,L/2-.2,.753,-.18,glaze[home%5]);tablet(p,c.screens.habitat,.42,.753,.14,-.2);mug(p,-.42,.753,.05,glaze[(home+3)%5]);bookpile(p,-L/2+.26,.753,-.14,4,{seed:home});for(let i=0;i<4;i++)box(p,paper,-.62+i*.02,.7545+i*.0015,.14,.2,.001,.28,0,.1*i-.12);cyl(p,glaze[(home+2)%5],.66,.8,-.22,.035,.035,.095,18);for(let i=0;i<4;i++)pipe(p,[brass,ink,rim,brass][i],[.66,.76,-.22],[.655+.014*i,.93,-.225+.012*(i%3)],.004)
 },

 // ---- What people bring along.
 greenery(p,o){
  const L=o.long,r=rng(9);rounded(p,ivory,0,.24,0,L,.42,.44,.05);box(p,oak,0,.455,0,L+.02,.02,.47);box(p,soil,0,.47,0,L-.1,.012,.36);for(let i=0;i<4;i++){const x=(i-1.5)*L/4;bed(p,[x,.46,0],{seed:i+2,tall:.34+.12*(i%2),n:20,spread:.5}).scale.z=.42}
  furnish(p,'herb',-L*.36,.02,1,1.6,.47);furnish(p,'herb',L*.12,.0,2.4,1.9,.47);furnish(p,'herb',L*.4,.03,4,1.4,.47);lathe(p,steel,[[0,0],[.08,0],[.085,.02],[.075,.17],[.04,.19]],L/2+.16,.0,.1,24);curve(p,steel,[[L/2+.23,.05,.1],[L/2+.34,.12,.1],[L/2+.4,.22,.1]],.011);curve(p,steel,[[L/2+.09,.17,.1],[L/2+.05,.28,.1],[L/2+.16,.27,.1],[L/2+.18,.18,.1]],.008);void r
 },
 cello(p,o){
  const g=group(p,0,.26,0);g.rotation.set(-.2,0,0)
  const s=new T.Shape(),R=[[.075,.0],[.17,.02],[.222,.1],[.215,.2],[.165,.265],[.142,.3],[.128,.35],[.134,.41],[.152,.44],[.176,.5],[.172,.6],[.13,.69],[.05,.735]];s.moveTo(0,0);s.splineThru(R.map(a=>new T.Vector2(...a)));s.lineTo(0,.735);s.splineThru(R.slice().reverse().map(([x,y])=>new T.Vector2(-x,y)));s.lineTo(0,0)
  const f=(depth,bevel)=>{const k=new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel*.6,bevelSegments:4,curveSegments:20});k.translate(0,0,-depth/2);return creased(k)};mesh(g,f(.1,.012),varnish);const top=mesh(g,f(.002,.012),spruce,0,.004,.058);top.scale.set(.985,.985,1)
  for(const k of [-1,1])curve(g,ink,[[k*.07,.38,.074],[k*.082,.36,.0745],[k*.074,.32,.0745],[k*.09,.27,.0745],[k*.1,.25,.074]],.0042,20)
  rounded(g,ink,0,.74,.1,.05,.62,.018,.006);rounded(g,varnish,0,.9,.066,.042,.36,.045,.015);const scroll=group(g,0,1.12,.05);curve(scroll,varnish,[[0,-.06,.02],[0,.02,.01],[0,.08,-.02],[0,.1,-.055],[0,.07,-.075],[0,.05,-.05]],.017);for(let i=0;i<4;i++)pipe(scroll,ink,[(i%2?-1:1)*.075,-.03+i*.022,.01],[0,-.03+i*.022,.01],.006)
  rounded(g,spruce,0,.3,.1,.1,.075,.01,.003);rounded(g,ink,0,.13,.096,.055,.2,.014,.006);for(let i=0;i<4;i++)pipe(g,silver,[(i-1.5)*.011,.22,.106],[(i-1.5)*.007,1.08,.112],.0011);pipe(g,steel,[0,.0,0],[0,-.27,.03],.005)
  // On its stand, with the bow in reach and the part open.
  if(!o.played){for(const k of [-1,1])pipe(p,rim,[k*.02,.36,-.16],[k*.3,.01,-.3],.011);pipe(p,rim,[0,.36,-.16],[0,.01,.2],.011);pipe(p,rim,[0,.34,-.16],[0,.92,-.2],.011);curve(p,rim,[[-.09,.92,-.08],[-.05,.92,-.18],[.05,.92,-.18],[.09,.92,-.08]],.011)}
  const m=group(p,o.played?-.42:-.95,0,o.played?.62:.35);m.rotation.y=o.played?PI-.3:.7;for(let i=0;i<3;i++){const a=i*tau/3;pipe(m,rim,[0,.3,0],[sin(a)*.26,.01,cos(a)*.26],.007)}pipe(m,rim,[0,.2,0],[0,1.02,0],.009);const d=group(m,0,1.12,0);d.rotation.x=-.32;rounded(d,rim,0,0,-.012,.5,.33,.012,.004);box(d,rim,0,-.165,.02,.5,.012,.05);for(const k of [-1,1])panel(d,score(),k*.118,0,.0,.225,.3);shadow(p,0,0,1.4,1.4,shadowMat)
 },
 spyglass(p){
  const h=1.32;for(let i=0;i<3;i++){const a=i*tau/3+.5;pipe(p,oak,[sin(a)*.05,h,cos(a)*.05],[sin(a)*.44,.02,cos(a)*.44],.017);cyl(p,brass,sin(a)*.44,.012,cos(a)*.44,.022,.026,.024,14);pipe(p,brass,[0,.66,0],[sin(a)*.24,.62,cos(a)*.24],.006)}lathe(p,brass,[[.06,0],[.07,.03],[.04,.06],[.035,.14],[0,.14]],0,h-.02,0,24)
  const g=group(p,0,h+.16,0);g.rotation.x=-.5;cyl(g,white,0,0,.12,.052,.052,.92,28,q);cyl(g,brass,0,0,.66,.064,.064,.2,28,q);cyl(g,ink,0,0,.763,.055,.055,.004,28,q);for(const z of [-.3,.1,.5])ring(g,brass,0,0,z,.054,.006,0,tau,30);cyl(g,brass,0,0,-.42,.034,.034,.2,22,q);pipe(g,brass,[0,0,-.5],[0,.09,-.56],.02);cyl(g,ink,0,.105,-.568,.024,.02,.03,18);cyl(g,brass,.0,.092,-.06,.012,.012,.3,14,q);for(const s of [-1,1])cyl(g,brass,s*.05,0,-.44,.018,.018,.014,16).rotation.z=q
  shadow(p,0,0,1.3,1.3,shadowMat)
 },
 chess(p,o){
  const {wood}=look(o);rounded(p,wood,0,.7,0,.72,.04,.72,.012);for(const x of [-.3,.3])for(const z of [-.3,.3])pipe(p,wood,[x*.9,.69,z*.9],[x,.01,z],.018,.012)
  panel(p,board(),0,.7212,0,.5,.5,-q);const man=(m,x,z,t)=>{const h=[.05,.075,.09,.105][t];lathe(p,m,[[0,0],[.019,0],[.019,.008],[.009,.018],[.007,h*.55],[.014,h*.66],[.007,h*.72],[t===3?.013:.011,h*.86],[0,h]],x,.722,z,12);if(t===3)box(p,m,x,.722+h+.008,z,.004,.018,.012)}
  const at=(i,j)=>[(i-3.5)*.0585,(j-3.5)*.0585];for(const [m,list] of [[china,[[0,0,1],[2,0,1],[3,0,3],[4,0,2],[7,0,1],[0,1,0],[1,1,0],[2,3,0],[3,2,0],[5,1,0],[6,1,0],[5,2,1]]],[ink,[[0,7,1],[1,7,1],[4,7,3],[3,6,2],[7,7,1],[0,6,0],[1,5,0],[3,4,0],[4,5,0],[6,6,0],[7,6,0],[5,5,1]]]])for(const [i,j,t] of list)man(m,...at(i,j),t)
  mug(p,.29,.72,-.3,glaze[1]);mug(p,-.29,.72,.3,glaze[0]);shadow(p,0,0,1.3,1.3,shadowMat)
 },
 easel(p,o){
  for(const s of [-1,1])pipe(p,oak,[s*.32,.01,.24],[s*.05,1.92,-.06],.016);pipe(p,oak,[0,1.7,-.06],[0,.01,-.46],.015);rounded(p,oak,0,.72,.17,.76,.03,.08,.008);pipe(p,oak,[-.23,.62,.16],[.23,.62,.16],.012)
  const g=group(p,0,1.24,.115);g.rotation.x=-.155;rounded(g,paper,0,0,0,.92,.94,.03,.005);painting(g,4,0,0,.0155,.9,.92);pipe(p,oak,[0,1.6,.0],[0,1.86,-.05],.014)
  // A sheet on the floor to keep the wood clean. It has seen some use.
  const s=panel(p,dropcloth(),.05,.014,.35,2.3,1.9,-q);s.rotation.z=.12;shadow(p,0,0,1.2,1.2,shadowMat)
 },
 paints(p){
  rounded(p,oak,0,.72,0,.72,.03,.46,.01);rounded(p,oak,0,.32,0,.68,.02,.42,.008);for(const x of [-.32,.32])for(const z of [-.19,.19]){box(p,oak,x,.38,z,.03,.68,.03);cyl(p,rubber,x,.025,z,.025,.025,.018,14).rotation.z=q}const r=rng(5)
  for(let i=0;i<7;i++){const x=-.28+i*.085,z=-.15+.04*(i%2);cyl(p,glass,x,.775,z,.026,.026,.08,16);cyl(p,tubes[i%6],x,.76,z,.024,.024,.05,14)}for(let i=0;i<6;i++){const g=group(p,.24,.735,.05);g.rotation.set((r()-.5)*.5,0,(r()-.5)*.5);pipe(g,oak,[0,0,0],[0,.27,0],.004);rounded(g,tubes[i],0,.29,0,.012,.04,.008,.003)}cyl(p,steel,.24,.785,.05,.045,.04,.1,20)
  const pal=mesh(p,new T.CylinderGeometry(.17,.17,.008,36),oak,-.08,.742,.08);pal.scale.z=.72;for(let i=0;i<8;i++){const a=i*.62;oval(p,tubes[i%6],-.08+cos(a)*.12,.748,.08+sin(a)*.08,.022,.006,.018)}for(let i=0;i<5;i++)rounded(p,tubes[i],-.2+i*.1,.345,.04*(i%2),.035,.03,.13,.01)
 },
 canvases(p){for(const [i,x,w,h,t] of [[0,-.3,.8,1.05,.16],[2,.22,.9,.62,.2],[1,-.12,.6,.6,.27]]){const g=group(p,x,0,-.15+.09*(t*10-1.6));g.rotation.x=-t;rounded(g,paper,0,h/2,0,w,h,.03,.005);painting(g,i,0,h/2,.0155,w-.02,h-.02)}},
 craftbench(p,o,c){
  const L=o.long;rounded(p,oak,0,.87,0,L,.05,.72,.012);for(const x of [-L/2+.3,L/2-.3])rounded(p,ash,x,.42,-.02,.52,.84,.62,.012);for(const x of [-L/2+.3,L/2-.3])for(let k=0;k<4;k++){box(p,ink,x,.2+k*.18,.292,.5,.005,.006);box(p,brass,x,.27+k*.18,.296,.16,.011,.012)}rounded(p,rim,0,1.5,-.33,L,.9,.02,.006);rounded(p,oak,0,2.06,-.24,L,.03,.24,.008)
  for(let i=0;i<13;i++){const x=-L/2+.24+i*.13;if(x>.2)break;const h=.16+.06*(i%3);pipe(p,i%3?steel:rim,[x,1.4,-.3],[x,1.4+h,-.3],.007);rounded(p,[glaze[1],ink,glaze[3]][i%3],x,1.36,-.3,.022,.1,.022,.007)}for(let i=0;i<5;i++){rounded(p,[glaze[0],glaze[1],glaze[3],ash,glaze[4]][i],L/2-.24-i*.2,1.28,-.25,.17,.13,.15,.02);rounded(p,[glaze[3],ash,glaze[0],glaze[4],glaze[1]][i],L/2-.24-i*.2,1.46,-.25,.17,.13,.15,.02)}
  drone(p,-.35,.92,.02,.3);drone(p,L/2-.5,2.09,-.24,.9);shipmodel(p,-L/2+.5,2.08,-.22,.36,1.3);shipmodel(p,.1,2.08,-.22,.28,.9);monitor(p,c.pick(),L/2-.55,.895,-.16,-.25,.6);tablet(p,c.screens.engine,.35,.895,.12,.3);mug(p,.75,.895,.2,glaze[1])
  curve(p,rim,[[-L/2+.35,.9,-.24],[-L/2+.35,1.3,-.2],[-L/2+.62,1.5,.0],[-L/2+.86,1.38,.08]],.009);cyl(p,rim,-L/2+.88,1.36,.09,.09,.1,.03,28);cyl(p,flame,-L/2+.88,1.344,.09,.075,.075,.004,24);const lens=ring(p,rim,-.02,1.12,.14,.075,.007,0,tau,30);lens.rotation.x=-.9;curve(p,rim,[[.12,.9,-.1],[.14,1.1,0],[.05,1.16,.1]],.006)
 },
 training(p,o){
  const {spot,accent}=look(o);stuffed(p,spot,1.9,.026,.72,{y:.014,e:9,seam:null});stuffed(p,dyed(accent),.14,.14,.62,{x:-.7,y:.09,z:-.62,e:2.4,seam:null});for(const [i,x,k] of [[0,1.15,1],[1,1.42,1.2],[2,1.74,1.4]]){lathe(p,[glaze[0],ink,glaze[1]][i],[[0,0],[.05*k,.004],[.085*k,.05*k],[.085*k,.09*k],[.05*k,.145*k],[0,.16*k]],x,0,-.66,26);curve(p,rim,[[x-.04*k,.13*k,-.66],[x-.052*k,.2*k,-.66],[x,.235*k,-.66],[x+.052*k,.2*k,-.66],[x+.04*k,.13*k,-.66]],.011*k)}
  for(let i=0;i<4;i++){const x=1.1+i*.2;for(const s of [-1,1])cyl(p,rubber,x,.05,-.95+s*.09,.048+.006*i,.048+.006*i,.06,16,q);pipe(p,steel,[x,.05,-1.02],[x,.05,-.88],.012)}over(p,loose(0xe4e8ea),[[-.3,.02],[-.1,.035],[.12,.03],[.3,.022]],.34,{x:.55,z:-.5,yaw:.3,ripple:.006});cyl(p,glaze[0],.98,.12,.2,.034,.036,.22,18);cyl(p,steel,.98,.245,.2,.022,.03,.03,16)
 }
}
const reeded=new T.MeshPhysicalMaterial({color:0xdcebf0,roughness:.38,metalness:0,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,normalScale:new T.Vector2(.7,.7),normalMap:(()=>{const m=paint(64,8,(a,w,h)=>{for(let x=0;x<w;x++){const s=cos(x/w*tau*2);a.fillStyle='rgb('+round(128-s*88)+',128,'+round(200+40*abs(sin(x/w*tau*2)))+')';a.fillRect(x,0,1,h)}});m.colorSpace=T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(16,1);return m})()})
const tubes=[0x2d5f8f,0xc2452d,0xe0a52e,0x3f7d5a,0xf0ece0,0x2a2430].map(c=>finish(c,0,.4))
const score=(()=>{let m;return ()=>m??=finish(0xffffff,0,.95,{map:paint(256,352,(a,w,h)=>{const r=rng(3);a.fillStyle='#efe9da';a.fillRect(0,0,w,h);a.strokeStyle='#4a463e';a.fillStyle='#2a2824';for(let j=0;j<8;j++){const y=34+j*40;a.lineWidth=.8;for(let k=0;k<5;k++){a.beginPath();a.moveTo(18,y+k*5);a.lineTo(w-18,y+k*5);a.stroke()}for(let x=34;x<w-24;x+=11+r()*13){const k=y+r()*20;a.beginPath();a.ellipse(x,k,3.2,2.4,-.4,0,7);a.fill();a.lineWidth=1.2;a.beginPath();a.moveTo(x+3,k);a.lineTo(x+3,k-15);a.stroke()}}})})})()
const board=(()=>{let m;return ()=>m??=finish(0xffffff,0,.4,{map:paint(256,256,(a,w)=>{a.fillStyle='#3a2417';a.fillRect(0,0,w,w);for(let i=0;i<8;i++)for(let j=0;j<8;j++){a.fillStyle=(i+j)%2?'#4a2d1b':'#d5b27c';a.fillRect(9+i*29.75,9+j*29.75,29.75,29.75)}})})})()
const dropcloth=(()=>{let m;return ()=>m??=finish(0xffffff,0,1,{map:paint(512,420,(a,w,h)=>{const r=rng(14);a.fillStyle='#d9d3c4';a.fillRect(0,0,w,h);for(let i=0;i<900;i++){a.fillStyle='rgba(90,80,66,'+.05*r()+')';a.fillRect(r()*w,r()*h,20+r()*60,1)}for(let i=0;i<240;i++){a.fillStyle=['#2d5f8f','#c2452d','#e0a52e','#3f7d5a','#f4f1e8','#2a2430'][floor(r()*6)];a.globalAlpha=.75;const s=1+r()**4*13;a.beginPath();a.ellipse(w/2+(r()-.5)*w*.8*(.4+r()*.6),h/2+(r()-.5)*h*.8*(.4+r()*.6),s,s*(.6+r()*.5),r()*3,0,7);a.fill()}})})})()
function drone(p,x,y,z,yaw){const g=group(p,x,y+.05,z);g.rotation.y=yaw;rounded(g,white,0,.03,0,.17,.06,.23,.025);oval(g,gloss,0,.02,-.11,.03,.03,.02);for(const a of [-1,1])for(const b of [-1,1]){pipe(g,rim,[a*.06,.035,b*.07],[a*.17,.05,b*.16],.008);ring(g,glaze[1],a*.19,.05,b*.18,.085,.008,q,tau,32);cyl(g,rim,a*.19,.045,b*.18,.016,.016,.035,12);box(g,ink,a*.19,.056,b*.18,.15,.003,.014,0,a+b*.4);pipe(g,rim,[a*.06,0,b*.06],[a*.075,-.045,b*.08],.004)}}

// ---- The rooms.
// A wall lined with cloth-covered boards, on the side its yaw looks to.
function lining(p,x,z,w,yaw,m,wood,high=4.1){
 const g=group(p,x,0,z),n=max(1,round(w/1.22)),k=w/n;g.rotation.y=yaw;box(g,joint,0,high/2,.13,w,high,.006);for(let i=0;i<n;i++)rounded(g,m,(i+.5)*k-w/2,(high+.12)/2,.136,k-.01,high-.12,.024,.007);box(g,wood,0,.06,.138,w,.12,.034)
}
// A lowered ceiling. With `wood` its underside is slatted, else it is laid with smooth boards; either
// way there is a dark gap between one and the next.
export function lid(p,x0,x1,z0,z1,y,wood){
 const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;rounded(p,pearl,x,y+.11,z,w,.2,d,.03)
 if(!wood){const n=max(1,round((w-.12)/1.24)),m=max(1,round((d-.12)/1.66)),a=(w-.12)/n,b=(d-.12)/m;box(p,joint,x,y+.004,z,w-.11,.006,d-.11);for(let i=0;i<n;i++)for(let j=0;j<m;j++)box(p,plaster,x+(i+.5-n/2)*a,y-.001,z+(j+.5-m/2)*b,a-.014,.014,b-.014);return}
 const across=w<d,n=round((across?w:d)/.1);for(let i=0;i<n;i++){const t=((i+.5)/n-.5)*((across?w:d)-.14);across?box(p,wood,x+t,y-.012,z,.058,.05,d-.1):box(p,wood,x,y-.012,z+t,w-.1,.05,.058)}box(p,ink,x,y+.008,z,w-.09,.006,d-.09)
}
// Along the edge of a lowered ceiling, light that is thrown up onto the one above it. (ix,iz) points away from the edge.
export function cove(p,x0,z0,x1,z1,y,ix,iz){
 const w=abs(x1-x0),d=abs(z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;box(p,pearl,x+ix*.02,y+.25,z+iz*.02,w||.03,.1,d||.03);box(p,lightStrip,x+ix*.13,y+.218,z+iz*.13,w||.07,.014,d||.07)
}
export function cabin(p,r,c){
 const h=homes[r.home],s=r.x[0]<0?-1:1,plan=planOf(h),{at,turn}=onto(h,s,r.z[0]),wood=grain[r.home],m=dyed(h.wall),[z0,z1]=r.z,near=s*2.75,far=s*(2.75+DEPTH),cx=(near+far)/2
 // Boards on the three inner walls, left out round the door.
 lining(p,cx,z0,DEPTH-.2,0,m,wood);lining(p,cx,z1,DEPTH-.2,PI,m,wood);for(const [a,b] of [[z0+.12,z0+3.78],[z0+6.22,z1-.12]])lining(p,near,(a+b)/2,b-a,s*q,m,wood)
 const high=(a,b)=>{const l=plan.lids.find(([a0,a1,b0,b1])=>a>=a0-.01&&a<=a1+.01&&b>=b0-.01&&b<=b1+.01);return l?.[4]??2.8}
 for(const [a0,a1,b0,b1,y,w] of plan.lids){const [x0,za]=at(a0+(a0?0:.1),b0),[x1,zb]=at(a1,b1);lid(p,min(x0,x1),max(x0,x1),max(z0+.1,min(za,zb)),min(z1-.1,max(za,zb)),y,w&&wood)}
 for(const [a,b,a2,b2] of plan.coves){const [x0,za]=at(a,b),[x1,zb]=at(a2,b2),flat=a===a2,y=high(flat?a-.1:(a+a2)/2,flat?(b+b2)/2:b+(b<5?-.1:.1)),up=h.flip?-1:1;cove(p,x0,za,x1,zb,y,flat?-s:0,flat?0:up*(b<5?-1:1))}
 for(const [a,b,y] of plan.slots){const [x,z]=at(a,b);downlight(p,x,y-(plan.lids.some(l=>l[4]===y&&l[5])?.038:0),z,b>2&&b<8?0:0,.55)}
 if(plan.line){const [a,b]=plan.line,[x0,z]=at(a,5),[x1]=at(b,5);lightline(p,x0,z,x1,z,(plan.lids[0][5]?2.762:2.79))}
 // A sill at the height of a seat, curtains drawn aside in front of it, and their rail.
 box(p,wood,far-s*.33,.69,(z0+z1)/2,.26,.035,WIDE);box(p,pearl,far-s*.29,.35,(z0+z1)/2,.16,.66,WIDE);pipe(p,brass,[far-s*.53,4.0,z0+.14],[far-s*.53,4.0,z1-.14],.014)
 const cur=loose(h.curtain);for(const [b,w] of [[.56,.82],[3.33,.36],[6.67,.36],[9.44,.82]])drapes(p,cur,far-s*.53,z0+b,w,3.98,{yaw:q,seed:b})
 for(const [a,b,w,d,plain] of plan.rugs){const [x,z]=at(a,b);if(plain)rug(p,x,z,w,d,'field',[h.cover,h.wall,h.accent]);else rug(p,x,z,w,d,...h.rug,h.flip?PI:0)}
 for(const [a,b,yaw,k,w] of plan.art){const [x,z]=at(a,b),g=group(p,x,1.72,z);g.rotation.y=turn(yaw);const f=group(g,0,0,.16);picture(f,k+r.home,w)}
 // Beside the door: the cabin's own panel, and the light switch every cabin has.
 {const [x,z]=at(.17,h.plan%2?6.55:3.45),g=group(p,x,1.48,z);g.rotation.y=s*q;rounded(g,gloss,0,0,0,.44,.3,.03,.012);panel(g,c.screens.habitat,0,0,.016,.4,.2);rounded(g,pearl,.32,0,0,.09,.14,.02,.008);box(g,cool,.32,.03,.0105,.02,.006,.002)}
}
const WIDE=9.7
