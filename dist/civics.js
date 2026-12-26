// What stands in the districts of Concord and nowhere on the ship: the light models of the city
// and the stars, the yard's arms and the hull they are building, the great telescope, market
// stalls. Same form as outfit.js: one builder per kind of thing, drawn at the origin.
import {T,V,PI,tau,group,mesh,box,rounded,cyl,ring,pipe,oval,panel,halo,lit,finish,paint,ivory,ink,rim,trim,silver,ice,gold,sign,bake,rng} from './art.js'
import {furnish} from './dress.js'
import {cloth,serviceDeck} from './materials.js'
import {walnut,pearl,ash,gloss,glowLine,lightStrip,shadow,shadowMat} from './joinery.js'
import {lathe,curve,screenOn,rubber,brass,steel,warm,glass,gravel,tan} from './props.js'
import {meadow,bed} from './flora.js'
import {dress} from './gallery.js'
import {hoops,discs,hoop,core,gate,R,plots,frameOf,add,berth} from './concord.js'
import {districts} from './districts.js'
import {ASHORE} from './floors.js'
import {stars,charted,linked,plot} from './stars.js'
const {sin,cos,abs,max,min}=Math,q=PI/2
const beam=(color,opacity=1)=>new T.LineBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
const lines=(p,pts,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));const o=new T.LineSegments(g,m);o.userData.keep=true;p.add(o);return o}
const circle=(at,a,b,r,n=72)=>Array.from({length:n},(_,i)=>[i,i+1].map(k=>add(add(at,a,r*cos(k/n*tau)),b,r*sin(k/n*tau)))).flat()
// A name in light that always faces you.
function label(p,text,x,y,z,size=.34,color='#dff1ff'){
 const map=paint(512,96,(a,w,h)=>{a.clearRect(0,0,w,h);a.fillStyle=color;a.font='600 50px "Inter Tight",sans-serif';a.textAlign='center';a.textBaseline='middle';a.shadowColor='rgba(40,120,220,.9)';a.shadowBlur=14;a.fillText(text,w/2,h/2)})
 const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));o.position.set(x,y,z);o.scale.set(size*5.33,size,1);o.userData.keep=true;p.add(o);return o
}
// The round plinth a model of light stands on.
function plinth(p,r,c,screens){
 lathe(p,pearl,[[0,0],[r*.94,0],[r*.8,.1],[r*.7,.55],[r*.98,.8],[r,.86],[r,.92],[r*.92,.94],[0,.94]],0,0,0,96);cyl(p,gloss,0,.94,0,r*.9,r*.9,.02,96);ring(p,glowLine,0,.955,0,r*.905,.018);ring(p,glowLine,0,.44,0,r*.735,.014);ring(p,silver,0,.89,0,r+.01,.03)
 screens.forEach((m,i)=>{const a=i/screens.length*tau+.4,g=group(p,sin(a)*r*.955,.98,cos(a)*r*.955);g.rotation.y=a;panel(g,m,0,.012,0,.62,.31,-q)})
}
const civil=[0x9a4a3c,0xc9bfa8,0x3f5f78,0x5d7352,0xb58b4a,0x6a4f66].map(c=>cloth(c,1)),fruit=[0xb5402f,0xd08a2c,0x7d9a3a,0xc9b04a,0x6a3550,0x4f7a3c].map(c=>finish(c,0,.55)),primer=finish(0x8d9a86,.35,.55),bare=finish(0xa9b4bf,.9,.34),hot=lit(0xffd9a0),stripeM=lit(0x9b7a2a)

export const civicFit={
 // Concord herself in light, every tower a line. Amber is where you stand.
 citymodel(p,o,c){
  plinth(p,3.5,c,[c.boards.city.material,c.boards.berths.material,c.boards.city.material,c.boards.berths.material])
  const g=group(p,0,3.35,0),k=2.05/R;g.userData.keep=true;g.scale.setScalar(k)
  const towers=[];for(const b of plots())towers.push(b.o,add(b.o,b.up,b.h*1.25))
  lines(g,towers,beam(0x7fc4ff,.5))
  const shape=[];for(const h of hoops)for(const s of [-1,1])for(const r of [hoop.r,hoop.r+hoop.thick])shape.push(...circle(h.axis.map(v=>v*hoop.half*s),h.a,h.b,r,120))
  for(const d of discs){const f=frameOf(d.up);for(const r of [d.r,d.r*.6])shape.push(...circle(d.at,f.right,f.fwd,r,48))}
  for(let i=0;i<5;i++)shape.push(...circle([0,0,gate.z-20+i*16],[1,0,0],[0,1,0],gate.outer-(i%2)*18,48))
  lines(g,shape,beam(0x5fb0ff,.95))
  const shell=[];for(let i=0;i<8;i++){const a=i/8*PI;shell.push(...circle([0,0,0],[cos(a),0,sin(a)],[0,1,0],R,96))}for(const y of [-.7,-.35,.35,.7])shell.push(...circle([0,y*R,0],[1,0,0],[0,0,1],R*Math.sqrt(1-y*y),96));lines(g,shell,beam(0x3f8fe0,.22))
  const heart=mesh(g,new T.SphereGeometry(core.r,32,20),new T.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}));heart.userData.keep=true
  const marks=districts.map((d,i)=>{const h=halo(g,...d.site.at,46,46,0x9fe0ff,1);h.userData.keep=true;const t=label(g,d.name,...add(d.site.at,[0,1,0],46),44);return {h,t,deck:ASHORE+i}}),ship=halo(g,...berth,40,40,0xffb060,1);label(g,'Meridian',...add(berth,[0,-1,0],44),40,'#ffd9a0')
  c.keep.push({update(s,p){g.rotation.y=.5+s.t*.05;for(const m of marks){const here=m.deck===p.deck;m.h.material.color.set(here?0xffb060:0x8fd8ff);const b=(here?70:44)*(1+.16*sin(s.t*(here?4:1.6)+m.deck));m.h.scale.set(b,b,1)}const b=38+6*sin(s.t*3);ship.scale.set(b,b,1)}})
 },
 // The seven systems, the jumps between them and the course that is set.
 starmap(p,o,c){
  plinth(p,4.1,c,[c.boards.systems.material,c.boards.forecast.material,c.boards.systems.material,c.boards.forecast.material,c.boards.systems.material,c.boards.forecast.material])
  const g=group(p,.35,2.7,0);g.userData.keep=true;const at=k=>[stars[k].at[0]*.205,.52*sin(stars[k].at[0]*1.7+stars[k].at[1]),stars[k].at[1]*.27]
  const web=[];charted.forEach((a,i)=>charted.slice(i+1).forEach(b=>{if(linked(a,b))web.push(at(a),at(b))}));lines(g,web,beam(0x4fa8ff,.5))
  const floor=[];for(let r=1;r<5;r++)floor.push(...circle([0,-1.35,0],[1,0,0],[0,0,1],r*.86,90));for(const k of charted){const a=at(k);floor.push(a,[a[0],-1.35,a[2]])}lines(g,floor,beam(0x3f8fe0,.28))
  const marks=charted.map(k=>{const a=at(k),s=stars[k],big=.1+.022*s.sky.size;const o=mesh(g,new T.SphereGeometry(big,24,16),lit(s.sky.hue),...a);o.userData.keep=true;halo(g,...a,big*8,big*8,s.sky.hue,.8);const spin=group(g,...a);ring(spin,lit(s.hazard?0xff8a5a:0x6fc4ff),0,0,0,big*2.6,.007);label(g,k,a[0],a[1]+.36,a[2],.24,s.hazard?'#ffc7a4':'#dff1ff');return {k,spin}})
  const here=ring(group(g),lit(0xffb860),0,0,0,.42,.014).parent,course=lines(g,[[0,0,0],[0,0,0]],beam(0xffc070,1));let set=''
  const dust=[],r=rng(71);for(let i=0;i<900;i++){const a=r()*tau,d=3.6*Math.sqrt(r());dust.push([cos(a)*d,(r()-.5)*1.5*(1-d/5),sin(a)*d])}const points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(dust.flat(),3));const cloud=new T.Points(points,new T.PointsMaterial({color:0x7fb8ff,size:.014,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));cloud.userData.keep=true;g.add(cloud)
  c.keep.push({update(s,p){
   for(const m of marks){m.spin.rotation.set(.5+.2*sin(s.t*.4),s.t*.5,0)}const a=at(p.sector);here.position.set(...a);here.rotation.y=s.t;here.scale.setScalar(1+.08*sin(s.t*4))
   const path=p.dest&&p.dest!==p.sector?[p.sector,...plot(p.sector,p.course||p.dest)]:[],key=path.join();if(key!==set){set=key;const pts=[];for(let i=1;i<path.length;i++)pts.push(at(path[i-1]),at(path[i]));course.geometry.dispose();course.geometry=new T.BufferGeometry();course.geometry.setAttribute('position',new T.Float32BufferAttribute((pts.length?pts:[[0,0,0],[0,0,0]]).flat(),3))}
   course.material.opacity=.65+.35*sin(s.t*5)
  }})
 },
 helpdesk(p,o,c){
  const g=new T.LatheGeometry([[1.5,0],[1.62,.1],[1.66,1.02],[1.8,1.08],[1.8,1.14],[1.2,1.14],[1.2,1.08],[1.3,1.02],[1.3,0]].map(a=>new T.Vector2(...a)),64,.3,tau-.6);mesh(p,g,pearl).rotation.y=PI/2+q
  ring(p,glowLine,0,.06,0,1.64,.016);ring(p,glowLine,0,1.02,0,1.72,.012);for(let i=0;i<4;i++){const a=i*1.2-1.8+PI/2+q*2,t=group(p,sin(a)*1.42,1.14,cos(a)*1.42);t.rotation.y=a+PI;screenOn(t,c.boards[i%2?'city':'berths'].material,0,.3,0,.66,i%2?.41:.36,0,-.25)}
  cyl(p,rim,0,1.6,0,.09,.12,3.2,24);const top=group(p,0,3.2,0);lathe(top,pearl,[[.1,-.1],[1.5,.05],[1.56,.12],[1.5,.2],[0,.26]],0,0,0,64);ring(top,lightStrip,0,.03,0,1.36,.035);for(let i=0;i<4;i++){const s=group(top);s.rotation.y=i*q;sign(s,'HARBOUR GUIDE',0,.42,.72,1.4,.22)}
 },
 luggage(p,o){rounded(p,silver,0,.2,0,1.35,.05,.85,.02);for(const x of [-.55,.55])for(const z of [-.32,.32])cyl(p,rubber,x,.09,z,.08,.08,.05,18,q);curve(p,silver,[[-.62,.2,-.36],[-.66,1.1,-.36],[-.66,1.1,.36],[-.62,.2,.36]],.022,30);[[tan,-.24,.52,.05,.7,.56,.3],[civil[2],.36,.44,-.1,.42,.4,.6],[ink,-.2,.93,.04,.52,.24,.4],[civil[5],.34,.76,.02,.34,.22,.44]].forEach(([m,x,y,z,w,h,d])=>{rounded(p,m,x,y,z,w,h,d,.05);box(p,brass,x,y+h/2+.02,z,.16,.02,.03)})},
 // A survey runabout on the slip: ribs and stringers forward, plating going on from the stern.
 hullframe(p){
  const long=15,n=16,half=t=>2.9*Math.sqrt(max(.02,1-(2*t-1.08)**2*.82))*(t<.16?.62+t*2.4:1),tall=t=>1.5*Math.sqrt(max(.03,1-(2*t-1.1)**2*.8)),y0=2.5
  const at=(t,a)=>[half(t)*cos(a),y0+tall(t)*sin(a)*(sin(a)>0?1.05:.8),(t-.5)*long]
  for(let i=0;i<=n;i++){const t=i/n;curve(p,i%4?primer:bare,Array.from({length:28},(_,k)=>at(t,k/28*tau)),i%4?.055:.09,56,true)}
  for(let k=0;k<14;k++)curve(p,primer,Array.from({length:17},(_,i)=>at(i/16,k/14*tau+.1)),.035,40)
  const skin=(a0,a1,t0,t1,m)=>{const g=new T.PlaneGeometry(1,1,18,14),v=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<v.count;i++){const [x,y,z]=at(t0+(t1-t0)*uv.getY(i),a0+(a1-a0)*uv.getX(i));v.setXYZ(i,x*1.025,y0+(y-y0)*1.03,z)}g.computeVertexNormals();const o=mesh(p,g,m);return o}
  const plate=[bare,primer].map(m=>{const c=m.clone();c.side=T.DoubleSide;return c})
  for(let j=0;j<4;j++)for(let k=0;k<8;k++)if(j>1||(k+j)%3){const t=1-.105*(3-j)-.105;skin(k/8*tau+.02,(k+1)/8*tau-.02,t-.02*(k%2)+.004,t+.1,plate[(j*3+k)%5===1?1:0])}
  for(const s of [-1,1]){const g=group(p,s*3.05,2.2,3.4);oval(g,bare,0,0,0,.42,.42,3.1);lathe(g,rim,[[.3,0],[.44,.2],[.44,.5],[.36,.6]],0,0,0,36).rotation.x=q;box(g,primer,-s*.4,.1,0,.8,.18,1.8)
   for(const z of [-4.8,0,4.8]){rounded(p,rim,s*1.8,.5,z,.5,1,1.1,.08);pipe(p,steel,[s*1.8,1,z],[s*1.5,1.62,z],.11)}
   // Staging down each side.
   for(let z=-6;z<=6;z+=3){pipe(p,steel,[s*3.7,0,z],[s*3.7,3.4,z],.03);pipe(p,steel,[s*3.7,2,z],[s*3.1,2,z],.02)}box(p,serviceDeck,s*3.55,1.9,0,.62,.05,12.4);pipe(p,steel,[s*3.72,2.9,-6],[s*3.72,2.9,6],.022);box(p,hot,s*3.72,3.38,0,.05,.03,12)}
  rounded(p,rim,0,.16,0,2.2,.32,12,.06);for(const z of [-9,9])box(p,stripeM,0,.012,z,8.4,.012,.14);for(const x of [-4.2,4.2])box(p,stripeM,x,.012,0,.14,.012,18)
 },
 // A welding arm. It works along the ribs, pausing at each joint.
 robotarm(p,o,c){
  const paintA=finish(0xc07a28,.35,.45),joint=(parent,x,y,z)=>{const g=group(parent,x,y,z);return g}
  cyl(p,rim,0,.16,0,.95,1.05,.32,40);ring(p,stripeM,0,.33,0,.84,.03);const a=joint(p,0,.32,0),b=joint(a,0,1.05,0),d=joint(b,0,2.5,0),e=joint(d,0,2.1,0)
  cyl(a,paintA,0,.4,0,.5,.66,.8,36);for(const s of [-1,1])rounded(a,paintA,s*.42,.95,0,.2,.8,.7,.08);cyl(a,steel,0,1.05,0,.2,.2,1.1,28,0).rotation.z=q
  rounded(b,paintA,0,1.2,0,.42,2.6,.52,.12);for(let i=0;i<5;i++)box(b,ink,0,.4+i*.42,.265,.2,.2,.02);cyl(b,steel,0,2.5,0,.24,.24,.8,28).rotation.z=q;pipe(b,rubber,[.3,.2,-.2],[.3,2.4,-.2],.05)
  rounded(d,paintA,0,1,0,.3,2,.36,.09);cyl(d,rim,0,1.95,0,.18,.2,.3,24);pipe(d,rubber,[.22,.1,0],[.22,1.8,0],.035)
  cyl(e,steel,0,.16,0,.09,.13,.34,20);cyl(e,brass,0,.42,0,.02,.05,.24,14)
  for(const g of [e,d,b,a]){bake(g);g.userData.keep=true}
  const glow=halo(e,0,.56,0,1.6,1.6,0xbfe0ff,1),drops=new T.BufferGeometry(),pos=new Float32Array(48*3);drops.setAttribute('position',new T.BufferAttribute(pos,3));const spray=new T.Points(drops,new T.PointsMaterial({color:0xffcf80,size:.035,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));spray.frustumCulled=false;spray.userData.keep=true;p.add(spray);const tip=V(),r=rng(31+o.i)
  const seed=Array.from({length:48},()=>[r(),(r()-.5)*2.4,(r()-.5)*2.4,r()]);let yaw=0,lean=.4
  c.keep.push({update(s){const t=s.t*.16+o.i*.37,stop=Math.floor(t),k=min(1,(t-stop)*3.2),ease=k*k*(3-2*k),spot=n=>[.62*sin(n*2.4+o.i*1.7),.52+.24*sin(n*1.9+o.i)],[y0,l0]=spot(stop-1),[y1,l1]=spot(stop);yaw=y0+(y1-y0)*ease;lean=l0+(l1-l0)*ease
   a.rotation.y=yaw+PI;b.rotation.x=-lean;d.rotation.x=-1.05-lean*.3;e.rotation.x=-.5+lean*.5
   const on=k===1&&sin(s.t*31+o.i)*sin(s.t*17)>-.45;glow.visible=on;glow.scale.setScalar(1+.7*abs(sin(s.t*47+o.i)));spray.visible=k===1;if(k<1)return
   e.updateWorldMatrix(true,false);tip.set(0,.56,0).applyMatrix4(e.matrixWorld);p.worldToLocal(tip);for(let i=0;i<48;i++){const [u,x,z,w]=seed[i],f=(s.t*(1.1+w*.6)+u)%1;pos[i*3]=tip.x+x*f*.6;pos[i*3+1]=max(.02,tip.y+(.6+w)*f-4.6*f*f);pos[i*3+2]=tip.z+z*f*.6}drops.attributes.position.needsUpdate=true}})
 },
 // Six metres of open truss with a mirror at the bottom, on a mount that follows the sky.
 telescope(p,o,c){
  lathe(p,pearl,[[0,0],[2,0],[1.9,.2],[1.3,.34],[1.15,.8],[0,.8]],0,0,0,72);ring(p,glowLine,0,.06,0,2.01,.016)
  const g=group(p,0,.8,0);cyl(g,rim,0,.12,0,1.2,1.2,.24,64);for(const s of [-1,1]){const f=new T.Shape([[-.62,0],[.62,0],[.36,1.7],[.2,2],[-.2,2],[-.36,1.7]].map(a=>new T.Vector2(...a))),x=new T.ExtrudeGeometry(f,{depth:.24,bevelThickness:.05,bevelSize:.05,bevelSegments:3});x.rotateY(q);mesh(g,x,ivory,s*1.36-.12,.2,0);cyl(g,brass,s*1.38,1.95,0,.24,.24,.5,36).rotation.z=q}
  const t=group(g,0,1.95,0);lathe(t,ivory,[[1.02,-1.5],[1.1,-1.4],[1.1,-.2],[1.02,-.1]],0,0,0,64);lathe(t,rim,[[0,-1.52],[1.02,-1.5]],0,0,0,48);cyl(t,finish(0xdfe8ee,1,.03),0,-1.36,0,.94,.94,.06,64);cyl(t,ivory,0,0,0,1.16,1.16,.34,64);cyl(t,brass,0,.19,0,1.17,1.17,.05,64)
  for(let i=0;i<8;i++){const a=i/8*tau,b=(i+(i%2?1:-1))/8*tau;pipe(t,silver,[sin(a)*1.04,.2,cos(a)*1.04],[sin(b)*.98,3.7,cos(b)*.98],.035)}for(const y of [2,3.7])ring(t,y>3?ivory:silver,0,y,0,1,y>3?.09:.03);cyl(t,ink,0,3.55,0,.24,.2,.4,32);for(let i=0;i<4;i++){const a=i*q;pipe(t,steel,[sin(a)*.2,3.6,cos(a)*.2],[sin(a)*.98,3.7,cos(a)*.98],.012)}
  ring(t,lightStrip,0,.24,0,1.1,.014);cyl(t,ivory,1.34,-.6,0,.12,.12,.9,24);cyl(t,ink,1.34,-1.12,0,.07,.09,.16,20);bake(t);t.userData.keep=true;bake(g);g.userData.keep=true
  c.keep.push({update(s){const n=s.gazed||0;g.rotation.y+=(PI+.5*sin(n*2.1+.6)+s.t*.004-g.rotation.y)*.012;t.rotation.x+=(.62+.24*sin(n*1.3)-t.rotation.x)*.012}})
 },
 // The sun of the home system and what goes round it, in brass.
 orrery(p,o,c){
  lathe(p,walnut,[[0,0],[1.1,0],[1,.14],[.5,.3],[.36,.8],[.5,1.02],[0,1.06]],0,0,0,56);lathe(p,brass,[[.2,1.02],[.16,1.3],[.07,1.5],[.06,2.5],[0,2.5]],0,0,0,36);const sun=lit(0xffe2b0);oval(p,sun,0,2.62,0,.34,.34,.34);halo(p,0,2.62,0,2.2,2.2,0xffd090,.7);ring(p,brass,0,.03,0,3.5,.03);ring(p,glowLine,0,.02,0,3.58,.012)
  const worlds=[[.85,.09,0xa58b78,1.9],[1.25,.15,0xd8b98a,1.2],[1.72,.17,0x4f8fc0,.8],[2.2,.12,0xb5583a,.55],[2.8,.3,0xc9a27a,.3],[3.4,.24,0x9fc4d0,.18]],arms=worlds.map(([r,size,color,speed],i)=>{
   const g=group(p,0,1.62+i*.13,0),up=1-i*.13;pipe(g,brass,[0,0,0],[r,0,0],.018);cyl(g,brass,0,0,0,.1,.1,.09,24);pipe(g,brass,[r,0,0],[r,up-size,0],.012);oval(g,finish(color,.05,.55),r,up,0,size,size,size);if(i===4)ring(g,brass,r,up,0,.46,.02,q+.4);if(i===2){ring(g,brass,r,up,0,.3,.006);oval(g,silver,r+.3,up,0,.04,.04,.04)}bake(g);g.userData.keep=true;return {g,speed,at:i*1.9}})
  for(const [r] of worlds)ring(p,brass,0,.012,0,r,.012);c.keep.push({update(s){for(const a of arms)a.g.rotation.y=a.at+s.t*a.speed*.35}})
 },
 stall(p,o){
  const w=3,m=civil[o.i%6],r=rng(17+o.i*13);for(const x of [-1.4,1.4]){pipe(p,walnut,[x,0,-.8],[x,2.9,-.8],.045);pipe(p,walnut,[x,0,.75],[x,2.4,.75],.045)}
  rounded(p,walnut,0,.42,.1,w-.2,.84,1.1,.03);for(let i=0;i<5;i++){const g=group(p,-1.12+i*.56,.98,.18);g.rotation.x=.22;box(g,ash,0,-.02,0,.52,.03,.86);for(const s of [-1,1]){box(g,ash,s*.26,.04,0,.02,.12,.86);box(g,ash,0,.04,s*.43,.52,.12,.02)}const f=fruit[(i+o.i*2)%6],size=.045+.018*((i+o.i)%3);for(let k=0;k<26;k++){const b=mesh(g,new T.SphereGeometry(size,9,7),f,-.2+(k%5)*.1+r()*.01,.03+(k>14?size*1.2:0),-.34+Math.floor(k/5)*.135+r()*.01);b.scale.y=.9}}
  const cover=new T.PlaneGeometry(w+.3,2.2,14,8),v=cover.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,.05*sin(v.getX(i)*6)*max(0,-v.getY(i)));const roof=mesh(p,cover,m,0,2.68,-.05);roof.rotation.x=-q+.31;for(let i=0;i<8;i++)panel(p,i%2?m:civil[1],-1.44+i*.411,2.24,1.0,.41,.26);m.side=civil[1].side=T.DoubleSide
  for(const x of [-.8,.8]){pipe(p,rim,[x,2.6,.2],[x,2.25,.2],.008);oval(p,warm,x,2.18,.2,.08,.09,.08)}sign(p,['FRUIT','BREAD','SPICES','FLOWERS','CHEESE','TOOLS'][o.i%6],0,2.62,1.02,1.5,.22);shadow(p,0,0,4,3,shadowMat);for(let i=0;i<3;i++)rounded(p,ash,-1+i*.7,.16,-1.05,.5,.32,.34,.02)
 }
}
const hang=(p,m,x,y,z,w,h,yaw,top)=>{const g=screenOn(p,m,x,y,z,w,h,yaw);for(const s of [-1,1])pipe(g,silver,[s*w*.4,h/2,0],[s*w*.4,top-y,0],.02);return g}
const hoopsOfLight=(p,x,y,z,list)=>{for(const [r,dy,tilt] of list){const g=group(p,x,y+dy,z);g.rotation.set(tilt,0,tilt*.6);ring(g,ivory,0,0,0,r,.16,q);ring(g,lightStrip,0,-.12,0,r,.07,q)}}
export const civicTrims={
 concourse(p,r,c){
  for(const yaw of [0,PI])hang(p,c.boards.berths.material,0,8.2,yaw?21.86:22,7.6,4.14,yaw,16)
  hoopsOfLight(p,0,11.4,14,[[6.4,0,.05],[5.2,1.1,-.07],[4,2.1,.09]]);for(const z of [-6,2])hoopsOfLight(p,-9,12.6,z,[[2.6,0,.06]]);for(const z of [-6,2])hoopsOfLight(p,6,12.6,z,[[2.6,0,-.06]])
  for(const rad of [5.2,5.5])ring(p,glowLine,0,.012,14,rad,.014);for(const s of [-1,1])box(p,glowLine,s*2.2,.01,25,.03,.01,10)
  // Where the shops end, the gallery stands on a solid wall.
  box(p,pearl,17.5,1.95,30.3,8.9,3.9,5.4);box(p,glowLine,13.02,.06,30.3,.02,.03,5.2);sign(p,'GALLERY',12.98,2.4,31.4,1.6,.26,-q)
  for(let i=0;i<5;i++){const z=-9.3+i*7.4;box(p,lightStrip,12.9,3.84,z,.03,.03,6.6)}
 },
 lounge(p,r,c){dress(p,r,[[1,.72,'slats',2.6],[-1,.3,1,1],[-1,.62,3,1]]);screenOn(p,c.boards.berths.material,-3.05,2.3,37.8,1.9,1.04,-q)},
 registry(p,r,c){screenOn(p,c.boards.city.material,9.6,2.4,33.32,3.5,2.19);screenOn(p,c.boards.cargo.material,9.4,2.3,38.68,2.4,1.5,PI)},
 fleet(p,r,c){
  hoopsOfLight(p,0,9.6,10,[[6.2,0,0],[4.8,.8,0]]);for(const s of [-1,1]){hang(p,c.boards[s<0?'systems':'forecast'].material,s*9.6,6.4,-1,6,3.6,-s*.55,12.3);hang(p,c.boards[s<0?'berths':'status'].material,s*10.4,6.4,21,5.6,3.05,-s*(q+.45),12.3)}
  hang(p,c.boards.hull.material,0,7,-6.4,7.2,3.66,0,12.3);for(const rad of [5.4,5.7])ring(p,glowLine,0,.012,10,rad,.014)
 },
 council(p,r,c){dress(p,r,[[1,.5,'slats',6],[1,.34,2,1],[1,.66,0,1]]);screenOn(p,c.boards.systems.material,-8.8,2.35,31.32,3.6,2.16)},
 personnel(p,r,c){screenOn(p,c.boards.hull.material,10,2.4,31.32,4,2.03);screenOn(p,c.boards.medical.material,14.75,2.3,36,2.6,1.27,-q)},
 yard(p,r,c){
  for(const s of [-1,1]){box(p,rim,s*13.4,13.2,4,.5,.7,46);for(let z=-15;z<27;z+=6)box(p,rim,s*13.4,15.2,z,.3,3.4,.3)}
  const g=group(p,0,13.4,0);for(const z of [-.7,.7]){box(g,finish(0xc99a2e,.35,.5),0,.7,z,27.4,.9,.3);for(let i=0;i<18;i++)box(g,rim,-12.8+i*1.5,.7,z,.1,.92,.34)}const drop=group(g,2.4,0,0);for(const x of [-.5,.5])pipe(drop,steel,[x,-4.4,0],[x,1,0],.022);rounded(drop,rim,0,-4.5,0,1.6,.34,.9,.06);oval(drop,primer,0,-5.5,0,.7,.7,1.5);pipe(drop,steel,[-.5,-4.6,0],[-.4,-5,0],.02);pipe(drop,steel,[.5,-4.6,0],[.4,-5,0],.02);bake(g);g.userData.keep=true
  c.keep.push({update(s){g.position.z=6+7*sin(s.t*.07);drop.position.x=4*sin(s.t*.11)}})
  for(const z of [-12,2,16,28])for(const s of [-1,1]){const l=group(p,s*9,15,z);cyl(l,rim,0,0,0,.6,.9,.5,32);cyl(l,lightStrip,0,-.27,0,.8,.8,.02,32)}
  hang(p,c.boards.hull.material,-9,8.4,-10,7.4,3.76,.5,17);hang(p,c.boards.cargo.material,9,8.4,-10,5.4,3.4,-.5,17);for(const s of [-1,1])box(p,stripeM,s*10.6,.012,8,.16,.012,46);sign(p,'SLIP 04    /    SURVEY RUNABOUT',0,6.4,-9.4,5,.5);for(const s of [-1,1])pipe(p,silver,[s*2.2,6.6,-9.4],[s*2.2,15,-9.4],.02)
 },
 drydock(p,r,c){screenOn(p,c.boards.hull.material,8.6,2.4,33.32,4,2.03);screenOn(p,c.boards.reactor.material,8.6,2.4,38.68,3.6,1.76,PI)},
 atrium(p,r,c){
  for(let i=0;i<22;i++){const s=i%2?1:-1,z=7.4+(i>>1)*2.3;bed(p,[s*16.8,.36,z],{seed:i,tall:.8,n:20,spread:.8})}for(const s of [-1,1]){rounded(p,ivory,s*16.9,.2,18.8,1.5,.4,22,.08);box(p,gravel,s*16.9,.4,18.8,1.3,.02,21.8);box(p,glowLine,s*16.13,.05,18.8,.02,.02,21.8)}
  hoopsOfLight(p,0,9.4,18,[[5,0,.06],[3.8,.9,-.08]]);for(const s of [-1,1])screenOn(p,c.boards.medical.material,s*3.6,3.4,5.36,4.6,2.25)
 },
 ward(p,r,c){screenOn(p,c.boards.medical.material,-9,2.5,4.68,3.3,1.6,PI)},
 theatres(p,r,c){screenOn(p,c.boards.medical.material,13.6,2.4,4.68,3.3,1.6,PI);const g=group(p,9,3.9,-2.6);ring(g,ivory,0,0,0,.9,.12);for(let i=0;i<6;i++){const a=i/6*tau;cyl(g,lightStrip,sin(a)*.6,-.06,cos(a)*.6,.2,.2,.03,24)}},
 pharmacy(p,r,c){screenOn(p,c.boards.cargo.material,13.7,2.3,34.4,2,1.25,-q)},
 family(p,r){dress(p,r,[[1,.3,'slats',3.6],[1,.3,0,1],[-1,.3,2,1]])},
 dome(p,r,c){
  for(const s of [-1,1]){hang(p,c.boards[s<0?'forecast':'systems'].material,s*10.6,6.2,1.4,5.6,3.36,-s*.75,15);}for(const rad of [4.4,4.6])ring(p,glowLine,0,.012,15,rad,.012)
  ring(p,rim,0,4.9,15,5.4,.09);for(let i=0;i<3;i++){const a=i/3*tau;pipe(p,silver,[sin(a)*5.4,4.9,15+cos(a)*5.4],[sin(a)*6.4,14.4,15+cos(a)*4],.014)}ring(p,lightStrip,0,4.8,15,5.4,.03)
  for(let i=0;i<9;i++)box(p,brass,-6.6+i*1.65,1.24,-1.72,.06,.02,.4)
 },
 archive(p,r){dress(p,r,[[1,.82,'slats',2.6],[-1,.1,2,1]])},
 inn(p,r){dress(p,r,[[-1,.72,'slats',4],[-1,.72,3,1]])},
 park(p,r,c){
  const path=(pts,w)=>{const k=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z))),n=80,pos=[],uv=[],idx=[];for(let i=0;i<=n;i++){const a=k.getPoint(i/n),d=k.getTangent(i/n);for(const s of [-1,1]){pos.push(a.x-d.z*w*s,.012,a.z+d.x*w*s);uv.push(s*w/2.4,i/n*k.getLength()/2.4)}if(i<n)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(p,g,gravel);return k}
  const ways=[path([[0,33],[0,27],[1.2,18],[-1,8],[.8,-3],[-.6,-11],[0,-17]],1.5),path([[1.4,23],[9.6,17.6],[16.6,7.4],[19.4,-1],[15.4,-8.4],[6,-7],[.8,-4]],1),path([[-.8,22],[-9.6,17],[-17.4,8],[-16,-3],[-7.6,-5],[-.4,-6]],1),path([[-17.4,24.8],[-8,24.8],[0,24.8],[8,24.8],[17.4,24.8]],4.1)],line=ways.flatMap(k=>k.getPoints(90)),off=(x,z)=>line.reduce((m,k)=>min(m,Math.hypot(k.x-x,k.z-z)),9)
  meadow(p,{x:[-25.4,25.4],z:[-22.4,32.4],n:16000,tall:.13,seed:5,keep:(x,z)=>off(x,z)>1.7&&Math.hypot((x-12.4)/4.8,(z+1.4)/4.5)>1&&!(abs(x)<4.4&&z<-15)&&!(z>25&&abs(x)<17)})
  for(let i=0;i<40;i++){const k=line[(i*41)%line.length],s=i%2?1:-1,x=k.x+s*2.5,z=k.z+(i%3-1);if(off(x,z)>1.8&&Math.hypot((x-12.4)/5.4,(z+1.4)/5)>1&&z>-21&&z<22)bed(p,[x,0,z],{seed:i,tall:.6,n:18,spread:.8})}
  for(let i=0;i<20;i++){const k=ways[i%3].getPoint((i*.37)%1),x=k.x+1.7*(i%2?1:-1);lathe(p,pearl,[[.07,0],[.055,.02],[.05,2.5],[.16,2.62],[.16,2.68],[0,2.72]],x,0,k.z,20);ring(p,lightStrip,x,2.58,k.z,.12,.018)}
  for(const s of [-1,1])for(let i=0;i<7;i++){const x=s*(4.4+i*2);pipe(p,rim,[x,0,24.2+(i%2)*3.4],[x,3.5,24.2+(i%2)*3.4],.02)}
  const string=[];for(let i=0;i<=26;i++){const x=-16.4+i*1.26;string.push([x,3.5-.35*sin((i%4)/4*PI),25.9])}curve(p,rim,string,.008,90);for(const [x,y,z] of string)oval(p,warm,x,y-.08,z,.06,.075,.06)
 }
}
