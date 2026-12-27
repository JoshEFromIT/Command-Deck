import {coat} from './livery.js'
export const T=window.THREE, PI=Math.PI, tau=2*PI,V=(...args)=>new T.Vector3(...args)
// Lamps that are dark, or too far off to reach a surface, cost nothing there.
{const c=T.ShaderChunk,own='RE_Direct( directLight';c.lights_fragment_begin=c.lights_fragment_begin.replace(own,'if(directLight.visible)'+own)}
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
// Glass seen from both sides is drawn once. Drawn as back and front, it would be set up anew twice a frame.
export function lit(color,opt={}){return new T.MeshBasicMaterial({color,toneMapped:false,forceSinglePass:true,...opt})}
export function finish(color,metalness=.2,roughness=.46,opt={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,forceSinglePass:true,...opt})
}
// A phone has a fraction of the memory of a desktop, and fewer pixels to show a picture on. There
// anything larger than `most` is halved before it goes to the graphics chip, which leaves a quarter.
export const handheld=matchMedia('(pointer:coarse)').matches
export function lighten(map,most=1024){
  const from=map.image,w=from?.width,h=from?.height,{source}=map;let k=1;if(!handheld||!w)return map
  while(Math.max(w,h)*k>most)k/=2
  if(k===1)return map
  const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(from,0,0,c.width,c.height)
  map.image=c;map.needsUpdate=true
  // Once it has been sent, the canvas gives its memory back and the file as it came stands in again.
  source.sent=()=>{source.sent=null;source.data=from;c.width=c.height=0};map.onUpdate=()=>source.sent?.();return map
}
// The same for a model that has just arrived. Cut-out pictures keep their size: halved, their edges would turn dark.
export function slim(root,most){
  if(handheld)root.traverse(o=>{const m=o.material;if(m&&!m.alphaTest&&!m.transparent)for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[k])lighten(m[k],most)})
  return root
}
const loader=new T.TextureLoader(),shelf=new Map()
export const picture=(url,most)=>loader.load(url,map=>lighten(map,most))
// Every surface is fetched, kept and sent to the graphics chip once, however many materials wear it.
export function tile(file,color=false,repeat=1){
  const key=file+(color?'*':'');let one=shelf.get(key),map
  if(one){
    // three takes a copy for a new picture, and would send the same one again.
    const {source}=one.map,v=source.version;map=one.map.clone();source.version=v
    if(one.here)map.version=1;else{map.version=0;one.rest.push(map)}
  }else{
    one={rest:[]};shelf.set(key,one);map=one.map=loader.load('assets/'+file+'.jpg',()=>{lighten(map);one.here=true;for(const m of one.rest)m.version=1})
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;if(color)map.colorSpace=T.SRGBColorSpace
  }
  map.onUpdate=()=>map.source.sent?.();map.repeat.set(repeat,repeat);return map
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
export const ivory=coat(molded(0xffffff,.34),0xcdd2d6,0xe8ebed),ink=molded(0x141b23,.42,.3),silver=brushed(0xb9c1c9,1,.74),rim=brushed(0x4a5561,.9,.8),trim=brushed(0x8fa3b8,1,.66)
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
// A soft round spot, for drops and dust that would otherwise be little squares.
export const dot=paint(32,32,(a,w)=>{const g=a.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');a.fillStyle=g;a.fillRect(0,0,w,w)})
export function halo(p,x,y,z,w,h,col,opacity=1){
  let o=new T.Sprite(new T.SpriteMaterial({map:haloMap,toneMapped:false,color:col,blending:T.AdditiveBlending,depthWrite:false,opacity}))
  o.position.set(x,y,z);o.scale.set(w,h,1);p.add(o);return o
}
// Static batches retain per-material lighting while keeping the mobile draw count low. Corners
// that come out the same are kept once: a shape built triangle by triangle repeats each of them up
// to six times, and the graphics chip would have to work out every one.
let slots=new Int32Array(1<<12),marks=new Int32Array(1<<12)
export function bake(root){for(const _ of baking(root));}
// The same in steps, one for each material, for work that is spread over many frames.
export function* baking(root){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(),sets=new Map(),to=new T.Matrix4(),turn=new T.Matrix3(),{round,imul,hypot}=Math
  root.traverse(o=>{
    if(!o.isMesh||o.material.transparent||o.userData.keep)return
    let m=o.material
    if(!sets.has(m))sets.set(m,[])
    sets.get(m).push(o)
  })
  for(let [m,items] of sets){
    if(items.length<2)continue
    let corners=0,links=0,n=0,k=0
    for(const {geometry:g} of items){const c=g.attributes.position.count;corners+=c;links+=g.index?g.index.count:c}
    const pos=new Float32Array(corners*3),norm=new Float32Array(corners*3),uv=new Float32Array(corners*2),ind=new Uint32Array(links)
    for(const o of items){
      const {index,attributes:{position:{array:p,count},normal:{array:q},uv:{array:t}}}=o.geometry,first=n
      const e=to.multiplyMatrices(inv,o.matrixWorld).elements,f=turn.getNormalMatrix(to).elements
      // A shape that already shares its corners is taken as it is.
      const loose=!index||index.count<count*2;let size=16;while(size<count*2)size*=2
      if(loose){if(slots.length<size){slots=new Int32Array(size);marks=new Int32Array(size*4)}slots.fill(0,0,size)}
      const at=loose?new Uint32Array(count):null
      for(let j=0;j<count;j++){
        const x=p[j*3],y=p[j*3+1],z=p[j*3+2],a=q[j*3],b=q[j*3+1],c=q[j*3+2],u=t[j*2],v=t[j*2+1]
        if(loose){
          const m0=round(x*65536),m1=round(y*65536),m2=round(z*65536),m3=round(a*500),m4=round(b*500),m5=round(c*500),m6=round(u*4096),m7=round(v*4096)
          let h=imul(m0,73856093)^imul(m1,19349663)^imul(m2,83492791)^imul(m3,49979687)^imul(m4,67867979)^imul(m5,86028121)^imul(m6,15485863)^imul(m7,32452843);h=(h^h>>>15)&size-1
          let s;while(s=slots[h]){const w=(s-1)*8;if(marks[w]===m0&&marks[w+1]===m1&&marks[w+2]===m2&&marks[w+3]===m3&&marks[w+4]===m4&&marks[w+5]===m5&&marks[w+6]===m6&&marks[w+7]===m7)break;h=h+1&size-1}
          if(s){at[j]=first+s-1;continue}
          const w=(n-first)*8;marks[w]=m0;marks[w+1]=m1;marks[w+2]=m2;marks[w+3]=m3;marks[w+4]=m4;marks[w+5]=m5;marks[w+6]=m6;marks[w+7]=m7;slots[h]=n-first+1;at[j]=n
        }
        const nx=f[0]*a+f[3]*b+f[6]*c,ny=f[1]*a+f[4]*b+f[7]*c,nz=f[2]*a+f[5]*b+f[8]*c,l=1/(hypot(nx,ny,nz)||1),i=n*3
        pos[i]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
        norm[i]=nx*l;norm[i+1]=ny*l;norm[i+2]=nz*l;uv[n*2]=u;uv[n*2+1]=v;n++
      }
      if(index)for(let j=0;j<index.count;j++){const c=index.array[j];ind[k++]=at?at[c]:first+c}
      else for(let j=0;j<count;j++)ind[k++]=at[j]
      o.removeFromParent()
    }
    const g=new T.BufferGeometry();g.setIndex(new T.BufferAttribute(n>65535?ind:new Uint16Array(ind),1))
    for(const [name,a,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(a.slice(0,n*size),size))
    mesh(root,g,m);yield
  }
}
