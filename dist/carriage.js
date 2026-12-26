// The transit car that runs between the districts of Concord, and the column of light of the
// transfer pad. You sit in the car while the city goes by; see transit.js for the line it takes.
import {T,PI,tau,group,mesh,box,paint,rounded,pipe,ring,cyl,lit,ivory,ink,rim,trim,silver,bake,rng} from './art.js'
import {upholsteryM,serviceDeck} from './materials.js'
import {pearl,gloss,glowLine} from './joinery.js'
import {glassPane} from './shells.js'
import {display,tone} from './holo.js'
import {whitewash} from './whitewash.js'
import {levels} from './ship.js'
export const eye=[0,1.52,.5]              // where the captain stands in the car
const soft=lit(0xcfe4ff),spark=paint(32,32,(a,w)=>{const g=a.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');a.fillStyle=g;a.fillRect(0,0,w,w)})
// The line overhead: where the car started, where it is, and how long is left.
function board(k,name,to,u,left){
 k.frame(4,4,792,152,{cut:18});k.text(name,40,46,27,tone.dim);k.text(to,760,46,31,tone.pale,'right',{weight:650});k.line([[40,96],[760,96]],tone.faint,8);k.line([[40,96],[40+720*u,96]],tone.ice,8)
 for(const x of [40,760])k.dot(x,96,11,x>40&&u<1?tone.edge:tone.ice);k.dot(40+720*u,96,15,tone.pale);k.text(left>1?'Arriving in '+Math.ceil(left)+' s':'Arriving',400,134,22,tone.dim,'center')
}
export function carriage(scene){
 const root=group(scene),car=group(root),beam=group(root),screen=display(800,160);root.userData.indoors=true
 rounded(car,rim,0,-.06,0,3,.12,5.2,.05);box(car,serviceDeck,0,.006,0,2.7,.012,5);for(const s of [-1,1])box(car,glowLine,s*1.36,.014,0,.02,.012,4.9)
 // Five hoops, a sill on each side and one long spine that carries the light.
 const hoop=(()=>{const s=new T.Shape(),n=40,at=(k,a)=>[1.56*k*Math.cos(a),1.16+1.36*k*Math.sin(a)];s.moveTo(1.56,0);for(let i=0;i<=n;i++)s.lineTo(...at(1,PI*i/n));s.lineTo(-1.56,0);s.lineTo(-1.47,0);for(let i=n;i>=0;i--)s.lineTo(...at(.945,PI*i/n));s.lineTo(1.47,0);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.1,bevelThickness:.02,bevelSize:.02,bevelSegments:2});g.translate(0,0,-.05);return g})()
 for(let i=0;i<5;i++){const z=-2.45+i*1.22;mesh(car,hoop,ivory,0,0,z);for(const s of [-1,1])box(car,soft,s*1.45,.62,z,.012,.9,.03)}
 box(car,pearl,0,2.5,0,.5,.07,5);box(car,soft,0,2.455,0,.2,.012,4.8)
 for(const s of [-1,1]){
   rounded(car,pearl,s*1.5,.3,0,.1,.62,5,.03);pipe(car,silver,[s*1.42,.98,-2.4],[s*1.42,.98,2.4],.02)
   rounded(car,pearl,s*1.13,.2,1,.5,.36,2.3,.05);rounded(car,upholsteryM,s*1.13,.43,1,.52,.12,2.3,.05);const back=rounded(car,upholsteryM,s*1.37,.76,1,.1,.56,2.3,.05);back.rotation.z=-s*.12
   pipe(car,silver,[s*.82,0,-.35],[s*.82,2.44,-.35],.018)
   const pane=mesh(car,new T.CylinderGeometry(1.53,1.53,5,20,1,true,s>0?.12:PI+.12,PI-.24),glassPane,0,1.16,0);pane.rotation.x=PI/2;pane.scale.z=.89;pane.visible=false
 }
 // The nose: a slim console under an open window.
 rounded(car,pearl,0,.42,-2.42,2.5,.2,.34,.07);rounded(car,gloss,0,.54,-2.42,2.2,.03,.26,.01);box(car,glowLine,0,.5,-2.24,2.3,.012,.012)
 rounded(car,ink,0,2.2,-2.3,1.34,.3,.05,.03);const face=mesh(car,new T.PlaneGeometry(1.26,.252),screen.material,0,2.2,-2.27);face.userData.keep=true
 whitewash(car);bake(car)
 // Transfer pad: light that climbs past you while you are neither here nor there.
 const n=700,pos=new Float32Array(n*3),r=rng(83),seed=Array.from({length:n},()=>[r()*tau,.35+r()*1.1,r(),.5+r()]),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3))
 const motes=new T.Points(g,new T.PointsMaterial({color:0xcfeaff,size:.034,map:spark,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));motes.frustumCulled=false;beam.add(motes)
 const sheets=[.8,1.15,1.5].map((R,i)=>{const o=mesh(beam,new T.CylinderGeometry(R,R,5,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:0},i:{value:i}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform float t,k,i;float h(float x){return fract(sin(x*91.7+i*17.)*43758.5);}
  void main(){
   // Threads of light, each climbing at its own pace, thin enough to see the room between them.
   float x=u.x*(420.+i*90.),c=floor(x),v=h(c),w=abs(fract(x)-.5)*2.,s=fract(u.y*(.6+v)-t*(.35+v*1.1)+v*7.);
   float a=pow(s,9.)*step(.42,h(c+3.))*smoothstep(1.,.1,w)*1.5,veil=.07*(.5+.5*sin(u.y*22.-t*6.+sin(u.x*18.)*2.));
   gl_FragColor=vec4((mix(vec3(.42,.72,1.),vec3(1.,.95,.86),pow(s,26.))*a+vec3(.3,.55,.9)*veil)*k*smoothstep(0.,.2,u.y)*smoothstep(1.,.6,u.y),1.);\n#include <colorspace_fragment>\n}`}),0,2,0);return o})
 root.visible=false
 return {root,update(s,ride){
   const inCar=!!ride?.car,inBeam=!!ride?.beam;root.visible=inCar||inBeam;car.visible=inCar;beam.visible=inBeam
   if(inCar)screen.draw(board,ride.origin,ride.from>=0?levels[ride.to]&&ride.goal:ride.goal,ride.run,ride.left)
   if(inBeam){
     beam.position.set(...ride.at);motes.material.opacity=.95*ride.fade
     for(let i=0;i<n;i++){const [a,R,u,v]=seed[i],y=(u+s.t*v*.42)%1;pos[i*3]=Math.sin(a+s.t*.3)*R;pos[i*3+1]=y*3.2;pos[i*3+2]=Math.cos(a+s.t*.3)*R}g.attributes.position.needsUpdate=true
     for(const o of sheets){o.material.uniforms.t.value=s.t;o.material.uniforms.k.value=ride.fade*1.5}
   }
 }}
}
