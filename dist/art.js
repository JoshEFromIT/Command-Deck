import {coat} from './livery.js'
export const T=window.THREE, PI=Math.PI, tau=2*PI,V=(...args)=>new T.Vector3(...args)
export function rng(seed=1){return ()=>((seed=seed*16807%2147483647)/2147483647)}
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  parent.add(o);o.position.set(x,y,z);return o
}
export function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
// Effect shaders author colour as it should look on screen. Decoding here and encoding with
// three's chunk gives the same result on the canvas and in the linear HDR target.
export const screenColor='\ngl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n'
export function lit(color,opt={}){return new T.MeshBasicMaterial({color,toneMapped:false,...opt})}
export function finish(color,metalness=.2,roughness=.46,opt={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...opt})
}
const loader=new T.TextureLoader()
export function tile(file,color=false,repeat=1){
  const map=loader.load('assets/'+file+'.jpg')
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat);map.anisotropy=8
  if(color)map.colorSpace=T.SRGBColorSpace
  return map
}
// Material from a baked surface: see surfaces.py for how the maps are made.
export function surfaced(name,{color=0xffffff,relief=1,repeat=1,...options}={}){
  const arm=tile(name+'-arm',false,repeat)
  return finish(color,1,1,{map:tile(name+'-color',true,repeat),normalMap:tile(name+'-nor',false,repeat),
    normalScale:new T.Vector2(relief,relief),roughnessMap:arm,metalnessMap:arm,aoMap:arm,...options})
}
const grain=surfaced('brushed',{relief:.6})
const brushed=(color,metalness,roughness)=>{const m=grain.clone();m.color.set(color);m.metalness=metalness;m.roughness=roughness;return m}
// Moulded composite: plain colour, with the gloss broken up by wiping and handling.
const wiped=tile('satin-arm')
export const molded=(color,roughness=.5,metalness=.02,options)=>finish(color,metalness,roughness*2,{roughnessMap:wiped,...options})
export const ivory=coat(molded(0xffffff,.34),0x77838f,0xcbd4dc),ink=molded(0x141b23,.42,.3),silver=brushed(0xb9c1c9,1,.74),rim=brushed(0x4a5561,.9,.8),trim=brushed(0x8fa3b8,1,.66)
export const white=lit(0xf5ffff),ice=lit(0x8fdcea),gold=lit(0xffbb65),blue=lit(0x1688eb),red=lit(0xff352d),black=lit(0x030a12)
export function mesh(p,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o)
  o.receiveShadow=o.castShadow=!!m.isMeshStandardMaterial;return o
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,18,12),plane=new T.PlaneGeometry()
// Unit box with beveled edges. Corners keep one normal per face, so shading rolls across
// each bevel and catches a highlight, for the same 24 vertices as a plain box. The bevel
// is solved per size because the mesh is scaled up from the unit cube.
const bevels=new Map()
function beveled(size){
  const r=Math.min(.016,Math.min(...size)*.24),key=size.map(v=>v.toFixed(3)).join()
  if(bevels.has(key))return bevels.get(key)
  const pos=[],norm=[],uv=[],idx=[],inner=size.map(v=>.5-r/v),at={}
  for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
    const b=(axis+1)%3,c=(axis+2)%3,first=pos.length/3
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=[0,0,0],n=[0,0,0];p[axis]=side*.5;p[b]=i*inner[b];p[c]=j*inner[c];n[axis]=side
      const corner=[0,0,0];corner[axis]=side;corner[b]=i;corner[c]=j
      at[axis+':'+corner]=pos.length/3
      pos.push(...p);norm.push(...n)
      // UVs run in meters so surface grain keeps its scale on every part.
      const [u,v]=axis===0?[2,1]:axis===1?[0,2]:[0,1];uv.push(p[u]*size[u],p[v]*size[v])
    }
    idx.push(...(side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(q=>q+first))
  }
  const face=(...v)=>{
    // Wind outward: compare the face normal with the direction from the centre.
    const [a,b2,c2]=v.map(k=>V(...pos.slice(k*3,k*3+3)).multiply(V(...size)))
    const n=b2.clone().sub(a).cross(c2.clone().sub(a))
    idx.push(...(n.dot(a.clone().add(b2).add(c2))>0?v:[v[0],v[2],v[1]]))
  }
  for(let axis=0;axis<3;axis++)for(const i of [-1,1])for(const j of [-1,1]){
    const b=(axis+1)%3,c=(axis+2)%3,end=k=>{const q=[0,0,0];q[axis]=k;q[b]=i;q[c]=j;return q}
    const v=[at[b+':'+end(-1)],at[b+':'+end(1)],at[c+':'+end(1)],at[c+':'+end(-1)]]
    face(v[0],v[1],v[2]);face(v[0],v[2],v[3])
  }
  for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])face(...[0,1,2].map(a=>at[a+':'+[i,j,k]]))
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  bevels.set(key,g);return g
}
export function box(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const o=mesh(p,m.isMeshStandardMaterial?beveled([w,h,d]):cube,m,x,y,z)
  o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');return o
}
export function panel(p,m,x,y,z,w,h,rotX=0,rotY=0){
  const o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rotX,rotY,0,'YXZ');return o
}
export function oval(p,m,x,y,z,w,h,d){
  const o=mesh(p,Math.max(w,h,d)>1.5?new T.SphereGeometry(1,58,32):sphere,m,x,y,z);o.scale.set(w,h,d);return o
}
export function cyl(p,m,x,y,z,top,bottom,h,n=40,rx=0){
  const o=mesh(p,new T.CylinderGeometry(top,bottom,h,n),m,x,y,z);o.rotation.x=rx;return o
}
export function ring(p,m,x,y,z,r,t,rx=PI/2,arc=tau,n=80){
  const o=mesh(p,new T.TorusGeometry(r,t,8,n,arc),m,x,y,z);o.rotation.x=rx;return o
}
export function pipe(p,m,a,b,r,r2=r){
  let axis=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(axis,.5)
  let o=cyl(p,m,...mid.toArray(),r2,r,axis.length(),12)
  o.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());return o
}
// Average normals across shallow edges and keep the sharp ones. ExtrudeGeometry leaves
// every triangle flat shaded, which is what makes a curved part look faceted.
export function creased(g,limit=.5){
  const p=g.attributes.position,n=p.count,face=new Float32Array(n*3),at=new Map(),a=V(),b=V(),c=V()
  for(let i=0;i<n;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);b.cross(c)
    for(let k=0;k<3;k++){
      face.set([b.x,b.y,b.z],(i+k)*3)
      const key=[0,1,2].map(q=>Math.round(p.array[(i+k)*3+q]*2e4)).join()
      if(at.has(key))at.get(key).push(i+k);else at.set(key,[i+k])
    }
  }
  const normal=new Float32Array(n*3)
  for(const group of at.values())for(const i of group){
    a.fromArray(face,i*3);b.set(0,0,0);const own=a.length()||1
    for(const j of group){c.fromArray(face,j*3);if(a.dot(c)>limit*own*c.length())b.add(c)}
    b.normalize().toArray(normal,i*3)
  }
  g.setAttribute('normal',new T.BufferAttribute(normal,3));return g
}
const moulds=new Map()
export function rounded(p,m,x,y,z,w,h,d,b=.07,ry=0){
  b=Math.min(b,w*.44,h*.44,d*.44)
  const key=[w,h,d,b].map(v=>v.toFixed(3)).join()
  if(!moulds.has(key)){
    const a=w*.5-b,c=h*.5-b,r=Math.min(b*.8,a*.95,c*.95),sh=new T.Shape()
    sh.moveTo(r-a,-c);sh.lineTo(a-r,-c);sh.quadraticCurveTo(a,-c,a,r-c);sh.lineTo(a,c-r);sh.quadraticCurveTo(a,c,a-r,c)
    sh.lineTo(r-a,c);sh.quadraticCurveTo(-a,c,-a,c-r);sh.lineTo(-a,r-c);sh.quadraticCurveTo(-a,-c,r-a,-c)
    const g=new T.ExtrudeGeometry(sh,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:4})
    g.center();moulds.set(key,creased(g))
  }
  let o=mesh(p,moulds.get(key),m,x,y,z);o.rotation.y=ry;return o
}
export function sign(p,str,x,y,z,w,h,turn=0,color='#dff3f6',bg='#0c1620'){
  const map=paint(768,128,(a,W,H)=>{
    a.fillStyle=bg;a.fillRect(0,0,W,H);a.fillStyle=color;a.textAlign='center';a.textBaseline='middle'
    a.fillStyle='#5fb8ff';a.fillRect(0,0,10,H);a.fillStyle=color;a.letterSpacing='.1em'
    a.font='46px Michroma, sans-serif';a.fillText(str.replace(/ {3,}/g,'  '),W/2+5,H*.53,W-70)
  })
  return panel(p,lit(0xffffff,{map}),x,y,z,w,h,0,turn)
}
export const haloMap=paint(256,256,(a)=>{
  let g=a.createRadialGradient(128,128,0,128,128,128)
  ;[[0,1],[.085,.74],[.21,.38],[.48,.1],[.75,.026],[1,0]].forEach(([s,v])=>g.addColorStop(s,'rgba(255,255,255,'+v+')'))
  a.fillStyle=g;a.fillRect(0,0,256,256)
})
export function halo(p,x,y,z,w,h,col,opacity=1){
  let o=new T.Sprite(new T.SpriteMaterial({map:haloMap,toneMapped:false,color:col,blending:T.AdditiveBlending,depthWrite:false,opacity}))
  o.position.set(x,y,z);o.scale.set(w,h,1);p.add(o);return o
}
// Static batches retain per-material lighting while keeping the mobile draw count low.
export function bake(root){
  root.updateWorldMatrix(true,true)
  let inv=root.matrixWorld.clone().invert(),sets=new Map()
  root.traverse(o=>{
    if(!o.isMesh||o.material.transparent||o.userData.keep)return
    let m=o.material
    if(!sets.has(m))sets.set(m,[])
    sets.get(m).push(o)
  })
  for(let [m,items] of sets){
    if(items.length<2)continue
    const pos=[],norm=[],uv=[],ind=[]
    for(let o of items){
      const g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)),i=pos.length/3
      const index=g.index?.array
      for(let j=0;j<(index?index.length:g.attributes.position.count);j++)ind.push(i+(index?index[j]:j))
      for(const [a,b] of [[pos,'position'],[norm,'normal'],[uv,'uv']])for(let v of g.attributes[b].array)a.push(v)
      o.removeFromParent();g.dispose()
    }
    const g=new T.BufferGeometry()
    g.setIndex(ind)
    for(const [a,b,num] of [[pos,'position',3],[norm,'normal',3],[uv,'uv',2]])g.setAttribute(b,new T.Float32BufferAttribute(a,num))
    mesh(root,g,m)
  }
}
