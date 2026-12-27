// The planet's surface: sky, ground, sea and the places people have built on it.
// Heights come from world.js, so the mesh and the flight model can never disagree.
import {paint,panel,tile,T,PI,tau,V,group,rng,lit,mesh,oval,box,cyl,ring,pipe,halo,ice,ivory,ink,rim,silver,trim,bake,baking,screenColor} from './art.js'
import {terrain,surveying,elevation,relief,ground as floorAt,sites,reach,horizon} from './world.js'
import {bend,level,falls,heaven,heavens,sunward,skyShare} from './air.js'
import {grove,wild,flora} from './grove.js'
import {woodland,canopy,undertrees} from './woods.js'
import {port} from './port.js'
import {toTown,outline,bed} from './capital.js'
import {downtown} from './downtown.js'
import {shared as town,daylight,drips} from './masonry.js'
import {scarred} from './scars.js'
import {sea} from './aero.js'

const noise=`
float hash2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float value2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
float fbm2(vec2 p){return value2(p)*.5+value2(p*2.03+7.1)*.27+value2(p*4.11+3.7)*.15+value2(p*8.3+1.9)*.08;}
// Sharp creases between rounded masses, the look of rock that water has cut.
float crag(vec2 p){float a=1.-abs(value2(p)*2.-1.),b=1.-abs(value2(p*2.13+4.3)*2.-1.),c=1.-abs(value2(p*4.37+8.1)*2.-1.);return a*a*.55+b*b*a*.3+c*c*.15;}
// Two drifting cell patterns multiplied together read as light focused by waves.
float caustic(vec2 p,float t){float a=abs(value2(p+vec2(t*.31,t*.17))-.5),b=abs(value2(p*1.31-vec2(t*.23,t*.29)+5.)-.5);return pow(1.-min(1.,(a+b)*1.9),5.);}`

// Rock, turf, sand and snow are chosen per pixel from slope and height. Their grain comes from
// photographs of real ground, each laid at two sizes picked by distance, so there is always as
// much detail as the eye can take, from orbit down to walking height.
const scans={turf:tile('turf-color',true),turfN:tile('turf-nor'),cliff:tile('cliff-color',true),cliffN:tile('cliff-nor'),scree:tile('scree-color',true)}
const scan=`uniform sampler2D turf,turfN,cliff,cliffN,scree;
mat2 spin(float o){float a=o*1.13,c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 laid(sampler2D m,vec2 p,vec2 dx,vec2 dy,float o,float f){
  mat2 a=spin(o)/(6.5*exp2(o)),b=spin(o+1.)/(6.5*exp2(o+1.));
  return mix(textureGrad(m,a*p,a*dx,a*dy).rgb,textureGrad(m,b*p,b*dx,b*dy).rgb,f);}
vec2 dents(sampler2D m,vec2 p,vec2 dx,vec2 dy,float o,float f){
  mat2 a=spin(o),b=spin(o+1.);float s=1./(6.5*exp2(o)),t=s*.5;
  vec2 u=textureGrad(m,a*p*s,a*dx*s,a*dy*s).xy,v=textureGrad(m,b*p*t,b*dx*t,b*dy*t).xy;
  return mix((u*2.-1.)*a,(v*2.-1.)*b,f);}`
const puddles=drips.replaceAll('h1(','hash2(').replaceAll('clock','time')
function groundMaterial(shared){
 const m=new T.MeshStandardMaterial({roughness:.94,metalness:0})
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared,town,wild,canopy,Object.fromEntries(Object.entries(scans).map(([k,value])=>[k,{value}])))
   s.vertexShader='varying vec3 vLand;varying vec3 vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;vUp=normal;')
   s.fragmentShader=`varying vec3 vLand;varying vec3 vUp;uniform mat3 normalMatrix;uniform float cold,time,molten,dusk,frost;uniform vec4 soak,gale,cover;uniform vec3 soilA,soilB,rockA,rockB;\nuniform vec3 crowns;${noise}\n${grove}\n${undertrees}\n${daylight}\n${scan}\n${scarred}\n${puddles}\n`+s.fragmentShader
     .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );if(UNROLLED_LOOP_INDEX==0)directLight.color*=daylight(vLand).x*(1.-.9*shady);'))
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 g=vLand.xz;vec3 pit=scarred(g);if(pit.x>.5)discard;float range=length(vViewPosition),near=1.-smoothstep(60.,420.,range),middle=1.-smoothstep(300.,1500.,range);
       float large=fbm2(g*.013),broad=fbm2(g*.0037+3.),mid=mix(.5,fbm2(g*.11),middle),cut=crag(g*.034+large*1.4),y=vLand.y;
       float k=log2(max(range,9.)/9.),oct=floor(k),mixed=smoothstep(.1,.9,k-oct);
       vec3 lx=dFdx(vLand),ly=dFdy(vLand),t=laid(turf,g,lx.xz,ly.xz,oct,mixed);
       float lum=pow(dot(t,vec3(.3,.6,.1))/.128,1.5),lush=smoothstep(.55,.98,t.g/max(.02,t.r));
       float flat0=smoothstep(.66,.87,vUp.y+(lum-1.)*.13+(mid-.5)*.16);
       vec2 bump=dents(turfN,g,lx.xz,ly.xz,oct,mixed)*1.25;vec3 relief0=vec3(bump.x,0.,bump.y);
       // Turf: dry where it is high or stony, green where water gathers.
       float wetness=smoothstep(.34,.66,large*.55+broad*.5+(lush-.5)*.3-clamp((y-40.)/420.,-.05,.3));
       vec3 soil=mix(soilA,soilB,wetness)*mix(.62,1.3,clamp(lum*.72,0.,1.))*mix(vec3(1.),t/vec3(.171,.123,.05),.22)*(.78+.5*broad);
       vec3 sand=laid(scree,g,lx.xz,ly.xz,oct,mixed)/vec3(.64,.36,.176);sand=mix(vec3(dot(sand,vec3(.33))),sand,.3);
       soil=mix(soil,mix(vec3(.4,.34,.25),soilA*1.9,.5)*sand,1.-smoothstep(.6,6.5,y+(mid-.5)*7.+(lum-1.)*2.));
       // Scrub and stones scattered over the open ground, which is what gives it a size.
       {vec2 q=g*.62,i=floor(q);float dots=0.,rocks=0.;for(int k=0;k<4;k++){vec2 o=i+vec2(float(k%2),float(k/2))-.0;float h=hash2(o+31.),d=length(q-o-vec2(h,hash2(o+57.))*.8);dots=max(dots,step(.45,h)*smoothstep(.1+.24*h,.03+.13*h,d));rocks=max(rocks,step(h,.1)*smoothstep(.2,.12,d));}
       float show=(1.-smoothstep(140.,420.,range))*smoothstep(2.,7.,y);soil=mix(soil,soilB*vec3(.5,.62,.42)*(.7+.5*lum),dots*show*.8*smoothstep(.3,.6,large));soil=mix(soil,rockB*1.25,rocks*show*.8);}
       // Under trees the ground is dark with needles; from far off the crowns are all there is to see.
       float wood=grove(g,y)*smoothstep(.7,.82,vUp.y),crown=value2(g*.42)*.5+value2(g*.9+4.)*.5,away=smoothstep(300.,420.,range);
       shady=undertrees(g);
       vec3 tops=crowns*(.55+.9*crown*middle+.45*(1.-middle))*(.75+.5*large);
       soil=mix(soil,mix(soil*vec3(.5,.47,.42),tops,away*.9),wood*.86);
       vec3 c=soil;
       if(flat0<.995){
         // Cliffs take the scan from the side, in bands where the strata show.
         float side=smoothstep(.4,.6,abs(vUp.x)/(abs(vUp.x)+abs(vUp.z)+1e-4));vec2 p=mix(vLand.xy,vLand.zy,step(.5,side)),px=mix(lx.xy,lx.zy,step(.5,side)),py=mix(ly.xy,ly.zy,step(.5,side));
         vec3 r=laid(cliff,p,px,py,oct,mixed);float rl=dot(r,vec3(.3,.6,.1))/.169,strata=value2(vec2(y*.19+large*5.,large*6.));
         vec3 rock=mix(rockA,rockB,clamp(strata*.45+cut*.55+(rl-1.)*.25,0.,1.))*mix(.45,1.5,clamp(rl*.6,0.,1.))*mix(vec3(1.),r/vec3(.227,.153,.095),.4)*(.66+.6*cut);
         vec2 q=dents(cliffN,p,px,py,oct,mixed)*1.7;relief0=mix(vec3(step(.5,side)<.5?q.x:0.,q.y,step(.5,side)<.5?0.:q.x),relief0,flat0);
         c=mix(rock,soil,flat0);}
       vec3 rime=vec3(.66,.72,.79)*(.86+.2*lum*.8);
       float line=frost+(large-.5)*90.,snow=smoothstep(line,line+16.,y+(mid-.5)*30.+(lum-1.)*14.+cut*12.)*smoothstep(.5,.74,vUp.y+(lum-1.)*.12+(cut-.4)*.3);
       c=mix(c,rime,snow);relief0*=1.-.6*snow;
       // Below the surface: silt, and sunlight focused by the waves overhead.
       float deep=clamp((${sea.toFixed(2)}-y)/90.,0.,1.),wet=smoothstep(${(sea+1.4).toFixed(2)},${(sea-.6).toFixed(2)},y),damp=smoothstep(${(sea+3.4).toFixed(2)},${(sea+.3).toFixed(2)},y+(mid-.5)*2.);
       c*=1.-.45*damp;
       c=mix(c,mix(vec3(.4,.41,.36),vec3(.16,.2,.22),deep)*(.5+.5*lum),wet*.86);
       c+=wet*vec3(.32,.5,.5)*(1.-molten)*caustic(g*.32,time)*exp(-deep*3.2)*near;
       c=mix(c,vec3(.022,.019,.016),pit.y*smoothstep(.15,.6,mid+pit.y*.5)*.9*(1.-wet));
       // Where the woods have burnt: ash and charcoal, and a rim of fire creeping outward.
       vec2 burnt=singed(g)*smoothstep(.02,.25,grove(g,y)+.1*flat0);if(burnt.x>.01)c=mix(c,mix(vec3(.02,.018,.017),vec3(.16,.155,.15),smoothstep(.62,.8,value2(g*.7)*.6+mid*.4)*.6),burnt.x*.94*(1.-wet));lit0=burnt.y*smoothstep(.35,.75,value2(g*1.7+vec2(time*.7,-time*.5))*.6+value2(g*4.1-time*.9)*.4);
       // Rain soaks in and stands where it is level; a gale drives snow or sand along in streaks.
       pools=soak.x*(1.-wet)*(1.-snow)*smoothstep(.95,.99,vUp.y)*smoothstep(.55,.64,mid+(lum-1.)*.06);c*=1.-soak.x*(1.-wet)*(1.-snow)*mix(.3,.55,pools);
       if(gale.w>.02){vec2 w=gale.xy,q=vec2(dot(g,w)-gale.z*3.,dot(g,vec2(-w.y,w.x)));q.y+=2.4*value2(q*vec2(.045,.09));c=mix(c,cover.rgb*1.1,smoothstep(.5,.76,value2(q*vec2(.07,.8))*.6+value2(q*vec2(.17,2.1)+9.)*.4)*smoothstep(.3,.62,value2(vec2(q.x*.02+gale.z*.05,q.y*.05)))*gale.w*.7*(1.-wet)*(1.-smoothstep(260.,700.,range)));}
       diffuseColor.rgb=c;
       // Young lava in the low ground, brightest in its cracks.
       float vein=pow(1.-abs(fbm2(g*.021+large)*2.-1.),20.)+.5*pow(1.-abs(value2(g*.19+mid*2.)*2.-1.),9.)*smoothstep(.52,.72,large);lava=molten*vein*smoothstep(52.,2.,y)*(.75+.25*sin(time*.7+large*30.));`)
     .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*='+skyShare+'*(1.-.4*shady);')
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,damp*(1.-wet)*.8);roughnessFactor=mix(roughnessFactor,.7,snow);roughnessFactor=mix(roughnessFactor,mix(.5,.08,pools),soak.x*(1.-wet)*(1.-snow));')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.12,.02),vec3(1.,.55,.16),clamp(lava,0.,1.))*lava*2.4;totalEmissiveRadiance+=vec3(1.,.3,.045)*lit0*3.4;if(aglow>0.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.6,1.25,2.2)*lantern(vLand.xz)*(.03+dusk);')
     .replace('void main() {','float lava=0.,pools=0.,lit0=0.,shady=0.;\nvoid main() {')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       {float w=3.6,c0=cut,cx=crag((g+vec2(w,0.))*.034+large*1.4),cz=crag((g+vec2(0.,w))*.034+large*1.4);
        vec3 slope=relief0+vec3(c0-cx,0.,c0-cz)*3.2*(1.-smoothstep(1100.,2600.,range))*mix(1.,.3,flat0);
        normal=normalize(normal+normalMatrix*slope);
        // Standing water is level, and rings with every drop.
        if(pools>.01){vec2 rings=soak.y>.02&&range<60.?dripping(g)*soak.y*.7*(1.-smoothstep(25.,60.,range)):vec2(0.);normal=normalize(mix(normal,normalMatrix*normalize(vec3(rings.x,1.,rings.y)),pools));}}`)
 }
 return m
}
// Grid lines out to the horizon, packed toward the middle.
const outward=(n,near,power)=>Array.from({length:n+1},(_,i)=>{const u=i/n*2-1;return horizon*(near*u+(1-near)*Math.sign(u)*Math.abs(u)**power)})
// Coarse land beyond the modelled square. It tucks under the edge of the fine mesh.
function* skirt(parent,material){
 const line=outward(150,.12,2.6),n=line.length,pos=[],index=[],inner=reach-40
 for(const [j,z] of line.entries()){for(const x of line)pos.push(x,relief(x,z)-(Math.max(Math.abs(x),Math.abs(z))<reach?9:0),z);if(j%12===11)yield}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){if([line[i],line[i+1],line[j],line[j+1]].every(v=>Math.abs(v)<inner))continue;const a=j*n+i;index.push(a,a+n,a+1,a+1,a+n,a+n+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);yield*smoothed(g)
 const m=mesh(parent,g,material);m.castShadow=m.receiveShadow=false;m.frustumCulled=false
}
// What computeVertexNormals does, in slices.
function* smoothed(g){
 const p=g.attributes.position.array,i=g.index.array,n=new Float32Array(p.length)
 for(let k=0;k<i.length;k+=3){
   const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3,ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2],vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
   for(const at of [a,b,c]){n[at]+=x;n[at+1]+=y;n[at+2]+=z}
   if(k%90000===0)yield
 }
 for(let k=0;k<n.length;k+=3){const l=Math.sqrt(n[k]**2+n[k+1]**2+n[k+2]**2)||1;n[k]/=l;n[k+1]/=l;n[k+2]/=l}
 g.setAttribute('normal',new T.BufferAttribute(n,3))
}
// One sheet cut into squares, so that only those in view are drawn. They share their vertices and
// each has its own list of triangles. The margin allows for the curve of the planet.
function* tiles(parent,g,material,cells,parts){
 const {index,attributes:{position:p}}=g,out=[],step=Math.ceil(cells/parts),size=new T.Vector3()
 for(let j=0;j<cells;j+=step)for(let i=0;i<cells;i+=step){
   if(!i)yield;const w=Math.min(step,cells-i),h=Math.min(step,cells-j),own=new Uint32Array(w*h*6),box=new T.Box3(),at=new T.Vector3()
   for(let r=0;r<h;r++)own.set(index.array.subarray(((j+r)*cells+i)*6,((j+r)*cells+i+w)*6),r*w*6)
   for(let k=0;k<own.length;k+=6)for(const q of [own[k],own[k+4],own[k+5]])box.expandByPoint(at.fromBufferAttribute(p,q))
   const piece=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))piece.setAttribute(k,a)
   piece.setIndex(new T.BufferAttribute(own,1));const middle=box.getCenter(new T.Vector3());piece.boundingSphere=new T.Sphere(middle,box.getSize(size).length()/2+60+.1*middle.length());out.push(mesh(parent,piece,material))
 }
 return out
}
function* groundMesh(parent,shared){
 yield*surveying();const {n,line,heights}=terrain(),pos=new Float32Array(n*n*3),index=new Uint32Array((n-1)*(n-1)*6)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){pos[k++]=line[i];pos[k++]=heights[j*n+i];pos[k++]=line[j]}
 yield;for(let j=0,k=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;index.set([a,a+n,a+1,a+1,a+n,a+n+1],k);k+=6}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(index,1));yield*smoothed(g)
 const material=groundMaterial(shared);for(const m of yield*tiles(parent,g,material,n-1,6)){m.castShadow=false;m.receiveShadow=true}yield*skirt(parent,material)
}
// The sea carries the depth below it at each vertex, for colour, clarity and surf.
function* seaMesh(parent,shared){
 const N=190,pos=[],depth=[],index=new Uint32Array(N*N*6),line=outward(N,.07,3.4),near=v=>Math.abs(v)<reach
 // The city's harbour and canal are narrower than these squares, so under the city it is all deep.
 const bottom=(x,z)=>outline(...toTown(x,z))<10?bed:near(x)&&near(z)?elevation(x,z):relief(x,z)
 for(const [j,z] of line.entries()){for(const x of line){pos.push(x,0,z);depth.push(sea-bottom(x,z))}if(j%8===7)yield}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;index.set([a,a+N+1,a+1,a+1,a+N+1,a+N+2],(j*N+i)*6)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('depth',new T.Float32BufferAttribute(depth,1));g.setIndex(new T.BufferAttribute(index,1))
 const material=new T.ShaderMaterial({uniforms:shared,transparent:true,side:T.DoubleSide,
   vertexShader:`attribute float depth;varying vec3 toEye;varying vec2 at;varying float under;${falls}
   // The waves are worked out in the frame of the land, which turns and tilts round the ship.
   void main(){at=position.xz;under=depth;vec4 p=modelMatrix*vec4(position,1.);p.xyz=falls(p.xyz);toEye=transpose(mat3(modelMatrix))*(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 toEye;varying vec2 at;varying float under;uniform float time,fade,hazeDensity,cold,molten;uniform vec3 haze,shoal,abyss,wash;uniform vec4 soak;${noise}${heaven}
   // Long swell everywhere, chop only where it is large enough on screen to resolve.
   float swell(vec2 p,float t,float f){return .34*value2(p*.031+vec2(t*.05,t*.03))+mix(.12,.32,f)*value2(p*.09+vec2(t*.12,t*.05))+f*(.2*value2(p*.31-vec2(t*.19,-t*.11))+.1*value2(p*.9+vec2(-t*.35,t*.4))+.045*value2(p*2.7+t*.6));}
   void main(){
    // What the water shows of itself is as bright as the light that falls on it.
    float range=length(toEye);vec3 view=toEye/range,sun=sunward,light=min(vec3(1.),mix(hazeTint,gloom.rgb*1.1,gloom.a)*1.2);
    float fine=1.-smoothstep(40.,620.,range),e=.3+range*.006,h=swell(at,time,fine);
    // Thrusters blow a dish in the water and drive ripples out of it.
    float q=length(at-wash.xy),blown=wash.z*smoothstep(34.,5.,q),beat=q*2.4-time*15.;h+=blown*sin(beat)*.16;
    vec3 n=normalize(vec3((h-swell(at+vec2(e,0.),time,fine))/e*(.7+.9*fine),1.,(h-swell(at+vec2(0.,e),time,fine))/e*(.7+.9*fine)));if(blown>0.)n=normalize(n+vec3((at-wash.xy)/max(q,.5)*cos(beat)*blown*.5,0.).xzy);
    if(soak.z>.01)n=normalize(vec3(n.x*(1.+1.1*soak.z),1.,n.z*(1.+1.1*soak.z)));
    if(soak.y>.02&&range<160.){vec2 q=at*3.1;n=normalize(n+vec3(value2(q+vec2(time*9.,3.))-value2(q+vec2(7.,time*11.)),0.,value2(q.yx-vec2(time*10.,1.))-value2(q.yx+vec2(5.,time*8.)))*.34*soak.y*(1.-range/160.));}
    if(!gl_FrontFacing){
      // From below: a bright window overhead, dark mirror toward the horizon.
      float window=smoothstep(.52,.86,abs(view.y)+(h-.5)*.32);
      vec3 c=mix(haze*.7,vec3(.42,.78,.86)*light,window)+vec3(.7,.9,.9)*light*pow(window,6.)*.35;
      gl_FragColor=vec4(mix(c,haze,1.-exp(-pow(range*hazeDensity,2.))),fade);${screenColor}return;
    }
    float fresnel=.03+.97*pow(1.-max(0.,dot(n,view)),5.);
    vec3 r=reflect(-view,n);r.y=abs(r.y);
    vec3 sky=heaven(r);
    float body=1.-exp(-max(0.,under)*.055);
    vec3 water=mix(shoal,abyss,body)*(.86+.3*h)*light;
    vec3 c=mix(water,mix(sky,haze,.35*molten),fresnel);c+=molten*vec3(1.,.2,.04)*(.12+.5*pow(value2(at*.05+time*.05),4.))*(1.-fresnel);
    c+=vec3(1.,.93,.8)*pow(starlight,vec3(.45))*(pow(max(0.,dot(r,sun)),420.)*3.+pow(max(0.,dot(r,sun)),46.)*.16);
    float surf=1.-smoothstep(.2,3.4,under+(value2(at*.35+time*.2)-.5)*2.6);
    float caps=smoothstep(.69-.13*soak.z,.82-.1*soak.z,h)*mix(fine,1.,.4*soak.z)*smoothstep(12.,40.,under)*(.5+.35*soak.z);
    // Foam drawn out in long lines by a gale.
    if(soak.z>.05){vec2 q=vec2(at.x*.92+at.y*.39,at.y*.92-at.x*.39);caps+=soak.z*.34*smoothstep(.56,.8,value2(q*vec2(.045,.5)+vec2(-time*.6,0.))*.6+value2(q*vec2(.11,1.3))*.4)*smoothstep(12.,40.,under)*(1.-smoothstep(300.,900.,range));}
    // What the jets throw up runs outward. It is drawn twice, half a beat apart, and each fades while it starts over.
    float churn=0.;if(blown>0.){vec2 out0=(at-wash.xy)/max(q,1.);float f1=fract(time*1.1),f2=fract(time*1.1+.5);churn=mix(value2(at*.9-out0*f1*6.+3.)*.6+value2(at*2.7-out0*f1*8.)*.4,value2(at*.9-out0*f2*6.+9.)*.6+value2(at*2.7-out0*f2*8.+5.)*.4,abs(2.*f1-1.));}
    float foam=clamp(surf*(.35+.65*value2(at*1.9-time*.4))+caps+blown*smoothstep(.42,.8,churn),0.,1.);
    c=mix(c,vec3(.86,.92,.95)*light,foam);
    float clear=clamp(.38+body*.9+fresnel+foam,0.,1.)*smoothstep(-.25,.15,under);
    if(hazeDensity>0.)c=mix(c,heaven(vec3(-view.x,max(-view.y,.015),-view.z)),1.-exp(-pow(range*hazeDensity,2.)));
    gl_FragColor=vec4(c,fade*clear);${screenColor}
   }`})
 for(const m of yield*tiles(parent,g,material,N,6)){m.position.y=sea;m.renderOrder=-1}return material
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
 for(const [a,b,c,d] of [[-8,3,-12,5],[5.4,6.3,9.2,10.7]]){pipe(g,ivory,[a,1.5,b],[c,1.5,d],1.25);pipe(g,rim,[a,1.5,b],[(a+c)/2,1.5,(b+d)/2],1.32,1.32)}
 pipe(g,silver,[-4,0,-14],[-4,15,-14],.35,.2);for(let k=1;k<5;k++)ring(g,ice,-4,k*3.2,-14,.7,.06,PI/2)
 halo(g,-4,16,-14,7,7,0x8fe0ff,.95)
 for(let k=0;k<8;k++){const f=k*tau/8;halo(g,Math.sin(f)*21,1,Math.cos(f)*21,2.4,2.4,k%2?0x7fd6ff:0xffc58a,.75)}
 bake(g);return g
}
// Dust or vapour under the hover jets, and motes that drift by under water.
function spray(parent){
 const rand=rng(911)
 // Ground wash: dust, spray or vapour rolling out from under the thrusters.
 const W=420,jet=new Float32Array(W*4);for(let i=0;i<W*4;i++)jet[i]=rand()
 const jg=new T.BufferGeometry();jg.setAttribute('position',new T.BufferAttribute(new Float32Array(W*3),3));jg.setAttribute('jet',new T.BufferAttribute(jet,4))
 const v={at:{value:V()},time:{value:0},power:{value:0},hue:{value:new T.Color(0xffffff)},tall:{value:720}}
 const wash=new T.Points(jg,new T.ShaderMaterial({uniforms:v,transparent:true,depthWrite:false,
   vertexShader:`attribute vec4 jet;uniform vec3 at;uniform float time,power,tall;varying float a;varying vec2 roll;
   void main(){float beat=jet.y*9.+time*(.42+.5*jet.z),t=fract(beat),turn=(jet.x+floor(beat)*.618)*6.28318,r=3.5+30.*pow(t,.62)*(.55+.45*jet.z)*(.5+.5*power),puff=(1.6+7.5*t)*(.6+.8*jet.w);
    vec3 p=at+vec3(cos(turn)*r,.2+puff*.22+t*t*3.6*jet.w,sin(turn)*r*1.25);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(420.,puff*projectionMatrix[1][1]*tall*.5/max(1.,-q.z));
    a=power*smoothstep(0.,.1,t)*pow(1.-t,1.6)*(.5+.5*jet.w);roll=vec2(turn+time*.4,jet.w*40.);}`,
   fragmentShader:`varying float a;varying vec2 roll;uniform vec3 hue;${noise}void main(){vec2 d=gl_PointCoord-.5;float c=cos(roll.x),s=sin(roll.x),n=fbm2(mat2(c,s,-s,c)*d*5.+roll.y),k=smoothstep(.5,.08,length(d)+(n-.5)*.34);
    gl_FragColor=vec4(hue*(.72+.5*n-.3*d.y),a*k*.34);${screenColor}}`}))
 wash.frustumCulled=false;wash.visible=false;parent.add(wash)
 const M=700,motes=new Float32Array(M*3);for(let i=0;i<M*3;i++)motes[i]=rand()
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(motes,3))
 const w={from:{value:V()},time:{value:0}}
 const snow=new T.Points(mg,new T.ShaderMaterial({uniforms:w,transparent:true,depthWrite:false,
   vertexShader:`uniform vec3 from;uniform float time;varying float a;
   void main(){vec3 box=vec3(90.,60.,90.),q=mod(position*box-from+vec3(sin(time*.4+position.y*9.),time*.35*(position.x-.3),0.),box)-box*.5;
    vec4 v=viewMatrix*vec4(q+vec3(0.,4.,0.),1.);a=smoothstep(45.,12.,length(q));gl_Position=projectionMatrix*v;gl_PointSize=(18.+34.*position.z)/-v.z*4.;}`,
   fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.62,.86,.9,a*.5*smoothstep(.5,.1,d));${screenColor}}`}))
 snow.frustumCulled=false;parent.add(snow);snow.visible=false
 return {snow,wash,v,w}
}

// Built in steps and apart from the scene. Whoever asked for it puts it there when it is finished.
export function* landscape(){
 const land=new T.Group()
 const shared={...heavens,upright:level.upright,pivot:level.pivot,time:{value:0},fade:{value:0},cold:{value:0},soilA:{value:V(.21,.165,.115)},soilB:{value:V(.085,.115,.062)},rockA:{value:V(.055,.057,.064)},rockB:{value:V(.19,.165,.145)},frost:{value:142},shoal:{value:V(.12,.42,.46)},abyss:{value:V(.008,.055,.105)},molten:{value:0},soak:town.soak,haze:{value:new T.Color(0xc4d6e4).convertLinearToSRGB()},hazeDensity:{value:.0012},wash:{value:V(0,0,0)}}
 const sky=mesh(land,new T.SphereGeometry(2350,44,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,uniforms:{...heavens,fade:{value:1},ice:{value:0},stars:{value:0},disc:{value:V(1,.9,.72)}},
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dir;uniform float fade,ice,stars;uniform vec3 disc;${noise}${heaven}void main(){
   vec3 d=normalize(dir);float y=max(0.,d.y),s=max(dot(d,sunward),0.);
   vec3 c=heaven(d);
   // High ice cloud, stretched by the wind, for machines that cannot draw the real ones.
   if(ice>0.){vec2 q=d.xz/(y+.12);float wisp=smoothstep(.52,.86,fbm2(q*vec2(.7,2.1)+3.))*smoothstep(.03,.3,y);c=mix(c,vec3(.93,.96,1.),wisp*.42*airness*ice);}
   c+=disc*(pow(s,60.)*.32+pow(s,2600.)*9.)*(1.-gloom.a);
   gl_FragColor=vec4(c,fade*(1.-stars*smoothstep(.0,.3,y)));${screenColor}}`
 }))
 sky.renderOrder=-4
 const moon=oval(land,lit(0xd5efff,{transparent:true,opacity:.56,fog:false}),165,255,430,68,68,68)
 yield*groundMesh(land,shared);const water=yield*seaMesh(land,shared)
 yield;const forest=woodland(land);yield;forest.make(noise,shared.frost)
 yield;platform(land);yield;habitat(land);yield;const near=group(land),fx=spray(near)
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
 port(pad);yield*baking(pad)
 const city=yield*downtown(land);yield

 // The valley is faded in behind the limb while the ship is still above the cloud.
 const ground=group(land),fixed=new Set([sky,moon,ground,near,...forest.meshes,city.root])
 for(const child of [...land.children])if(!fixed.has(child))ground.add(child)
 const copies=new Map()
 ground.traverse(o=>{
   if(!o.material||o.material===water)return
   const base=o.material;if(!copies.has(base)){const c=base.clone();Object.assign(c,{onBeforeCompile:base.onBeforeCompile,customProgramCacheKey:base.customProgramCacheKey});copies.set(base,c.isShaderMaterial?c:bend(c))}
   o.material=copies.get(base)
   if(!base.transparent){o.material.transparent=true;o.renderOrder=-2}         // every tile of it, before anything that lies on the ground
 })
 return {land,near,forest,sky,city,
 // What the thrusters do to whatever is under the ship.
 blow(x,z,power,tall){
   const h=floorAt(x,z),wet=h<sea,dry=h>.5||!wet,{wash,v}=fx,on=power>.015
   shared.wash.value.set(x,z,wet?power:0);wash.visible=on;if(!on)return
   v.at.value.set(x,Math.max(h,sea),z);v.power.value=power*(h===0?.42:1);v.time.value=shared.time.value;v.tall.value=tall
   v.hue.value.set(!dry||h===0?0xe8f2f8:shared.molten.value?0x6f625a:shared.cold.value?0xf2f8ff:0xc9b492)
 },under,moon,elevation,spray:fx,fade(value,time,fog){
   for(const [base,m] of copies){m.opacity=value*base.opacity;if(!base.transparent)m.blending=value>.998?T.NoBlending:T.NormalBlending}
   ground.visible=value>.002;city.fade(value)
   shared.time.value=time;shared.fade.value=value
   // These shaders mix in display space, so hand them the haze as it looks on screen.
   if(fog){shared.haze.value.copy(fog.color).convertLinearToSRGB();shared.hazeDensity.value=fog.density}
 },setBiome({cold,zenith,soil,rock,frost,sea,moon:[x,y,size,tint],glow=0,city:who},key){
   const {alive}=flora[key];forest.dress(key);city.settle({...who,bare:!cold&&!alive})
   shared.cold.value=cold;shared.frost.value=frost;heavens.zenith.value.set(...zenith);shared.molten.value=glow
   shared.soilA.value.set(...soil[0]);shared.soilB.value.set(...soil[1]);town.green.value.set(...soil[1]).multiplyScalar(1.05);town.cover.value.set(...(cold?[.72,.78,.85,.8]:glow?[.028,.027,.029,.8]:alive?[0,0,0,0]:[...soil[0].map(v=>v*.95),.5]));shared.rockA.value.set(...rock[0]);shared.rockB.value.set(...rock[1]);shared.shoal.value.set(...sea[0]);shared.abyss.value.set(...sea[1])
   moon.position.x=x;moon.position.y=y;moon.scale.setScalar(size);moon.material.color.set(tint)
 }}
}
