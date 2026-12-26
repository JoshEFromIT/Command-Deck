// Pad 07 and the ground of its port: a landing deck in the lagoon, a causeway to the quay, and what
// lies about on the quay. The buildings there belong to the city's plan (capital.js), so they are
// drawn, hit and brought down like all the others.
import {T,PI,tau,group,mesh,box,cyl,ring,pipe,oval,rng,paint,ice,ivory,ink,rim,silver,trim,lit,finish} from './art.js'
import {surface,battered} from './masonry.js'
import {port as plan,degree as rad} from './capital.js'
const {sin,cos}=Math

const varyings='varying vec3 vLand,vFacing;\n',vertex='vLand=position;vFacing=normal;'
// Ground you can land on, park on and walk on. y is up; the sides carry the waterline.
const paved=surface('quay',{varyings,vertex,head:battered,body:`day=daylight(vLand);
 {vec2 p=vLand.xz;float n=n2(p*.23)*.5+n2(p*1.1)*.3+n2(p*5.7)*.2;
 if(vFacing.y>.5){
  float r=length(p),a=atan(p.y,p.x);vec2 q=vec2(a*r*0.+p.x,p.y)/1.25,px=fwidth(q);float j=max(seam(fract(q.x),.03,px.x),seam(fract(q.y),.03,px.y));
  vec3 c=vec3(.215,.213,.205)*(.74+.5*n)*(1.+.08*(h1(floor(q))-.5));c*=1.-.4*j;
  // The ring road, its markings, and bays along the water's edge.
  float road=smoothstep(66.2,66.4,r)*(1.-smoothstep(70.6,70.8,r))*step(-.76,a)*step(a,.6);c=mix(c,vec3(.1,.105,.11)*(.8+.4*n),road);
  c=mix(c,vec3(.72,.7,.6),line(r-68.5,.06)*step(.5,fract(a*r*.32))*road*.8);c=mix(c,vec3(.7,.5,.12),line(r-51.6,.09)*.75);
  c=mix(c,vec3(.6),line(fract(a*r/2.6)-.5,.018)*step(52.4,r)*step(r,54.6)*.6);
  rough=mix(.9,.7,road);c=dirtied(c,p,n,n2(p*17.),rough);c=holed(c,vLand.xz,n,rough);diffuseColor.rgb=c;
 }else{
  vec2 q=vec2(atan(vLand.z,vLand.x)*length(p)/3.1,(vLand.y+1.2)/1.1);q.x+=.5*mod(floor(q.y),2.);vec2 px=fwidth(q);float j=max(seam(fract(q.x),.02,px.x),seam(fract(q.y),.045,px.y));
  vec3 c=vec3(.3,.292,.27)*(.7+.5*n)*(1.-.5*j)*(.8+.3*n2(vec2(q.x*4.,vLand.y*.2)));float wet=smoothstep(-3.1,-4.1,vLand.y+(n-.5)*.7);
  c=mix(c,vec3(.06,.075,.05),wet*.8);diffuseColor.rgb=c;rough=mix(.9,.35,wet);
 }}`})
// The landing deck: steel plates, worn paint and years of thruster scorch.
const number=paint(1024,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='600 150px "Inter Tight",Arial';c.fillText('PAD   07',w/2,h/2)})
const deckPlate=surface('pad',{varyings,vertex,options:{roughness:.6,metalness:.3},uniforms:{number:{value:number}},head:battered+'uniform sampler2D number;\n',body:`day=daylight(vLand);
 {vec2 p=vLand.xz;float r=length(p),a=atan(p.x,p.y),n=n2(p*.3)*.5+n2(p*1.7)*.3+n2(p*9.)*.2;
 if(vFacing.y>.5){
  vec2 q=p/1.6;q.x+=.5*mod(floor(q.y),2.);vec2 px=fwidth(q),id=floor(q);float j=max(seam(fract(q.x),.022,px.x),seam(fract(q.y),.022,px.y));
  vec2 b=abs(fract(q)-.5)*2.;float bolt=(1.-smoothstep(.028,.05,length(b-vec2(.9))))*(1.-smoothstep(.2,.5,px.x*4.));
  vec3 c=vec3(.13,.137,.146)*(.78+.42*n)*(.9+.22*h1(id));c*=1.-.55*j;c*=1.-.4*bolt;
  // Paint, worn through where gear and boots have been.
  float worn=smoothstep(.28,.62,n2(p*2.1)*.55+n2(p*7.3)*.3+n2(p*23.)*.25),paintw=0.,paintg=0.;
  paintw=max(paintw,line(r-19.2,.16));paintw=max(paintw,line(r-7.5,.1)*step(.08,abs(fract(a/6.28318*4.+.125)-.5)));
  paintw=max(paintw,line(p.x,.09)*step(7.5,r)*step(r,19.2));paintw=max(paintw,line(p.y,.09)*step(7.5,r)*step(r,16.));
  paintg=line(r-13.4,.22)*step(.5,fract(a/6.28318*36.));
  for(int i=0;i<3;i++){vec2 k=p-vec2(0.,10.+float(i)*1.1);paintg=max(paintg,line(k.y+abs(k.x)*.8-.6,.16)*step(abs(k.x),1.5));}
  vec2 t=(p-vec2(0.,16.6))/vec2(9.6,2.4)+.5;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)paintw=max(paintw,texture2D(number,vec2(t.x,1.-t.y)).a);
  c=mix(c,vec3(.68,.7,.7),paintw*worn*.85);c=mix(c,vec3(.74,.46,.07),paintg*worn*.9);
  float burn=exp(-pow(length((p-vec2(2.9,8.6))/vec2(1.4,3.4)),2.))+exp(-pow(length((p-vec2(-2.9,8.6))/vec2(1.4,3.4)),2.))+.55*exp(-r*r*.012);c*=1.-.62*clamp(burn*(.6+.7*n),0.,1.);
  rough=clamp(.42+.4*n+.2*paintw-.18*j,.2,.95);metal=.35*(1.-max(paintw,paintg));float was=rough;c=dirtied(c,p,n,n2(p*17.),rough);metal*=1.-clamp((rough-was)*4.,0.,1.);diffuseColor.rgb=c;
 }else{vec2 q=vec2(a*21./2.2,vLand.y/1.1),px=fwidth(q);float j=max(seam(fract(q.x),.04,px.x),seam(fract(q.y),.05,px.y));diffuseColor.rgb=vec3(.2,.22,.24)*(.8+.4*n)*(1.-.5*j);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05),vec3(.6,.4,.05),step(.5,fract(a*21./1.5+vLand.y))),step(-1.07,vLand.y)*step(vLand.y,-.61));}}`})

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
export function port(parent){
 const quay=plan.y
 const g=group(parent),rand=rng(507),at=(r,deg)=>[r*cos(deg*rad),r*sin(deg*rad)],lampWarm=lit(0xffe2b0)
 // The landing deck on its drum, with lights let into the edge.
 const deck=mesh(g,new T.CylinderGeometry(21,20.6,.9,128,1),deckPlate);deck.geometry.translate(0,-.45,0)
 cyl(g,rim,0,-1.6,0,20.2,18.4,1.5,96);cyl(g,ink,0,-5.6,0,13.5,15,6.8,64);for(let i=0;i<24;i++){const a=i/24*tau;pipe(g,silver,[sin(a)*19.6,-1.9,cos(a)*19.6],[sin(a)*14.2,-6,cos(a)*14.2],.22,.3)}
 for(let i=0;i<48;i++){const a=i/48*tau;box(g,i%4?ice:lampWarm,sin(a)*20.3,.012,cos(a)*20.3,.2,.03,.2,0,a);if(i%6===0){box(g,ink,sin(a)*20.7,.18,cos(a)*20.7,.34,.36,.5,0,a);box(g,lampWarm,sin(a)*20.46,.24,cos(a)*20.46,.24,.14,.03,0,a)}}
 for(let i=1;i<9;i++)for(const s of [-1,1])box(g,ice,s*.55,.008,i*1.05+8.4,.07,.02,.34)
 // Causeway.
 const way=box(g,trim,35.6,-.95,0,31,.5,5.4,0,0,-.036);box(g,finish(0x3c4247,.1,.86),35.6,-.67,0,31,.06,4.6,0,0,-.036)
 for(let i=0;i<9;i++){const x=23+i*3.3,y=-.32-.036*(x-20.6);for(const s of [-1,1]){pipe(g,silver,[x,y,s*2.62],[x,y+.55,s*2.62],.035);box(g,lampWarm,x,y+.02,s*2.4,.3,.03,.05);if(i<8)pipe(g,silver,[x,y+.5,s*2.62],[x+3.3,y+.5-.119,s*2.62],.028)}if(i%2)for(const s of [-1,1])cyl(g,rim,x,-5.4,s*1.9,.42,.6,8.4,16)}
 // The quay.
 sector(g,paved,plan.r0,plan.r1,plan.from*rad,plan.to*rad,-9,quay);sector(g,trim,plan.r0-.3,plan.r0+.3,plan.from*rad,plan.to*rad,quay-.3,quay+.16)
 const crate=[0x6b7d8c,0xa9b4bc,0x7a4a34,0x3e566b,0xb08a4a].map(c=>finish(c,.25,.7))
 for(let i=0;i<46;i++){const [x,z]=at(53.6+(i%4)*2.6,-44+Math.floor(i/4)%6*1.55),y=Math.floor(i/24);box(g,crate[Math.floor(rand()*5)],x,quay+.42+y*.86,z,2.3,.82,.95,0,44*rad-.03+rand()*.05)}
 {const [x,z]=at(57.6,-40),o=group(g,x,quay,z);o.rotation.y=40*rad;for(const a of [-1,1])for(const b of [-1,1])pipe(o,finish(0xc58a22,.3,.6),[a*6,0,b*3.6],[a*6,6.4,b*3.2],.16,.22);for(const b of [-1,1])box(o,crate[4],0,6.5,b*3.2,14.6,.42,.3);box(o,ivory,2.2,6.1,0,1.3,.7,6.6);pipe(o,ink,[2.2,5.8,0],[2.2,3,0],.03);box(o,rim,2.2,2.9,0,2.1,.16,.9)}
 // Craft on the apron, ground vehicles, and lamps along the edge and the ring road.
 const hullPaint=[ivory,trim,finish(0x44586c,.4,.45)]
 for(const [r,deg,k] of [[51.9,-19,0],[52.2,-11.5,1],[52,-4,2],[52.1,7,0]]){const [x,z]=at(r+1,deg),o=group(g,x,quay+.42,z);o.rotation.y=-deg*rad+PI/2;const b=mesh(o,new T.CapsuleGeometry(.42,1.5,8,20),hullPaint[k]);b.rotation.x=PI/2;b.scale.set(1.25,1,.72);box(o,hullPaint[k],0,.02,.35,2.5,.1,.8,0,0,0);for(const s of [-1,1]){const n=mesh(o,new T.CapsuleGeometry(.14,1.1,6,14),rim,s*1.12,-.04,.4);n.rotation.x=PI/2;box(o,ice,s*1.12,-.04,1.1,.14,.1,.03)}box(o,ink,0,.16,-.95,.62,.16,.34,-.5);for(const s of [-1,1])box(o,ink,s*.4,-.36,.2,.08,.2,.5)}
 for(let i=0;i<34;i++){const a=(-42+i*2.3)*rad,x=cos(a)*50.6,z=sin(a)*50.6;pipe(g,silver,[x,quay,z],[x,quay+1.1,z],.03);box(g,lampWarm,x,quay+1.13,z,.16,.05,.16)
   if(i%2){const X=cos(a)*71.4,Z=sin(a)*71.4;pipe(g,silver,[X,quay,Z],[X,quay+1.5,Z],.035);box(g,lampWarm,X-cos(a)*.3,quay+1.5,Z-sin(a)*.3,.5,.05,.12,0,-a)}
   if(rand()<.7){const q=a+rand()*.03,r=67.4+(rand()<.5?0:2.2);box(g,crate[Math.floor(rand()*5)],cos(q)*r,quay+.16,sin(q)*r,.3,.24,.72,0,-q)}}
 return g
}
