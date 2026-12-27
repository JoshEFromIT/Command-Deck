// What stands on the roofs of the city: rows of cooling units, stair heads, ducts, skylights,
// water tanks and masts. All of it is a few thousand plain boxes; fans, louvres and doors are
// drawn on them per pixel, and each throws its shadow on the roof it stands on.
import {T} from './art.js'
import {plan,turn as heading,dice} from './capital.js'
import {surface} from './masonry.js'
import {sunward} from './air.js'
const {sin,cos,PI,min,max,abs,floor}=Math,tau=2*PI
export const sorts={unit:0,house:1,duct:2,light:3,tank:4,mast:5}
const drop=.15                                   // how far a roof lies below its parapet (see fronts.js)

// The topmost face of a form over a place in its unit box: how high, and whether one can build on it.
export function topOf({p,n,u,w}){
 const faces=[]
 for(let i=0;i<p.length;i+=9){
   if(n[i+1]<=.2)continue
   const v=i/3,[ax,ay,az,bx,by,bz,cx,cy,cz]=p.slice(i,i+9),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(abs(d)<1e-9)continue
   faces.push({x0:min(ax,bx,cx)-1e-5,x1:max(ax,bx,cx)+1e-5,z0:min(az,bz,cz)-1e-5,z1:max(az,bz,cz)+1e-5,cx,cz,ia:(bz-cz)/d,ib:(cx-bx)/d,ja:(cz-az)/d,jb:(ax-cx)/d,ay,by,cy,flat:n[i+1]>.99&&u[v*2+1]<0&&u[v*2+1]>-.5,lip:w[v*4+2]!==0})
 }
 return (x,z)=>{
   let best=null,high=0
   for(const f of faces){
     if(x<f.x0||x>f.x1||z<f.z0||z>f.z1)continue
     const i=f.ia*(x-f.cx)+f.ib*(z-f.cz),j=f.ja*(x-f.cx)+f.jb*(z-f.cz),k=1-i-j;if(min(i,j,k)<-1e-6)continue
     const y=i*f.ay+j*f.by+k*f.cy;if(!best||y>high+1e-6){best=f;high=y}
   }
   return best&&{y:high,flat:best.flat,lip:best.lip}}
}
// Where everything goes. A thing needs room for itself and for its shadow on one level roof.
export function furnish(tops,rand=dice(77)){
 const list=[],near=(a,b)=>a+(b-a)*rand()
 for(const o of plan().lots){
   if(o.kind==='fuel'||o.kind==='old'||o.name==='gable'||o.name==='tank'||o.name==='stack')continue
   const top=tops[o.form],t=heading+o.turn,cast=[sunward.x*cos(t)+sunward.z*sin(t),sunward.z*cos(t)-sunward.x*sin(t)].map(v=>-v/sunward.y),mine=[]
   const put=(sort,w,h,d,tries=7,at=null)=>{
     for(let k=0;k<tries;k++){
       const a=at?at[0]:near(-.46,.46)*o.w,b=at?at[1]:near(-.46,.46)*o.d,[lx,lz]=cast.map(v=>v*min(h,1.1)),edge=.16
       const spots=[[0,0],[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a+i*(w/2+edge),b+j*(d/2+edge)]);spots.push([a+lx,b+lz])
       const seen=spots.map(([x,z])=>top(x/o.w,z/o.d)),y=seen[0]?.y;if(!seen.every(s=>s&&s.flat&&abs(s.y-y)<1e-4)&&sort!==sorts.mast)continue;if(!seen[0]||!seen[0].flat)continue
       if(mine.some(q=>abs(q.a-a)<(q.w+w)/2+.12&&abs(q.b-b)<(q.d+d)/2+.12))continue
       const q={o,sort,a,b,w,h,d,y:y*(o.h+.6)-.6-(seen[0].lip?drop:0),r:rand()};mine.push(q);list.push(q);return q
     }
     return null
   }
   if(o.kind==='villa'){if(rand()<.5)put(sorts.unit,.3,.2,.22);continue}
   const area=o.w*o.d,tall=o.h>12
   if(area>16)put(sorts.house,near(.5,.8),near(.46,.62),near(.55,.95))
   if(!tall&&rand()<.34&&(o.style===1||o.style===3))put(sorts.tank,.72,near(.85,1.05),.72)
   for(let k=0,n=min(3,1+floor(area/45));k<n;k++){
     // Cooling units stand in rows, joined by a duct.
     const w=near(.42,.8),h=near(.24,.38),d=near(.34,.5),first=put(sorts.unit,w,h,d);if(!first)continue
     for(let i=1,m=floor(rand()*4);i<=m;i++)put(sorts.unit,w,h,d,1,[first.a+i*(w+.16),first.b])
     if(rand()<.6)put(sorts.duct,near(1,2.4),.12,.15,3,rand()<.5?[first.a,first.b+d*.5+.3]:null)
   }
   if(!tall&&o.style!==3&&rand()<.45)for(let k=0;k<3;k++)put(sorts.light,near(.6,1.3),.09,near(.4,.6),4)
   if(rand()<(tall?.6:.2))put(sorts.mast,.055,near(.9,tall?3.2:1.7),.055,5,tall&&rand()<.7?[0,0]:null)
   if(o.style===4)for(let k=0;k<4;k++)put(sorts.unit,.4,.26,.4)
 }
 return list
}
// A tank on its legs, in a unit box.
function barrel(){
 const p=[],n=[],quad=(v,m)=>{for(const i of [0,1,2,0,2,3]){p.push(...v[i]);n.push(...(m[i]||m[0]))}},N=14
 for(let i=0;i<N;i++){
   const [a,b]=[i,i+1].map(k=>[cos(k/N*tau)*.5,sin(k/N*tau)*.5]),na=[a[0]*2,0,a[1]*2],nb=[b[0]*2,0,b[1]*2],soft=v=>[v[0]*.8,.6,v[2]*.8]
   quad([[a[0],.3,a[1]],[a[0],.86,a[1]],[b[0],.86,b[1]],[b[0],.3,b[1]]],[na,na,nb,nb])
   for(const [v,m] of [[[a[0]*1.04,.86,a[1]*1.04],soft(na)],[[0,1,0],[0,1,0]],[[b[0]*1.04,.86,b[1]*1.04],soft(nb)],[[a[0],.3,a[1]],[0,-1,0]],[[b[0],.3,b[1]],[0,-1,0]],[[0,.3,0],[0,-1,0]]]){p.push(...v);n.push(...m)}
 }
 for(const [x,z] of [[-.34,-.34],[.34,-.34],[.34,.34],[-.34,.34]])for(const [i,j] of [[1,0],[0,1],[-1,0],[0,-1]]){const e=.05,c=[x+i*e,z+j*e],s=[-j*e,i*e];quad([[c[0]-s[0],0,c[1]-s[1]],[c[0]-s[0],.3,c[1]-s[1]],[c[0]+s[0],.3,c[1]+s[1]],[c[0]+s[0],0,c[1]+s[1]]],[[i,0,j]])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g
}
const varyings='attribute vec4 of;flat varying vec4 vOf;flat varying vec3 vDim;varying vec3 vBox,vLand,vTo;\n'
// Things stand on the roof as it is seen, a little below the sheet that carries its picture, so
// they are brought forward past that sheet in depth alone.
const forward=by=>s=>{s.vertexShader=s.vertexShader.replace('#include <logdepthbuf_vertex>',`#include <logdepthbuf_vertex>
 {float far0=max(.3,-mvPosition.z);vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-min(${by},far0*.4)/far0),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`)}
const patched=(m,states,by)=>{const was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.uniforms.states=states;forward(by)(s)};return m}
// A thing goes with its building: the picture of states says how high that still stands.
const gone='{int k=int(of.x);if(texelFetch(states,ivec2(k%64,k/64),0).r<instanceMatrix[3].y-.7+DROP)transformed*=0.;}'.replace('DROP',drop.toFixed(2))
const things=states=>patched(surface('plant',{varyings,tools:'uniform sampler2D states;\n',vertex:`vDim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vBox=position*vDim;vTo=normal;vOf=of;vLand=(instanceMatrix*vec4(position,1.)).xyz;${gone}`,body:`
 day=daylight(vLand);vec3 n=abs(vTo);float sort=vOf.y,r=vOf.z;bool top=n.y>.5;vec2 q=top?vBox.xz:n.x>n.z?vBox.zy:vBox.xy,dim=top?vDim.xz:n.x>n.z?vDim.zy:vDim.xy;vec2 p2=fwidth(q)+1e-4;float px=max(p2.x,p2.y),fine=1.-smoothstep(.008,.035,px),dirt=n2(vLand.xz*2.3+vLand.y)*.6+n2(vLand.xy*7.)*.4;vec3 c;rough=.6;
 if(sort<.5){
   // A cooling unit: fans on top, louvres round the sides, and air under it.
   c=mix(vec3(.45,.455,.44),vec3(.3,.31,.31),r);metal=.25;rough=.5;
   if(top){float m=max(1.,floor(dim.x/dim.y+.35)),w=dim.x/m;vec2 g=vec2((fract((q.x/dim.x+.5)*m)-.5)*w,q.y);float l=length(g)/(.42*min(dim.y,w)),e=px/(.42*min(dim.y,w));float blade=.5+.5*sin(atan(g.y,g.x)*5.+l*2.4+r*9.);c=mix(mix(vec3(.018),vec3(.13),blade*step(.22,l)*fine),c,clamp((l-1.)/e+.5,0.,1.));c=mix(c,vec3(.55),clamp((.07-abs(l-1.05))/e+.5,0.,1.)*.7);}
   else{float e=min(dim.x*.5-abs(q.x),min(q.y-.06,dim.y-q.y))-.025;float in0=clamp(e/px+.5,0.,1.);c=mix(c,mix(vec3(.05),c*.75,mix(.5,step(.5,fract(q.y/.032)),fine)),in0);c=mix(vec3(.02),c,step(.04,q.y));}
 }else if(sort<1.5){
   // The head of a stair or a lift, finished in the building's own render.
   c=r<.35?vec3(.42,.39,.33):r<.6?vec3(.47,.465,.45):r<.8?vec3(.3,.3,.295):vec3(.26,.13,.085);
   if(top)c=mix(vec3(.12),c,1.-smoothstep(.04,.05,min(dim.x*.5-abs(q.x),dim.y*.5-abs(q.y))));
   else{c=mix(c,c*1.15,step(dim.y-.05,q.y));day.x*=1.-.6*step(dim.y-.075,q.y)*step(q.y,dim.y-.05);if(vTo.x>.5){float leaf=step(abs(q.x),.085)*step(q.y,.34);c=mix(c,mix(vec3(.09,.12,.15),vec3(.2,.07,.05),step(.6,fract(r*7.))),leaf);}else if(r>.5){float grille=step(abs(q.x),.13)*step(abs(q.y-dim.y*.6),.07);c=mix(c,vec3(.06)+.1*step(.5,fract(q.y/.028))*fine,grille);}}
 }else if(sort<2.5){float w=dim.x>dim.y?q.x:q.y;c=vec3(.5,.51,.52)*(1.-.35*seam(fract(w/.28),.1,px/.28));metal=.55;rough=.42;}
 else if(sort<3.5){vec2 g=q/vec2(.2,top?.2:.09),gp=fwidth(g);float bar=max(seam(fract(g.x),.16,gp.x),seam(fract(g.y),.16,gp.y));c=mix(vec3(.03,.045,.055),vec3(.42),bar);rough=mix(.06,.5,bar);metal=.5*(1.-bar);glow=vec3(1.,.85,.6)*.05*power*(1.-bar);}
 else if(sort<4.5){
   // Staves and hoops, or a plain steel tank; both under a cone.
   float a=atan(vBox.z,vBox.x)*3.5;bool wood=r<.55;c=wood?vec3(.2,.13,.085)*(.75+.5*h1(vec2(floor(a*2.2),3.)))*(1.-.4*seam(fract(a*2.2),.16,fwidth(a)*2.2)):vec3(.4,.42,.42);float hoop=line(fract(vBox.y/.13)*.13-.065,.008);c=mix(c,vec3(.1),hoop*(wood?.8:.25));if(vTo.y>.3)c=wood?vec3(.12,.105,.09):vec3(.33,.35,.35);if(vBox.y<vDim.y*.3)c=vec3(.09,.092,.095);if(vTo.y<-.5)c=vec3(.05);rough=.75;
 }else{c=r<.4?mix(vec3(.45,.05,.03),vec3(.55),step(.5,fract(vBox.y/.5))):vec3(.33,.34,.35);metal=.3;glow=vec3(1.,.05,.02)*step(vDim.y-.09,vBox.y)*step(.5,fract(clock*.6+r))*step(1.6,vDim.y)*2.5;}
 c*=.74+.42*dirt;day.y*=sort>4.5?1.:.5+.5*smoothstep(0.,.22,vBox.y);diffuseColor.rgb=mix(c,cover.rgb,cover.w*step(.5,vTo.y)*.9);
`}),states,'.5')
// The shadow: the thing itself, pressed flat along the sun's rays onto its roof.
const shades=states=>patched(surface('plantshade',{varyings,tools:'uniform sampler2D states;\n',vertex:`vDim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vOf=of;vBox=position;vTo=normal;
 {vec3 a=instanceMatrix[0].xyz/vDim.x,b=instanceMatrix[2].xyz/vDim.z,s=vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()});float up0=position.y*vDim.y;vec3 off=-vec3(s.x,0.,s.z)/s.y*up0;transformed=vec3(position.x+dot(off,a)/vDim.x,.012/vDim.y,position.z+dot(off,b)/vDim.z);vLand=(instanceMatrix*vec4(transformed,1.)).xyz;}${gone}`,
 body:'day=daylight(vLand);diffuseColor=vec4(0.,0.,0.,.62*day.x*(1.-smoothstep(150.,260.,range)));day=vec2(0.);rough=1.;'}),states,'.42')

export function rooftops(parent,states,forms){
 const list=furnish(forms.map(topOf)),box=new T.BoxGeometry(1,1,1),tub=barrel(),solid=things(states),shade=shades(states),out=[],q=new T.Matrix4(),at=new T.Vector3(),spin=new T.Quaternion(),up=new T.Vector3(0,1,0),size=new T.Vector3();box.translate(0,.5,0)
 for(const [shape,mine] of [[box,list.filter(q=>q.sort!==sorts.tank)],[tub,list.filter(q=>q.sort===sorts.tank)]])for(const [material,order,shown] of [[shade,-2.26,mine.filter(q=>q.sort!==sorts.light)],[solid,-2.25,mine]]){
   const g=shape.clone(),of=new Float32Array(shown.length*4),mesh=new T.InstancedMesh(g,material,shown.length)
   shown.forEach(({o,a,b,y,w,h,d,sort,r},i)=>{const t=heading+o.turn,c=cos(t),s=sin(t);mesh.setMatrixAt(i,q.compose(at.set(o.x+a*c-b*s,o.y+y,o.z+a*s+b*c),spin.setFromAxisAngle(up,-t),size.set(w,h,d)));of.set([o.id,sort,r,0],i*4)})
   g.setAttribute('of',new T.InstancedBufferAttribute(of,4));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;mesh.renderOrder=order;parent.add(mesh);out.push(mesh)
 }
 return {meshes:out,materials:[solid,shade],count:list.length}
}
