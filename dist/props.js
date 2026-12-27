// Shared shapes and materials for things that stand on a deck: turned pieces, bent tube,
// framed screens and planters. Used by outfit.js for the ship and civics.js for the city.
import {T,V,group,mesh,box,rounded,panel,paint,lit,finish,molded,ivory} from './art.js'
import {cloth,hide} from './materials.js'
import {gloss,glowLine} from './joinery.js'
import {coat} from './livery.js'
import {soil} from './flora.js'
// A raked gravel path: small stones, each with a lit and a shaded side.
const stones=(bumpy)=>paint(512,512,(a,w)=>{let seed=17;const r=()=>(seed=seed*16807%2147483647)/2147483647;a.fillStyle=bumpy?'#555':'#a39a88';a.fillRect(0,0,w,w)
 for(let i=0;i<5200;i++){const x=r()*w,y=r()*w,s=2+r()*4.4,v=r();for(const dx of [0,-w])for(const dy of [0,-w]){if(x+dx<-8&&x<w-8||y+dy<-8&&y<w-8)continue;a.fillStyle=bumpy?'#222':'rgba(74,66,54,.6)';a.beginPath();a.ellipse(x+dx+1,y+dy+1.2,s,s*.78,v*6,0,7);a.fill();a.fillStyle=bumpy?'rgb('+[0,0,0].map(()=>150+Math.floor(v*100))+')':'hsl('+(32+v*14)+','+(8+v*12)+'%,'+(58+v*24)+'%)';a.beginPath();a.ellipse(x+dx,y+dy,s*.92,s*.7,v*6,0,7);a.fill()}}})
export const gravel=finish(0xcfc8ba,0,.96,{map:stones(false),bumpMap:stones(true),bumpScale:.9});for(const k of ['map','bumpMap'])gravel[k].wrapS=gravel[k].wrapT=T.RepeatWrapping
export const linen=cloth(0xb9c4cf,2),navy=hide(0x2c4260),tan=hide(0x8a6a4a),rubber=finish(0x171b20,.05,.8),brass=finish(0xb08a55,1,.34),paintY=finish(0xc99a2e,.35,.5),steel=finish(0x8d98a3,.95,.36),crateM=coat(molded(0xffffff,.6),0x56626f,0x9aa6b2)
export const jade=finish(0x2f4c43,.05,.35),warm=lit(0xffd9a0),glass=new T.MeshPhysicalMaterial({color:0xcfe6f2,roughness:.04,metalness:0,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
export const lathe=(p,m,pts,x=0,y=0,z=0,n=40)=>mesh(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),n),m,x,y,z)
export const curve=(p,m,pts,r,n=32,closed=false)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a)),closed),n,r,8,closed),m)
export const screenOn=(p,m,x,y,z,w,h,yaw=0,tilt=0)=>{const g=group(p,x,y,z);g.rotation.set(tilt,yaw,0);rounded(g,gloss,0,0,0,w+.12,h+.12,.08,.035);panel(g,m,0,0,.046,w,h);return g}
export const planter=(p,x,z,w,d,h=.5)=>{rounded(p,ivory,x,h/2,z,w,h,d,.09);box(p,soil,x,h-.02,z,w-.24,.06,d-.24);box(p,glowLine,x,.05,z,w+.01,.018,d+.01)}
export const paints=[0x3c5878,0x7d3b2f,0x5b6670,0x3f6157].map(c=>finish(c,.45,.52))
