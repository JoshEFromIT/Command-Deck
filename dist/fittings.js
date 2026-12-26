// The ship's joinery: viewports, pocket doors, control plates, service hatches and lockers.
// Detail is let into a surface rather than stuck on it, which is what makes it look built.
import {T,V,PI,group,mesh,box,rounded,creased,cyl,ring,pipe,panel,sign,lit,paint,molded,ivory,ink,rim,trim,silver,ice} from './art.js'
import {doorM,mapped} from './materials.js'
import {coat} from './livery.js'

const smoked=new T.MeshStandardMaterial({color:0x070c12,roughness:.08,metalness:.2}),white=coat(molded(0xffffff,.36),0x66727e,0xc9d2db),rubber=molded(0x1b2229,.62)
const amber=lit(0xffb466)
function roundRect(path,w,h,r,y=0){
 const a=w/2,b=h/2
 path.moveTo(r-a,y-b);path.lineTo(a-r,y-b);path.absarc(a-r,y-b+r,r,-PI/2,0);path.lineTo(a,y+b-r);path.absarc(a-r,y+b-r,r,0,PI/2)
 path.lineTo(r-a,y+b);path.absarc(r-a,y+b-r,r,PI/2,PI);path.lineTo(-a,y-b+r);path.absarc(r-a,y-b+r,r,PI,PI*1.5);return path
}
const shapes=new Map()
function framed(key,make){if(!shapes.has(key))shapes.set(key,creased(make()));return shapes.get(key)}
const extrude=(shape,depth,bevel,segments=3)=>{const g=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:segments,curveSegments:12});g.translate(0,0,bevel-depth/2);return g}
// One viewport: a thick moulded surround with a rounded opening, a gasket and a deep sill.
export function viewport(p,x,w,{low=.74,high=3.8,top=4.62}={}){
 const key=[w,low,high].map(v=>v.toFixed(2)).join(),wide=w-.46,tall=high-low,mid=(low+high)/2,r=Math.min(.52,tall*.2)
 mesh(p,framed('port'+key,()=>{
   const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,top);s.lineTo(-w/2,top);s.closePath()
   s.holes.push(roundRect(new T.Path(),wide,tall,r,mid));return extrude(s,.4,.035,4)}),white,x,0,0)
 mesh(p,framed('seal'+key,()=>{
   const s=roundRect(new T.Shape(),wide+.05,tall+.05,r+.02,mid);s.holes.push(roundRect(new T.Path(),wide-.1,tall-.1,r-.04,mid));return extrude(s,.12,.02,2)}),rubber,x,0,0)
}
// A pocket door leaf: scanned alloy, a stepped meeting edge and a slot of smoked glass.
export function leaf(o,side,light){
 box(o,silver,0,1.6,0,1.6,3.22,.1)
 for(const face of [-1,1]){
   mapped(o,doorM,0,1.6,.054*face,1.58,3.18,1,1).rotation.y=face>0?0:PI
   rounded(o,rubber,-side*.5,2.12,.056*face,.2,1.02,.02,.045);rounded(o,smoked,-side*.5,2.12,.062*face,.15,.97,.02,.035)
   box(o,rim,-side*.775,1.6,.06*face,.035,3.18,.014)
   box(o,light,-side*.748,1.6,.06*face,.008,2.7,.012)
   // Recessed grab for manual opening.
   rounded(o,rubber,-side*.5,1.18,.057*face,.1,.3,.016,.03);box(o,silver,-side*.5,1.18,.063*face,.028,.22,.018)
 }
}
const faceplate=(()=>{let map;return ()=>map??=lit(0xffffff,{map:paint(256,384,(c,w,h)=>{
 c.fillStyle='#050a10';c.fillRect(0,0,w,h);c.strokeStyle='#7cc7ff';c.lineWidth=7;c.beginPath();c.arc(128,120,58,-.5*PI,1.2*PI);c.stroke()
 c.strokeStyle='#24425c';c.beginPath();c.arc(128,120,58,1.2*PI,1.5*PI);c.stroke();c.fillStyle='#e8f5ff';c.fillRect(102,92,20,56);c.fillRect(134,92,20,56)
 for(let i=0;i<4;i++){c.fillStyle=i===1?'#9fd7ff':'#2c4b66';c.fillRect(34,222+i*32,i===1?188:[150,0,120,170][i],9)}
})})})()
// Touch plate beside a door.
export function plate(p,x,y,z,yaw=0){
 const g=group(p,x,y,z);g.rotation.y=yaw
 rounded(g,trim,0,0,0,.29,.42,.05,.03);rounded(g,smoked,0,0,.012,.25,.38,.05,.022);panel(g,faceplate(),0,0,.0385,.2,.3)
}
const readout=(()=>{let map;return ()=>map??=lit(0xffffff,{map:paint(512,256,(c,w,h)=>{
 c.fillStyle='#050a10';c.fillRect(0,0,w,h);c.font='24px Michroma, sans-serif';c.fillStyle='#dcefff';c.fillText('SHIP COMM',28,52);c.fillStyle='#4c7da6';c.fillText('LOCAL',400,52)
 c.fillStyle='#17324a';c.fillRect(28,74,456,3);c.strokeStyle='#7cc7ff';c.lineWidth=3;c.beginPath()
 for(let x=0;x<=300;x+=3)c.lineTo(28+x,150+Math.sin(x*.16)*30*Math.sin(x/300*PI)*Math.sin(x*.037+1));c.stroke()
 for(let i=0;i<3;i++){c.fillStyle=['#7cc7ff','#29506f','#ffb466'][i];c.fillRect(360,100+i*38,124,24)}
})})})()
// Wall communicator, let into the bulkhead.
export function comm(p,x,y,z,yaw=0){
 const g=group(p,x,y,z);g.rotation.y=yaw
 rounded(g,trim,0,0,0,.66,.36,.05,.03);rounded(g,smoked,0,0,.012,.61,.31,.05,.022);panel(g,readout(),0,.005,.0385,.54,.26)
 for(let i=0;i<7;i++)box(g,rubber,-.09+i*.03,-.24,.012,.012,.05,.02)
}
// Crawlway hatch at deck level, with a hand wheel and hinge blocks.
export function crawlway(p,x,z,yaw,number){
 const g=group(p,x,.86,z);g.rotation.y=yaw
 mesh(g,framed('surround',()=>{const s=roundRect(new T.Shape(),1.5,1.42,.3);s.holes.push(roundRect(new T.Path(),1.18,1.1,.2));return extrude(s,.12,.028)}),white)
 rounded(g,rubber,0,0,-.03,1.2,1.12,.06,.05);rounded(g,white,0,0,0,1.12,1.04,.07,.18)
 rounded(g,trim,0,0,.03,.62,.54,.05,.12);ring(g,silver,0,0,.115,.17,.018,0);cyl(g,silver,0,0,.08,.05,.06,.07,20,PI/2)
 for(let i=0;i<3;i++){const a=i*PI*2/3+.4;pipe(g,silver,[0,0,.11],[Math.cos(a)*.17,Math.sin(a)*.17,.115],.012)}
 for(const y of [-.3,.3]){rounded(g,rim,-.6,y,.05,.14,.16,.09,.025);cyl(g,silver,-.6,y,.09,.024,.024,.19,12)}
 for(const y of [-.36,.36])box(g,amber,.49,y,.037,.018,.12,.008)
 sign(g,'CRAWLWAY  '+number,0,.64,.063,.66,.085,0,'#33475c','#c3ccd5')
}
// Emergency locker: flush door, piano hinge, window on the kit.
export function locker(p,x,z,yaw,title){
 const g=group(p,x,1.55,z);g.rotation.y=yaw
 rounded(g,rubber,0,0,-.02,.86,1.5,.08,.05);rounded(g,white,0,0,.01,.8,1.44,.07,.06);rounded(g,trim,0,-.3,.03,.6,.62,.05,.04)
 rounded(g,smoked,0,.36,.025,.52,.42,.05,.05);box(g,silver,.33,-.02,.06,.03,.2,.03);box(g,amber,-.33,.36,.048,.012,.36,.006)
 sign(g,title,0,.64,.05,.56,.075,0,'#33475c','#c3ccd5')
}
// Portal lining: jambs and head that the door slides out of, a lit reveal, and the track.
export function portal(g,light){
 mesh(g,framed('portal',()=>{
   const s=new T.Shape();s.moveTo(-1.92,0);s.lineTo(-1.92,3.62);s.lineTo(1.92,3.62);s.lineTo(1.92,0);s.lineTo(1.6,0);s.lineTo(1.6,2.86);s.absarc(1.26,2.86,.34,0,PI/2);s.lineTo(-1.26,3.2);s.absarc(-1.26,2.86,.34,PI/2,PI);s.lineTo(-1.6,0);s.closePath()
   return extrude(s,.62,.05,4)}),ivory)
 for(const face of [-1,1]){
   mesh(g,framed('gasket',()=>{
     const s=new T.Shape();s.moveTo(-1.7,0);s.lineTo(-1.7,2.86);s.absarc(-1.26,2.86,.44,PI,PI/2,true);s.lineTo(1.26,3.3);s.absarc(1.26,2.86,.44,PI/2,0,true);s.lineTo(1.7,0);s.lineTo(1.672,0);s.lineTo(1.672,2.86);s.absarc(1.26,2.86,.412,0,PI/2);s.lineTo(-1.26,3.272);s.absarc(-1.26,2.86,.412,PI/2,PI);s.lineTo(-1.672,0);s.closePath()
     return extrude(s,.012,.002,1)}),light,0,0,face*.309)
   box(g,silver,0,.012,face*.2,3.2,.026,.16)
   plate(g,2.2,1.42,face*.12,face>0?0:PI)
 }
 box(g,rim,0,.01,0,3.2,.024,.2);for(const z of [-.05,.05])box(g,ink,0,.0235,z,3.2,.004,.018)
}
