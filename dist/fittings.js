// The ship's joinery: viewports, pocket doors, control plates, service hatches and lockers.
// Detail is let into a surface rather than stuck on it, which is what makes it look built.
import {T,PI,group,mesh,box,rounded,neat,creased,cyl,ring,pipe,panel,sign,lit,paint,molded,ivory,ink,rim,trim,silver} from './art.js'
import {doorM,mapped,bulb} from './materials.js'
import {coat} from './livery.js'

const smoked=new T.MeshStandardMaterial({color:0x070c12,roughness:.08,metalness:.2}),white=coat(molded(0xffffff,.36),0xc8ccd0,0xe4e7ea),rubber=molded(0x1b2229,.62)
const amber=lit(0xffb466)
function roundRect(path,w,h,r,y=0){
 const a=w/2,b=h/2
 path.moveTo(r-a,y-b);path.lineTo(a-r,y-b);path.absarc(a-r,y-b+r,r,-PI/2,0);path.lineTo(a,y+b-r);path.absarc(a-r,y+b-r,r,0,PI/2)
 path.lineTo(r-a,y+b);path.absarc(r-a,y+b-r,r,PI/2,PI);path.lineTo(-a,y-b+r);path.absarc(r-a,y-b+r,r,PI,PI*1.5);return path
}
const shapes=new Map()
function framed(key,make){if(!shapes.has(key))shapes.set(key,creased(make()));return shapes.get(key)}
const extrude=(shape,depth,bevel,segments=3)=>{const g=new T.ExtrudeGeometry(neat(shape,12),{depth:depth-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:segments});g.translate(0,0,bevel-depth/2);return g}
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
 box(o,silver,0,1.6,0,1.6,3.22,.1);if(side<0)box(o,rubber,.81,1.6,0,.04,3.2,.04)      // a lip that reaches into the other leaf, so that nothing shows between them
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
// The front door of a home: one leaf of a size to match, in a panel as high as the wall, with the
// number, the name and a lamp beside it. Its outer face looks toward +z.
export const slim={half:.6,high:2.34,travel:1.26}
// Follows an opening with round upper corners, from its left foot to its right.
const arched=(path,a,h,r)=>{path.lineTo(-a,0);path.lineTo(-a,h-r);path.absarc(r-a,h-r,r,PI,PI/2,true);path.lineTo(a-r,h);path.absarc(a-r,h-r,r,PI/2,0,true);path.lineTo(a,0);return path}
const card=(number,name,work)=>lit(0xffffff,{map:paint(256,360,(c,w,h)=>{
 c.fillStyle='#070d14';c.fillRect(0,0,w,h);c.fillStyle='#eef6fc';c.font='44px Michroma, sans-serif';c.fillText(number,22,78);c.fillStyle='#5fb8ff';c.fillRect(22,104,w-44,3)
 c.fillStyle='#cfdde9';c.font='500 25px "Inter Tight", sans-serif';name.split(' and ').forEach((t,i,all)=>c.fillText(i<all.length-1?t+' and':t,22,146+i*30));c.fillStyle='#7f98ae';c.font='400 21px "Inter Tight", sans-serif';c.fillText(work,22,name.includes(' and ')?208:178)
 c.strokeStyle='#7cc7ff';c.lineWidth=4;c.beginPath();c.arc(56,290,30,0,7);c.stroke();c.fillStyle='#7cc7ff';c.beginPath();c.arc(56,290,9,0,7);c.fill();for(let i=0;i<3;i++){c.fillStyle=i?'#24425c':'#7fe0b0';c.fillRect(116,268+i*18,i?[0,70,92][i]:112,6)}
})})
const pane=bulb(0xffd9a8,2.6,{map:paint(64,512,(a,w,h)=>{const g=a.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b98d5e');g.addColorStop(.35,'#f4d6ab');g.addColorStop(.7,'#e3bd8c');g.addColorStop(1,'#8f6a45');a.fillStyle=g;a.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){a.fillStyle='rgba(60,34,14,.22)';a.fillRect(x,0,3,h)}})}),eave=bulb(0xfff0da,20)
export function doorset(g,light,{number,name,work}){
 const {half:a,high:h}=slim
 mesh(g,framed('doorset',()=>{const s=new T.Shape();s.moveTo(-1.21,0);arched(s,a,h,.13);s.lineTo(1.21,0);s.lineTo(1.21,4.6);s.lineTo(-1.21,4.6);s.closePath();return extrude(s,.27,.012,2)}),white)
 for(const f of [-1,1]){mesh(g,framed('architrave',()=>{const s=new T.Shape();s.moveTo(-a-.085,0);arched(s,a,h,.13);s.lineTo(a+.085,0);s.lineTo(a+.085,h-.05);s.absarc(a-.05,h-.05,.135,0,PI/2);s.lineTo(.05-a,h+.085);s.absarc(.05-a,h-.05,.135,PI/2,PI);s.closePath();return extrude(s,.05,.012,3)}),rim,0,0,f*.143);box(g,silver,0,.012,f*.09,2*a,.022,.09)}
 box(g,ink,0,.006,0,2*a,.012,.07);box(g,light,0,h+.112,.139,1.36,.008,.006)
 const at=group(g,.93,1.52,.14);rounded(at,trim,0,0,0,.31,.43,.026,.011);rounded(at,smoked,0,0,.006,.28,.4,.024,.01);panel(at,card(number,name,work),0,0,.0186,.256,.36)
 rounded(g,rim,0,2.66,.22,.62,.05,.17,.016);box(g,eave,0,2.632,.23,.52,.008,.07)
}
// Its leaf: a flush board with a reeded pane that shows whether anybody has a light on.
export function flush(o){
 const h=slim.high
 rounded(o,white,0,h/2+.012,0,1.26,h+.02,.062,.012)
 for(const f of [-1,1]){rounded(o,rubber,.05,h/2+.01,.0265*f,.98,h-.2,.012,.005);mapped(o,doorM,.05,h/2+.01,.0335*f,.95,h-.23,.6,.72).rotation.y=f>0?0:PI
   rounded(o,rubber,-.3,1.36,.034*f,.13,1.36,.012,.005);panel(o,pane,-.3,1.36,.0406*f,.1,1.33).rotation.y=f>0?0:PI
   rounded(o,rubber,-.53,1.08,.031*f,.055,.34,.012,.005);box(o,silver,-.53,1.08,.037*f,.018,.27,.008)}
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
