// Street lamps. Every kerb in town has one each few steps, at the very places where the paving is
// drawn lit (masonry.js). By day only the posts are there, and only near the eye; after dark each
// is a point of light with a halo that widens in wet air. Where the street has been wrecked they
// are gone, and in a city without power they stay dark: both are asked of what the town already knows.
import {T} from './art.js'
import {long,cross,toWorld,level as rise,dry,field} from './capital.js'
import {shared,lampGap,townOf} from './masonry.js'
import {falls,level} from './air.js'
const {abs,hypot,atan2}=Math

export function places(){
 const out=[],clear=(t,lanes)=>lanes.every(([c,w])=>abs(t-c)>w/2+.8)
 const row=(lanes,over,at)=>{for(const [c,w] of lanes)for(let k=-52;k<52;k++){const t=(k+.5)*lampGap;if(!clear(t,over))continue
   for(const s of [-1,1]){const [u,v]=at(c+s*(w/2+.16),t);if(dry(u,v)>-1.4||hypot(u-field.u,v-field.v)<field.r+2)continue
     const [x,z]=toWorld(u,v),[ex,ez]=toWorld(...at(c,t));out.push([x,rise(u),z,atan2(ex-x,ez-z)])}}}
 row(long,cross,(c,t)=>[c,t]);row(cross,long,(c,t)=>[t,c]);return out
}
const tall=.95,lost='vec4 marks=texture2D(soot,cityAt(lamp.xz));bool gone=max(marks.r,marks.b)>.5;'
export function lamps(parent){
 const list=places(),n=list.length,where=new T.InstancedBufferAttribute(new Float32Array(list.flat()),4)
 const uniforms={...shared,upright:level.upright,pivot:level.pivot,tall:{value:400}}
 // A post of three sides, an arm over the street, and the lantern under its end.
 const pos=[],nor=[],quad=(a,b,c,d,m)=>{for(const p of [a,b,c,a,c,d]){pos.push(...p);nor.push(...m)}},r=.022
 for(let i=0;i<3;i++){const p=k=>[Math.sin(k*2.094)*r,Math.cos(k*2.094)*r],[ax,az]=p(i),[bx,bz]=p(i+1);quad([ax,0,az],[bx,0,bz],[bx*.6,tall,bz*.6],[ax*.6,tall,az*.6],[(ax+bx)*30,0,(az+bz)*30])}
 quad([-.012,tall,0],[.012,tall,0],[.012,tall+.05,.3],[-.012,tall+.05,.3],[0,1,0]);quad([-.035,tall+.02,.2],[.035,tall+.02,.2],[.035,tall+.04,.36],[-.035,tall+.04,.36],[0,1,0])
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('lamp',where);g.instanceCount=n
 const posts=new T.Mesh(g,new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
   vertexShader:`attribute vec4 lamp;uniform sampler2D soot;varying vec3 up0;varying float lit0;${townOf}${falls}
    void main(){vec4 w=modelMatrix*vec4(lamp.xyz,1.);float far=length(w.xyz-cameraPosition);${lost}
      if(gone||far>95.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float c=cos(lamp.w),s=sin(lamp.w);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 p=position;p.y*=1.-smoothstep(78.,95.,far);up0=m*normal;lit0=step(.19,position.z);
      w=modelMatrix*vec4(lamp.xyz+m*p,1.);w.xyz=falls(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 up0;varying float lit0;uniform vec3 sunward,starlight,hazeTint;uniform float dusk,power;
    void main(){gl_FragColor=vec4(vec3(.05,.054,.058)*(starlight*(.3+1.9*max(0.,dot(normalize(up0),sunward)))+pow(hazeTint,vec3(2.2))*.8)+vec3(3.,2.1,1.1)*lit0*dusk*min(1.,power),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}))
 posts.renderOrder=-2.18
 const p=new T.BufferGeometry();p.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(([x,y,z,a])=>[x+Math.sin(a)*.28,y+tall+.01,z+Math.cos(a)*.28]),3));p.setAttribute('lamp',new T.Float32BufferAttribute(list.flat(),4))
 const lights=new T.Points(p,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec4 lamp;uniform sampler2D soot;uniform float tall,dusk,power,thin;uniform vec4 soak;varying float a;${townOf}${falls}
    void main(){vec4 w=modelMatrix*vec4(position,1.);w.xyz=falls(w.xyz);vec4 v=viewMatrix*w;${lost}
      // Never smaller than the eye can hold on to: far away it dims instead.
      float size=(.62+.5*soak.y)*tall/max(.1,-v.z),seen=max(size,2.6);a=dusk*min(1.,power)*max(.2,min(1.,size/seen))*smoothstep(1.2,3.,-v.z)*exp(-thin*thin*v.z*v.z);
      if(gone||a<.004||v.z>0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
      gl_Position=projectionMatrix*v;gl_Position.z-=.02*gl_Position.w/max(1.,-v.z);gl_PointSize=min(seen,90.);}`,
   fragmentShader:`varying float a;uniform vec4 soak;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
      gl_FragColor=vec4(vec3(1.,.72,.4)*((exp(-r*26.)*5.+exp(-r*4.)*(.16+.2*soak.y))*(1.-r))*a,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}))
 lights.renderOrder=-2.12;lights.onBeforeRender=(renderer,scene,camera)=>{const to=renderer.getRenderTarget();uniforms.tall.value=(to?to.height:renderer.domElement.height)*camera.projectionMatrix.elements[5]*.5}
 for(const o of [posts,lights]){o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.userData.keep=true;parent.add(o)}
 return {meshes:[posts,lights],count:n,
   // `near` when the eye is low enough to see a lamp post at all.
   update(height,dusk,still){posts.visible=!still&&height<110;lights.visible=dusk>.01&&uniforms.power.value>0}}
}
