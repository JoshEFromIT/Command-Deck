import {T,V,PI,group,box,cyl,ring,halo,ink,silver,amber,ivory,lit,bake} from './art.js'
// Relative orbital coordinates share the steering convention of the flight director.
export function rescuePod(scene,inside){
 const g=group(scene),shell=group(g),ceramic=ivory,sos=lit(0xff5317)
 cyl(shell,ceramic,0,0,0,1.63,2.3,3.18,24)
 cyl(shell,ink,0,.79,0,1.85,2.02,.65,24)
 for(let j=0;j<8;j++){
   const a=j*PI/4,q=group(shell);q.rotation.y=a
   box(q,amber,0,-.45,2.06,.44,2.26,.21,-.19)
   box(q,silver,0,-1.76,2.2,.8,.63,.78)
   box(q,sos,0,-1.72,2.63,.49,.12,.08)
   box(q,silver,0,1.59,1.21,.31,.24,.79)
 }
 for(let j=0;j<4;j++)ring(shell,j%2?ink:silver,0,-1.89+j*.16,0,2.28,.094)
 cyl(shell,ink,0,1.74,0,1.01,1.43,.32,24);ring(shell,amber,0,1.93,0,.85,.074)
 bake(shell)
 const strobe=halo(g,0,2.07,0,12,12,0xff7041)
 const guide=halo(g,0,0,0,28,28,0xff9f5a,.4)
 const beam=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:0xf9cc85,transparent:true,opacity:.8,blending:T.AdditiveBlending}))
 beam.frustumCulled=false;scene.add(beam)
 const crates=[]
 for(let i=0;i<6;i++){
   const crate=group(inside.levels[4],(i%3-1)*1.14,.52+Math.floor(i/3)*1.03,13.53)
   box(crate,amber,0,0,0,1.09,.99,1.1)
   for(let x of [-.36,.36])box(crate,ink,x,0,0,.093,1.015,1.13)
   box(crate,ivory,0,0,.567,.49,.23,.04)
   box(crate,sos,0,0,.596,.16,.038,.018);box(crate,sos,0,0,.597,.038,.16,.018)
   bake(crate);crates.push(crate)
 }
 return (p,s)=>{
   const m=p.missions
   crates.forEach((o,i)=>o.visible=i<m.cargo.cargo)
   beam.visible=false;g.visible=!!m.tracking(p,s)
   if(!g.visible)return
   const a=m.bearing-s.bearing,r=Math.max(21,m.distance),u=m.ratio
   const t=s.t*.34
   g.position.set(Math.sin(a)*r,3.5+Math.sin(t)*.49,-Math.cos(a)*r).applyAxisAngle(V(1,0,0),-s.angle)
   g.position.lerp(V(0,2,-18),u*u)
   g.rotation.set(.53+.14*Math.sin(t),t,.11*Math.cos(t*.41))
   g.scale.setScalar(1-.71*u)
   strobe.material.opacity=.17+.81*Math.pow(Math.max(0,Math.cos(s.t*4)),6)
   guide.material.opacity=Math.min(1,r/300)*(.5+.28*Math.cos(s.t*3))
   if(!p.out)g.position.z+=15
   if(m.working){
     beam.visible=true
     const pos=beam.geometry.attributes.position
     pos.setXYZ(0,0,1.7,p.out?-12:3);pos.setXYZ(1,...g.position.toArray());pos.needsUpdate=true
   }
 }
}
