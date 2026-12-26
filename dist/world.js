// The shape of the ground. One height function serves the mesh, the flight model, the camera
// and the missions, so what the pilot sees is exactly what the ship can hit.
import {sea} from './aero.js'
export const reach=1900                 // half the width of the modelled surface
export const cells=300                  // grid cells across; they are finest around the pad
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t

// Named places. `r` is the radius that has been levelled and `h` its height.
export const sites={
 pad:{name:'Pad 07',x:0,z:0,r:21,h:0,kind:'land'},
 ridge:{name:'Kestrel Ridge',x:560,z:-520,r:34,h:118,kind:'land'},
 basin:{name:'Dry Basin',x:430,z:640,r:60,h:14,kind:'land'},
 brine:{name:'Brine Platform',x:-600,z:150,r:26,h:-60,kind:'sea'},
 thetis:{name:'Thetis Habitat',x:-930,z:-430,r:46,h:-104,kind:'deep'}
}
const levelled=[sites.ridge,sites.basin,sites.thetis]

function lattice(seed){
 const values=new Float32Array(65536);let s=seed>>>0
 for(let i=0;i<values.length;i++){s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);values[i]=((s^s>>>14)>>>0)/4294967296;s=s+0x6D2B79F5>>>0}
 return (x,y)=>{
   const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*u*(10+u*(-15+6*u));v=v*v*v*(10+v*(-15+6*v))
   const at=(a,b)=>values[(b&255)*256+(a&255)]
   return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)
 }
}
const noise=lattice(4703)
function rolling(x,z,scale,octaves){let h=0,a=.5,f=1/scale;for(let i=0;i<octaves;i++){h+=a*noise(x*f+i*17.3,z*f-i*9.1);a*=.5;f*=2.03}return h}
// Ridged noise weighted by the octave above it: sharp crests, smooth valley floors.
function ridged(x,z,scale,octaves){let h=0,a=.5,f=1/scale,w=1;for(let i=0;i<octaves;i++){let n=1-Math.abs(noise(x*f+i*31.7,z*f+i*11.9)*2-1);n*=n*w;w=Math.min(1,n*1.9);h+=a*n;a*=.5;f*=2.11}return h}

export function relief(x,z){
 const r=Math.hypot(x,z)
 // The coast runs roughly north to south, west of the pad.
 const coast=x+265+260*(rolling(x+900,z-300,520,4)-.47)
 const inland=smooth(-40,330,coast),shelf=smooth(20,-560,coast)
 const hills=ridged(x,z,560,7)*250*inland*smooth(60,520,r)+(rolling(x,z,130,4)-.45)*26*inland*smooth(40,200,r)
 let h=mix(-11-118*shelf+ridged(x-400,z+90,240,5)*46*shelf-6*rolling(x,z,60,3),5+hills,smooth(-26,46,coast))
 // The pad stands in a shallow lagoon.
 h=mix(-8,h,smooth(46,150,r))
 for(const s of levelled){const d=Math.hypot(x-s.x,z-s.z);if(d<s.r*3.4)h=mix(s.h,h,smooth(s.r,s.r*3.4,d))}
 return h
}

// Grid lines are packed toward the pad by a cubic, which has a closed form inverse.
const warp=u=>reach*(.25*u+.75*u*u*u)
const unwarp=x=>{const t=x/reach*2/3,q=Math.sqrt(t*t+1/729);return Math.cbrt(t+q)-Math.cbrt(q-t)}
export function survey(){
 const n=cells+1,heights=new Float32Array(n*n),line=Float64Array.from({length:n},(_,i)=>warp(i/cells*2-1))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]=relief(line[i],line[j])
 return {n,line,heights}
}
let grid=null
export const terrain=()=>grid??=survey()
// Height of the drawn mesh under a point, split into the same triangles.
export function elevation(x,z){
 const {n,heights}=terrain()
 const at=v=>Math.min(cells-1e-6,Math.max(0,(unwarp(v)+1)*.5*cells))
 const u=at(x),v=at(z),i=Math.floor(u),j=Math.floor(v),{line}=grid
 const fx=(Math.min(line[i+1],Math.max(line[i],x))-line[i])/(line[i+1]-line[i]),fz=(Math.min(line[j+1],Math.max(line[j],z))-line[j])/(line[j+1]-line[j])
 const a=heights[j*n+i],b=heights[j*n+i+1],c=heights[j*n+n+i],d=heights[j*n+n+i+1]
 return fx+fz<1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz)
}
// What the ship would touch: the pad deck, the mesh, or the platform's landing ring.
export const ground=(x,z)=>Math.hypot(x,z)<sites.pad.r?0:elevation(x,z)
export const shallow=(x,z)=>elevation(x,z)<sea-.5
