// Hull surface treatments. Panel lines are computed in the fragment shader rather than
// painted, so they stay sharp in a close pass and cost no texture memory.
import {T} from './art.js'

const pars=`
varying vec2 vPlate;varying vec3 vHull;
uniform vec4 pools[POOLS];uniform float lamps;
float plateHash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// Staggered rectangular plates, some split again so the layout never repeats evenly.
// x: seam mask, y: per-plate random, zw: plate id.
vec4 plates(vec2 at,vec2 size,float width){
  vec2 q=at/size;float row=floor(q.y);
  q.x+=.5*mod(row,2.)+plateHash(vec2(row,3.))*.37;
  vec2 id=vec2(floor(q.x),row),f=vec2(fract(q.x),fract(q.y)),span=size;
  float k=plateHash(id+17.);
  if(k<.3){f.x=fract(f.x*2.);id.x+=.5*step(.5,fract(q.x));span.x*=.5;}
  else if(k>.78){f.y=fract(f.y*2.);id.y+=.5*step(.5,fract(q.y));span.y*=.5;}
  vec2 d=min(f,1.-f)*span;
  float px=max(fwidth(at.x),fwidth(at.y));
  float seam=(1.-smoothstep(width,width+px,min(d.x,d.y)))*clamp(width*3./px,0.,1.);
  return vec4(seam,plateHash(id*2.+.5),id);
}
float drift(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(plateHash(i),plateHash(i+vec2(1.,0.)),f.x),mix(plateHash(i+vec2(0.,1.)),plateHash(i+1.),f.x),f.y);
}`
// Pools of light thrown on the hull by its own floodlights: xyz is the centre in hull
// space on the starboard side, mirrored to port, and w is the radius.
const floods=[[0,1.2,-12.2,3.1],[6.6,1.3,-8.6,2.6],[5.6,1.3,-1.6,2.4],[0,2.3,-4,2.6],[7.42,3.9,6.2,2.7],[0,-2.9,-2.6,3.2]]
const poolUniform={value:floods.map(p=>new T.Vector4(...p))}

export function plated({color,metalness=.12,roughness=.36,clearcoat=.55,contrast=.1,scale=1,tint=0x9fc4dd}){
  const lamps={value:.5}
  const m=new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat,clearcoatRoughness:.22})
  m.userData.lamps=lamps
  m.defines={...m.defines,POOLS:floods.length}
  m.customProgramCacheKey=()=>'plated'+[scale,contrast,tint]
  m.onBeforeCompile=shader=>{
    shader.uniforms.pools=poolUniform;shader.uniforms.lamps=lamps
    shader.uniforms.sheen0={value:new T.Color(tint)}
    shader.vertexShader='varying vec2 vPlate;varying vec3 vHull;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPlate=uv;vHull=position;')
    const s=scale.toFixed(3),c=contrast.toFixed(3)
    shader.fragmentShader=(pars+'\nuniform vec3 sheen0;\n'+shader.fragmentShader)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 big=plates(vPlate,vec2(1.9,.95)*${s},.005);
        vec4 fine=plates(vPlate+7.3,vec2(.66,.32)*${s},.0022);
        // Handling marks and thermal bloom, stretched along the airflow.
        float wear=drift(vPlate*vec2(.45,1.9))*.55+drift(vPlate*vec2(1.7,9.))*.3+drift(vPlate*vec2(9.,31.))*.15;
        // Most plates match; some are a tone lighter or darker, like replaced sections.
        float patchy=smoothstep(.62,.66,fine.y)*.55-smoothstep(.3,.26,fine.y)*.35;
        float tone=(big.y-.5)*.7+patchy*(.35+.65*smoothstep(.35,.7,drift(vPlate*.33+4.)));
        diffuseColor.rgb*=1.+tone*${c}+(wear-.5)*.16;
        diffuseColor.rgb*=1.-.42*big.x-.13*fine.x;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-tone*.26+(wear-.5)*.24+big.x*.25,.08,1.);`)
      // Each plate sits a fraction of a degree off true, so reflections break across seams.
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(normal+(vec3(big.y,plateHash(big.zw+9.),plateHash(big.zw+4.))-.5)*.017);
        float rimLight=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        diffuseColor.rgb=mix(diffuseColor.rgb,sheen0*diffuseColor.rgb*1.35,rimLight*.7);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float pool=0.;
        for(int i=0;i<POOLS;i++){
          vec3 d=vec3(abs(vHull.x),vHull.yz)-pools[i].xyz;
          float r=dot(d,d)/(pools[i].w*pools[i].w);
          pool+=exp(-r*3.4);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*pool*lamps;`)
  }
  return m
}

// Luminous drive channel: fixed vanes with a charge front running aft along the blade.
// Values above 1 are intentional and feed the bloom pass.
export function vanes(){
  const uniforms={power:{value:.5},flow:{value:0},hue:{value:new T.Color(0x23a9f2)}}
  return new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 at;varying vec3 n,e;
      void main(){at=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 at;varying vec3 n,e;uniform float power,flow;uniform vec3 hue;
      void main(){
        float px=fwidth(at.x)*5.2,k=abs(fract(at.x*5.2)-.5);
        float rib=mix(smoothstep(.1,.1+px,k),.8,clamp(px*1.4,0.,1.));
        float front=pow(.5+.5*sin(at.x*.85-flow),6.);
        float face=pow(abs(dot(normalize(n),normalize(e))),.7);
        vec3 c=hue*(.35+1.15*power)*(.55+.45*face)*(.16+.84*rib);
        c+=vec3(.75,1.,1.)*front*rib*power*.95;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
}
