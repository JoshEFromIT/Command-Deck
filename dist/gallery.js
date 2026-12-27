// Pictures for the cabins and public rooms, painted once and shared, with timber to hang them on.
import {T,paint,group,box,rounded,panel,mesh,rng,finish,silver,lit} from './art.js'
import {walnut} from './joinery.js'
const {sin,cos,PI,floor}=Math,warm=lit(0xffd9a0)
const mat=finish(0xe9e4d8,0,.95)
const canvas=draw=>{let m;return ()=>m??=new T.MeshStandardMaterial({roughness:.82,map:paint(768,512,draw)})}
const ridge=(a,w,h,y,amp,r,color)=>{const k=[r()*9,r()*9,r()*9];a.fillStyle=color;a.beginPath();a.moveTo(0,h);for(let x=0;x<=w;x+=3)a.lineTo(x,y+amp*(.6*sin(x/w*7+k[0])+.3*sin(x/w*17+k[1])+.1*sin(x/w*53+k[2])));a.lineTo(w,h);a.fill()}
// Dry brush: thousands of short strokes that break up the flat colour.
const brush=(a,w,h,r,n,alpha=.07)=>{for(let i=0;i<n;i++){const x=r()*w,y=r()*h,l=12+r()*46;a.strokeStyle=r()<.5?'rgba(255,246,228,'+alpha+')':'rgba(12,20,34,'+alpha+')';a.lineWidth=1+r()*3;a.beginPath();a.moveTo(x,y);a.quadraticCurveTo(x+l*.5,y+(r()-.5)*9,x+l,y+(r()-.5)*7);a.stroke()}}
const works=[
 canvas((a,w,h)=>{const r=rng(5),g=a.createLinearGradient(0,0,0,h*.7);g.addColorStop(0,'#23405e');g.addColorStop(.6,'#c98a6b');g.addColorStop(1,'#f0c890');a.fillStyle=g;a.fillRect(0,0,w,h);a.fillStyle='#fbe7bd';a.beginPath();a.arc(w*.64,h*.46,34,0,7);a.fill();[['#a8705c',.56,26],['#7d5150',.66,30],['#4e3a45',.76,30],['#2a2937',.88,22]].forEach(([c,y,k])=>ridge(a,w,h,h*y,k,r,c));brush(a,w,h,r,2600)}),
 canvas((a,w,h)=>{const r=rng(8);a.fillStyle='#e8e2d2';a.fillRect(0,0,w,h);for(let i=0;i<9;i++)ridge(a,w,h,h*(.3+i*.08),20-i,r,['#8fb3bd','#6f9fae','#54899c','#3f7389','#2f5f76','#254d63','#1c3e52','#163244','#102736'][i]);a.fillStyle='#d9694a';a.beginPath();a.arc(w*.27,h*.22,42,0,7);a.fill();brush(a,w,h,r,2200,.06)}),
 canvas((a,w,h)=>{const r=rng(12);a.fillStyle='#0b1526';a.fillRect(0,0,w,h);a.globalCompositeOperation='screen';for(let i=0;i<46;i++){const x=w*(.1+.8*r()),y=h*(.5+.34*sin(x/w*5)+(r()-.5)*.4),s=40+r()*130,g=a.createRadialGradient(x,y,0,x,y,s),c=['60,110,190','140,70,150','190,110,70','50,150,160'][floor(r()*4)];g.addColorStop(0,'rgba('+c+',.3)');g.addColorStop(1,'rgba('+c+',0)');a.fillStyle=g;a.fillRect(0,0,w,h)}a.globalCompositeOperation='source-over';for(let i=0;i<420;i++){a.fillStyle='rgba(240,246,255,'+r()+')';a.fillRect(r()*w,r()*h,1.5+r()*1.4,1.5+r()*1.4)}brush(a,w,h,r,900,.04)}),
 // The ship herself, as a draughtsman would draw her.
 canvas((a,w,h)=>{a.fillStyle='#e4dfd0';a.fillRect(0,0,w,h);a.strokeStyle='rgba(60,84,110,.16)';for(let i=0;i<w;i+=24){a.beginPath();a.moveTo(i,0);a.lineTo(i,h);a.stroke()}for(let i=0;i<h;i+=24){a.beginPath();a.moveTo(0,i);a.lineTo(w,i);a.stroke()}a.strokeStyle='#26415e';a.lineWidth=2.4;const el=(x,y,rx,ry)=>{a.beginPath();a.ellipse(x,y,rx,ry,0,0,7);a.stroke()}
  el(w*.36,h*.36,150,112);el(w*.36,h*.36,104,76);el(w*.36,h*.36,30,22);for(let i=0;i<24;i++){const t=i/24*2*PI;a.beginPath();a.moveTo(w*.36+104*cos(t),h*.36+76*sin(t));a.lineTo(w*.36+150*cos(t),h*.36+112*sin(t));a.stroke()}for(const s of [-1,1]){el(w*.74,h*.36+s*80,112,13);a.beginPath();a.moveTo(w*.5,h*.36+s*40);a.lineTo(w*.68,h*.36+s*68);a.lineTo(w*.74,h*.36+s*68);a.stroke()}
  el(w*.36,h*.8,150,16);a.beginPath();a.moveTo(w*.3,h*.77);a.quadraticCurveTo(w*.36,h*.72,w*.42,h*.77);a.stroke();el(w*.74,h*.76,112,12);a.beginPath();a.moveTo(w*.5,h*.82);a.lineTo(w*.66,h*.78);a.stroke();a.fillStyle='#26415e';a.font='600 17px sans-serif';a.fillText('MERIDIAN',28,h-26);a.font='13px sans-serif';a.fillText('General arrangement · plan and elevation',138,h-26)})
]
// A framed picture on a wall, front toward +z.
export function picture(p,k,w=1.35){const h=w*2/3;rounded(p,walnut,0,0,.02,w+.2,h+.2,.05,.012);box(p,mat,0,0,.047,w+.13,h+.13,.006);panel(p,works[k%works.length](),0,0,.053,w,h);box(p,silver,0,h/2+.2,.1,w*.5,.02,.03);box(p,warm,0,h/2+.185,.1,w*.44,.008,.02)}
// Slatted timber over a wall, with light behind its edges.
export function slats(p,w,h=2.5,y=1.62){box(p,walnut,0,y,.042,w,h,.03);for(let x=-w/2+.05;x<w/2;x+=.105)box(p,walnut,x,y,.075,.052,h,.06);for(const s of [-1,1])box(p,warm,0,y+s*(h/2+.02),.03,w-.1,.014,.03)}
// `list`: [side wall (-1 toward the bow end, 1 the other), along the wall, what].
export function dress(p,r,list){for(const [side,at,what,size] of list){const g=group(p,r.x[0]+(r.x[1]-r.x[0])*at,0,side<0?r.z[0]+.13:r.z[1]-.13);g.rotation.y=side<0?0:PI;if(what==='slats')slats(g,size);else{const f=group(g,0,1.86,.1*(size||0));picture(f,what)}}}
// A jacket on a hanger, hung from its collar.
let jacket
export function garment(p,m,i){
 if(!jacket){const s=new T.Shape([[.045,0],[.12,-.03],[.205,-.075],[.245,-.2],[.262,-.42],[.258,-.66],[.2,-.67],[.188,-.42],[.172,-.3],[.176,-.6],[.196,-.94]].flatMap(([x,y])=>[new T.Vector2(x,y)]).concat([[-.196,-.94],[-.176,-.6],[-.172,-.3],[-.188,-.42],[-.2,-.67],[-.258,-.66],[-.262,-.42],[-.245,-.2],[-.205,-.075],[-.12,-.03],[-.045,0]].map(a=>new T.Vector2(...a))))
  jacket=new T.ExtrudeGeometry(s,{depth:.05,bevelThickness:.028,bevelSize:.02,bevelSegments:4,curveSegments:6});jacket.translate(0,0,-.025);const at=jacket.attributes.position;for(let k=0;k<at.count;k++){const x=at.getX(k),y=at.getY(k);at.setZ(k,at.getZ(k)*(1+.4*Math.sin(y*9+x*4))+.012*Math.sin(x*34)*-y)}jacket.computeVertexNormals()}
 const o=mesh(p,jacket,m);o.rotation.y=PI/2;o.scale.set(.92+.08*(i%3),.9+.12*(i%2),1);return o
}
