import {openings,torn} from './rooms.js'
import {T,V,group,box,oval,cyl,ring,pipe,halo,sign,mesh,panel,lit,finish,paint,rim,ink,white,ice,gold,trim,silver,ivory,PI,bake,screenColor} from './art.js'
import {clamp,room,sites,systems} from './ship.js'
import {points,plan,FIRST} from './floors.js'
const local=[
 // room, x, height, z, action, label, radius
 [0,0,1.32,26.5,'helm','Take helm',2.88],
 [0,-1.62,1.2,20.6,'systems','Operations',3],
 [0,1.62,1.2,20.6,'nav','Flight control',3],
 [0,-8.2,1.7,24.08,'systems','Damage control',3.2],
 [0,-8.2,1.7,28.38,'systems','Engineering',3.2],
 [0,8.2,1.7,24.08,'nav','Navigation',3.2],
 [0,8.2,1.7,28.38,'tactical','Tactical',3.2],
 [2,-5.8,1.56,21.67,'shade','Privacy shutters',3.5],
 [2,-10,1.12,11.56,'lights','Cabin lighting',4],
 [2,-10,1,20.5,'sofa','Sit down',3.35],
 [3,6.2,1.24,10,'drink','Pour coffee',3.75],
 [3,11,1,10,'sofa','Sit down',4.64],
 [3,11,1,20,'sofa','Sit down',4.64],
 [4,-6.59,1.95,26.6,'scan','Run scanner',5.33],
 [4,-11.88,1.95,26.6,'scan','Run scanner',4.6],
 [4,-6.59,1.95,35.4,'scan','Run scanner',5.33],
 [4,-11.88,1.95,35.4,'scan','Run scanner',4.6],
 [5,6.71,1.85,26.5,'oxygen','Cycle air filters',5.55],
 [5,6.71,1.85,35.5,'oxygen','Cycle air filters',5.55],
 [5,11.85,1.85,26.5,'oxygen','Cycle air filters',5.55],
 [5,11.85,1.85,35.5,'oxygen','Cycle air filters',5.55],
 [6,0,1.76,22.4,'reactor','Service engines',2.48],
 [4,-9.2,1.9,23.26,'reserve','Reserve oxygen',3.82],
 [6,-4.99,1.6,23.54,'cool','Boost coolant',3.82],
 [6,4.99,1.6,23.54,'flush','Purge heat',3.82],
 [7,2.66,1.84,35,'port','Airlock',3.4],
 [7,-2.55,2.1,35,'systems','Ship systems',3.1],
 [8,2.55,2.1,34,'systems','Ship systems',3.55],
 [8,-2.55,2.1,34,'systems','Ship systems',3.55],

 [12,31.26,1.68,35,'service','Service ship',7.3],
 [12,18.9,1.7,30.56,'transit','Transit to the city',3.4],
 [12,27,1,41.94,'sofa','Sit down',3.45],
 [12,27,1,28.06,'sofa','Sit down',3.45],
 [14,0,2.31,19.35,'survey','Scan planet',6.5],
 [14,-5.98,1,26.01,'sofa','Sit down',3.55],
 [14,5.98,1,26.01,'sofa','Sit down',3.55],
 [14,-5.45,1.6,17.06,'nav','Plot course',3.52],
 [14,5.45,1.6,17.06,'nav','Plot course',3.52],
 [15,0,1.6,21.74,'bay','Open bay doors',5.4],
 [15,-5.15,1.3,22.62,'shuttle','Preflight check',4.33],
 [15,5.15,1.3,22.62,'shuttle','Preflight check',4.33],
 [16,0,1.6,21.41,'tactical','Tactical console',5.1],
 [16,-5.32,1.75,23.93,'boost','Shield power',3.42],
 [16,5.32,1.75,23.93,'arm','Auto fire',3.42],
 ...Object.entries(sites).map(([k,[id,x,z]])=>[id,x,1.5,z,'fault-'+k,systems[k],3.83]),
 ...Object.values(openings).flat().map(at=>[at.room,at.x,at.y,at.z,'hull','Hull breach',5.4,at])
]
export function amenities(inside,station){
 const l=inside.levels
 const markers=[...local.map(([id,x,y,z,action,name,radius,at])=>({id,x,y,z,action,name,radius,at})),
   // A seat on the larger decks looks the way its furniture faces: benches front +z, chairs -z.
   ...points.map(o=>{if(o.action!=='sofa')return o;const [kind,x,z,yaw=0]=plan[o.deck-FIRST].fit.filter(f=>/bench$|lounger|armchair/.test(f[0])).sort((a,b)=>Math.hypot(a[1]-o.x,a[2]-o.z)-Math.hypot(b[1]-o.x,b[2]-o.z))[0];return {...o,x,z,look:kind==='armchair'?yaw:kind==='lounger'?yaw+PI:yaw+PI,low:kind==='lounger'?.3:0}})]
 const spa=group(l[1])
 const counter=group(l[1],6,1.25,10)
 box(counter,rim,0,.59,-.25,1.14,1.05,.5)
 for(let k of [-1,1])box(counter,silver,.46*k,.5,.03,.08,.94,.46)
 box(counter,ink,0,.94,.08,1.1,.32,.56)
 cyl(counter,trim,0,.73,.23,.074,.049,.17)
 sign(counter,'GALLEY',0,.94,.37,.78,.19)
 box(counter,ink,0,.032,.28,1.1,.054,.55)
 cyl(counter,ivory,0,.246,.244,.15,.12,.35,24)
 ring(counter,ivory,.153,.267,.244,.089,.022,0)
 const cup=cyl(counter,finish(0x3b1907,.21,.24),0,.083,.244,.132,.116,.015,24)
 const pour=cyl(counter,finish(0x55260d),0,.383,.234,.013,.013,.537,10)
 const beam=lit(0x9effb0,{transparent:true,opacity:.41,depthWrite:false,blending:T.AdditiveBlending})
 const bars=[]
 for(let x of [-6.59,-11.88])for(let z of [26.6,35.4]){
   const g=group(l[1],x,1.7,z)
   box(g,beam,0,0,0,1.73,.67,.036)
   box(g,ice,0,-.34,0,1.75,.022,.04)
   bars.push(g)
 }
 const spray=[]
 for(let x of [6.71,11.85])for(let z of [26.49,35.51]){
   for(let j of [-1,1]){
     pipe(spa,silver,[x+j,1,z-2.25],[x+j,3.64,z-2.25],.036)
     pipe(spa,silver,[x+j,1,z+2.25],[x+j,3.64,z+2.25],.036)
   }
   for(let j=0;j<5;j++){
     let mist=halo(l[1],x,2.18,z+j*.69-1.38,2.4,3.3,0xccffff,0)
     spray.push(mist)
   }
 }
 bake(spa)
 const band=group(l[2],0,1.05,19.58)
 ring(band,gold,0,0,0,2.04,.093)
 // The low-reflectance glass has thin overhead light reflections and grazing highlights.
 const glazing=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 v;varying vec3 norm;varying vec2 u;void main(){u=uv;vec4 pos=modelViewMatrix*vec4(position,1.);v=-pos.xyz;norm=normalMatrix*normal;gl_Position=projectionMatrix*pos;}`,
   fragmentShader:`varying vec3 v;varying vec3 norm;varying vec2 u;void main(){
     vec3 eye=normalize(v);float r=pow(1.-abs(dot(normalize(norm),eye)),2.);
     float f=u.y+.035*sin(u.x*8.)+eye.y*.05;
     float b=.15*smoothstep(.98,1.,cos(f*21.))+.41*smoothstep(.991,1.,cos(f*42.));
     float edge=smoothstep(.35,.5,abs(u.y-.5));
     gl_FragColor=vec4(.55,.79,1.,.028+.28*r+.16*edge+b*edge);${screenColor}
   }`})
 for(let side of [-1,1]){
   panel(l[1],glazing,side*14.91,2.25,23,31.92,2.9,0,PI/2)
 }
 const loungeSign=sign(l[1],'VIEW   /   LOUNGE',11.5,3.34,7.2,4.21,.47)
 function select(p,cam,aspect){
   if(p.out||p.ground||!p.walk||p.lift||p.route||p.seat)return null
   const a=room(p.x,p.z,p.deck)
   let best=null,bestScore=1e4
   for(let o of markers){
     o.active=false
     if(o.id!==a||o.action==='transit'&&o.id===12&&!p.nav?.city?.shown||o.at&&!(o.wound?.deep&&o.wound.sealed!=='gone'))continue
     const d=Math.hypot(p.x-o.x,p.z-o.z)
     if(d>o.radius)continue
     const v=V(o.x,o.y+p.levelY,o.z).project(cam)
     o.u=(v.x+1)/2;o.v=(1-v.y)/2;o.active=v.z>0&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1
     let score=d+(o.at?-3:o.action.startsWith('fault-')?-2:0)+(o.active?Math.hypot(v.x*aspect,v.y)*1.54:5)
     if(score<bestScore){best=o;bestScore=score}
   }
   return best
 }
 return {markers,select,update(s,p){
   const worst=torn(s.frame);for(const o of markers)if(o.at)o.wound=worst.get(o.at)
   const scan=s.t-p.scan
   for(let o of bars){o.visible=scan>=0&&scan<4;o.userData.z??=o.position.z;o.position.z=o.userData.z;if(o.visible)o.position.z=o.userData.z+Math.sin(scan*PI*.79)*1.64}
   let fill=clamp((s.t-p.coffee)/2.4,0,1)
   cup.position.y=.093+fill*.31;pour.visible=fill<1
   for(let [i,m] of spray.entries())m.material.opacity=s.t-p.filter<4?.19+.06*Math.sin(i+s.t*5):0
   band.position.y=2.25+1.31*Math.sin(s.t*1.48)
   band.visible=s.repair==='drive'||s.boost
 }}
}
