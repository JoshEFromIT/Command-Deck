// The planet's surface: sky, ground, sea and the places people have built on it.
// Heights come from world.js, so the mesh and the flight model can never disagree.
import {paint,panel,T,PI,tau,V,group,rng,lit,finish,mesh,oval,box,cyl,ring,pipe,halo,gold,ice,white,ivory,ink,rim,silver,trim,bake,screenColor} from './art.js'
import {terrain,elevation,sites,reach} from './world.js'
import {sea,crushDepth} from './aero.js'

const noise=`
float hash2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float value2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
float fbm2(vec2 p){return value2(p)*.5+value2(p*2.03+7.1)*.27+value2(p*4.11+3.7)*.15+value2(p*8.3+1.9)*.08;}
// Sharp creases between rounded masses, the look of rock that water has cut.
float crag(vec2 p){float a=1.-abs(value2(p)*2.-1.),b=1.-abs(value2(p*2.13+4.3)*2.-1.),c=1.-abs(value2(p*4.37+8.1)*2.-1.);return a*a*.55+b*b*a*.3+c*c*.15;}
// Two drifting cell patterns multiplied together read as light focused by waves.
float caustic(vec2 p,float t){float a=abs(value2(p+vec2(t*.31,t*.17))-.5),b=abs(value2(p*1.31-vec2(t*.23,t*.29)+5.)-.5);return pow(1.-min(1.,(a+b)*1.9),5.);}`

// Rock, scree, sand and snow are chosen per pixel from slope and height, with fine relief
// in the normal, so the ground holds up from orbit down to walking height.
function groundMaterial(shared){
 const m=new T.MeshStandardMaterial({roughness:.94,metalness:0})
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared)
   s.vertexShader='varying vec3 vLand;varying vec3 vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;vUp=normal;')
   s.fragmentShader=`varying vec3 vLand;varying vec3 vUp;uniform float cold,time,frost,molten;uniform vec3 soilA,soilB,rockA,rockB;\n${noise}\n`+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 g=vLand.xz;float range=length(vViewPosition),near=1.-smoothstep(60.,420.,range),middle=1.-smoothstep(300.,1500.,range);
       float large=fbm2(g*.013),mid=mix(.5,fbm2(g*.11),middle),small=mix(.5,fbm2(g*1.3),near),cut=crag(g*.034+large*1.4);
       float flat0=smoothstep(.72,.93,vUp.y+(mid-.5)*.22),y=vLand.y;
       float strata=value2(vec2(y*.23+large*5.,large*6.));
       vec3 rock=mix(rockA,rockB,strata*.5+cut*.6);
       vec3 soil=mix(soilA,soilB,smoothstep(.4,.6,large+(mid-.5)*.5));
       soil=mix(soil,mix(vec3(.4,.35,.27),soilA*1.9,.5),1.-smoothstep(1.,9.,y+mid*6.));
       vec3 rime=vec3(.6,.67,.75);
       vec3 c=mix(rock,soil,flat0);
       float line=frost+(large-.5)*90.;
       c=mix(c,rime,smoothstep(line,line+18.,y+(mid-.5)*34.+cut*16.)*smoothstep(.5,.76,vUp.y+(small-.5)*.2+(cut-.4)*.35));
       c*=(.5+.9*mix(mid,small,.5*near))*(.68+.62*cut);
       // Below the surface: silt, and sunlight focused by the waves overhead.
       float deep=clamp((${sea.toFixed(2)}-y)/90.,0.,1.),wet=smoothstep(${(sea+1.4).toFixed(2)},${(sea-.6).toFixed(2)},y);
       c=mix(c,mix(vec3(.4,.41,.36),vec3(.16,.2,.22),deep)*(.7+.6*small),wet*.86);
       c+=wet*vec3(.32,.5,.5)*(1.-molten)*caustic(g*.32,time)*exp(-deep*3.2)*near;
       diffuseColor.rgb=c;
       // Young lava in the low ground, brightest in its cracks.
       float vein=pow(1.-abs(fbm2(g*.021+large)*2.-1.),20.)+.5*pow(1.-abs(value2(g*.19+mid*2.)*2.-1.),9.)*smoothstep(.52,.72,large);lava=molten*vein*smoothstep(52.,2.,y)*(.75+.25*sin(time*.7+large*30.));`)
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.12,.02),vec3(1.,.55,.16),clamp(lava,0.,1.))*lava*2.4;')
     .replace('void main() {','float lava=0.;\nvoid main() {')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       {float e=.35,h0=fbm2(g*.42),hx=fbm2((g+vec2(e,0.))*.42),hz=fbm2((g+vec2(0.,e))*.42);
        vec3 slope=vec3(h0-hx,0.,h0-hz)*2.6*(1.-smoothstep(140.,900.,range))*mix(1.6,.7,flat0);
        float w=3.6,c0=crag(g*.034+large*1.4),cx=crag((g+vec2(w,0.))*.034+large*1.4),cz=crag((g+vec2(0.,w))*.034+large*1.4);
        slope+=vec3(c0-cx,0.,c0-cz)*3.4*(1.-smoothstep(900.,2000.,range))*mix(1.,.45,flat0);
        normal=normalize(normal+(viewMatrix*vec4(slope,0.)).xyz);}`)
 }
 return m
}
function groundMesh(parent,shared){
 const {n,line,heights}=terrain(),pos=new Float32Array(n*n*3),index=new Uint32Array((n-1)*(n-1)*6)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){pos[k++]=line[i];pos[k++]=heights[j*n+i];pos[k++]=line[j]}
 for(let j=0,k=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;index.set([a,a+n,a+1,a+1,a+n,a+n+1],k);k+=6}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals()
 const m=mesh(parent,g,groundMaterial(shared));m.castShadow=false;m.receiveShadow=true;return m
}
// The sea carries the depth below it at each vertex, for colour, clarity and surf.
function seaMesh(parent,shared){
 const N=150,pos=[],depth=[],index=[],at=i=>{const u=i/N*2-1;return reach*1.0*(.25*u+.75*u*u*u)}
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=at(i),z=at(j);pos.push(x,0,z);depth.push(sea-elevation(x,z))}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;index.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('depth',new T.Float32BufferAttribute(depth,1));g.setIndex(index)
 const m=mesh(parent,g,new T.ShaderMaterial({uniforms:shared,transparent:true,side:T.DoubleSide,
   vertexShader:`attribute float depth;varying vec3 world;varying vec2 at;varying float under;
   void main(){at=position.xz;under=depth;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 world;varying vec2 at;varying float under;uniform float time,fade,hazeDensity,cold,molten;uniform vec3 haze,high,shoal,abyss;${noise}
   // Long swell everywhere, chop only where it is large enough on screen to resolve.
   float swell(vec2 p,float t,float f){return .34*value2(p*.031+vec2(t*.05,t*.03))+mix(.12,.32,f)*value2(p*.09+vec2(t*.12,t*.05))+f*(.2*value2(p*.31-vec2(t*.19,-t*.11))+.1*value2(p*.9+vec2(-t*.35,t*.4))+.045*value2(p*2.7+t*.6));}
   void main(){
    vec3 toEye=cameraPosition-world;float range=length(toEye);vec3 view=toEye/range;
    float fine=1.-smoothstep(40.,620.,range),e=.3+range*.006,h=swell(at,time,fine);
    vec3 n=normalize(vec3((h-swell(at+vec2(e,0.),time,fine))/e*(.7+.9*fine),1.,(h-swell(at+vec2(0.,e),time,fine))/e*(.7+.9*fine)));
    vec3 sun=normalize(vec3(.67,.42,.48));
    if(!gl_FrontFacing){
      // From below: a bright window overhead, dark mirror toward the horizon.
      float window=smoothstep(.52,.86,abs(view.y)+(h-.5)*.32);
      vec3 c=mix(vec3(.01,.075,.11),vec3(.42,.78,.86),window)+vec3(.7,.9,.9)*pow(window,6.)*.35;
      gl_FragColor=vec4(mix(c,haze,1.-exp(-pow(range*hazeDensity,2.))),fade);${screenColor}return;
    }
    float fresnel=.03+.97*pow(1.-max(0.,dot(n,view)),5.);
    vec3 r=reflect(-view,n);r.y=abs(r.y);
    vec3 sky=mix(mix(vec3(.68,.8,.9),haze,.4),high*1.35,pow(r.y,.55));
    float body=1.-exp(-max(0.,under)*.055);
    vec3 water=mix(shoal,abyss,body)*(.86+.3*h);
    vec3 c=mix(water,mix(sky,haze,.35*molten),fresnel);c+=molten*vec3(1.,.2,.04)*(.12+.5*pow(value2(at*.05+time*.05),4.))*(1.-fresnel);
    c+=vec3(1.,.93,.8)*(pow(max(0.,dot(r,sun)),420.)*3.+pow(max(0.,dot(r,sun)),46.)*.16);
    float surf=1.-smoothstep(.2,3.4,under+(value2(at*.35+time*.2)-.5)*2.6);
    float caps=smoothstep(.69,.82,h)*fine*smoothstep(12.,40.,under)*.5;
    float foam=clamp(surf*(.35+.65*value2(at*1.9-time*.4))+caps,0.,1.);
    c=mix(c,vec3(.86,.92,.95),foam);
    float clear=clamp(.38+body*.9+fresnel+foam,0.,1.)*smoothstep(-.25,.15,under);
    gl_FragColor=vec4(mix(c,haze,1.-exp(-pow(range*hazeDensity,2.))),fade*clear);${screenColor}
   }`}),0,sea,0)
 m.renderOrder=-1;return m
}
// Offshore platform: a landing-lit deck on four legs, with stores and a crane.
function platform(parent){
 const {x,z}=sites.brine,g=group(parent,x,0,z)
 for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){cyl(g,rim,a*9,-32,b*7,1.1,1.5,68,20);cyl(g,ink,a*9,-3.6,b*7,1.9,1.9,1.6,20);pipe(g,silver,[a*9,-18,b*7],[-a*9,-2,b*7],.24)}
 box(g,ink,0,2.1,0,24,1.5,19);box(g,rim,0,2.95,0,24.6,.25,19.6)
 for(let i=0;i<13;i++)for(const s of [-1,1]){pipe(g,silver,[i*2-12,3,s*9.6],[i*2-12,4.2,s*9.6],.05);if(i%3===0)box(g,ice,i*2-12,4.25,s*9.6,.14,.1,.14)}
 for(const s of [-1,1])for(const y of [3.6,4.2])pipe(g,silver,[-12,y,s*9.6],[12,y,s*9.6],.035)
 box(g,ivory,-5.6,5.4,-3,8.6,4.8,6.4);box(g,ink,-5.6,6.2,.24,7.4,1.1,.06);box(g,rim,-5.6,8.1,-3,9.2,.5,7);box(g,ivory,-7,9.6,-3.8,3.4,2.6,3.2);box(g,ink,-7,9.9,-2.17,3,.9,.06)
 for(let i=0;i<4;i++)box(g,[trim,rim,ivory,trim][i],4.4+i%2*4,4.2+(i>1?2.5:0),-5.4,3.7,2.4,2.4)
 cyl(g,silver,8.4,8.6,5.6,.5,.7,11.4,16);pipe(g,silver,[8.4,14,5.6],[-3.6,16.4,8.4],.34);pipe(g,rim,[8.4,16.6,5.6],[-3.6,16.4,8.4],.07);pipe(g,ink,[-3.4,16.3,8.4],[-3.4,8,8.4],.05)
 pipe(g,silver,[-7,11,-3.8],[-7,17,-3.8],.12);halo(g,-7,17.2,-3.8,2.6,2.6,0xff5a3c,.9)
 for(const s of [-1,1])halo(g,s*11.6,4.6,9.4,2.2,2.2,0xbfe6ff,.7)
 bake(g);return g
}
// Habitat on the sea bed: three pressure domes joined by corridors, with a homing tower.
function habitat(parent){
 const {x,z,h}=sites.thetis,g=group(parent,x,h,z),warm=lit(0xffdca8),windows=lit(0xbfeaff)
 for(const [a,b,r] of [[0,0,9],[-17,7,6.4],[12,14,5.6]]){
   const dome=mesh(g,new T.SphereGeometry(r,40,16,0,tau,0,PI*.5),ivory,a,.7,b);dome.scale.y=.74
   cyl(g,rim,a,.4,b,r*1.06,r*1.14,1.6,40)
   for(let k=0;k<18;k++){const f=k*tau/18,u=Math.sin(f),v=Math.cos(f);box(g,k%6?windows:warm,a+u*r*.965,1.9,b+v*r*.965,.9,.62,.2,0,f);if(k%2===0){const rib=mesh(g,new T.TorusGeometry(r*1.004,.1,6,20,PI*.5),rim,a,.7,b);rib.scale.y=.74;rib.rotation.y=f}}
   ring(g,ice,a,1.25,b,r*1.09,.07,PI/2)
   cyl(g,ink,a,.7+r*.74,b,.9,1.3,.5,20);halo(g,a,1.6+r*.74,b,3.4,3.4,0x9fe4ff,.5)
 }
 for(const [a,b,c,d] of [[-8,3,-12,5],[7.6,7,9.6,10.6]]){pipe(g,ivory,[a,1.5,b],[c,1.5,d],1.25);pipe(g,rim,[a,1.5,b],[(a+c)/2,1.5,(b+d)/2],1.32,1.32)}
 pipe(g,silver,[-4,0,-14],[-4,15,-14],.35,.2);for(let k=1;k<5;k++)ring(g,ice,-4,k*3.2,-14,.7,.06,PI/2)
 halo(g,-4,16,-14,7,7,0x8fe0ff,.95)
 for(let k=0;k<8;k++){const f=k*tau/8;halo(g,Math.sin(f)*21,1,Math.cos(f)*21,2.4,2.4,k%2?0x7fd6ff:0xffc58a,.75)}
 bake(g);return g
}
// Droplets thrown up by a water entry, dust under the hover jets, and drifting motes below.
function spray(parent){
 const rand=rng(911),N=420,seeds=new Float32Array(N*3),up=new Float32Array(N)
 for(let i=0;i<N;i++){const a=rand()*tau,r=.25+rand();seeds.set([Math.sin(a)*r,rand(),Math.cos(a)*r],i*3);up[i]=rand()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(seeds,3));g.setAttribute('up',new T.BufferAttribute(up,1))
 const u={age:{value:9},power:{value:1},tint:{value:new T.Color(0xeaf6fb)},settle:{value:0}}
 const drops=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
   vertexShader:`attribute float up;uniform float age,power;varying float a;
   void main(){float t=age*(.8+up*.5);vec3 p=vec3(position.x*(5.+15.*power*t),(6.+21.*up)*power*t-9.*t*t,position.z*(9.+15.*power*t));
    a=(1.-smoothstep(.9,2.2+up,t))*step(-1.,p.y);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(150.+420.*up*(.5+t))*(.4+power)/-v.z;}`,
   fragmentShader:`varying float a;uniform vec3 tint;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,a*.42*smoothstep(.5,.05,d));${screenColor}}`}))
 drops.frustumCulled=false;parent.add(drops)
 const M=700,motes=new Float32Array(M*3);for(let i=0;i<M*3;i++)motes[i]=rand()
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(motes,3))
 const w={from:{value:V()},time:{value:0}}
 const snow=new T.Points(mg,new T.ShaderMaterial({uniforms:w,transparent:true,depthWrite:false,
   vertexShader:`uniform vec3 from;uniform float time;varying float a;
   void main(){vec3 box=vec3(90.,60.,90.),q=mod(position*box-from+vec3(sin(time*.4+position.y*9.),time*.35*(position.x-.3),0.),box)-box*.5;
    vec4 v=viewMatrix*vec4(q+vec3(0.,4.,0.),1.);a=smoothstep(45.,12.,length(q));gl_Position=projectionMatrix*v;gl_PointSize=(18.+34.*position.z)/-v.z*4.;}`,
   fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.62,.86,.9,a*.5*smoothstep(.5,.1,d));${screenColor}}`}))
 snow.frustumCulled=false;parent.add(snow);snow.visible=false
 return {drops,snow,u,w,burst(power,dust=false){u.age.value=0;u.power.value=power;u.tint.value.set(dust?0xb7a58c:0xeaf6fb)}}
}

export function landscape(parent){
 const land=group(parent),seed=rng(4703)
 const shared={time:{value:0},fade:{value:0},cold:{value:0},soilA:{value:V(.21,.165,.115)},soilB:{value:V(.085,.115,.062)},rockA:{value:V(.055,.057,.064)},rockB:{value:V(.19,.165,.145)},frost:{value:142},shoal:{value:V(.12,.42,.46)},abyss:{value:V(.008,.055,.105)},molten:{value:0},high:{value:V(.055,.19,.46)},haze:{value:new T.Color(0xc4d6e4).convertLinearToSRGB()},hazeDensity:{value:.0012}}
 const sky=mesh(land,new T.SphereGeometry(2350,44,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,uniforms:{air:{value:1},fade:{value:1},high:shared.high,haze:shared.haze},
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dir;uniform float air,fade;uniform vec3 haze,high;${noise}void main(){
   vec3 d=normalize(dir),sun=normalize(vec3(.67,.42,.48));float y=max(0.,d.y),s=max(dot(d,sun),0.);
   // Blue deepens with height above the horizon and thins to black with altitude.
   vec3 zenith=mix(vec3(.004,.01,.035),high,air);
   float veil=exp(-y*mix(9.,3.4,air));
   vec3 c=mix(zenith,haze,veil);
   c=mix(c,vec3(1.,.84,.66),veil*pow(s,5.)*.5*air);
   // High ice cloud, stretched by the wind.
   vec2 q=d.xz/(y+.12);float wisp=smoothstep(.52,.86,fbm2(q*vec2(.7,2.1)+3.))*smoothstep(.03,.3,y);
   c=mix(c,vec3(.93,.96,1.),wisp*.42*air);
   c+=vec3(1.,.9,.72)*(pow(s,60.)*.32+pow(s,2600.)*9.);
   gl_FragColor=vec4(c,fade);${screenColor}}`
 }))
 sky.renderOrder=-4
 const moon=oval(land,lit(0xd5efff,{transparent:true,opacity:.56,fog:false}),165,255,430,68,68,68)
 groundMesh(land,shared);const water=seaMesh(land,shared)
 platform(land);habitat(land);const fx=spray(land)
 const pad=group(land)
 const shade=lit(0x0c1828,{map:paint(256,256,a=>{
  const g=a.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.46,'rgba(0,0,0,.48)');g.addColorStop(1,'rgba(0,0,0,0)')
  a.fillStyle=g;a.fillRect(0,0,256,256)
 }),transparent:true,depthWrite:false})
 const under=group(land)
 for(let s of [-1,1])for(let z of [-5,5])panel(under,shade,s*4,.036,z,4.6,3.6,-PI/2)
 const occlusion=shade.clone();occlusion.opacity=.61
 panel(under,occlusion,0,.042,-2,24,28,-PI/2)
 const windows=paint(768,1024,(a,w,h)=>{
   a.fillStyle='#d2dee6';a.fillRect(0,0,w,h)
   for(let i=0;i<32;i++){
      a.fillStyle='#394959';a.fillRect(0,i*32,w,17)
      for(let j=0;j<20;j++){
        a.fillStyle=seed()<.27?'#fff3c3':'#789aae';a.fillRect(j*39,i*32+3,24,10)
      }
      a.fillStyle='#899498';a.fillRect(0,i*32+17,w,3)
   }
   for(let j=0;j<6;j++){a.fillStyle='#e9ebea';a.fillRect(j*128,0,14,h)}
 })
 const highRise=finish(0xffffff,.29,.48,{map:windows,bumpMap:windows,bumpScale:.03})
 cyl(pad,rim,0,-2.04,0,21,19,4,80)
 const surfaceMap=paint(1024,1024,(a,w,h)=>{
   a.fillStyle='#a1aab2';a.fillRect(0,0,w,h)
   for(let j=0;j<32;j++)for(let k=0;k<32;k++){
     a.fillStyle=seed()>.5?'#e6efff33':'#22335518';a.fillRect(j*32+1,k*32+1,31,31)
     a.strokeStyle='#25364688';a.lineWidth=.7;a.strokeRect(j*32,k*32,32,32)
   }
   a.fillStyle='#eee6be';a.textAlign='center';a.font='bold 42px Arial';a.fillText('L  Z    /    0  7',512,831)
 })
 cyl(pad,finish(0xd7e1f1,.3,.68,{map:surfaceMap,bumpMap:surfaceMap,bumpScale:.011}),0,-.13,0,20.86,20.86,.26,96)
 for(let i=0;i<80;i++){
   let a=i*tau/80,x=Math.sin(a),z=Math.cos(a)
   box(pad,i%4?ivory:gold,x*18,.015,z*18,.45,.018,1.6,0,a)
   if(i%4===0){
     cyl(pad,ink,x*20,.56,z*20,.11,.18,1.17,12);cyl(pad,ice,x*20,1.21,z*20,.102,.102,.28,12)
   }
   if(i%5===0)box(pad,rim,x*9.9,.006,z*9.9,.046,.01,19.75,0,a)
 }
 for(let i of [4,11,16,19])ring(pad,i===16?gold:ink,0,.014,0,i,.057,PI/2,tau,126)
 for(let j=0;j<14;j++){
   let x=50+seed()*16,z=4+seed()*24,h=5+seed()*23
   cyl(pad,highRise,x,h/2-11,z,1.35,1.91,h+16,24)
   cyl(pad,rim,x,-7.55,z,2.35,3.5,14.5,12)
   ring(pad,gold,x,-.28,z,2.33,.12)
   cyl(pad,silver,x,h-2,z,.13,.24,2.05,10)
   cyl(pad,white,x,h-.98,z,.15,.15,.12,10)
   for(let k=0;k<4;k++)ring(pad,ink,x,h-4-k,z,1.37,.248)
   cyl(pad,white,x,h-3,z,1.52,1.51,.12)
 }
 bake(pad)

 // The valley is faded in behind the limb while the ship is still above the cloud.
 const ground=group(land),fixed=new Set([sky,moon,ground,fx.drops,fx.snow])
 for(const child of [...land.children])if(!fixed.has(child))ground.add(child)
 const copies=new Map()
 ground.traverse(o=>{
   if(!o.material||o===water)return
   if(!copies.has(o.material)){const c=o.material.clone();c.onBeforeCompile=o.material.onBeforeCompile;copies.set(o.material,c)}
   o.material=copies.get(o.material)
   if(!o.material.transparent){o.material.transparent=true;o.renderOrder=-2}
 })
 return {land,sky,under,moon,elevation,spray:fx,fade(value,time,fog){
   for(const [base,m] of copies)m.opacity=value*base.opacity
   ground.visible=value>.002
   shared.time.value=time;shared.fade.value=value
   // These shaders mix in display space, so hand them the haze as it looks on screen.
   if(fog){shared.haze.value.copy(fog.color).convertLinearToSRGB();shared.hazeDensity.value=fog.density}
 },setBiome({cold,zenith,soil,rock,frost,sea,moon:[x,y,size,tint],glow=0}){
   shared.cold.value=cold;shared.frost.value=frost;shared.high.value.set(...zenith);shared.molten.value=glow
   shared.soilA.value.set(...soil[0]);shared.soilB.value.set(...soil[1]);shared.rockA.value.set(...rock[0]);shared.rockB.value.set(...rock[1]);shared.shoal.value.set(...sea[0]);shared.abyss.value.set(...sea[1])
   moon.position.x=x;moon.position.y=y;moon.scale.setScalar(size);moon.material.color.set(tint)
 }}
}
