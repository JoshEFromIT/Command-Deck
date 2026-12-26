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
// One tile of the weave: a stepped edge, turned a quarter in half of the tiles.
float woven(vec2 p){
  vec2 id=floor(p),f=fract(p);if(plateHash(id+3.)<.5)f=f.yx;
  float stair=(floor(f.x*4.)+.5)/4.,side=step(stair*.7+.15,f.y);
  return mod(id.x+id.y,2.)<.5?side:1.-side;
}
float drift(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(plateHash(i),plateHash(i+vec2(1.,0.)),f.x),mix(plateHash(i+vec2(0.,1.)),plateHash(i+1.),f.x),f.y);
}`
// Pools of light thrown on the hull by its own floodlights: xyz is the centre in hull
// space on the starboard side, mirrored to port, and w is the radius.
const floods=[[0,1.2,-12.2,3.1],[6.6,1.3,-8.6,2.6],[5.6,1.3,-1.6,2.4],[0,2.3,-4,2.6],[7.42,3.9,6.2,2.7],[0,-2.9,-2.6,3.2],[3.4,1.6,-7,2.2],[3.6,-.6,-9.4,2.6],[6.4,-.3,-3.4,2.8],[2.6,-.9,-12.6,2.4]]
const poolUniform={value:floods.map(p=>new T.Vector4(...p))}

// Rain on the hull: how wet she is, and the clock the water runs by.
export const rained={value:new T.Vector2()}
// `weave` interlocks plates that share a colour but not a polish, so the pattern appears and
// goes as light slides over the hull. `grid` scores the primary hull into sectors.
export function plated({color=0xffffff,metalness=.12,roughness=.36,clearcoat=.55,contrast=.1,scale=1,tint=0x9fc4dd,weave=0,grid=false}){
  const lamps={value:.5}
  const m=new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat,clearcoatRoughness:.42,specularIntensity:.55})
  m.userData.lamps=lamps
  m.defines={...m.defines,POOLS:floods.length}
  m.customProgramCacheKey=()=>'plated'+[scale,contrast,tint,weave,grid]
  m.onBeforeCompile=shader=>{
    shader.uniforms.pools=poolUniform;shader.uniforms.rained=rained;shader.uniforms.lamps=lamps
    shader.uniforms.sheen0={value:new T.Color(tint)}
    shader.vertexShader='varying vec2 vPlate;varying vec3 vHull;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPlate=uv;vHull=position;')
    const s=scale.toFixed(3),c=contrast.toFixed(3)
    shader.fragmentShader=(pars+'\nuniform vec3 sheen0;uniform vec2 rained;\n'+shader.fragmentShader)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 big=plates(vPlate,vec2(1.9,.95)*${s},.005);
        vec4 fine=plates(vPlate+7.3,vec2(.66,.32)*${s},.0022);
        // Handling marks and thermal bloom, stretched along the airflow.
        float wear=drift(vPlate*vec2(.45,1.9))*.55+drift(vPlate*vec2(1.7,9.))*.3+drift(vPlate*vec2(9.,31.))*.15;
        // Most plates match; some are a tone lighter or darker, like replaced sections.
        float patchy=smoothstep(.62,.66,fine.y)*.55-smoothstep(.3,.26,fine.y)*.35;
        float tone=(big.y-.5)*.7+patchy*(.35+.65*smoothstep(.35,.7,drift(vPlate*.33+4.)));
        diffuseColor.rgb*=1.+tone*${c}+(wear-.5)*.09;
        diffuseColor.rgb*=1.-.42*big.x-.13*fine.x;
        float cloth=(woven(vPlate/(.62*${s}))*.6+woven(vPlate/(.21*${s})+5.)*.4-.5)*${weave.toFixed(3)}*clamp(1.4-fwidth(vPlate.x)*5.,0.,1.);
        diffuseColor.rgb*=1.+cloth*.5;
        ${grid?`// Sector lines, scored in rings and spokes round the hull's own centre.
        vec2 disc=vec2(vHull.x,(vHull.z+6.05)/.83);float reach=length(disc),bearing=atan(disc.x,-disc.y);
        float ringLine=abs(fract(reach/1.16+.31)-.5)*1.16,spoke=abs(fract(bearing/.2618+.5)-.5)*.2618*reach,near=min(ringLine,spoke),soft=fwidth(reach)+.002;
        float score=(1.-smoothstep(.011,.011+soft,near))*clamp(.02/soft,0.,1.);diffuseColor.rgb*=1.-.5*score;
        diffuseColor.rgb+=.045*(1.-smoothstep(.011+soft,.02+soft*2.,near))*(1.-score);`:''}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-cloth*.3-tone*.1+(wear-.5)*.1+big.x*.25,.22,1.);
        if(rained.x>.01){roughnessFactor=mix(roughnessFactor,.16+.2*wear,rained.x*.85);diffuseColor.rgb*=1.-.2*rained.x;}`)
      // Each plate sits a fraction of a degree off true, so reflections break across seams.
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(normal+(vec3(big.y,plateHash(big.zw+9.),plateHash(big.zw+4.))-.5)*.017);
        // Water running aft and down over her plates.
        if(rained.x>.01){vec2 q=vPlate*vec2(1.6,9.)+vec2(rained.y*.9,0.);float w0=drift(q)+.5*drift(q*2.3+4.),e=.05;normal=normalize(normal+vec3(drift(q+vec2(e,0.))+.5*drift((q+vec2(e,0.))*2.3+4.)-w0,drift(q+vec2(0.,e))+.5*drift((q+vec2(0.,e))*2.3+4.)-w0,0.)*.42*rained.x*(1.-smoothstep(.02,.12,fwidth(vPlate.x))));}
        float rimLight=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        diffuseColor.rgb=mix(diffuseColor.rgb,sheen0*diffuseColor.rgb*1.35,rimLight*.7);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float pool=0.;
        for(int i=0;i<POOLS;i++){
          vec3 d=vec3(abs(vHull.x),vHull.yz)-pools[i].xyz;
          float r=dot(d,d)/(pools[i].w*pools[i].w);
          pool+=exp(-r*3.4)*(pools[i].y<0.?1.7:1.);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*pool*lamps;`)
  }
  return m
}

const disc=`varying vec2 at;varying vec3 n,e;void main(){at=position.xy;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`
// Intake dome: charged gas swept round behind glass by turning blades.
export function intake(){
  const uniforms={power:{value:.5},flow:{value:0}}
  return new T.ShaderMaterial({uniforms,vertexShader:disc,fragmentShader:`varying vec2 at;varying vec3 n,e;uniform float power,flow;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4537.5);}
    float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){
      float r=length(at),a=atan(at.y,at.x),face=clamp(dot(normalize(n),normalize(e)),0.,1.);
      float blades=pow(.5+.5*cos(a*9.+flow+r*2.6),3.),gas=v(vec2(a*2.6-flow*.5,r*4.5-flow*.35))*.6+v(vec2(a*6.+flow*.8,r*9.))*.4;
      // Red to the rim, hottest behind the hub, and bright enough to bloom.
      vec3 c=mix(vec3(.5,.018,.012),vec3(2.3,.26,.07),gas*gas*1.7)*(.7+.8*power);
      c*=.6+.6*blades;c+=vec3(2.4,.72,.3)*exp(-r*r*6.)*(.45+power*.8);
      float rim=pow(1.-face,3.);c=c*(.35+.65*face)+vec3(.32,.38,.44)*rim*.5;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
}
// Forward dish: an emitter at the centre of a slotted bowl.
export function dish(){
  const uniforms={power:{value:.5},flow:{value:0}}
  return new T.ShaderMaterial({uniforms,vertexShader:disc,fragmentShader:`varying vec2 at;varying vec3 n,e;uniform float power,flow;
    void main(){
      float r=length(at),a=atan(at.y,at.x),px=fwidth(r)*1.5;
      float slots=smoothstep(.2,.2+px*9.,abs(fract(a*24./6.2832)-.5)*2.*(.35+r)),rings=smoothstep(.0,px,abs(fract(r*7.)-.5)*.143-.012);
      vec3 metal=vec3(.2,.115,.06)*(.5+.6*slots)*rings;
      float pulse=.88+.12*sin(flow*2.-r*14.),glow=exp(-r*r*5.2);
      vec3 c=metal*(.35+1.5*glow)+vec3(.16,.5,1.)*glow*pulse*(.55+1.1*power)+vec3(.7,.9,1.)*exp(-r*r*70.)*(1.+power);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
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
