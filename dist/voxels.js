// A deck as light finds it: a grid of small cubes, each empty, filled or aglow. It is made from
// the triangles the deck is drawn with, so a table somebody adds to a room casts its shade without
// being mentioned anywhere else. Plain arithmetic on arrays, which lets a test build a room from a
// dozen triangles and measure it. radiance.js sends light through the result.
const {ceil,floor,max,min,sqrt,abs,round}=Math
export const OUTSIDE=255                   // what lies beyond the rooms: the sky, or nothing at all
// Four numbers for each cube: what fills it, which lamp shines in it, how much of what you would
// hit there is lamp, and the room round it. The last says how many cubes in every direction are
// surely empty; from 128 on the cube itself is taken, and the rest is how densely.
const TAKEN=128

// A grid round `zones`, the boxes that belong to the deck. The cubes grow with the deck, so that a
// hall is not a hundred times the work of a cabin.
export function grid(zones,{fine=.25,most=600000}={}){
 const low=[0,1,2].map(k=>min(...zones.map(z=>z.low[k]))),span=low.map((v,k)=>max(...zones.map(z=>z.high[k]))-v)
 const sides=size=>span.map(v=>{const n=ceil(v/size-1e-6)+2;return n+n%2});let size=fine
 while(sides(size).reduce((a,b)=>a*b)>most)size*=1.04
 const n=sides(size)
 // One layer more on every side is outside, so nothing that travels can leave the grid.
 return {low:low.map(v=>v-size),size,n,zones,data:new Uint8Array(n[0]*n[1]*n[2]*4)}
}
export const cube=({low,size,n},x,y,z)=>{
 const i=floor((x-low[0])/size),j=floor((y-low[1])/size),k=floor((z-low[2])/size)
 return i<0||j<0||k<0||i>=n[0]||j>=n[1]||k>=n[2]?-1:i+n[0]*(j+n[1]*k)
}
// Fills the grid. A part is {pos, index, count, matrix, skin, lamp}: corners, the order they are
// used in, how many triangles, where it stands (16 numbers), and the number of its surface or, if
// it shines, of its lamp. Works in steps and gives way after every `chunk` corners or so.
// The long loops are ordinary functions, and one call of them is a step. Browsers translate those
// into fast code, but a generator that is entered for a moment and left again they may read word by
// word for ever, which takes a hundred times as long.
export function* fill(g,parts,chunk=24000){
 const {low,size,n,data,zones}=g,[nx,ny,nz]=n,all=nx*ny*nz,inv=1/size,face=size*size
 const area=new Float32Array(all),lead=new Float32Array(all),shine=new Float32Array(all),first=new Float32Array(all),skin=new Uint8Array(all),lamp=new Uint8Array(all)
 // Whoever covers most of a cube names it. One pass is enough: a vote for the leader adds to the
 // lead, any other takes from it, and when the lead is used up the next one takes over.
 const vote=(who,lead,at,by,a)=>{if(who[at]===by)lead[at]+=a;else if((lead[at]-=a)<0){who[at]=by;lead[at]=-lead[at]}}
 // Goes on with a part from its triangle `t`, and says how far it has come.
 let spent=0
 function sweep({pos,index,count,matrix:e,skin:by=0,lamp:lit=0},t){
   let work=spent
   for(;t<count&&work<=chunk;t++){
     let a=t*3,b=a+1,c=a+2;if(index){a=index[a];b=index[b];c=index[c]}a*=3;b*=3;c*=3
     const X=pos[a],Y=pos[a+1],Z=pos[a+2];let ax=e[0]*X+e[4]*Y+e[8]*Z+e[12],ay=e[1]*X+e[5]*Y+e[9]*Z+e[13],az=e[2]*X+e[6]*Y+e[10]*Z+e[14]
     const p=pos[b]-X,q=pos[b+1]-Y,r=pos[b+2]-Z;let ux=e[0]*p+e[4]*q+e[8]*r,uy=e[1]*p+e[5]*q+e[9]*r,uz=e[2]*p+e[6]*q+e[10]*r
     const s=pos[c]-X,v=pos[c+1]-Y,w=pos[c+2]-Z;let vx=e[0]*s+e[4]*v+e[8]*w,vy=e[1]*s+e[5]*v+e[9]*w,vz=e[2]*s+e[6]*v+e[10]*w
     let mx=uy*vz-uz*vy,my=uz*vx-ux*vz,mz=ux*vy-uy*vx;const twice=sqrt(mx*mx+my*my+mz*mz);if(!(twice>1e-9))continue
     // A surface belongs to the cube behind it, so that the air in front stays free.
     const back=-.04*size/twice;mx=mx*back-low[0];my=my*back-low[1];mz=mz*back-low[2]
     // Taken in rows along the longest side, two for every cube. So a lamp thirty metres long and a
     // hand wide costs as much as its surface, not as much as a square of thirty metres.
     let wx=vx-ux,wy=vy-uy,wz=vz-uz,far=ux*ux+uy*uy+uz*uz;const one=vx*vx+vy*vy+vz*vz,two=wx*wx+wy*wy+wz*wz
     if(two>far&&two>=one){ax+=ux;ay+=uy;az+=uz;vx=-ux;vy=-uy;vz=-uz;ux=wx;uy=wy;uz=wz;far=two}
     else if(one>far){ax+=vx;ay+=vy;az+=vz;ux=-vx;uy=-vy;uz=-vz;vx=wx;vy=wy;vz=wz;vx=-vx;vy=-vy;vz=-vz;far=one}
     far=sqrt(far);const rows=ceil(twice/far*inv*2);far*=inv*2
     for(let j=0;j<rows;j++){
       const h=(j+.5)/rows,wide=1-h,n=ceil(far*wide),part=twice*wide/(rows*n)
       for(let i=0;i<n;i++){
         const f=wide*(i+.5)/n,x=floor((ax+ux*f+vx*h+mx)*inv),y=floor((ay+uy*f+vy*h+my)*inv),z=floor((az+uz*f+vz*h+mz)*inv)
         if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)continue
         const at=x+nx*(y+ny*z);if(lit){shine[at]+=part;vote(lamp,first,at,lit,part)}else{area[at]+=part;vote(skin,lead,at,by,part)}
       }
       work+=n
     }
     work+=3
   }
   spent=work;return t
 }
 for(const part of parts)for(let t=0;t<part.count;){t=sweep(part,t);if(spent>chunk){spent=0;yield}}
 yield
 // Everything is outside until a room says otherwise.
 const open=new Uint8Array(all)
 for(const z of zones){
   const [a,b,c]=z.low.map((v,k)=>max(1,round((v-low[k])*inv))),[p,q,r]=z.high.map((v,k)=>min(n[k]-1,max(1,ceil((v-low[k])*inv-.02))))
   for(let k=c;k<r;k++)for(let j=b;j<q;j++)open.fill(1,a+nx*(j+ny*k),p+nx*(j+ny*k))
 }
 function settle(at,end){for(;at<end;at++){
   const whole=area[at]+shine[at],o=at*4,thick=whole/face
   // A wall fills its cube. Of a rail or a leaf only part is in the way. A strip of light counts for
   // what it covers, so that it gives no more and no less than it has.
   const lit=whole?shine[at]/whole:0,plain=thick<.45?thick*.4:.18+(thick-.45)*2.83,dense=thick>.74?1:plain+(thick*.8-plain)*lit
   if(dense>.03){data[o]=skin[at]||1;data[o+1]=lamp[at];data[o+2]=round(255*lit);data[o+3]=TAKEN+round(dense*(255-TAKEN))}
   else if(!open[at]){data[o]=OUTSIDE;data[o+1]=data[o+2]=0;data[o+3]=255}
   else data[o]=data[o+1]=data[o+2]=data[o+3]=0
 }}
 for(let at=0;at<all;at+=65536){settle(at,min(all,at+65536));yield}
 yield* clearing(g);return g
}
// How far it is to the next cube that is taken, counted the way a king moves. Twice through the
// grid, once from each end, each cube asking the neighbours that have been seen.
function* clearing({n:[nx,ny,nz],data}){
 const a=nx,b=nx*ny,seen=[];for(let k=-1;k<=0;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(k<0||j<0||j===0&&i<0)seen.push((i+j*a+k*b)*4)
 function layer(way,k){
   for(let u=1;u<ny-1;u++){
     const j=way>0?u:ny-1-u
     for(let v=1;v<nx-1;v++){
       const o=((way>0?v:nx-1-v)+a*j+b*k)*4+3;if(data[o]>=TAKEN)continue
       let least=way>0?126:data[o]-1
       for(let i=0;i<13;i++){const w=data[o+way*seen[i]];if(w>=TAKEN){least=0;break}if(w<least)least=w}
       data[o]=least+1
     }
   }
 }
 for(const way of [1,-1])for(let q=1;q<nz-1;q++){layer(way,way>0?q:nz-1-q);if(q%24===0)yield}
}
// What a ray meets that starts at a point and goes one way: the reference for the shader, which
// does the same. `chance` decides whether something thin is hit. Gives the cube, or -1.
export function meet(g,[x,y,z],[dx,dy,dz],chance=()=>0){
 const {low,size,n,data}=g;let p=[x,y,z].map((v,k)=>(v-low[k])/size),steps=0
 const d=[dx,dy,dz].map(v=>abs(v)<1e-6?1e-6:v)
 while(steps++<400){
   const c=p.map(floor);if(c.some((v,k)=>v<0||v>=n[k]))return {at:-1,steps}
   const at=c[0]+n[0]*(c[1]+n[1]*c[2]),a=data[at*4+3]
   if(a>=TAKEN&&chance()<=(a-TAKEN)/(255-TAKEN))return {at,steps,point:p.map((v,k)=>v*size+low[k])}
   const s=a<TAKEN&&a>1?a-1:min(...d.map((v,k)=>(c[k]+(v>0)-p[k])/v))+1e-3
   p=p.map((v,k)=>v+d[k]*s)
 }
 return {at:-1,steps}
}
