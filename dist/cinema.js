import {T,V,PI,tau,group,mesh,halo,rng,screenColor} from './art.js'
import {smooth5,orbitHeight} from './motion.js'
import {clamp} from './ship.js'
import {hardpoints} from './hullform.js'

const vertex=`varying vec2 st;
void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const glow={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}
export function warpEffect(scene){
 const root=group(scene),rng1=rng(8368)
 const data=[],trail=[],offset=[],tint=[]
 // Axial motion is integrated analytically. Both endpoints of a star share
 // its wrap time and fade off before crossing either end of the tunnel.
 for(let i=0;i<2060;i++){
   const rad=19+Math.pow(rng1(),1.46)*276,angle=tau*rng1(),q=rng1(),size=.14+rng1()*.86
   for(let j=0;j<2;j++){
     data.push(rad*Math.sin(angle),rad*Math.cos(angle),rng1()*.03)
     offset.push(q);trail.push(j);tint.push(size)
   }
 }
 let path=new T.BufferGeometry()
 for(let [k,v,n] of [['position',data,3],['phase',offset,1],['end',trail,1],['spark',tint,1]])path.setAttribute(k,new T.Float32BufferAttribute(v,n))
 const uniforms={flight:{value:0},power:{value:0},seconds:{value:0}}
 const streaks=new T.LineSegments(path,new T.ShaderMaterial({...glow,uniforms,
 vertexShader:`attribute float phase;attribute float end;attribute float spark;uniform float power;uniform float flight;
 varying vec3 col;varying float light;
 void main(){
 float x=fract(phase+flight*(.73+.55*spark));
 float z=x*1170.-1020.-end*(4.+power*power*(40.+spark*150.));
 vec3 at=vec3(position.xy*(1.-.00031*z*power),z);
 col=mix(vec3(.92,.6,.39),vec3(.28,.65,1.),smoothstep(.12,.3,spark));
 col=mix(col,vec3(1.),spark*.41);
 light=power*smoothstep(0.,.12,x)*(1.-smoothstep(.83,1.,x))*spark*(1.-end*.97);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);}`,
 fragmentShader:`varying vec3 col;varying float light;void main(){gl_FragColor=vec4(col*1.6,light);${screenColor}}`}))
 streaks.frustumCulled=false;root.add(streaks)
 const tube=mesh(root,new T.CylinderGeometry(72,115,1200,96,2,true),new T.ShaderMaterial({...glow,uniforms,vertexShader:vertex,
 fragmentShader:`uniform float power; uniform float flight;uniform float seconds;varying vec2 st;
 void main(){float z=st.y;float angle=6.283185*st.x+.088*sin(z*10.+seconds)+.24*z;
 float b=angle*29.+1.1*sin(angle*13.)+.21*sin(z*19.-flight*17.);
 float n=pow(abs(sin(b)),17.)*.23+pow(abs(cos(angle*8.+.68*cos(angle*7.)+z*2.8)),8.)*.46;
 n+=.17*pow(abs(sin(b*1.86+z*2.)),6.);
 float rings=pow(max(0.,cos(30.*z+flight*27.+.61*sin(angle*9.))),17.);
 float a=smoothstep(.03,.35,z)*(1.-smoothstep(.86,1.,z));
 vec3 col=mix(vec3(.1,.29,.62),vec3(.31,.8,1.),n);
 gl_FragColor=vec4(col,a*power*power*(.18+.52*n+.15*rings));${screenColor}}`}),0,0,-514)
 tube.rotation.x=-PI/2
 const flare=halo(root,0,0,-453,289,289,0xc5f5ff,0)
 const ray=halo(root,0,0,-445,971,17,0x80d6ff,0)
 return {update(f,w,inside,quality){
   root.visible=w>.0001
   if(!root.visible)return
   root.position.set(0,inside?2:0,inside?17:0)
   const integral=f*f*f*(10+f*(-15+6*f))
   uniforms.flight.value=integral*6.9
   uniforms.seconds.value=f*6.9
   uniforms.power.value=w
   tube.visible=quality!=='Performance'
   path.setDrawRange(0,tube.visible?4120:2110)
   flare.material.opacity=.74*w*w;ray.material.opacity=.53*w**4
 }}
}
function plasma(hull){
 const g=group(hull)
 const u={t:{value:0},power:{value:.01}}
 const mat=new T.ShaderMaterial({...glow,uniforms:u,vertexShader:vertex,fragmentShader:`
   varying vec2 st;uniform float power;uniform float t;
   void main(){
    float a=st.x*6.283185;
    float v=st.y;
    float b=.77+.13*sin(a*12.+v*7.-t*19.)+.09*sin(a*23.-v*14.+t*15.);
    float focus=pow(1.-v,1.75)*(.6+.39*pow(sin(v*19.-1.5),2.));
    vec3 color=mix(vec3(.2,.57,1.),vec3(.94,1.,1.),pow(1.-v,7.));
    gl_FragColor=vec4(color*1.35,focus*b*power);${screenColor}}`})
 const jets=[]
 // Each plume leaves the nozzle at the end of its engine pod.
 for(const [x,y,z] of hardpoints.jets){
   const r=.6,q=group(g,x,y,z);q.scale.y=.68
   for(let i=0;i<2;i++){
     const o=mesh(q,new T.CylinderGeometry((i?.07:.24)*r,(i?.46:.73)*r,1,26,1,true),mat,0,0,.5)
     o.rotation.x=PI/2
   }
   const flare=halo(g,x,y,z+.11,3.16*r,3.16*r,0x68dfff)
   const streak=halo(g,x,y,z+.16,6*r,.32*r,0xabedff)
   jets.push({x,q,flare,streak,r})
 }
 return (s,p,w)=>{
   const thrust=clamp(s.speedNow/100+(p.airborne?.24:0)+w*1.14+(p.trip&&p.trip.type!=='jump'?.24:0),0,1.48)
   u.power.value=(.26+.82*thrust)*s.hp.drive/100;u.t.value=s.t
   for(const j of jets)j.q.visible=j.flare.visible=j.streak.visible=!s.frame.shed[j.x<0?'portPod':'starboardPod']
   for(let j of jets){
      j.q.scale.z=j.r*(.56+thrust*5.22+w*11.31)
      j.flare.material.opacity=u.power.value*.75+.04*Math.cos(s.t*12)
      j.streak.material.opacity=u.power.value*.63
   }
 }
}
function atmosphere(hull){
 const group1=group(hull)
 const u={heat:{value:0},time:{value:0}}
 const mat=new T.ShaderMaterial({...glow,uniforms:u,vertexShader:vertex,
 fragmentShader:`varying vec2 st;uniform float heat;uniform float time;
 void main(){float x=st.x;float z=st.y;
 float n=sin(x*142.+z*11.+time*4.)*.17+sin(x*43.+z*8.-time*9.)*.14+.68;
 float e=pow(clamp(n-z+.28,0.,1.),2.)*sin(x*3.14159);
 gl_FragColor=vec4(mix(vec3(.99,.22,.04),vec3(.99,.79,.51),e*e),heat*e*.57);${screenColor}}`})
 const pos=[],uv=[],ix=[]
 for(let j=0;j<=9;j++)for(let i=0;i<=80;i++){
   const angle=(i/80-.5)*PI*1.02,u=j/9,r=4.19+u*3.38
   pos.push(Math.sin(angle)*r,.36+u*2.16,-2.87-Math.cos(angle)*11.42+u*11.14)
   uv.push(i/80,u)
   let a=j*81+i;if(i&&j)ix.push(a-82,a-81,a,a-82,a,a-1)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);mesh(group1,geo,mat)
 // Heat shield: a hexagonal field ahead of the bow that glows hotter as it takes the load.
 const shell={out:{value:0},heat:u.heat,time:u.time}
 const front=mesh(hull,new T.SphereGeometry(1,48,24,0,tau,0,PI*.42),new T.ShaderMaterial({...glow,uniforms:shell,
   vertexShader:`varying vec2 st;varying vec3 n,e,at;void main(){st=uv;at=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec2 st;varying vec3 n,e,at;uniform float out0,heat,time;
   float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.866)),p.x);}
   void main(){vec2 g=at.xz*17.,s=vec2(1.,1.732),a=mod(g,s)-s*.5,b=mod(g-s*.5,s)-s*.5;float d=min(hex(a),hex(b)),line=smoothstep(.4,.48,d);
    float rim=pow(1.-abs(dot(normalize(n),normalize(e))),2.),edge=smoothstep(.98,.6,length(at.xz));
    vec3 cool=vec3(.2,.6,1.),hot=mix(vec3(1.,.34,.08),vec3(1.,.86,.6),smoothstep(.5,1.4,heat));
    vec3 c=mix(cool,hot,smoothstep(.08,.6,heat));float flow=.75+.25*sin(at.y*30.-time*26.+at.x*9.);
    gl_FragColor=vec4(c*(1.+heat),out0*edge*(line*.34+rim*.4+.05+heat*.34*flow));${screenColor}}`.replaceAll('out0','spread')}),0,.2,-4)
 front.material.uniforms.spread=shell.out;front.rotation.x=-PI/2;front.scale.set(10.5,11.5,5.2);front.userData.keep=true
 return (s,p)=>{
   shell.out.value=p.airborne?p.air.shield*(p.air.guard>0||p.trip?1:.1):0;front.visible=shell.out.value>.01
   const v=p.airborne?Math.min(1.25,p.air.heat*1.45):0
   group1.visible=v>.006
   u.heat.value=v;u.time.value=s.t
 }
}
export function filmicFX(scene,ship,space){
 const exhaust=plasma(ship.hull),heat=atmosphere(ship.hull)
 const arc=space.world.position.clone(),axis=V(),dir=V(),q=new T.Quaternion(),base=V(),up=V(0,1,0)
 const shift=new T.PointLight(0x62c9ff,0,41)
 shift.position.set(0,6,7);ship.hull.add(shift)
 const light=new T.PointLight(0xff813b,0,28);light.position.set(0,4,-11);ship.hull.add(light)
 const sunColor=space.world.children[0].material.uniforms.sun.value.clone()
 const orbitPlanet=space.world.children[0],backdropColor=space.sky.children[0].material.color.clone()
 let pack=''
 return {update(s,p,dt,wave,density,nav){
   exhaust(s,p,wave);heat(s,p)
   const a=p.air,h=a.h
   const high=p.airborne?smooth5((orbitHeight-h)/330):p.landed?1:0
   const orient=space.sky.quaternion.clone().invert()
   const real=space.world.position
   base.copy(arc)
   if(p.sector==='Lyra'){base.x*=-1;base.z*=-1}
   const start=base.clone().normalize().applyQuaternion(space.sky.quaternion)
   // Let the spherical limb slip beneath the bow during the descent. The
   // curved high atmosphere and the valley share a common sun direction.
   const down=smooth5((orbitHeight-h)/400)
   dir.set(.025,-.26-down*.73,-1+down*.73).normalize()
   q.setFromUnitVectors(start,dir)
   // Range in space and height in the air drive one distance, so the limb never jumps.
   const far=690+560*smooth5(nav?.range??1)
   const rotation=new T.Quaternion().slerp(q,high)
   real.copy(start).applyQuaternion(rotation).applyQuaternion(orient).multiplyScalar(far-(far-525)*high)
   const illum=V(.43,.85,.55).applyQuaternion(orient)
   // Daylight turns with the star, so the lit side stays lit however the ship is pointed.
   orbitPlanet.material.uniforms.sun.value.copy(sunColor).applyQuaternion(space.sky.quaternion).addScaledVector(start,-.85).normalize().lerp(illum,high).normalize()
   space.world.visible=density<.999
   space.moon.children[0].material.uniforms.fade.value=(1-smooth5(high/.53))*(1-density)
   space.moon.visible=high<.53
   space.moon.position.x=p.sector==='Lyra'?588:-313
   space.source.visible=density<.69
   space.world.children[1].material.uniforms.sun.value.copy(orbitPlanet.material.uniforms.sun.value)
   for(let k=0;k<2;k++){
     const o=space.world.children[k]
     // In open space the globe hides the stars behind it. While it fades it must not.
     o.material.depthWrite=k===0&&density<.001;o.renderOrder=-12+k
     o.material.uniforms.fade.value=1-density
   }
   shift.intensity=p.graphics==='Performance'?0:56*wave+7*s.speedNow/100
   light.intensity=p.airborne?70*Math.min(1.3,p.air.heat):0
   const hide=1-smooth5((wave-.54)/.41)
   for(const obj of space.world.children)obj.material.uniforms.fade.value*=hide
   space.sky.visible=space.sky.visible&&hide>.003
   space.sky.children[0].material.color.copy(backdropColor).multiplyScalar(hide)
   space.sky.children[0].children[0].material.opacity=hide*(1-density)*.55
   for(let j=1;j<=3;j++)space.sky.children[j].material.opacity=(1-density)*hide*[0,.46,.65,.9][j]
 }}
}
