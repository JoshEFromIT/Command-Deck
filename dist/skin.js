// Turns hull-form surfaces into meshes.
import {T,mesh} from './art.js'
import {frame,decal} from './hullform.js'

function geometry({pos,norm,uv,idx}){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  if(norm)g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  else g.computeVertexNormals()
  return g
}

// Smooth patch of a surface. UVs are measured in hull units so that every panel on the
// ship is the same size; rows narrow with the hull, which keeps the seams streamlined.
// `unit` swaps those UVs for a plain 0-1 range across v and along u, for effect sheets.
// `round` tapers both u ends of a patch into a smooth arc over that fraction of its length.
// `lip` folds the v edges inward to give an open shell visible thickness.
export function skin(s,{u=[0,1],v=[0,1],nu=72,nv=32,gap=0,lip=0,round=0,unit=false}={}){
  const pos=[],norm=[],uv=[],idx=[]
  const mid=frame(s,(u[0]+u[1])/2,(v[0]+v[1])/2)
  const ku=Math.hypot(...mid.along),kv=Math.hypot(...mid.around)
  const cols=Array.from({length:nv+1},(_,j)=>({v:v[0]+(v[1]-v[0])*j/nv,depth:0}))
  if(lip){cols.unshift({v:v[0],depth:lip});cols.push({v:v[1],depth:lip})}
  const stride=cols.length
  for(let i=0;i<=nu;i++){
    // Rounded patches bunch their rows at the ends, where the outline turns fastest.
    const t=round?(1-Math.cos(Math.PI*i/nu))/2:i/nu,a=u[0]+(u[1]-u[0])*t
    const turn=round?Math.max(0,(Math.abs(2*t-1)-1+round)/round):0,width=Math.sqrt(1-turn*turn)
    for(const c of cols){
      const {p,n}=frame(s,a,round?(v[0]+v[1])/2+(c.v-(v[0]+v[1])/2)*width:c.v)
      pos.push(...p.map((q,k)=>q+n[k]*(gap-c.depth)))
      norm.push(...n)
      if(unit)uv.push((c.v-v[0])/(v[1]-v[0]),i/nu);else uv.push(a*ku,c.v*kv)
    }
  }
  for(let i=0;i<nu;i++)for(let j=0;j<stride-1;j++){
    const a=i*stride+j,b=a+1,c=a+stride,d=c+1
    if(s.flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)
  }
  return geometry({pos,norm,uv,idx})
}

// Flat end plate: the cross-section at u, scaled about its centre and shifted along z.
export function cap(s,u,scale=1,dz=0,aft=true,n=48){
  const ringPts=Array.from({length:n},(_,i)=>s.point(u,i/n))
  const mid=[0,1,2].map(k=>ringPts.reduce((t,p)=>t+p[k],0)/n)
  const pos=[mid[0],mid[1],mid[2]+dz],norm=[0,0,aft?1:-1],uv=[0,0],idx=[]
  ringPts.forEach((p,i)=>{
    const x=(p[0]-mid[0])*scale,y=(p[1]-mid[1])*scale
    pos.push(mid[0]+x,mid[1]+y,p[2]+dz);norm.push(0,0,aft?1:-1);uv.push(x,y)
    const a=i+1,b=(i+1)%n+1
    if(aft!==!!s.flip)idx.push(0,a,b);else idx.push(0,b,a)
  })
  return geometry({pos,norm,uv,idx})
}

export function decalGeometry(s,options,origin=[0,0,0]){
  const {rows,nu,nv,flip}=decal(s,options),pos=[],uv=[],idx=[]
  for(const r of rows){pos.push(...r.p.map((q,k)=>q-origin[k]));uv.push(...r.uv)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1
    if(flip)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d)
  }
  return geometry({pos,uv,idx})
}

// Sweep beveled sections. Duplicate the corner normals across the section
// but interpolate along the spine so the chamfers hold their highlights.
export function sweep(parent,mat,rows,closed=true,isCapped=true,reverse=false){
 const pos=[],uv=[],idx=[],m=rows[0].length
 function tri(a,b,c){if(reverse)idx.push(c,b,a);else idx.push(a,b,c)}
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
 for(let j=0;j<(closed?m:m-1);j++){
   let u=0
   rows.forEach((row,i)=>{
     const a=row[j],b=row[(j+1)%m],k=pos.length/3
     if(i)u+=dist(a,rows[i-1][j])
     pos.push(...a,...b);uv.push(u/9,j*.11,u/9,j*.11+dist(a,b)/4.5)
     if(i){tri(k-2,k,k+1);tri(k-2,k+1,k-1)}
   })
 }
 if(closed&&isCapped)for(const end of [0,1]){
   const row=rows[end?rows.length-1:0],k=pos.length/3
   row.forEach(([x,y,z])=>{pos.push(x,y,z);uv.push((x+z)/9,y/4.5)})
   for(let i=1;i<m-1;i++)end?tri(k,k+i+1,k+i):tri(k,k+i,k+i+1)
 }
 mesh(parent,geometry({pos,uv,idx}),mat)
}
