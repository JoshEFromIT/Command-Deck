// Trees, shrubs and stones, grown from a seed and then photographed. Each kind is built once out
// of real branches and leaves. A small camera walks round it and over it, and the pictures go side
// by side into an album: the colours, and beside them which way each leaf faces, how open it lies
// to the sky and how far it stands out. A wood is then drawn as single cards that know what they
// look like from every side.
import {T,V,PI,tau,rng} from './art.js'
import {awaited,foretell} from './pictures.js'
import {soon} from './supply.js'
const {sin,cos,min,max,abs,sqrt,floor,hypot}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}

// What a surface is made of, by number, for the shader that takes the pictures.
const bark=0,oakleaf=1,ashleaf=2,aspenleaf=3,needles=4,frond=5,stone=6,blade=7,glow=8

// Collects one plant. Every point has a place, a facing, a tint, and a leaf: where on it, what it
// is, and how much sky it sees.
function growth(seed){
 const rand=rng(seed),p=[],n=[],t=[],l=[],i=[],spread=(a=1)=>(rand()-.5)*2*a
 const put=(at,face,tint,u,v,what,open)=>{p.push(at.x,at.y,at.z);n.push(face.x,face.y,face.z);t.push(...tint);l.push(u,v,what,open);return p.length/3-1}
 const quad=(a,b,c,d)=>i.push(a,b,c,a,c,d)
 // A tapering limb through a row of points.
 const limb=(points,radii,sides,tint,{what=bark,open=.8}={})=>{
   const first=p.length/3
   points.forEach((q,k)=>{
     const d=points[min(k+1,points.length-1)].clone().sub(points[max(k-1,0)]).normalize(),x=V(1,0,.31).cross(d).normalize(),z=d.clone().cross(x)
     for(let s=0;s<=sides;s++){const a=s/sides*tau,o=x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a));put(q.clone().addScaledVector(o,radii[k]),o,tint,s/sides,q.y,what,open)}
   })
   for(let k=0;k<points.length-1;k++)for(let s=0;s<sides;s++){const a=first+k*(sides+1)+s,b=a+sides+1;quad(a,b,b+1,a+1)}
 }
 // A leaf, a twig or a spray of needles on a card. `up` is the way it grows.
 const card=(at,up,side,w,h,face,tint,what,open)=>{
   const c=[[-.5,0],[.5,0],[.5,1],[-.5,1]].map(([u,v])=>put(at.clone().addScaledVector(side,u*w).addScaledVector(up,v*h),face,tint,u+.5,v,what,open));quad(...c)
 }
 const anyway=()=>{const y=spread(),a=rand()*tau,r=sqrt(1-y*y);return V(r*cos(a),y,r*sin(a))}
 // A ball of leaves. Together they are lit as a round thing, whichever way each one hangs.
 const clump=(c,r,many,size,what,tint,{heart=V(0,.6,0),crown=.5,flat=1}={})=>{
   for(let k=0;k<many;k++){
     const d=anyway(),far=.5+.5*sqrt(rand()),at=c.clone().add(d.clone().multiplyScalar(r*far).multiply(V(1,flat,1))),up=d.clone().multiplyScalar(.7).add(anyway().multiplyScalar(.7)).add(V(0,.15,0)).normalize(),side=up.clone().cross(anyway()).normalize()
     const out=at.clone().sub(heart),face=d.clone().multiply(V(1,1/max(.3,flat)**.5,1)).multiplyScalar(.75).addScaledVector(out,.7/crown).add(V(0,.2,0)).normalize(),shade=(.3+.7*smooth(.45,1,far))*(.42+.58*smooth(.15,1,out.length()/crown))*(.78+.22*smooth(-.4,.5,d.y)),v=.84+rand()*.32
     card(at.addScaledVector(up,-size*.4),up,side,size,size*(.9+rand()*.3),face,tint.map((x,q)=>x*v*(q?1:.9+rand()*.2)),what,shade)
   }
 }
 // A bough from one place to another, sagging or rising on the way.
 const bough=(a,b,r0,r1,tint,{sag=0,steps=5,sides=5,wander=.02}={})=>{
   const pts=[],radii=[];for(let k=0;k<=steps;k++){const f=k/steps,q=a.clone().lerp(b,f);q.y+=sag*4*f*(1-f);if(k&&k<steps)q.add(V(spread(wander),spread(wander)*.5,spread(wander)));pts.push(q);radii.push(mix(r0,r1,f**.8))}
   limb(pts,radii,sides,tint);return pts
 }
 return {rand,spread,put,quad,limb,card,anyway,clump,bough,
  done(){const g=new T.BufferGeometry();for(const [name,data,size] of [['position',p,3],['normal',n,3],['tint',t,3],['leaf',l,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));g.setIndex(i);return g}}
}
const brown=[.105,.078,.056],grey=[.17,.155,.14]
// A crown of clumps on a forked trunk. `spots` says where the clumps hang.
function leafy(g,{trunk=.3,thick=.03,lean=.03,tint=brown,what,colour,size,many,crown,heart,flat=.8},spots){
 const top=V(g.spread(lean),trunk,g.spread(lean)),h=V(0,heart,0)
 g.bough(V(0,-.02,0),top,thick*1.25,thick*.86,tint,{sides:8,wander:.008});g.limb([V(0,-.02,0),V(0,.012,0),V(0,.05,0)],[thick*2,thick*1.5,thick*1.15],8,tint);g.bough(top.clone().add(V(0,-.02,0)),V(top.x*1.4,heart+.06,top.z*1.4),thick*.88,thick*.34,tint,{sides:6,wander:.012})
 for(const [x,y,z,r] of spots){
   const c=V(x,y,z),fork=top.clone().lerp(V(top.x*1.4,heart,top.z*1.4),clamp((y-trunk)/(1-trunk))*.55)
   const pts=g.bough(fork,c,thick*.52*(.6+r*2),thick*.12,tint,{sag:.03,sides:4})
   for(let k=0;k<3;k++)g.bough(pts[3],c.clone().add(g.anyway().multiplyScalar(r*.8)),thick*.2,thick*.05,tint,{steps:2,sides:3})
   g.clump(c,r,many,size,what,colour,{heart:h,crown,flat})
 }
}
// Clump centres spread evenly over a dome, by the angle that sunflowers use.
const dome=(g,n,{low,high,wide,r,top=.8})=>Array.from({length:n},(_,k)=>{const f=(k+.5)/n,a=k*2.39996+g.spread(.3),y=mix(low,high,f**.85),w=wide*sqrt(max(.03,1-(max(0,(y-low)/(high-low)-.18)/(.86))**2))*(k%3===2?.42:.84+g.spread(.2));return [cos(a)*w,y+g.spread(.035),sin(a)*w,r*(.66+g.rand()*.62)*mix(1,top,f)]})

// The kinds. Each is one unit tall, stands at the origin and returns nothing: it just grows.
export const kinds={
 fir(g){
   g.limb([V(0,-.02,0),V(0,.03,0),V(.004,.5,0),V(0,.985,0)],[.022,.015,.009,.001],7,brown)
   const levels=30
   for(let k=0;k<levels;k++){
     const f=k/(levels-1),y=.075+.9*f**.93,long=(.205*(1-f)**.82+.018)*(.9+g.rand()*.2),n=round(mix(9,5,f)),turn=g.rand()*tau
     for(let q=0;q<n;q++){
       const a=turn+q/n*tau+g.spread(.3),reach=long*(.72+g.rand()*.42),out=V(cos(a),0,sin(a)),side=V(-sin(a),0,cos(a)),rise=mix(-.38,.5,f**1.6)+g.spread(.12),from=V(0,y+g.spread(.012),0),v=.8+g.rand()*.4
       const up=out.clone().add(V(0,rise,0)).normalize(),face=out.clone().multiplyScalar(.62).add(V(0,.72,0)).normalize(),wide=reach*.86,green=[.05*v,.078*v,.037*v]
       // The branch dips and lifts again at the tip; below it hang the older twigs.
       const mid=from.clone().addScaledVector(up,reach*.55),end=out.clone().add(V(0,rise+.42,0)).normalize(),shade=.34+.5*f
       const s0=g.card,at=[from,mid,mid.clone().addScaledVector(end,reach*.5)]
       const row=at.map((c,i)=>[-.5,.5].map(u=>g.put(c.clone().addScaledVector(side,u*wide*[.5,1,.5][i]),face,green.map(x=>x*[.72,1,1.35][i]),u*[.5,1,.5][i]+.5,[0,.55,1][i],needles,[shade*.5,shade+.12,1][i])))
       g.quad(row[0][0],row[0][1],row[1][1],row[1][0]);g.quad(row[1][0],row[1][1],row[2][1],row[2][0])
       s0(from.clone().addScaledVector(up,reach*.12),up,V(0,-1,0).addScaledVector(side,g.spread(.5)).normalize(),reach*.5,reach*.86,out.clone().add(V(0,.25,0)).normalize(),green.map(x=>x*.8),needles,shade*.8)
     }
   }
 },
 oak(g){leafy(g,{trunk:.27,thick:.03,what:oakleaf,colour:[.33,.285,.34],size:.062,many:96,crown:.46,heart:.6},[...dome(g,25,{low:.35,high:.89,wide:.42,r:.12}),[0,.62,0,.17],[.03,.92,-.02,.085]])},
 // A smaller, rounder tree with feathered leaves.
 ash(g){leafy(g,{trunk:.36,thick:.02,what:ashleaf,colour:[.33,.3,.34],size:.058,many:92,crown:.4,heart:.64,flat:.95},[...dome(g,21,{low:.42,high:.92,wide:.3,r:.11}),[0,.68,0,.15]])},
 // Tall and light, with a pale trunk. It stands in its autumn gold.
 aspen(g){leafy(g,{trunk:.3,thick:.014,lean:.02,tint:[.42,.4,.35],what:aspenleaf,colour:[.36,.4,.5],size:.046,many:78,crown:.36,heart:.62,flat:1.15},[...dome(g,25,{low:.31,high:.95,wide:.19,r:.08,top:.6}),[0,.6,0,.12],[0,.78,0,.09]])},
 // Flat like an umbrella, on limbs that fork low.
 acacia(g){leafy(g,{trunk:.24,thick:.026,lean:.05,tint:[.13,.095,.066],what:ashleaf,colour:[.3,.27,.22],size:.05,many:84,crown:.62,heart:.72,flat:.3},Array.from({length:19},(_,k)=>{const a=k*2.4,r=.6*sqrt((k+.4)/19);return [cos(a)*r,.93-.16*(r/.6)**2+g.spread(.025),sin(a)*r,.13+g.rand()*.05]}))},
 // Broad and dark, layer over layer: the tree of a rain forest.
 fig(g){leafy(g,{trunk:.3,thick:.036,tint:[.12,.105,.085],what:oakleaf,colour:[.19,.23,.22],size:.066,many:104,crown:.5,heart:.62},[...dome(g,28,{low:.4,high:.92,wide:.48,r:.13,top:.9}),[0,.66,0,.2]]);for(let k=0;k<7;k++){const a=k*.9;g.bough(V(cos(a)*.1,-.02,sin(a)*.1),V(cos(a)*.012,.17,sin(a)*.012),.014,.02,[.12,.105,.085],{steps:3,sides:4,wander:.006})}},
 palm(g){
   const pts=[],bend=.13;for(let k=0;k<=9;k++){const f=k/9;pts.push(V(bend*f*f,-.02+.8*f,bend*.4*f*f))}
   g.limb(pts,pts.map((_,k)=>.021-.009*k/9+(k?0:.012)),7,[.2,.165,.12]);const top=pts[9]
   for(let k=0;k<26;k++){
     const a=k*2.39996,f=k/25,long=.36*(.86+g.rand()*.24),out=V(cos(a),0,sin(a)),side=V(-sin(a),0,cos(a)),lift=mix(1.15,-.5,f)+g.spread(.12),v=.8+g.rand()*.4,tint=f>.86?[.24*v,.19*v,.09*v]:[.07*v,.105*v,.034*v];let q=top.clone(),d=out.clone().add(V(0,lift,0)).normalize();const rows=[]
     for(let i=0;i<=6;i++){const w=.15*sin(PI*min(1,.12+i/6*.86))+.004,face=V(0,1,0).addScaledVector(out,.35).normalize();rows.push([-1,0,1].map(u=>g.put(q.clone().addScaledVector(side,u*w*.5).add(V(0,-abs(u)*w*.26,0)),face.clone().addScaledVector(side,u*.3).normalize(),tint,u*.5+.5,i/6,frond,.45+.55*i/6)));q=q.clone().addScaledVector(d,long/6);d=d.clone().add(V(0,-.25-.05*i,0)).normalize()}
     for(let i=0;i<6;i++)for(let u=0;u<2;u++)g.quad(rows[i][u],rows[i][u+1],rows[i+1][u+1],rows[i+1][u])
   }
 },
 // What fire, drought or long cold leaves standing.
 snag(g){
   const fork=(from,dir,long,r,level)=>{
     const d=dir.clone(),pts=[from],radii=[r],steps=level?3:6;for(let i=1;i<=steps;i++){d.add(V(g.spread(.16),level?.05:.02,g.spread(.16))).normalize();pts.push(pts[i-1].clone().addScaledVector(d,long/steps));radii.push(r*(1-.8*i/steps)+.0006)}
     g.limb(pts,radii,level?4:7,grey,{open:.5+.17*level})
     if(level<3){const n=[8,4,3][level];for(let i=0;i<n;i++){const f=level?.3+.65*(i+g.rand())/n:.28+.68*(i+g.rand()*.5)/n,k=min(steps-1,floor(f*steps)),at=pts[k].clone().lerp(pts[k+1],f*steps-k),a=i*2.4+g.spread(.4);fork(at,d.clone().multiplyScalar(.55).add(V(cos(a),.28,sin(a)).multiplyScalar(.8)).normalize(),long*[.36,.5,.5][level]*(1-.45*f)*(.8+g.rand()*.4),radii[k]*.55,level+1)}}
   }
   fork(V(0,-.02,0),V(g.spread(.05),1,g.spread(.05)).normalize(),1,.026,0)
 },
 shrub(g){for(let k=0;k<9;k++){const a=k*2.4,r=k?.34*sqrt(k/9):0,c=V(cos(a)*r,.42+.22*(1-r*2)+g.spread(.07),sin(a)*r);g.bough(V(cos(a)*.03,-.03,sin(a)*.03),c,.014,.005,brown,{steps:3,sides:3});g.clump(c,.27*(.7+g.rand()*.6),64,.12,k%2?oakleaf:ashleaf,[.27,.28,.26],{heart:V(0,.2,0),crown:.72,flat:.85})}},
 // Reeds, dune grass, the long leaves at the edge of a wood.
 reed(g){
   for(let k=0;k<70;k++){
     const a=g.rand()*tau,r=.2*sqrt(g.rand()),out=V(cos(a),0,sin(a)),h=.55+.45*g.rand(),lean=.12+.5*g.rand()*(.4+r*3),side=V(-sin(a+g.spread(1)),0,cos(a+g.spread(1))).multiplyScalar(.012),v=.7+g.rand()*.6,tint=[.2*v,.21*v,.085*v],from=out.clone().multiplyScalar(r);let last=null
     for(let i=0;i<=4;i++){const f=i/4,c=from.clone().addScaledVector(out,lean*f*f*h).add(V(0,h*f*(1-.16*f*lean),0)),row=[-1,1].map(u=>g.put(c.clone().addScaledVector(side,u*(1-f*.9)),V(out.x*.5,.85,out.z*.5).normalize(),tint.map(x=>x*mix(.6,1.25,f)),u*.5+.5,f,blade,.25+.75*f));if(last)g.quad(last[0],last[1],row[1],row[0]);last=row}
   }
 },
 // One large stone with two that broke from it.
 boulder(g){
   for(const [x,z,r,tall] of [[0,0,.62,.95],[.72,.28,.24,.8],[-.5,.62,.17,.7]]){
     const ico=new T.IcosahedronGeometry(1,r>.5?5:3),q=ico.attributes.position,c=V(),face=V(),cuts=Array.from({length:11},()=>[g.anyway(),.62+.26*g.rand()]),at=[]
     for(let k=0;k<q.count;k++){
       c.fromBufferAttribute(q,k).normalize();let far=1.05;for(const [d,h] of cuts){const s=c.dot(d);if(s>.05)far=min(far,h/s)}
       // Broken faces, and a little of everything the weather has done since.
       far+=.035*sin(c.x*9+c.y*5)*sin(c.z*11-c.y*7)+.018*sin(c.x*23+3)*sin(c.y*19)*sin(c.z*21);at.push(c.clone().multiplyScalar(far*r).multiply(V(1,tall,1)).add(V(x,r*.42*tall,z)))
     }
     for(let k=0;k<q.count;k+=3){face.copy(at[k+1]).sub(at[k]).cross(c.copy(at[k+2]).sub(at[k])).normalize();const a=[0,1,2].map(j=>g.put(at[k+j],face.clone().lerp(at[k+j].clone().sub(V(x,r*.4,z)).normalize(),.25).normalize(),[.2,.19,.18],0,at[k+j].y,stone,.35+.65*smooth(-.05,.35,at[k+j].y)));g.quad(a[0],a[1],a[2],a[2])}
   }
 },
 // Glassy stems with lamps in their tips. They grow where the sun never rises far.
 lantern(g){
   for(let k=0;k<9;k++){
     const a=k*2.4,h=k?.5+.42*g.rand():.98,out=V(cos(a),0,sin(a)),lean=(k?.2+.22*g.rand():.03),pts=[],r=.017*(.7+.5*h);for(let i=0;i<=7;i++){const f=i/7;pts.push(out.clone().multiplyScalar(.03*(k>0)+lean*sin(f*1.7)**1.4*h).add(V(0,-.02+h*sin(f*1.52)/sin(1.52),0)))}
     g.limb(pts,pts.map((_,i)=>r*(1.25-.8*i/7)),6,[.085,.07,.14],{open:.75});const c=pts[7],b=.062*(.7+.6*h)
     for(let i=0;i<9;i++){const at=k=>-cos(PI*(.12+.88*k/9)),ringOf=y=>Array.from({length:15},(_,q)=>{const w=sqrt(max(0,1-y*y))*(y<0?.8:1),d=V(cos(q/14*tau)*w,y,sin(q/14*tau)*w);return g.put(c.clone().add(d.clone().multiply(V(b,b*1.5,b))),d.normalize(),[.3,.62,.9],q/14,(y+1)/2,glow,1)}),A=ringOf(at(i)),B=ringOf(at(i+1));for(let q=0;q<14;q++)g.quad(A[q],A[q+1],B[q+1],B[q])}
   }
 },
 crystal(g){
   for(let k=0;k<13;k++){
     const a=k*2.4,h=k?.24+.56*g.rand()**1.4:1,r=.05*(.55+h),lean=k?.25+.5*g.rand():.04,axis=V(cos(a)*lean,1,sin(a)*lean).normalize(),x=V(1,0,.3).cross(axis).normalize(),z=axis.clone().cross(x),foot=V(cos(a)*.09*(k>0),-.05,sin(a)*.09*(k>0)),v=.8+g.rand()*.5
     for(let s=0;s<6;s++){
       const e=[s,s+1].map(q=>x.clone().multiplyScalar(cos(q*tau/6)).addScaledVector(z,sin(q*tau/6))),face=e[0].clone().add(e[1]).normalize(),at=(d,f,w)=>foot.clone().addScaledVector(axis,h*f).addScaledVector(d,r*w),tint=[.2*v,.15*v,.34*v],tip=face.clone().addScaledVector(axis,.8).normalize()
       g.quad(...[[0,0,.8],[1,0,.8],[1,.8,1],[0,.8,1]].map(([q,f,w])=>g.put(at(e[q],f,w),face,tint.map(c=>c*mix(.4,1.2,f)),q,f,glow,.4+.6*f)))
       g.quad(...[[0,.8,1],[1,.8,1],[1,1,.05],[0,1,.05]].map(([q,f,w])=>g.put(at(e[q],f,w),tip,tint.map(c=>c*1.7),q,f,glow,1)))
     }
   }
 }
}
const round=Math.round

// The directions the pictures are taken from: a square folded over the upper half of the sky, with
// the horizon along its edge and straight up in its middle.
export const compass=`
vec2 toSky(vec3 d){d.y=max(d.y,0.);vec2 p=d.xz/(abs(d.x)+abs(d.z)+d.y);return vec2(p.x+p.y,p.x-p.y)*.5+.5;}
vec3 fromSky(vec2 e){e=e*2.-1.;vec2 p=vec2(e.x+e.y,e.x-e.y)*.5;return normalize(vec3(p.x,max(0.,1.-abs(p.x)-abs(p.y)),p.y));}
vec3 acrossOf(vec3 d){return dot(d.xz,d.xz)<1e-6?vec3(1.,0.,0.):normalize(vec3(d.z,0.,-d.x));}`
function aim(camera,i,j,n,mid,R){
 const u=i/(n-1)*2-1,v=j/(n-1)*2-1,x=(u+v)/2,z=(u-v)/2,d=V(x,max(0,1-abs(x)-abs(z)),z).normalize(),r=hypot(d.x,d.z)<1e-3?V(1,0,0):V(d.z,0,-d.x).normalize()
 camera.matrix.makeBasis(r,d.clone().cross(r),d).setPosition(V(0,mid,0).addScaledVector(d,2*R));camera.matrix.decompose(camera.position,camera.quaternion,camera.scale);camera.left=camera.bottom=-R;camera.right=camera.top=R;camera.near=R*.5;camera.far=R*3.5;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
}
// Bark, leaves, needles, stone: the colour at a point, and (as alpha) how far inside the shape it is.
export const made=`uniform sampler2D oak,ash,aspen;
 float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
 vec4 made(vec3 c,vec4 L,vec3 P,float up,float front){
   float what=floor(L.z+.5),a=1.;vec2 uv=L.xy;
   if(what>.5&&what<3.5){vec4 t=what<1.5?texture2D(oak,uv):what<2.5?texture2D(ash,uv):texture2D(aspen,uv);a=t.a-.35;c*=mix(vec3(dot(t.rgb,vec3(.3,.6,.1))),t.rgb,.84);}
   else if(what>3.5&&what<4.5){
     // A spray: twigs slant forward from the stem and carry needles on both sides.
     float x=abs(uv.x-.5)*2.,v=uv.y,edge=.96*pow(max(0.,1.-v*.93),.62)*smoothstep(-.02,.1,v)+.03,twig=abs(fract(v*7.-x*2.1+.2)-.5)*2.,hair=n2(vec2(v*46.-x*16.,x*30.));
     a=min(edge*(.8+.3*hair)-x,x>.05?.52+.4*hair-twig:1.);c*=mix(.72,1.5,smoothstep(.3,1.,max(v*.8,x/edge))*(.6+.5*hair));}
   else if(what>4.5&&what<5.5){float x=abs(uv.x-.5)*2.,g=fract(uv.y*21.-x*3.6);if(x>.06)a=min(.66-g,1.-.35*h1(vec2(floor(uv.y*21.-x*3.6),uv.x>.5?1.:3.))-x);c*=mix(.8,1.35,x)*(.85+.3*g);}
   else if(what>5.5&&what<6.5){float k=n2(P.xy*9.+P.z*7.)*.6+n2(P.zy*23.+P.x*11.)*.4;c*=.62+.76*k;c=mix(c,vec3(.13,.145,.07),smoothstep(.56,.72,n2(P.xz*5.+7.)*.7+.3*k)*smoothstep(.2,.8,up*.5+.5)*.55);}
   else if(what<.5)c*=.7+.6*n2(vec2(uv.x*17.,P.y*60.));
   // A lamp behind a skin: palest in the middle, deep at the rim.
   else if(what>7.5)c*=mix(vec3(.3,.42,.8),vec3(1.25,1.12,1.),front*front)*(.8+.4*n2(uv*vec2(14.,5.)));
   return vec4(c,a);}`
// What the camera sees. First the colours, then the facings.
const film=()=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{oak:{value:null},ash:{value:null},aspen:{value:null},facing:{value:0},R:{value:1}},
 vertexShader:`attribute vec3 tint;attribute vec4 leaf;varying vec3 vN,vT,vP;varying vec4 vL;uniform float R;varying float vD;
 void main(){vec4 q=viewMatrix*modelMatrix*vec4(position,1.);vN=mat3(viewMatrix)*normal;vT=tint;vL=leaf;vP=position;vD=(q.z+2.*R)/R;gl_Position=projectionMatrix*q;}`,
 fragmentShader:`varying vec3 vN,vT,vP;varying vec4 vL;varying float vD;uniform float facing;${made}
 void main(){
   vec3 n=normalize(vN);vec4 c=made(vT,vL,vP,n.y,abs(n.z));if(c.a<0.)discard;
   if(facing<.5)gl_FragColor=vec4(sqrt(max(c.rgb,0.)),1.);
   else{n.z=max(n.z,.05);n=normalize(n);gl_FragColor=vec4(n.xy*.5+.5,vL.w,clamp(vD*.5+.5,0.,1.));}
 }`})
// Shrinks a large picture into its place: every point is the mean of sixteen.
const enlarger=()=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{shot:{value:null},px:{value:1}},vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 at;uniform sampler2D shot;uniform float px;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++)s+=texture2D(shot,at+(vec2(float(i%2),float(i/2))*2.-1.)*px);gl_FragColor=s*.25;}`})

const neutral=new T.Color(1,1,2)
export const across=3,down=2                                     // pictures of so many kinds fit in one album
// How large each kind is within its pictures: the middle, the reach of the picture and the width, for one that is a unit tall.
const measured=new Map()
function grown(name){
 if(measured.has(name))return measured.get(name)
 const g=growth(4711+name.length*131+name.charCodeAt(0)*17);kinds[name](g);const geometry=g.done(),q=geometry.attributes.position;let low=9,high=-9,wide=0
 for(let k=0;k<q.count;k++){low=min(low,q.getY(k));high=max(high,q.getY(k));wide=max(wide,hypot(q.getX(k),q.getZ(k)))}
 low=max(low,-.06);const mid=(low+high)/2,tall=(high-low)/2,made={geometry,mid,tall,wide,R:hypot(tall,wide)*1.02};measured.set(name,made);return made
}
// `n` views each way, `px` points to a picture. Taking them is spread over as many frames as it needs.
export function album(leaves,{n=8,px=128}={}){
 const W=across*n*px,H=down*n*px,big=px*4
 const page=()=>{const t=new T.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});t.texture.generateMipmaps=false;return t}
 const pages=[page(),page()];let shot=null
 const material=film(),scene=new T.Scene(),subject=new T.Mesh(undefined,material),camera=new T.OrthographicCamera(),blow=enlarger(),flat=new T.Scene(),eye=new T.Camera();subject.frustumCulled=false;scene.add(subject);const sheet=new T.Mesh(new T.PlaneGeometry(2,2),blow);sheet.frustumCulled=false;flat.add(sheet)
 for(const [k,v] of Object.entries(leaves))material.uniforms[k].value=v
 const slots=Array.from({length:across*down},()=>new T.Vector4(0,1,0,0)),uniforms={hues:{value:pages[0].texture},faces:{value:pages[1].texture},slots:{value:slots},views:{value:new T.Vector2(n,px)}}
 let names=[],at=0,total=0,cleared=false
 const ready=()=>{for(const t of Object.values(leaves))foretell(t,soon.near);return !Object.values(leaves).some(awaited)}
 return {uniforms,pages,get names(){return names},get ready(){return at>=total&&total>0},
  // Which kinds the album is to show. What is already in its place stays.
  choose(list){if(list.join()===names.join())return;names=[...list];at=0;total=names.length*n*n;cleared=false},
  // Takes up to `many` pictures. True once there are none left to take.
  develop(renderer,many=16){
    if(at>=total||!ready())return at>=total
    const before=renderer.getRenderTarget(),clear=renderer.autoClear,ink=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.autoClear=false
    // Clearing multiplies the colour by its cover first, so what should come out as a half is handed in as one.
    const wash=f=>renderer.setClearColor(f?neutral:0,f?.5:0)
    shot??=new T.WebGLRenderTarget(big,big,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
    if(!cleared){for(const [k,p] of pages.entries()){wash(k);renderer.setRenderTarget(p);renderer.clear(true,false,false)}cleared=true}
    for(let left=many;left>0&&at<total;left--,at++){
      const slot=floor(at/(n*n)),k=at%(n*n),i=k%n,j=floor(k/n),kind=grown(names[slot]);subject.geometry=kind.geometry;slots[slot].set(kind.mid,kind.R,kind.wide,kind.tall);aim(camera,i,j,n,kind.mid,kind.R);material.uniforms.R.value=kind.R
      const last=at===total-1
      for(const f of [0,1]){
        material.uniforms.facing.value=f;wash(f);renderer.setRenderTarget(shot);renderer.clear();renderer.render(scene,camera)
        const p=pages[f];p.texture.generateMipmaps=last;blow.uniforms.shot.value=shot.texture;blow.uniforms.px.value=1/big;p.viewport.set(((slot%across)*n+i)*px,(floor(slot/across)*n+j)*px,px,px);renderer.setRenderTarget(p);renderer.render(flat,eye)
      }
    }
    if(at>=total){shot.dispose();shot=null}
    renderer.setRenderTarget(before);renderer.setClearColor(ink,alpha);renderer.autoClear=clear;return at>=total
  }}
}

// The card itself. It always faces the eye. The three pictures taken from nearest to that side are
// laid over each other, each shifted by how far its leaves stand out, so that walking round a tree
// shows no seam between one picture and the next.
export const portrait={
 vertex:`uniform vec4 slots[${across*down}];uniform vec2 views;varying vec3 vCard,vLook;flat varying vec3 vShotA,vShotB,vShotC;flat varying float vKind;
 ${compass}
 // A point of the card, in the land. root: where it stands and how tall it is. eye: in the land too.
 vec3 card(vec2 at,vec4 root,float turn,float kind,vec3 eye){
   vec4 s=slots[int(kind+.5)];float c=cos(turn),k=sin(turn);vec3 mid=root.xyz+vec3(0.,s.x*root.w,0.),v=normalize(eye-mid),r=acrossOf(v),u=cross(v,r),own=vec3(c*v.x-k*v.z,v.y,k*v.x+c*v.z);
   vec3 P=r*at.x*s.z+u*at.y*(s.w*length(v.xz)+s.z*abs(v.y));
   vCard=vec3(c*P.x-k*P.z,P.y,k*P.x+c*P.z)/s.y;vLook=own;vKind=kind;
   vec2 e=toSky(own)*(views.x-1.),i=clamp(floor(e),vec2(0.),vec2(views.x-2.)),f=clamp(e-i,0.,1.);vec3 w=vec3(1.-max(f.x,f.y),abs(f.x-f.y),min(f.x,f.y));w*=w;if(distance(eye,mid)>34.*root.w)w=step(vec3(max(w.x,max(w.y,w.z))),w);w/=w.x+w.y+w.z;
   vShotA=vec3(i,w.x);vShotB=vec3(i+(f.x>f.y?vec2(1.,0.):vec2(0.,1.)),w.y);vShotC=vec3(i+1.,w.z);
   return mid+P*root.w;}`,
 fragment:`uniform sampler2D hues,faces;uniform vec4 slots[${across*down}];uniform vec2 views;varying vec3 vCard,vLook;flat varying vec3 vShotA,vShotB,vShotC;flat varying float vKind;
 ${compass}
 vec2 spot(vec2 cell,vec2 shot,vec2 w,float edge){return (cell*views.x+shot+clamp(w*.5+.5,edge,1.-edge))/(vec2(${across}.,${down}.)*views.x);}
 // Colour and cover; the facing in the plant's own frame; how open it lies; where in the crown it is.
 float portrait(out vec3 hue,out vec3 face,out float open,out vec3 inside){
   vec3 V=normalize(vLook);float size=max(length(dFdx(vCard)),length(dFdy(vCard)))*views.y*.5,lod=clamp(log2(max(size,.001)),0.,4.),edge=.5*exp2(lod)/views.y,cover=0.;
   vec2 cell=vec2(mod(vKind+.5,${across}.)-.5,floor((vKind+.5)/${across}.));hue=face=inside=vec3(0.);open=0.;cell.x=floor(cell.x+.5);
   for(int k=0;k<3;k++){
     vec3 shot=k==0?vShotA:k==1?vShotB:vShotC;if(shot.z<.03)continue;
     vec3 d=fromSky(shot.xy/(views.x-1.)),r=acrossOf(d),u=cross(d,r);float along=max(dot(V,d),.3);
     vec3 q=vCard-V*(dot(vCard,d)/along);float h=textureLod(faces,spot(cell,shot.xy,vec2(dot(q,r),dot(q,u)),edge),max(lod,1.6)).a*2.-1.;q+=V*(h/along);
     vec2 w=vec2(dot(q,r),dot(q,u));if(max(abs(w.x),abs(w.y))>1.)continue;w=spot(cell,shot.xy,w,edge);
     vec4 a=textureLod(hues,w,lod);if(a.a<.004)continue;vec4 b=(textureLod(faces,w,lod)-(1.-a.a)*vec4(.5,.5,1.,.5))/a.a;
     vec3 n=vec3(clamp(b.xy*2.-1.,-1.,1.),0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));float share=a.a*shot.z;
     cover+=share;hue+=a.rgb*shot.z;face+=(r*n.x+u*n.y+d*n.z)*share;open+=b.z*share;inside+=q*share;
   }
   if(cover<.004)return 0.;hue/=cover;hue*=hue;face=normalize(face);open=clamp(open/cover,0.,1.);inside/=cover;return cover*(1.+lod*.22);}`
}

// The plant itself, for the few that stand right before the eye. It hands on the same things as its
// portrait does, so that both are lit alike and one can turn into the other.
export const flesh={
 vertex:`attribute vec3 tint;attribute vec4 leaf;uniform vec4 slots[${across*down}];varying vec3 vCard,vLook,vTint,vFace,vPart;varying vec4 vLeaf;flat varying float vKind;
 vec3 card(vec3 at,vec4 root,float turn,float kind,vec3 eye){
   vec4 s=slots[int(kind+.5)];float c=cos(turn),k=sin(turn);vec3 P=root.xyz+vec3(c*at.x+k*at.z,at.y,c*at.z-k*at.x)*root.w,v=eye-P;
   vCard=(at-vec3(0.,s.x,0.))/s.y;vLook=normalize(vec3(c*v.x-k*v.z,v.y,k*v.x+c*v.z));vKind=kind;vTint=tint;vLeaf=leaf;vFace=normal;vPart=at;return P;}`,
 fragment:`uniform vec4 slots[${across*down}];varying vec3 vCard,vLook,vTint,vFace,vPart;varying vec4 vLeaf;flat varying float vKind;${made}
 float portrait(out vec3 hue,out vec3 face,out float open,out vec3 inside){face=normalize(vFace);vec4 c=made(vTint,vLeaf,vPart,face.y,abs(dot(face,normalize(vLook))));hue=c.rgb;open=vLeaf.w;inside=vCard;return clamp(c.a/max(fwidth(c.a),.002)+.5,0.,1.);}`
}
export const plant=name=>grown(name).geometry
