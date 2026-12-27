// The fabric of the larger decks: floors, walls, ceilings, terraces, stairs and railings, laid
// out from the plan in floors.js.
import {T,V,PI,group,mesh,box,rounded,pipe,panel,lit,finish,molded,paint,tile,ivory,ink,rim,trim,silver,creased,sign} from './art.js'
import {mapped,bulkhead,headliner,floorM,serviceDeck,pile} from './materials.js'
import {viewport,comm,crawlway,locker} from './fittings.js'
import {ground,wall,arch,pearl,lightStrip,glowLine,runner} from './joinery.js'
import {coat} from './livery.js'
import {rooms,walls,rails,deckOf,ashore} from './floors.js'
import {lawn} from './flora.js'

// Terrazzo in large slabs: pale stone chips under a polish, with a fine metal joint.
const terrazzo=finish(0x9ea4a8,.04,.36,{map:paint(1024,1024,(a,w,h)=>{
 let seed=11;const r=()=>(seed=seed*16807%2147483647)/2147483647
 a.fillStyle='#c9ced2';a.fillRect(0,0,w,h)
 for(let i=0;i<4;i++){a.fillStyle='rgba('+(i%2?'255,255,255':'120,132,144')+',.05)';a.fillRect(i%2*512,(i>>1)*512,512,512)}
 for(let i=0;i<9000;i++){const x=r()*w,y=r()*h,s=1+r()**3*7;a.fillStyle=['#f1f3f4','#aeb8c0','#8b99a6','#e0d8cb','#6f7f8e'][Math.floor(r()*5)];a.globalAlpha=.35+.4*r();a.beginPath();a.moveTo(x+s,y);for(let k=1;k<5;k++)a.lineTo(x+Math.cos(k*1.256)*s*(.6+r()*.5),y+Math.sin(k*1.256)*s*(.6+r()*.5));a.fill()}
 a.globalAlpha=1;a.strokeStyle='#7d8791';a.lineWidth=3;a.strokeRect(0,0,512,512);a.strokeRect(512,512,512,512);a.strokeRect(512,0,512,512);a.strokeRect(0,512,512,512)
})})
terrazzo.map.wrapS=terrazzo.map.wrapT=T.RepeatWrapping
const parquet=finish(0xffffff,.02,1,{map:tile('parquet-color',true),normalMap:tile('parquet-nor'),roughnessMap:tile('parquet-rough')})
// Oak in broad boards, as it comes, smoked, and limed.
const boards=color=>finish(color,.0,1,{map:tile('planks-color',true),normalMap:tile('planks-nor'),roughnessMap:tile('planks-arm')}),oak=boards(0xffffff),smoked=boards(new T.Color(.34,.3,.27)),limed=boards(new T.Color(1.12,1.2,1.32))
const wet=finish(0xbfd0d8,.03,.3,{map:paint(512,512,(a,w)=>{a.fillStyle='#7c8b95';a.fillRect(0,0,w,w);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=206+((i*37+j*61)%23);a.fillStyle='rgb('+v+','+(v+6)+','+(v+9)+')';a.fillRect(i*64+1.5,j*64+1.5,61,61)}})})
wet.map.wrapS=wet.map.wrapT=T.RepeatWrapping
const slate=finish(0x11161d,.4,.28)
// Floors of the city: honed limestone in long courses, and a blue-black stone flecked with brass.
const courses=(base,tones,joint,flecks)=>paint(1024,1024,(a,w,h)=>{
 let seed=29;const r=()=>(seed=seed*16807%2147483647)/2147483647
 a.fillStyle=base;a.fillRect(0,0,w,h)
 for(let j=0;j<4;j++)for(let i=-1;i<2;i++){const x=i*512+j%2*256+1.5,y=j*256+1.5;a.fillStyle=tones[Math.floor(r()*tones.length)];a.fillRect(x,y,509,253);if(x+512>w){a.fillRect(x-w,y,509,253)}}
 for(let i=0;i<5200;i++){const x=r()*w,y=r()*h,s=.5+r()**4*5;a.globalAlpha=.1+.34*r();a.fillStyle=flecks[Math.floor(r()*flecks.length)];a.beginPath();a.ellipse(x,y,s*(1+r()*2.4),s*.7,r()*.5-.25,0,7);a.fill()}
 a.globalAlpha=1;a.fillStyle=joint;for(let j=0;j<4;j++){a.fillRect(0,j*256-1.5,w,3);for(let i=0;i<3;i++)a.fillRect(i*512+j%2*256-1.5,j*256,3,256)}
})
const paving=finish(0xc4c9cc,.02,.34,{map:courses('#c9ccca',['#cfd1ce','#c6cac9','#d3d3ce','#c0c6c8'],'#9aa1a4',['#e6e5df','#aab0b2','#b8ab98','#8f989d'])}),night=finish(0xffffff,.12,.22,{map:courses('#1a2331',['#1b2534','#182130','#1e2938','#161f2c'],'#3b4656',['#33465e','#0e151f','#7a684a','#526a86'])})
for(const m of [paving,night])m.map.wrapS=m.map.wrapT=T.RepeatWrapping
const plush=pile(0x3b2a35,1.4),quiet=pile(0x4c5a6b,1.4),sand=pile(0x7f776c,1.4),felt=pile(0x626b74,1.6)
// Floor and the size of one repeat of it, by what a room is for.
const surfaces={promenade:[terrazzo,2.4],theatre:[plush,2],library:[parquet,2.6],shop:[parquet,2.6],oak:[oak,2.4],smoked:[smoked,2.4],limed:[limed,2.4],garden:[lawn,3.4],tea:[parquet,2.6],botany:[wet,1.6],cabin:[sand,2],felt:[felt,2],gym:[parquet,2.6],pool:[wet,1.6],lightroom:[slate,2],cargo:[serviceDeck,2.4],stores:[serviceDeck,2.4],workshop:[serviceDeck,2.4],reactor:[serviceDeck,2.4],coolant:[serviceDeck,2.4],surgery:[wet,1.6],sickbay:[wet,1.6],lab:[wet,1.6],operations:[quiet,2],briefing:[quiet,2],
 concourse:[paving,3],atrium:[paving,3],fleet:[night,3],dome:[night,3],registry:[quiet,2],personnel:[quiet,2],drydock:[quiet,2],council:[parquet,2.6],archive:[parquet,2.6],lounge:[parquet,2.6],inn:[parquet,2.6],family:[parquet,2.6],yard:[serviceDeck,2.4],ward:[wet,1.6],theatres:[wet,1.6],pharmacy:[wet,1.6],park:[lawn,3.4]}
export const stone=terrazzo,wood=parquet
const plain=(p,m,x,y,z,w,d,size)=>{const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/size,uv.getY(i)*d/size);const o=mesh(p,g,m,x,y,z);o.rotation.x=-PI/2;return o}
const pane=new T.MeshStandardMaterial({color:0x9fc4d8,metalness:.1,roughness:.05,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
export const glassPane=pane

// Above the first storey: tall panels between pilasters, each with its own line of light.
function upper(p,axis,at,a,b,top,sides,from=4.6){
 const w=b-a,m=(a+b)/2,q=group(p,axis==='x'?m:at,0,axis==='x'?at:m),n=Math.max(1,Math.round(w/4));q.rotation.y=axis==='x'?0:PI/2
 box(q,pearl,0,(from+top)/2,0,w,top-from,.16)
 for(const s of sides){
   mapped(q,bulkhead,0,(from+top)/2,.095*s,w,top-from,n,Math.max(1,Math.round((top-from)/4.3))).rotation.y=s>0?0:PI
   box(q,trim,0,from+.08,.14*s,w,.12,.1);box(q,lightStrip,0,from+.02,.17*s,w,.02,.05)
   if(w<2)continue
   for(let i=0;i<=n;i++){const x=w*(i/n-.5)*.985;rounded(q,ivory,x,(from+top)/2,.2*s,.42,top-from,.3,.06);box(q,glowLine,x,(from+top)/2,.36*s,.03,(top-from)*.86,.012)}
   for(let y=from+2.6;y<top-1;y+=2.6)box(q,trim,0,y,.11*s,w,.05,.06)
 }
}
// A ribbed vault. The haunches are solid and carry the lamps; the crown is open to the stars.
export const springing=r=>r.h-Math.min(r.arch||5.8,(r.x[1]-r.x[0])*.19)
const vaulting=coat(molded(0xffffff,.5),0xbcc1c6,0xdadee2);vaulting.side=T.DoubleSide;vaulting.userData.civic=0xdbe2e8
function vault(p,r,sun){
 const cx=(r.x[0]+r.x[1])/2,half=(r.x[1]-r.x[0])/2,low=springing(r),tall=r.h-low,[z0,z1]=r.z,long=z1-z0,n=Math.round(long/6.4)
 const on=(t,k=1)=>[cx-half*k*Math.cos(t),low+tall*k*Math.sin(t)]
 const sheet=(a,b,m,k=1)=>{const g=new T.PlaneGeometry(1,1,16,1),v=g.attributes.position,uv=g.attributes.uv,nor=g.attributes.normal;for(let i=0;i<v.count;i++){const t=a+(b-a)*uv.getX(i),[x,y]=on(t,k);v.setXYZ(i,x,y,z0+long*uv.getY(i));nor.setXYZ(i,Math.cos(t)*tall,-Math.sin(t)*half,0);uv.setXY(i,uv.getX(i)*2,uv.getY(i)*long/4)}nor.needsUpdate=true;const o=mesh(p,g,m);return o}
 const shellM=vaulting
 const open=[PI*.27,PI*.73];sheet(0,open[0],shellM);sheet(open[1],PI,shellM)
 const rib=(k0,k1,depth,m,z)=>{const s=new T.Shape();for(let i=0;i<=40;i++){const [x,y]=on(PI*i/40,k0);i?s.lineTo(x,y):s.moveTo(x,y)}for(let i=40;i>=0;i--)s.lineTo(...on(PI*i/40,k1));s.closePath();const g=new T.ExtrudeGeometry(s,{depth,bevelThickness:.05,bevelSize:.04,bevelSegments:2});g.translate(0,0,z-depth/2);return mesh(p,creased(g),m)}
 for(let i=0;i<=n;i++){
   const z=z0+.35+(long-.7)*i/n;rib(1,.945,.55,ivory,z)
   const pts=[];for(let k=0;k<=30;k++)pts.push(V(...on(PI*k/30,.938),z));mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.028,5,false),lightStrip)
   for(const s of [-1,1]){rounded(p,ivory,cx+s*(half-.22),low/2,z,.44,low,.55,.08);box(p,glowLine,cx+s*(half-.45),low/2,z,.012,low*.9,.03)}
 }
 // Glazing bars across the open crown, and the coves where it starts.
 for(let i=1;i<6;i++){const t=open[0]+(open[1]-open[0])*i/6,[x,y]=on(t,.985);box(p,trim,x,y,(z0+z1)/2,.07,.1,long)}
 for(let z=z0+1.6;z<z1;z+=1.6){const pts=[];for(let k=0;k<=12;k++)pts.push(V(...on(open[0]+(open[1]-open[0])*k/12,.99),z));mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.03,4,false),trim)}
 for(const t of open){const [x,y]=on(t,.965);box(p,lightStrip,x,y,(z0+z1)/2,.26,.03,long);box(p,ivory,x+(t<1.5?.05:-.05),y+.08,(z0+z1)/2,.5,.12,long)}
 if(sun)for(const s of [-1,1]){box(p,rim,cx+s*1.6,r.h-1.15,(z0+z1)/2,.7,.16,long-3);box(p,sun,cx+s*1.6,r.h-1.25,(z0+z1)/2,.5,.03,long-3.2)}
}
function overhead(p,r,rough){
 const cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2,w=r.x[1]-r.x[0],d=r.z[1]-r.z[0],y=r.h
 box(p,pearl,cx,y+.14,cz,w,.24,d);mapped(p,headliner,cx,y,cz,w,d,Math.max(1,Math.round(w/3.6)),Math.max(1,Math.round(d/3.6)),PI/2)
 const n=Math.max(2,Math.round(d/5));for(let i=0;i<n;i++){const z=r.z[0]+d*(i+.5)/n;if(rough){for(const dy of [0,-.9])box(p,rim,cx,y-.2+dy,z,w,.12,.34);for(let k=0;k<w/1.8;k++)pipe(p,rim,[r.x[0]+k*1.8,y-.2,z],[r.x[0]+(k+(k%2?-.5:.5)+.5)*1.8,y-1.1,z],.05)}else rounded(p,ivory,cx,y-.16,z,w-.3,.32,.5,.1)}
 for(let i=0;i<n;i++)for(const s of [-1,1]){const z=r.z[0]+d*(i+1)/n;if(i<n-1){rounded(p,rim,cx+s*w*.24,y-.1,z,w*.3,.12,.62,.05);box(p,lightStrip,cx+s*w*.24,y-.17,z,w*.28,.02,.4)}}
 if(rough)for(const [k,rad] of [[-.42,.42],[-.35,.2],[.4,.42],[.33,.16]]){pipe(p,k<0?silver:rim,[cx+w*k,y-1.7,r.z[0]],[cx+w*k,y-1.7,r.z[1]],rad);for(let z=r.z[0]+3;z<r.z[1];z+=5)box(p,trim,cx+w*k,y-1,z,.08,1.4,.08)}
}
// A flight of stairs in open treads between two stringers, with a handrail on its free sides.
function flight(p,s){
 const long=s.along==='z',[a,b]=long?s.z:s.x,[c,d]=long?s.x:s.z,up=s.to>s.from,rise=Math.abs(s.to-s.from),low=Math.min(s.from,s.to),n=Math.max(2,Math.round(rise/.165)),run=(b-a)/n,wide=d-c,mid=(c+d)/2
 const put=(m,along,y,across,w,h,t)=>long?box(p,m,across,y,along,t,h,w):box(p,m,along,y,across,w,h,t)
 for(let i=0;i<n;i++){const k=up?i:n-1-i,at=a+run*(i+.5),y=low+rise*(k+1)/n
   put(pearl,at,y-.035,mid,run+.03,.07,wide-.14);put(glowLine,at+(up?-1:1)*run*.47,y-.05,mid,.014,.025,wide-.3);put(rim,at,(low+y-.07)/2,mid,run,Math.max(.02,y-.07-low),wide-.3)}
 const slope=Math.atan2(rise,b-a)*(up?1:-1),len=Math.hypot(rise,b-a),skip=s.landing==='p'?-1:s.landing==='s'?1:0
 for(const e of [-1,1]){
   const at=mid+e*(wide/2-.05),o=long?box(p,ivory,at,low+rise/2-.03,(a+b)/2,.1,.34,len,-slope):box(p,ivory,(a+b)/2,low+rise/2-.03,at,len,.34,.1,0,0,slope);void o
   if(e===skip)continue
   const P=(t,y)=>{const u=a+(b-a)*t,v=low+rise*(up?t:1-t)+y;return long?[at,v,u]:[u,v,at]}
   pipe(p,silver,P(0,1),P(1,1),.032);for(let i=0;i<=4;i++)pipe(p,trim,P(i/4,0),P(i/4,1),.018);for(const y of [.35,.67])pipe(p,trim,P(0,y),P(1,y),.01)
 }
}
export function* build(deck,level,gate){
 const plan=deckOf(deck),list=rooms.filter(r=>r.deck===deck),p=group(level),sun=lit(0xfff0d2),roofs=[]
 for(const r of list){
   yield;const cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2,w=r.x[1]-r.x[0],d=r.z[1]-r.z[0],[surface,size]=surfaces[r.floor||r.use]||[plan.tone==='work'?serviceDeck:floorM,2]
   if(r.h<5){ground(p,cx,cz,w,d,0,surface,r.use==='cabin');if(r.passage&&plan.tone!=='work')box(p,runner,0,.006,cz,2.9,.012,d);if(r.passage)for(const s of [-1,1])box(p,glowLine,1.52*s,.004,cz,.02,.01,d);continue}
   plain(p,surface,cx,0,cz,w,d,size)
   if(r.use!=='garden'&&r.use!=='park')for(const s of [-1,1])box(p,ink,cx+s*(w/2-.13),.009,cz,.135,.012,d)
   if(r.view.includes('r')){vault(p,r,r.use==='garden'||r.use==='park'?sun:null);roofs.push(r)}else if(r.use!=='lightroom')overhead(p,r,plan.tone==='work')
 }
 for(const w of walls(deck)){
   yield;const len=w.b-w.a,m=(w.a+w.b)/2,turned=w.axis==='z',x=turned?w.at:m,z=turned?m:w.at,yaw=turned?PI/2:0,owners=w.rooms.map(id=>rooms.find(r=>r.id===id)),under=owners.find(r=>r.view.includes('r')&&turned),tall=under?springing(under)+.3:w.tall
   if(w.glass&&tall>5){
     const q=group(p,x,0,z),n=Math.max(1,Math.round(len/4.8));q.rotation.y=yaw
     for(let i=0;i<n;i++)viewport(q,len*((i+.5)/n-.5),len/n,{low:.9,high:tall-.8,top:tall})
     for(const s of [-1,1]){box(q,trim,0,.98,.3*s,len,.05,.05);box(q,glowLine,0,.05,.24*s,len,.02,.02)}
     continue
   }
   if(owners.some(r=>r.use==='lightroom')&&owners.length===1)continue
   // People at home line their own walls.
   const own=owners.filter(r=>r.use==='cabin').map(r=>Math.sign((turned?r.x[0]+r.x[1]:r.z[0]+r.z[1])/2-w.at))
   wall(p,x,z,len,yaw,w.glass,own.length>1?2:own[0])
   if(tall>5){const sides=owners.length===1?[{p:1,s:-1,f:1,a:-1}[w.side]]:owners.map(r=>r.h>5?Math.sign(((turned?(r.x[0]+r.x[1]):(r.z[0]+r.z[1]))/2-w.at)):0).filter(Boolean);upper(p,w.axis,w.at,w.a,w.b,tall,sides)}
 }
 for(const [x,z,turned,label,home] of plan.doors){
   yield;gate(deck,p,x,z,turned?PI/2:0,label,false,home)
   const near=list.filter(r=>x>=r.x[0]-.1&&x<=r.x[1]+.1&&z>=r.z[0]-.1&&z<=r.z[1]+.1),tall=Math.max(...near.map(r=>r.h))
   if(tall>5&&!near.every(r=>r.use==='lightroom'||r.h<5))upper(p,turned?'z':'x',turned?x:z,(turned?z:x)-1.92,(turned?z:x)+1.92,near.some(r=>r.view.includes('r')&&turned)?springing(near.find(r=>r.h===tall)):tall,near.filter(r=>r.h>5).map(r=>Math.sign((turned?(r.x[0]+r.x[1]):(r.z[0]+r.z[1]))/2-(turned?x:z))))
 }
 gate(deck,p,0,39,0,ashore(deck)?'TRANSIT':'LIFT    /    '+String(deck+1).padStart(2,'0'),true)
 // Service points along the passage, between its frames and clear of its doors.
 const hall=list[0],clear=(z,s,room=1.9)=>!plan.doors.some(([x,dz,t,,home])=>t&&Math.sign(x)===s&&Math.abs(dz-z)<(home===undefined?2.7:room))
 for(const s of [-1,1]){
   yield;for(let z=38.4;z>hall.z[0]+.4;z-=4)if(clear(z,s,1.5))arch(p,ivory,s,{z,half:2.72,wide:.3,deep:.46})
   for(let z=36.4,k=0;z>hall.z[0]+1;z-=4,k++){if(!clear(z,s))continue;const yaw=-s*PI/2,x=s*2.62;if((k+deck+(s>0?1:0))%3===0)crawlway(p,x-s*.03,z,yaw,String(deck+1).padStart(2,'0')+'-'+(20+k*2+(s>0?1:0)));else if((k+deck)%3===1)comm(p,x-s*.02,1.62,z,yaw);else locker(p,x-s*.02,z,yaw,k%2?'EMERGENCY SUIT':'FIRE CONTROL')}
 }
 if(hall.view.includes('f'))sign(p,String(deck+1).padStart(2,'0')+'    •    '+plan.name.toUpperCase(),0,3.98,hall.z[0]+.26,4,.4)
 for(const r of plan.rises||[]){
   const w=r.x[1]-r.x[0],d=r.z[1]-r.z[0],cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2
   box(p,pearl,cx,r.y-.16,cz,w,.3,d);plain(p,plan.arcade?terrazzo:plan.tone==='work'?serviceDeck:plan.name==='Arboretum'?parquet:floorM,cx,r.y,cz,w,d,2.4)
   if(r.y<2)box(p,rim,cx,(r.y-.3)/2,cz,w-.12,Math.max(.05,r.y-.3),d-.12)
   else if(!plan.arcade)box(p,pearl,cx,(r.y-.3)/2,cz,w-.3,r.y-.3,d-.3)
 }
 for(const s of plan.stairs||[])flight(p,s)
 for(const {axis,at,a,b,y,dir} of rails(deck)){
   const w=b-a,q=group(p,axis==='x'?(a+b)/2:at-dir*.09,y,axis==='x'?at-dir*.09:(a+b)/2),n=Math.max(1,Math.round(w/1.6));q.rotation.y=axis==='x'?0:PI/2
   box(q,ivory,0,-.12,0,w-.03,.34,.16);box(q,lightStrip,0,-.27,(axis==='x'?dir:-dir*-1)*.05,w,.018,.06)
   pipe(q,silver,[-w/2,1.05,0],[w/2,1.05,0],.034);for(let i=0;i<=n;i++)box(q,trim,w*(i/n-.5)*.995,.52,0,.03,1.02,.05)
   panel(q,pane,0,.56,0,w-.04,.84)
 }
 return {p,roofs}
}
