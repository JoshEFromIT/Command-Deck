// Pad 07 and its port: a landing deck in the lagoon, a causeway to the quay, and on the quay a
// terminal, a control tower, hangars, stores and the towers of a small town. The buildings are
// one mesh and one material; what each is made of travels with its vertices.
import {T,PI,tau,group,mesh,box,cyl,ring,pipe,halo,oval,rng,paint,ice,ivory,ink,rim,silver,trim,lit,finish} from './art.js'
import {forms,block,slab,round} from './skyline.js'
import {skyShare} from './air.js'
const {sin,cos}=Math

const grit=`float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
// A band of width w about the edges of each cell, softened to the size of a pixel.
float seam(float f,float w,float px){float d=min(f,1.-f)*2.;return clamp((w-d)/max(px*2.,1e-4)+.5,0.,1.)*clamp(w/max(px,1e-4),0.,1.);}
// A painted line where d is the distance from its middle.
float line(float d,float w){float px=fwidth(d)+1e-5;return clamp((w-abs(d))/px+.5,0.,1.);}
`
const patch=(m,vertex,fragment,extra={})=>{
 m.customProgramCacheKey=()=>'port'+fragment.body.length      // each has a program of its own
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,extra)
   s.vertexShader=vertex[0]+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex[1])
   s.fragmentShader=vertex[0].replace(/attribute[^;]+;/g,'')+grit+(fragment.head||'')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat rough=roughness,metal=metalness;vec3 glow=vec3(0.),lean=vec3(0.);\n'+fragment.body)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*='+skyShare+';')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+lean);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')
 }
 return m
}
// Walls: `look` is style, seed and height. 0 curtain glass, 1 stone with openings, 2 ribbon
// windows, 3 plain plate.
const walls=patch(new T.MeshStandardMaterial({roughness:.5,metalness:0}),['attribute vec3 look;varying vec3 vLook;varying vec2 vWall;\n','vLook=look;vWall=uv;'],{body:`
 {float style=vLook.x,s=vLook.y;vec3 tone=mix(mix(vec3(.62,.6,.56),vec3(.55,.45,.33),step(.72,s)),vec3(.5,.54,.58),step(.4,fract(s*7.3))*.8);
 if(vWall.y<-.5){vec2 q=vWall*1.4;float n=n2(q*3.)*.6+n2(q*11.)*.4;diffuseColor.rgb=mix(vec3(.3,.31,.32),vec3(.46,.46,.44),n);rough=.9;}
 else if(style>2.5){vec2 q=vWall/vec2(1.5,.75),px=fwidth(q);float j=max(seam(fract(q.x+.5*mod(floor(q.y),2.)),.03,px.x),seam(fract(q.y),.05,px.y));diffuseColor.rgb=tone*(1.05-.12*h2(floor(q+vec2(.5*mod(floor(q.y),2.),0.))+s))*(1.-.45*j);rough=.62;}
 else{
  float bay=style<.5?.42:style<1.5?.5:1.6;vec2 q=vWall/vec2(bay,.62),id=floor(q),f=fract(q),px=fwidth(q);
  float bars=style<.5?seam(f.x,.1,px.x):style<1.5?seam(f.x,.56,px.x):seam(f.x,.05,px.x),sill=style<.5?seam(f.y,.2,px.y):style<1.5?seam(f.y,.5,px.y):seam(f.y,.52,px.y),pane=(1.-bars)*(1.-sill);
  float who=h2(id+s*91.),far=smoothstep(.6,1.6,max(px.x,px.y));
  vec3 frame=style<.5?vec3(.34,.37,.41):tone*.8,blind=mix(vec3(.05,.075,.1)*(.7+.6*who),vec3(.2,.195,.18),step(.84,who)*.6);
  diffuseColor.rgb=mix(frame*(.9+.14*n2(vWall*2.3)),blind,pane);rough=mix(.55,.06,pane);metal=mix(0.,.62,pane);
  // Panes never sit quite true, so their reflections break up.
  lean=(vec3(h2(id+3.),h2(id+5.),h2(id+7.))-.5)*.05*pane*(1.-far);
  glow=mix(vec3(1.,.72,.42),vec3(.8,.9,1.),step(.6,h2(id+9.)))*mix(step(.8,h2(id*1.3+s*17.)),.2,far)*pane*.2;
  // Now and then a floor is given over to plant, and looks it.
  float deck=step(mod(id.y+floor(s*9.),9.+floor(s*5.)),.5)*(1.-smoothstep(.6,1.4,px.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.13,.14),deck*.8);glow*=1.-deck;rough=mix(rough,.6,deck);}
 // Rain and dust: streaks under every edge, and grime where the wall meets the street.
 diffuseColor.rgb*=.86+.2*n2(vec2(vWall.x*1.7+s*40.,vWall.y*.14));diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,1.6,vWall.y));}`})
// Ground you can land on, park on and walk on. y is up; the sides carry the waterline.
const paved=patch(new T.MeshStandardMaterial({roughness:.85,metalness:0}),['varying vec3 vAt,vFacing;\n','vAt=position;vFacing=normal;'],{body:`
 {vec2 p=vAt.xz;float n=n2(p*.23)*.5+n2(p*1.1)*.3+n2(p*5.7)*.2;
 if(vFacing.y>.5){
  float r=length(p),a=atan(p.y,p.x);vec2 q=vec2(a*r*0.+p.x,p.y)/1.25,px=fwidth(q);float j=max(seam(fract(q.x),.03,px.x),seam(fract(q.y),.03,px.y));
  vec3 c=vec3(.215,.213,.205)*(.74+.5*n)*(1.+.08*(h2(floor(q))-.5));c*=1.-.4*j;
  // The ring road, its markings, and bays along the water's edge.
  float road=smoothstep(66.2,66.4,r)*(1.-smoothstep(70.6,70.8,r))*step(-.76,a)*step(a,.6);c=mix(c,vec3(.1,.105,.11)*(.8+.4*n),road);
  c=mix(c,vec3(.72,.7,.6),line(r-68.5,.06)*step(.5,fract(a*r*.32))*road*.8);c=mix(c,vec3(.7,.5,.12),line(r-51.6,.09)*.75);
  c=mix(c,vec3(.6),line(fract(a*r/2.6)-.5,.018)*step(52.4,r)*step(r,54.6)*.6);
  diffuseColor.rgb=c;rough=mix(.9,.7,road);
 }else{
  vec2 q=vec2(atan(vAt.z,vAt.x)*length(p)/3.1,(vAt.y+1.2)/1.1);q.x+=.5*mod(floor(q.y),2.);vec2 px=fwidth(q);float j=max(seam(fract(q.x),.02,px.x),seam(fract(q.y),.045,px.y));
  vec3 c=vec3(.3,.292,.27)*(.7+.5*n)*(1.-.5*j)*(.8+.3*n2(vec2(q.x*4.,vAt.y*.2)));float wet=smoothstep(-3.1,-4.1,vAt.y+(n-.5)*.7);
  c=mix(c,vec3(.06,.075,.05),wet*.8);diffuseColor.rgb=c;rough=mix(.9,.35,wet);
 }}`})
// The landing deck: steel plates, worn paint and years of thruster scorch.
const number=paint(1024,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='600 150px "Inter Tight",Arial';c.fillText('PAD   07',w/2,h/2)})
const deckPlate=patch(new T.MeshStandardMaterial({roughness:.6,metalness:.3}),['varying vec3 vAt,vFacing;\n','vAt=position;vFacing=normal;'],{head:'uniform sampler2D number;',body:`
 {vec2 p=vAt.xz;float r=length(p),a=atan(p.x,p.y),n=n2(p*.3)*.5+n2(p*1.7)*.3+n2(p*9.)*.2;
 if(vFacing.y>.5){
  vec2 q=p/1.6;q.x+=.5*mod(floor(q.y),2.);vec2 px=fwidth(q),id=floor(q);float j=max(seam(fract(q.x),.022,px.x),seam(fract(q.y),.022,px.y));
  vec2 b=abs(fract(q)-.5)*2.;float bolt=(1.-smoothstep(.028,.05,length(b-vec2(.9))))*(1.-smoothstep(.2,.5,px.x*4.));
  vec3 c=vec3(.13,.137,.146)*(.78+.42*n)*(.9+.22*h2(id));c*=1.-.55*j;c*=1.-.4*bolt;
  // Paint, worn through where gear and boots have been.
  float worn=smoothstep(.28,.62,n2(p*2.1)*.55+n2(p*7.3)*.3+n2(p*23.)*.25),paintw=0.,paintg=0.;
  paintw=max(paintw,line(r-19.2,.16));paintw=max(paintw,line(r-7.5,.1)*step(.08,abs(fract(a/6.28318*4.+.125)-.5)));
  paintw=max(paintw,line(p.x,.09)*step(7.5,r)*step(r,19.2));paintw=max(paintw,line(p.y,.09)*step(7.5,r)*step(r,16.));
  paintg=line(r-13.4,.22)*step(.5,fract(a/6.28318*36.));
  for(int i=0;i<3;i++){vec2 k=p-vec2(0.,10.+float(i)*1.1);paintg=max(paintg,line(k.y+abs(k.x)*.8-.6,.16)*step(abs(k.x),1.5));}
  vec2 t=(p-vec2(0.,16.6))/vec2(9.6,2.4)+.5;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)paintw=max(paintw,texture2D(number,vec2(t.x,1.-t.y)).a);
  c=mix(c,vec3(.68,.7,.7),paintw*worn*.85);c=mix(c,vec3(.74,.46,.07),paintg*worn*.9);
  float burn=exp(-pow(length((p-vec2(2.9,8.6))/vec2(1.4,3.4)),2.))+exp(-pow(length((p-vec2(-2.9,8.6))/vec2(1.4,3.4)),2.))+.55*exp(-r*r*.012);c*=1.-.62*clamp(burn*(.6+.7*n),0.,1.);
  diffuseColor.rgb=c;rough=clamp(.42+.4*n+.2*paintw-.18*j,.2,.95);metal=.35*(1.-max(paintw,paintg));lean=vec3(0.);
 }else{vec2 q=vec2(a*21./2.2,vAt.y/1.1),px=fwidth(q);float j=max(seam(fract(q.x),.04,px.x),seam(fract(q.y),.05,px.y));diffuseColor.rgb=vec3(.2,.22,.24)*(.8+.4*n)*(1.-.5*j);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05),vec3(.6,.4,.05),step(.5,fract(a*21./1.5+vAt.y))),step(-.62,vAt.y)*step(vAt.y,-.16));}}`},{number:{value:number}})

// A slice of a ring, solid, standing between two heights.
function sector(p,m,r0,r1,a0,a1,y0,y1,n=64){
 const pos=[],nor=[],uv=[],put=(v,k)=>{pos.push(...v);nor.push(...k);uv.push(v[0],v[2])},at=(r,a,y)=>[r*cos(a),y,r*sin(a)]
 const quad=(a,b,c,d,k)=>{for(const v of [a,b,c,a,c,d])put(v,k)}
 for(let i=0;i<n;i++){
   const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,m=(a+b)/2,o=[cos(m),0,sin(m)]
   quad(at(r0,a,y1),at(r0,b,y1),at(r1,b,y1),at(r1,a,y1),[0,1,0]);quad(at(r1,a,y1),at(r1,b,y1),at(r1,b,y0),at(r1,a,y0),o);quad(at(r0,b,y1),at(r0,a,y1),at(r0,a,y0),at(r0,b,y0),o.map(v=>-v))
 }
 quad(at(r0,a0,y1),at(r1,a0,y1),at(r1,a0,y0),at(r0,a0,y0),[sin(a0),0,-cos(a0)]);quad(at(r1,a1,y1),at(r0,a1,y1),at(r0,a1,y0),at(r1,a1,y0),[-sin(a1),0,cos(a1)])
 const g=new T.BufferGeometry();for(const [k,v,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,s));return mesh(p,g,m)
}
// Gathers buildings into one geometry. A draft is drawn in a unit box, then set down to size.
function town(){
 const all={p:[],n:[],u:[],k:[]}
 const set=(draw,{x,z,y=0,w,d=w,h,turn=0,style=0,seed=.5})=>{
   const g={p:[],n:[],u:[]};draw(g);const c=cos(turn),s=sin(turn),around=1.6*(w+d)
   for(let i=0;i<g.p.length/3;i++){
     const X=g.p[i*3]*w,Y=g.p[i*3+1]*h,Z=g.p[i*3+2]*d,a=g.n[i*3]/w,b=g.n[i*3+2]/d,q=Math.hypot(a,b,g.n[i*3+1])||1,roof=g.n[i*3+1]>.5
     all.p.push(x+X*c-Z*s,y+Y,z+X*s+Z*c);all.n.push((a*c-b*s)/q,g.n[i*3+1]/q,(a*s+b*c)/q);all.u.push(roof?X:g.u[i*2]*around,roof?-9-Math.abs(Z):g.u[i*2+1]*h);all.k.push(style,seed,h)
   }
 }
 return {set,sweep(r0,r1,a0,a1,y0,y1,style,seed,n=40){
   // A building that follows the curve of the quay.
   const put=(v,k,u)=>{all.p.push(...v);all.n.push(...k);all.u.push(...u);all.k.push(style,seed,y1-y0)},at=(r,a,y)=>[r*cos(a),y,r*sin(a)],quad=(a,b,c,d,k,u0,u1)=>{for(const [v,u] of [[a,[u0,y1-y0]],[b,[u1,y1-y0]],[c,[u1,0]],[a,[u0,y1-y0]],[c,[u1,0]],[d,[u0,0]]])put(v,k,u)}
   for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,m=(a+b)/2,o=[cos(m),0,sin(m)]
     quad(at(r1,a,y1),at(r1,b,y1),at(r1,b,y0),at(r1,a,y0),o,a*r1,b*r1);quad(at(r0,b,y1),at(r0,a,y1),at(r0,a,y0),at(r0,b,y0),o.map(v=>-v),b*r0,a*r0)
     for(const [v,q] of [[r0,a],[r0,b],[r1,b],[r0,a],[r1,b],[r1,a]])put(at(v,q,y1),[0,1,0],[v,-9-q*v])}
   quad(at(r0,a0,y1),at(r1,a0,y1),at(r1,a0,y0),at(r0,a0,y0),[sin(a0),0,-cos(a0)],0,r1-r0);quad(at(r1,a1,y1),at(r0,a1,y1),at(r0,a1,y0),at(r1,a1,y0),[-sin(a1),0,cos(a1)],0,r1-r0)
 },mesh(p){const g=new T.BufferGeometry();for(const [k,v,s] of [['position',all.p,3],['normal',all.n,3],['uv',all.u,2],['look',all.k,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,s));const o=mesh(p,g,walls);o.userData.keep=true;return o}}
}
const quay=-1.2
export function port(parent){
 const g=group(parent),rand=rng(507),at=(r,deg)=>[r*cos(deg*PI/180),r*sin(deg*PI/180)],lampWarm=lit(0xffe2b0),lampRed=lit(0xff4a36)
 // The landing deck on its drum, with lights let into the edge.
 const deck=mesh(g,new T.CylinderGeometry(21,20.6,.9,128,1),deckPlate,0,-.45,0);deck.geometry.translate(0,0,0)
 cyl(g,rim,0,-1.6,0,20.2,18.4,1.5,96);cyl(g,ink,0,-5.6,0,13.5,15,6.8,64);for(let i=0;i<24;i++){const a=i/24*tau;pipe(g,silver,[sin(a)*19.6,-1.9,cos(a)*19.6],[sin(a)*14.2,-6,cos(a)*14.2],.22,.3)}
 for(let i=0;i<48;i++){const a=i/48*tau;box(g,i%4?ice:lampWarm,sin(a)*20.3,.012,cos(a)*20.3,.2,.03,.2,0,a);if(i%6===0){box(g,ink,sin(a)*20.7,.18,cos(a)*20.7,.34,.36,.5,0,a);box(g,lampWarm,sin(a)*20.46,.24,cos(a)*20.46,.24,.14,.03,0,a)}}
 for(let i=1;i<9;i++)for(const s of [-1,1])box(g,ice,s*.55,.008,i*1.05+8.4,.07,.02,.34)
 // Causeway.
 const way=box(g,trim,35.6,-.95,0,31,.5,5.4,0,0,-.036);box(g,finish(0x3c4247,.1,.86),35.6,-.67,0,31,.06,4.6,0,0,-.036)
 for(let i=0;i<9;i++){const x=23+i*3.3,y=-.32-.036*(x-20.6);for(const s of [-1,1]){pipe(g,silver,[x,y,s*2.62],[x,y+.55,s*2.62],.035);box(g,lampWarm,x,y+.02,s*2.4,.3,.03,.05);if(i<8)pipe(g,silver,[x,y+.5,s*2.62],[x+3.3,y+.5-.119,s*2.62],.028)}if(i%2)for(const s of [-1,1])cyl(g,rim,x,-5.4,s*1.9,.42,.6,8.4,16)}
 // The quay and what stands on it.
 const rad=PI/180;sector(g,paved,50,101,-46*rad,36*rad,-9,quay);sector(g,trim,49.7,50.3,-46*rad,36*rad,quay-.3,quay+.16)
 const t=town(),put=(form,r,deg,o)=>{const [x,z]=at(r,deg);t.set(typeof form==='number'?forms[form]:form,{x,z,y:quay,turn:(deg+(o.skew||0))*rad,seed:rand(),...o})}
 t.sweep(55.4,63,-25*rad,15*rad,quay,quay+1.36,0,.31);t.sweep(56.6,62.2,-24*rad,14*rad,quay+1.36,quay+2.72,0,.62);t.sweep(54.4,64.2,-25.8*rad,15.8*rad,quay+2.72,quay+2.9,3,.2);t.sweep(57.6,61.4,-14*rad,4*rad,quay+2.9,quay+4.3,2,.44);t.sweep(56.9,62,-14.8*rad,4.8*rad,quay+4.3,quay+4.45,3,.2)
 for(let i=0;i<27;i++){const [x,z]=at(54.9,-24.6+i*1.52);cyl(g,silver,x,quay+1.36,z,.07,.07,2.72,10)}
 for(const [form,r,deg,w,h,style,d] of [[1,78,-9,8.4,27,0],[7,86,4,7,33,2],[5,79,9,7.6,22,0],[0,88,-19,9,17,1],[2,77,-24,7.4,13,2],[4,90,15,10,12,1,8],[6,92,-6,7,21,0],[3,78,20,9,15,2],[0,95,24,8,9,1],[4,96,-30,10,8,1],[2,74,2,5.4,8,0],[1,95,-13,6.4,14,2],[0,86,29,7,7,1,9]])put(form,r,deg,{w,h,style,d,skew:rand()*24-12})
 for(let i=0;i<26;i++){const r=72+rand()*27,deg=-43+rand()*76;put(g=>{block(g,slab(.5,.5,.03),{y0:0,y1:1})},r,deg,{w:2.4+rand()*3,d:2.4+rand()*3,h:1.3+rand()*2.6,style:rand()<.6?1:3,skew:rand()<.5?0:90})}
 // Control tower: a drawn-in stalk and a cab whose glass leans out over the field.
 {const [x,z]=at(53.4,22);put(g=>block(g,round(28),{y0:0,y1:1,from:1,to:.56,curve:.5}),53.4,22,{w:2.6,h:16.6,style:3,seed:.2});put(g=>block(g,round(28),{y0:0,y1:1,from:.62,to:1}),53.4,22,{w:4.6,h:1.9,y:quay+17,style:0,seed:.9});cyl(g,ivory,x,quay+16.8,z,1.75,1.2,.6,36);cyl(g,ivory,x,quay+19.05,z,2.5,2.42,.3,40);cyl(g,rim,x,quay+19.5,z,1.1,1.5,.7,28);ring(g,ice,x,quay+16.6,z,1.62,.04);pipe(g,silver,[x,quay+19.6,z],[x,quay+24,z],.05,.09);oval(g,lampRed,x,quay+24.1,z,.09,.09,.09);halo(g,x,quay+24.1,z,2.4,2.4,0xff4a36,.8);const dish=mesh(g,new T.SphereGeometry(.7,24,10,0,tau,0,1),ivory,x+.9,quay+20.3,z);dish.rotation.z=-1.9}
 // Hangars.
 for(const [r,deg] of [[60,-33.5],[73,-35]]){const [x,z]=at(r,deg),a=-deg*rad+PI/2,o=group(g,x,quay,z);o.rotation.y=a;const v=mesh(o,new T.CylinderGeometry(5.2,5.2,14,48,1,true,-PI/2,PI),trim,0,0,0);v.rotation.x=-PI/2;v.scale.set(1,1,.82);v.material=finish(0xb9c2ca,.5,.42,{side:T.DoubleSide})
   for(let i=0;i<8;i++){const q=mesh(o,new T.TorusGeometry(5.24,.09,6,40,PI),rim,0,0,-6.9+i*1.97);q.scale.y=.82}for(const s of [-1,1]){const e=mesh(o,new T.CircleGeometry(5.16,40,0,PI),ivory,0,0,s*6.8);e.scale.y=.82;if(s<0)e.rotation.y=PI;for(let k=0;k<6;k++)box(o,k%2?rim:trim,-3.5+k*1.4,1.5,s*6.86,1.34,3,.06);box(o,lampWarm,0,3.2,s*6.92,8.2,.09,.04)}}
 // Stores: tanks, stacked containers and a gantry that spans them.
 for(let i=0;i<6;i++){const [x,z]=at(56+i%3*4.4,28+Math.floor(i/3)*4.3);oval(g,ivory,x,quay+2.1,z,1.7,1.7,1.7);for(let k=0;k<6;k++){const a=k/6*tau;pipe(g,silver,[x+sin(a)*1.6,quay+2,z+cos(a)*1.6],[x+sin(a)*1.7,quay,z+cos(a)*1.7],.07)}ring(g,rim,x,quay+2.1,z,1.72,.05);if(i%3<2){const [a,b]=at(60.4+i%3*4.4,28+Math.floor(i/3)*4.3);pipe(g,silver,[x,quay+.5,z],[a,quay+.5,b],.1)}}
 const crate=[0x6b7d8c,0xa9b4bc,0x7a4a34,0x3e566b,0xb08a4a].map(c=>finish(c,.25,.7))
 for(let i=0;i<46;i++){const [x,z]=at(53.6+(i%4)*2.6,-44+Math.floor(i/4)%6*1.55),y=Math.floor(i/24);box(g,crate[Math.floor(rand()*5)],x,quay+.42+y*.86,z,2.3,.82,.95,0,44*rad-.03+rand()*.05)}
 {const [x,z]=at(57.6,-40),o=group(g,x,quay,z);o.rotation.y=40*rad;for(const a of [-1,1])for(const b of [-1,1])pipe(o,finish(0xc58a22,.3,.6),[a*6,0,b*3.6],[a*6,6.4,b*3.2],.16,.22);for(const b of [-1,1])box(o,crate[4],0,6.5,b*3.2,14.6,.42,.3);box(o,ivory,2.2,6.1,0,1.3,.7,6.6);pipe(o,ink,[2.2,5.8,0],[2.2,3,0],.03);box(o,rim,2.2,2.9,0,2.1,.16,.9)}
 // Craft on the apron, ground vehicles, and lamps along the edge and the ring road.
 const hullPaint=[ivory,trim,finish(0x44586c,.4,.45)]
 for(const [r,deg,k] of [[51.9,-19,0],[52.2,-11.5,1],[52,-4,2],[52.1,7,0]]){const [x,z]=at(r+1,deg),o=group(g,x,quay+.42,z);o.rotation.y=-deg*rad+PI/2;const b=mesh(o,new T.CapsuleGeometry(.42,1.5,8,20),hullPaint[k]);b.rotation.x=PI/2;b.scale.set(1.25,1,.72);box(o,hullPaint[k],0,.02,.35,2.5,.1,.8,0,0,0);for(const s of [-1,1]){const n=mesh(o,new T.CapsuleGeometry(.14,1.1,6,14),rim,s*1.12,-.04,.4);n.rotation.x=PI/2;box(o,ice,s*1.12,-.04,1.1,.14,.1,.03)}box(o,ink,0,.16,-.95,.62,.16,.34,-.5);for(const s of [-1,1])box(o,ink,s*.4,-.36,.2,.08,.2,.5)}
 for(let i=0;i<34;i++){const a=(-42+i*2.3)*rad,x=cos(a)*50.6,z=sin(a)*50.6;pipe(g,silver,[x,quay,z],[x,quay+1.1,z],.03);box(g,lampWarm,x,quay+1.13,z,.16,.05,.16)
   if(i%2){const X=cos(a)*71.4,Z=sin(a)*71.4;pipe(g,silver,[X,quay,Z],[X,quay+1.5,Z],.035);box(g,lampWarm,X-cos(a)*.3,quay+1.5,Z-sin(a)*.3,.5,.05,.12,0,-a)}
   if(rand()<.7){const q=a+rand()*.03,r=67.4+(rand()<.5?0:2.2);box(g,crate[Math.floor(rand()*5)],cos(q)*r,quay+.16,sin(q)*r,.3,.24,.72,0,-q)}}
 for(const [r,deg,h] of [[86,4,33],[78,-9,27],[79,9,22],[92,-6,21]]){const [x,z]=at(r,deg);oval(g,lampRed,x,quay+h+.1,z,.12,.12,.12);halo(g,x,quay+h+.1,z,1.8,1.8,0xff4a36,.7)}
 t.mesh(g);return g
}
