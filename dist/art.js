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
export function lit(color,opt={}){return new T.MeshBasicMaterial({color,toneMapped:false,...opt})}
export function finish(color,metalness=.2,roughness=.46,opt={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...opt})
}
export const ivory=finish(0xe0e1d8,.25,.32),ink=finish(0x181e1b,.33,.31),silver=finish(0x949d92,.5,.34),rim=finish(0x3b453f,.51,.26),amber=finish(0xc28144,.53,.35)
export const white=lit(0xf5ffff),ice=lit(0xacd9bf),gold=lit(0xffbb65),blue=lit(0x1688eb),red=lit(0xff352d),black=lit(0x030a12)
export function mesh(p,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o)
  o.receiveShadow=o.castShadow=!!m.isMeshStandardMaterial;return o
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,18,12),plane=new T.PlaneGeometry()
export function box(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const o=mesh(p,cube,m,x,y,z)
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
export function rounded(p,m,x,y,z,w,h,d,b=.07,ry=0){
  b=Math.min(b,w*.44,h*.44,d*.44)
  const sh=new T.Shape(),a=w*.5-b,c=h*.5-b
  sh.moveTo(-a,-c);sh.lineTo(a,-c);sh.lineTo(a,c);sh.lineTo(-a,c);sh.closePath()
  const g=new T.ExtrudeGeometry(sh,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:3})
  g.center()
  let o=mesh(p,g,m,x,y,z);o.rotation.y=ry;return o
}
export function sign(p,str,x,y,z,w,h,turn=0,color='#b6eba0',bg='#101a11'){
  const map=paint(768,128,(a,W,H)=>{
    a.fillStyle=bg;a.fillRect(0,0,W,H);a.fillStyle=color;a.textAlign='center';a.textBaseline='middle'
    a.font='bold '+Math.floor(105*Math.min(1,11/str.length))+'px Arial';a.fillText(str,W/2,H*.53,W-32)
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
