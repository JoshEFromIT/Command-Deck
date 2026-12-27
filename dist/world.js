// The shape of the ground. One height function serves the mesh, the flight model, the camera
// and the missions, so what the pilot sees is exactly what the ship can hit.
import {sea} from './aero.js'
import {shape,street,roof,toWorld,level,field,deck} from './capital.js'
export const reach=1900                 // half the width of the modelled surface
export const cells=300                  // grid cells across; they are finest around the pad
export const horizon=8200               // half the width of the coarse land and sea beyond it
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t

// Named places. `r` is the radius that has been levelled and `h` its height.
export const sites={
 pad:{name:'Pad 07',x:0,z:0,r:deck,h:0,kind:'land'},
 ridge:{name:'Kestrel Ridge',x:560,z:-520,r:34,h:118,kind:'land'},
 basin:{name:'Dry Basin',x:430,z:640,r:60,h:14,kind:'land'},
 brine:{name:'Brine Platform',x:-600,z:150,r:26,h:-60,kind:'sea'},
 thetis:{name:'Thetis Habitat',x:-930,z:-430,r:46,h:-104,kind:'deep'},
 skyport:{name:'Skyport',x:toWorld(field.u,field.v)[0],z:toWorld(field.u,field.v)[1],r:field.r-1,h:level(field.u),kind:'land'}
}
const levelled=[sites.ridge,sites.basin,sites.thetis]

// Gradient noise: scattered slopes, joined smoothly. With each value (0 to 1) comes its slope,
// which the erosion needs.
function lattice(seed){
 const gx=new Float32Array(65536),gz=new Float32Array(65536);let s=seed>>>0
 for(let i=0;i<gx.length;i++){s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);const a=((s^s>>>14)>>>0)/4294967296*Math.PI*2;gx[i]=Math.cos(a)*.75;gz[i]=Math.sin(a)*.75;s=s+0x6D2B79F5>>>0}
 const out=[0,0,0]
 return (x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*f*(10+f*(-15+6*f)),v=g*g*g*(10+g*(-15+6*g)),du=30*f*f*(f*(f-2)+1),dv=30*g*g*(g*(g-2)+1)
   const n=(j&255)*256,m=(j+1&255)*256,l=i&255,r=i+1&255,A=n+l,B=n+r,C=m+l,D=m+r
   const a=gx[A]*f+gz[A]*g,b=gx[B]*(f-1)+gz[B]*g-a,c=gx[C]*f+gz[C]*(g-1)-a,d=-a-b-c+gx[D]*(f-1)+gz[D]*(g-1)
   out[0]=.5+a+b*u+c*v+d*u*v
   out[1]=gx[A]+u*(gx[B]-gx[A])+v*(gx[C]-gx[A])+u*v*(gx[A]-gx[B]-gx[C]+gx[D])+du*(b+d*v)
   out[2]=gz[A]+u*(gz[B]-gz[A])+v*(gz[C]-gz[A])+u*v*(gz[A]-gz[B]-gz[C]+gz[D])+dv*(c+d*u)
   return out
 }
}
const noise=lattice(4703)
// Every octave is turned against the one before, so nothing lines up with the grid.
function rolling(x,z,scale,octaves){let h=0,a=.5,p=x/scale,q=z/scale;for(let i=0;i<octaves;i++){h+=a*noise(p,q)[0];a*=.5;[p,q]=[1.62*p-1.22*q+17.3,1.22*p+1.62*q-9.1]}return h}
// Mountains as water leaves them: fine detail is held back wherever the ground is already steep,
// which gives sharp crests, smooth flanks and valleys filled with what came off them.
function eroded(x,z,scale,octaves){
 let h=0,a=1,p=x/scale,q=z/scale,u=0,v=0
 for(let i=0;i<octaves;i++){const n=noise(p,q);u+=n[1];v+=n[2];h+=a*n[0]/(1+u*u+v*v);a*=.5;[p,q]=[1.6*p-1.2*q,1.2*p+1.6*q]}
 return h
}
export function relief(x,z){
 const r=Math.hypot(x,z)
 // The coast runs roughly north to south, west of the pad. Far out it wanders into gulfs and
 // capes, which only show from high up.
 const coast=x+265+330*(rolling(x+900,z-300,610,5)-.47)*smooth(120,420,r)+smooth(1500,3400,r)*9800*(rolling(x-5200,z+2600,3700,4)-.44)
 const inland=smooth(-40,330,coast),shelf=smooth(20,-560,coast)
 const range=smooth(.34,.56,rolling(x+3100,z+700,1500,3)),bend=90*(rolling(x-40,z+610,420,2)-.4)
 const peaks=Math.max(0,eroded(x+bend+610,z-bend-240,430,9)-.3)
 const hills=peaks*(78+192*range)*inland*smooth(70,560,r)+(rolling(x,z,150,4)-.42)*30*inland*smooth(50,220,r)
 let h=mix(-11-118*shelf+(eroded(x-400,z+90,210,6)-.4)*60*shelf-6*rolling(x,z,60,3),5+hills,smooth(-26,46,coast))
 // The pad stands in a shallow lagoon with coves and spits round it.
 const shore=r+(rolling(x+77,z-31,92,4)-.47)*190*smooth(34,95,r)
 h=mix(-8,h,smooth(50,150,shore))
 for(const s of levelled){const d=Math.hypot(x-s.x,z-s.z);if(d<s.r*3.4)h=mix(s.h,h,smooth(s.r,s.r*3.4,d))}
 return shape(x,z,h)
}

// Grid lines are packed toward the pad by a cubic, which has a closed form inverse.
const warp=u=>reach*(.25*u+.75*u*u*u)
const unwarp=x=>{const t=x/reach*2/3,q=Math.sqrt(t*t+1/729);return Math.cbrt(t+q)-Math.cbrt(q-t)}
function* survey(){
 const n=cells+1,heights=new Float32Array(n*n),line=Float64Array.from({length:n},(_,i)=>warp(i/cells*2-1))
 for(let j=0;j<n;j++){for(let i=0;i<n;i++)heights[j*n+i]=relief(line[i],line[j]);if(j%6===5)yield}
 grid={n,line,heights}
}
let grid=null;const rows=survey()
// The heights are worked out a few rows at a time (`surveying`) while there is time for it. Whoever
// needs one before that gets the rest of them at once.
export const terrain=()=>{while(!grid)rows.next();return grid}
export function* surveying(){while(!grid){rows.next();yield}}
// Height of the drawn mesh under a point, split into the same triangles.
export function elevation(x,z){
 const {n,heights}=terrain()
 const at=v=>Math.min(cells-1e-6,Math.max(0,(unwarp(v)+1)*.5*cells))
 const u=at(x),v=at(z),i=Math.floor(u),j=Math.floor(v),{line}=grid
 const fx=(Math.min(line[i+1],Math.max(line[i],x))-line[i])/(line[i+1]-line[i]),fz=(Math.min(line[j+1],Math.max(line[j],z))-line[j])/(line[j+1]-line[j])
 const a=heights[j*n+i],b=heights[j*n+i+1],c=heights[j*n+n+i],d=heights[j*n+n+i+1]
 return fx+fz<1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz)
}
// The same with the slope: height, and how much it rises along x and along z.
export function lie(x,z){
 const {n,heights,line}=terrain(),at=v=>Math.min(cells-1e-6,Math.max(0,(unwarp(v)+1)*.5*cells))
 const u=at(x),v=at(z),i=Math.floor(u),j=Math.floor(v),w=line[i+1]-line[i],d=line[j+1]-line[j]
 const fx=(Math.min(line[i+1],Math.max(line[i],x))-line[i])/w,fz=(Math.min(line[j+1],Math.max(line[j],z))-line[j])/d
 const a=heights[j*n+i],b=heights[j*n+i+1],c=heights[j*n+n+i],e=heights[j*n+n+i+1]
 return fx+fz<1?[a+(b-a)*fx+(c-a)*fz,(b-a)/w,(c-a)/d]:[e+(c-e)*(1-fx)+(b-e)*(1-fz),(e-c)/w,(e-b)/d]
}
// What the ship would touch: the pad deck, a street of the city, or the mesh.
export const ground=(x,z)=>Math.hypot(x,z)<sites.pad.r?0:street(x,z)??elevation(x,z)
export const shallow=(x,z)=>ground(x,z)<sea-.5
// The same with whatever stands on it: what the pilot, the camera and the autopilot must clear.
export const over=(x,z)=>roof(x,z)??ground(x,z)
// How much of the land around is really sea, 0 inland to 1 on the water.
export function shoreline(x,z,far=70){
 let wet=0;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(ground(x+Math.cos(a)*far,z+Math.sin(a)*far)<sea)wet++}
 return Math.min(1,wet/4)
}
