// Fire, smoke, dust, spray and sparks. Every puff is thrown once and never touched again: where it
// is, how large and how hot follow from its age, so the graphics card works out thousands of them
// from the numbers they were thrown with. A burning puff cools into the soot it leaves behind,
// which is what makes a fireball turn into a column of smoke.
//
// All of it is in the frame of the land. Colours are premultiplied, so one draw call can hold
// flame that only adds light and soot that only takes it away, sorted from far to near.
import {T} from './art.js'
import {heavens,heaven,level,falls,sunward} from './air.js'
const {exp,min,max,floor,log2,abs}=Math
// `haze`, `drift` and `mist` are smoke, dust and spray that have already spread: soft, thin, and made to overlap.
export const kinds={smoke:0,haze:.2,flame:.4,dust:1,drift:1.2,water:2,mist:2.2,spark:3,ember:3.3,glass:4}
const row=16                                 // numbers per puff

// ---- Sixteen puffs drawn once: where each is solid, how thick, and which way its heads face.
const heads=`varying vec2 st;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float round0(vec3 p){vec3 i=floor(p),f=fract(p);float m=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(float(x),float(y),float(z)),q=i+o,d=o+vec3(h(q),h(q+17.),h(q+41.))-f;m=min(m,dot(d,d));}return 1.-min(1.,sqrt(m));}
float mass(vec2 p,float s){float r=dot(p,p);if(r>=1.)return -.4;float z=sqrt(1.-r);vec3 q=vec3(p,z*.8)*1.75+s*vec3(7.1,3.3,5.7);
  float b=round0(q)*.52+round0(q*2.1+4.)*.29+round0(q*4.5+8.)*.19;return z*(.5+1.25*b)-.46-.3*r*r;}
void main(){vec2 g=st*4.,c=floor(g),p=(fract(g)*2.-1.)*1.05;float s=c.x+c.y*4.+1.,e=.014,m=mass(p,s);vec2 n=vec2(0.);
  if(m>0.){vec2 d=vec2(mass(p+vec2(e,0.),s),mass(p+vec2(0.,e),s))-m;n=normalize(vec3(-d/e*.4,1.)).xy;}
  gl_FragColor=vec4(smoothstep(0.,.26,m),clamp(m*1.1,0.,1.),n*.5+.5);}`
function sheet(renderer){
 const out=new T.WebGLRenderTarget(1024,1024,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
 const stage=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:heads}))
 quad.frustumCulled=false;stage.add(quad);const was=renderer.getRenderTarget();renderer.setRenderTarget(out);renderer.render(stage,new T.OrthographicCamera(-1,1,1,-1,0,1));renderer.setRenderTarget(was);quad.geometry.dispose();quad.material.dispose();return out.texture
}
const vertexShader=`attribute vec4 from,vel,body,look;uniform float clock,tall;uniform vec3 wind,deep0;uniform vec4 murk;
varying vec2 at;varying vec4 vLook;varying float age,old,deep,size,fade,far;varying vec3 air,sun;
${falls}${heaven}
void main(){
  float t=clock-from.w,k=max(body.z,.02),e=exp(-k*t),kind=look.z,blown=kind<2.5||abs(kind-3.3)<.1?1.:0.;age=clamp(t/vel.w,0.,1.);old=max(0.,t);
  // Pushed by the wind and lifted by its own heat, or pulled down by its weight, against drag.
  vec3 drift=vec3(wind.x*blown,body.w/k,wind.z*blown),p=from.xyz+drift*t+(vel.xyz-drift)*(1.-e)/k;
  size=mix(body.x,body.y,1.-exp(-age*2.7));vLook=look;vec4 w=modelMatrix*vec4(p,1.);mat3 home=transpose(mat3(modelMatrix));vec3 ray=home*(w.xyz-cameraPosition);float l=length(ray);
  w.xyz=falls(w.xyz);vec4 v=viewMatrix*w;mat3 turned=mat3(viewMatrix)*mat3(modelMatrix);sun=turned*vec3(${sunward.toArray().map(v=>v.toFixed(5)).join()});
  if(kind>2.5){vec3 q=turned*(drift+(vel.xyz-drift)*e);vec2 d=normalize(q.xy+1e-4);float long0=size+length(q.xy)*.045;at=position.xy;v.xy+=d*position.y*long0+vec2(-d.y,d.x)*position.x*max(size*.3,-v.z*.0011);}
  else{float tile=floor(fract(look.w*13.7)*16.);
    // Flames and spray are drawn out along the way they move; smoke and dust turn over as they grow.
    if(abs(kind-2.)<.1||abs(kind-.4)<.1){vec3 q=turned*(drift+(vel.xyz-drift)*e);vec2 d=normalize(q.xy+vec2(0.,.02)),c=vec2(d.y,-d.x);float s=1.+min(1.5,length(q.xy)*(kind<1.?.22:.13));v.xy+=(c*position.x+d*position.y*s)*size;sun.xy=vec2(dot(sun.xy,c),dot(sun.xy,d));}
    else{float r=look.w*6.2832+(fract(look.w*7.)-.5)*2.2*(1.-exp(-age*2.)),c=cos(r),s=sin(r);mat2 m=mat2(c,s,-s,c);v.xy+=m*position.xy*size;sun.xy=sun.xy*m;}
    v.z+=size*.2;at=(vec2(mod(tile,4.),floor(tile/4.))+position.xy*.98+.5)/4.;}
  deep=-v.z;gl_Position=projectionMatrix*v;
  fade=smoothstep(0.,.05,age+step(.5,look.x))*(1.-smoothstep(.55,1.,age))*(kind>2.5?1.:smoothstep(.35,1.3,deep/size));
  // The air between here and the eye, thinner with height.
  float up=ray.y/max(l,.01),g=up*l*murk.y,y=max(0.,(home*(cameraPosition-modelMatrix[3].xyz)).y);far=1.-exp(-murk.x*l*exp(-y*murk.y)*(abs(g)<.001?1.:(1.-exp(-g))/g)-pow(l*murk.z,2.));
  vec3 way=ray/max(l,.01);air=mix(pow(max(heaven(normalize(vec3(way.x,max(way.y,.02),way.z))),0.),vec3(2.2)),deep0,murk.w);
}`
const fragmentShader=`varying vec2 at;varying vec4 vLook;varying float age,old,deep,size,fade,far;varying vec3 air,sun;uniform sampler2D puffs,depth;uniform vec4 lens;uniform float split;uniform vec3 sunlight,skylight;
float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
vec3 burning(float t){return mix(mix(vec3(.55,.07,.008),vec3(2.7,.7,.085),smoothstep(.1,.42,t)),vec3(7.2,3.7,1.),smoothstep(.45,1.1,t))*smoothstep(.05,.3,t);}
void main(){
  float kind=vLook.z;
  // Broken glass turns over as it falls, and flashes when a side catches the sun.
  if(kind>3.6){float a=smoothstep(1.,.3,length(at)*2.)*fade,g=pow(.5+.5*sin(vLook.w*90.+old*(9.+26.*vLook.w)),12.);gl_FragColor=vec4((skylight*.55+sunlight*(.1+3.4*g))*a*(1.-far),a*.4);}
  else if(kind>2.5){float d=length(at)*2.,a=smoothstep(1.,.1,d)*fade;gl_FragColor=vec4(burning(vLook.x*(1.-age*.8))*a*2.2*(1.-far),0.);}
  else{
    vec4 k=texture2D(puffs,at);
    // It wears through where it is thin first.
    float soft=1.-step(.05,abs(fract(kind)-.2)),thin0=mix(kind<.5?mix(.34,.85,age):.62,1.05,soft),worn=age*age*.72-.05-.12*(kind<.5?0.:1.),a=smoothstep(worn,worn+thin0,k.g)*k.r*fade*(kind<.5?1.:.72)*(1.-.42*soft);
    // Spray comes apart into drops.
    if(abs(kind-2.)<.1){vec2 g=fract(at*4.)+floor(vLook.w*61.)*3.;float torn=nn(g*vec2(8.,3.6))*.5+nn(g*vec2(19.,8.))*.32+nn(g*vec2(41.,19.))*.18;a*=smoothstep(age*.72-.12,age*.62+.2,torn)*mix(.3,1.,vLook.y)*mix(1.,.8,age);}
    if(a<.004)discard;
    // Soft where it meets something solid.
    if(lens.w>.5){float z=texture2D(depth,gl_FragCoord.xy*lens.xy).x;if(z<split)z/=split;if(z<1.){float solid=lens.z*9400./(9400.-(9400.-lens.z)*z);a*=clamp((solid-deep)/(size*.34),0.,1.);}}
    // Young smoke is all heads; as it spreads they run together into one soft shape.
    vec2 q=k.ba*2.-1.,b=fract(at*4.)*2.-1.;float calm=mix(clamp(.1+age*.95,0.,.72),.86,soft);vec3 n=normalize(mix(vec3(q,sqrt(max(.05,1.-dot(q,q)))),vec3(b,sqrt(max(.05,1.-dot(b,b)))),calm));
    float lit=clamp(dot(n,sun)*.58+.42,0.,1.);lit=lit*lit*mix(1.,.62,mix(k.g,.5,calm))+max(0.,-sun.z)*(1.-k.g)*.3;
    vec3 base=kind<.5?mix(vec3(.018,.0165,.016),vec3(.42,.41,.4),vLook.y):kind<1.5?mix(vec3(.12,.098,.074),vec3(.255,.24,.218),vLook.y):vec3(.36,.42,.46);
    vec3 c=base*(sunlight*lit+skylight*(.62+.38*n.y));
    // Fire cools by the second, last where it is thickest.
    float cool=exp(-old*1.25),hot=vLook.x>0.?clamp(vLook.x*cool+(k.g-.5)*step(.2,vLook.x)*pow(cool,.75)*.9,0.,1.4):0.;
    // Sheer flame lets light through; soot does not.
    float cover=a*(1.-.72*smoothstep(.25,.8,hot));
    gl_FragColor=vec4(mix(c*cover+burning(hot)*a*step(.001,vLook.x),air*cover,far),cover);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function smoke(parent,room=4096){
 const own=new Float32Array(room*row),sorted=new Float32Array(room*row),buffer=new T.InstancedInterleavedBuffer(sorted,row,1),g=new T.InstancedBufferGeometry();buffer.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3])
 for(const [k,o] of [['from',0],['vel',4],['body',8],['look',12]])g.setAttribute(k,new T.InterleavedBufferAttribute(buffer,4,o));g.instanceCount=0
 const u={...heavens,upright:level.upright,pivot:level.pivot,clock:{value:0},tall:{value:720},wind:{value:new T.Vector3(1.15,0,.55)},murk:{value:new T.Vector4(.0006,1/150,0,0)},deep0:{value:new T.Color()},puffs:{value:null},depth:{value:null},lens:{value:new T.Vector4(1,1,.5,0)},split:{value:1},sunlight:{value:new T.Vector3(2.1,2,1.8)},skylight:{value:new T.Vector3(.34,.42,.52)}}
 const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}))
 o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=6;o.userData.keep=true;parent.add(o)
 let n=0,over=0,now=0;const eye=new T.Matrix4(),steps=256,tally=new Uint32Array(steps+1),keyOf=new Uint16Array(room),seen=new Uint16Array(room)
 return {mesh:o,uniforms:u,get count(){return n},clear(){n=0;g.instanceCount=0},
   // One puff. `size` is how wide it starts and ends, `lift` how hard it rises (below zero: falls),
   // `heat` from 0 to about 1.2, `tone` from dark to pale, `wait` the seconds until it appears.
   puff(from,vel,{kind=0,life=2,size=[1,3],drag=1,lift=0,heat=0,tone=.2,wait=0}={}){
     const i=n<room?n++:(over=(over+7)%room),k=i*row
     own[k]=from[0];own[k+1]=from[1];own[k+2]=from[2];own[k+3]=now+wait;own[k+4]=vel[0];own[k+5]=vel[1];own[k+6]=vel[2];own[k+7]=life
     own[k+8]=size[0];own[k+9]=size[1];own[k+10]=drag;own[k+11]=lift;own[k+12]=heat;own[k+13]=tone;own[k+14]=kind;own[k+15]=Math.random()
   },
   prepare(renderer){u.puffs.value??=sheet(renderer)},
   // Lets go of what has faded and hands the rest over in order, the farthest first.
   // `sunk` is the colour of the water when the eye is under it: then light and air are the sea's.
   update(clock,camera,land,renderer,{depth=null,near=.5,indoors=false,star,sky=1,flash=0,sunk=null}={}){
     now=u.clock.value=clock;this.prepare(renderer);const pixels=renderer.domElement;u.depth.value=depth;u.split.value=indoors?.5:1;u.lens.value.set(1/pixels.width,1/pixels.height,near,depth?1:0);if(star)u.sunlight.value.set(2.15*star.r,2.02*star.g,1.84*star.b).multiplyScalar(sunk?.2:1);u.skylight.value.set(.34,.42,.52).multiplyScalar(sky).addScalar(flash*.8);u.murk.value.w=sunk?1:0;if(sunk)u.deep0.value.copy(sunk)
     const m=eye.multiplyMatrices(camera.matrixWorldInverse,land.matrixWorld).elements,{x:wx,z:wz}=u.wind.value;tally.fill(0);let many=0
     for(let i=0;i<n;i++){
       let k=i*row;const t=clock-own[k+3]
       if(t>=own[k+7]){n--;if(i<n)own.copyWithin(k,n*row,n*row+row);i--;continue}
       if(t<0)continue
       const drag=max(own[k+10],.02),e=(1-exp(-drag*t))/drag,sort=own[k+14],still=sort<2.5||abs(sort-3.3)<.1?1:0,vx=wx*still,vy=own[k+11]/drag,vz=wz*still
       const x=own[k]+vx*t+(own[k+4]-vx)*e,y=own[k+1]+vy*t+(own[k+5]-vy)*e,z=own[k+2]+vz*t+(own[k+6]-vz)*e,d=-(m[2]*x+m[6]*y+m[10]*z+m[14]);if(d<-own[k+9])continue
       const b=steps-1-min(steps-1,max(0,floor((log2(max(1,d)+6)-2.5)*26)));keyOf[many]=b;seen[many++]=i;tally[b+1]++
     }
     for(let b=0;b<steps;b++)tally[b+1]+=tally[b]
     for(let j=0;j<many;j++){const to=tally[keyOf[j]]++*row,k=seen[j]*row;for(let q=0;q<row;q++)sorted[to+q]=own[k+q]}
     g.instanceCount=many;o.visible=many>0;buffer.clearUpdateRanges();buffer.addUpdateRange(0,many*row);buffer.needsUpdate=many>0;return many
   }}
}
