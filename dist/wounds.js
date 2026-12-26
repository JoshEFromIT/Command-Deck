// Draws what structure.js records. The hull shader cuts ragged holes where the plating has
// gone and chars the metal round them; behind each hole are torn decks and compartments;
// bent plates stand at the edge; air, sparks, debris and people pour out until it is sealed.
import {T,V,group,mesh,finish,lit,rng,screenColor} from './art.js'
import {skin} from './skin.js'
import {capacity,bend} from './structure.js'
import {ring,ringAt,thickness,saucerAt} from './hullform.js'
import {piece,copyMesh} from './breakup.js'

const vec4s=()=>Array.from({length:capacity},()=>new T.Vector4())
// spot: centre and radius. face: outward normal and heat. state: open hole, venting, field, age.
// slash: which way a gash runs, and how much of its length is stretched; nothing for a round hole.
const shared={spot:{value:vec4s()},face:{value:vec4s()},state:{value:vec4s()},slash:{value:vec4s()},wounds:{value:0},clock:{value:0},
// gone: how freshly each ring quarter broke away, 0 while it is whole. only: the piece to keep.
 gone:{value:[0,0,0]},only:{value:0}}
// The way the ship is moving through air, and how hot her plating has become.
export const wind={into:{value:new T.Vector3(0,0,-1)},seared:{value:0}}
const quarters=['bow','port','starboard']
const pars=`
uniform vec4 spot[${capacity}],face[${capacity}],state[${capacity}],slash[${capacity}];uniform int wounds,only;uniform float clock,gone[3],seared;uniform vec3 into;
float grit3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float shred(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(grit3(i),grit3(i+vec3(1,0,0)),f.x),mix(grit3(i+vec3(0,1,0)),grit3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(grit3(i+vec3(0,0,1)),grit3(i+vec3(1,0,1)),f.x),mix(grit3(i+vec3(0,1,1)),grit3(i+1.),f.x),f.y),f.z);}
// How far a place is from the middle of a wound, measured in the wound's own size and shape.
float off(vec3 p,int i){vec3 d=p-spot[i].xyz;d-=slash[i].xyz*dot(d,slash[i].xyz)*slash[i].w;return length(d)/spot[i].w;}
// Which quarter of the ring a point is on: 1 bow, 2 port, 3 starboard, 0 for the rest of the
// ship. rag frays the line and slip moves it, which finds the points close to a break.
int quarter(vec3 p,float rag,float slip){
  float across=(p.z+6.05)/.83,side=abs(p.x),r=length(vec2(p.x,across));
  if(p.y<-.5||r>10.1||side<2.45+rag*1.1+slip&&p.z>-11.6)return 0;
  float a=atan(p.x,-across)+rag*.19;
  return abs(a)<.72+slip*.11?1:a<0.?2:3;
}
float broken(int k){return k==1?gone[0]:k==2?gone[1]:k==3?gone[2]:0.;}
`
// Adds holes, charring and hot edges to any material. The object's own coordinates must be
// the ship's, which holds for everything baked into the hull.
export function woundable(material){
 material.userData.hull=true
 const before=material.onBeforeCompile?.bind(material),key=material.customProgramCacheKey?.bind(material)
 material.customProgramCacheKey=()=>'wound'+(key?.()??'')
 material.onBeforeCompile=(shader,renderer)=>{
   before?.(shader,renderer)
   Object.assign(shader.uniforms,shared,wind)
   shader.vertexShader='varying vec3 vWound;\n'+shader.vertexShader.replace(/void main\(\)\s*\{/,m=>m+'vWound=position;\n#ifdef USE_INSTANCING\nvWound=(instanceMatrix*vec4(position,1.)).xyz;\n#endif\n')
   shader.fragmentShader='varying vec3 vWound;\n'+pars+shader.fragmentShader.replace(/void main\(\)\s*\{/,m=>m+`
    float charred=0.,ember=0.,bare=0.;
    if(only>0||gone[0]+gone[1]+gone[2]>0.){
      float rag=shred(vWound*1.7)*.6+shred(vWound*6.)*.3+shred(vWound*19.)*.1-.5;
      int own=quarter(vWound,rag,0.);
      if(only>0?own!=only:broken(own)>0.)discard;
      // Close to a break the metal is scorched, and glows while it is fresh.
      int by=quarter(vWound,rag,.5),bz=quarter(vWound,rag,-.5),cy=quarter(vWound,rag,.13),cz=quarter(vWound,rag,-.13);
      float heat=max(max(broken(by),broken(bz)),only>0?broken(own):0.);
      if((by!=own||bz!=own)&&heat>0.)charred=.8;
      if((cy!=own||cz!=own)&&heat>0.)ember=heat*heat*smoothstep(.3,.7,shred(vWound*8.+clock*.2));
    }
    for(int i=0;i<wounds;i++){
      float q=off(vWound,i);
      if(q>3.)continue;
      float rag=shred(vWound*5.5+float(i))*.62+shred(vWound*15.)*.3+shred(vWound*41.)*.12,edge=q-(.55+rag*.6);
      if(state[i].x>.5&&edge<0.)discard;
      float cut=step(.01,slash[i].w),soot=smoothstep(2.7,1.1,q+rag*.9)*.96;
      // Scraped, not burnt: paint gone in long lines, bright metal between black grooves.
      if(cut>.5){vec3 g=vWound-slash[i].xyz*dot(vWound,slash[i].xyz)*.95;float line=shred(g*vec3(17.,29.,17.)+float(i)*7.)*.6+shred(g*vec3(41.,67.,41.))*.4,by=smoothstep(2.9,1.25,q+rag*.8);
        bare=max(bare,by*smoothstep(.44,.58,line));soot=max(soot*.35,by*smoothstep(.46,.34,line)*.85);soot=max(soot,smoothstep(1.35,.9,q+rag*.3)*.9);}
      charred=max(charred,soot);
      ember=max(ember,face[i].w*face[i].w*smoothstep(min(.17,.1/spot[i].w),0.,edge)*smoothstep(.42,.72,shred(vWound*7.+clock*.12))*smoothstep(-.1,.5,shred(vWound*1.3+3.)-max(0.,spot[i].w-1.2)*.22)*(.5+.9*shred(vWound*23.+clock*.7)));
    }`)
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.41,.425)*(.75+.5*shred(vWound*31.)),bare*.85)*mix(1.,.09,charred);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,bare),.95,charred);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(shred(vWound*3.1),shred(vWound*3.1+9.),shred(vWound*3.1+5.))-.5)*1.1*charred);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(3.4,.75,.12)*ember;\nif(seared>.01){vec3 out0=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float t=seared*(pow(max(dot(out0,into),0.),1.6)+.12*max(0.,1.+dot(out0,into)))*(.55+.8*shred(vWound*.9)*shred(vWound*3.7)*2.);totalEmissiveRadiance+=mix(vec3(.5,.02,.0),mix(vec3(2.1,.36,.03),vec3(3.4,1.9,.7),smoothstep(.7,1.4,t)),smoothstep(.12,.75,t))*smoothstep(.03,.5,t);}')
 }
 return material
}
// What shows through a hole. Behind the skin the ship is a grid of rooms; each sight line is
// followed from wall to wall through it, and the blast has cleared a rough bowl out of the
// middle. So decks end in the air, bulkheads are bitten through, and the view shifts as the
// camera moves, whatever the size of the hole.
const inner=(only=0)=>new T.ShaderMaterial({uniforms:{...shared,only:{value:only}},
 vertexShader:'varying vec3 vWound,from;void main(){vWound=position;from=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:pars+`varying vec3 vWound,from;
  float rnd(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
  void main(){
    int own=quarter(vWound,0.,0.);if(only>0?own!=only:broken(own)>0.)discard;
    float reach=9.,next=9.;int a=0,b=0;
    for(int i=0;i<wounds;i++){float q=off(vWound,i);if(q<reach){next=reach;b=a;reach=q;a=i;}else if(q<next){next=q;b=i;}}
    if(reach>1.6)discard;
    if(next>=4.)b=a;vec4 A=spot[a];float heat=face[a].w,wide=A.w;
    vec3 v=normalize(vWound-from),size=vec3(.94,.46,1.06),p=(vWound+vec3(.31,.13,.27))/size,d=v/size;
    d=mix(d,vec3(1e-4),vec3(lessThan(abs(d),vec3(1e-4))));
    vec3 way=sign(d),cell=floor(p),gap=abs(1./d),to=(cell+max(way,0.)-p)/d,h=vWound,room=cell,N=vec3(0.);
    float t=0.,edge=1.;bool hit=false;
    for(int k=0;k<16;k++){
      room=cell;
      if(to.x<to.y&&to.x<to.z){t=to.x;to.x+=gap.x;cell.x+=way.x;N=vec3(-way.x,0.,0.);}
      else if(to.y<to.z){t=to.y;to.y+=gap.y;cell.y+=way.y;N=vec3(0.,-way.y,0.);}
      else{t=to.z;to.z+=gap.z;cell.z+=way.z;N=vec3(0.,0.,-way.z);}
      h=vWound+v*t;if(t>5.5)break;
      // Not every bulkhead is there: rooms run together into larger ones.
      if(N.y==0.&&rnd(max(room,cell)*vec3(1.,1.,1.)+N*N*3.)<.3)continue;
      float q=min(off(h,a),off(h,b));
      edge=q-(.5+.52*shred(h*vec3(3.1,2.,3.1))+.16*shred(h*13.));
      if(edge>0.){hit=true;break;}
    }
    if(!hit){gl_FragColor=vec4(.004,.005,.007,1.);
      #include <colorspace_fragment>
      return;}
    vec3 f=fract((h+vec3(.31,.13,.27))/size);float id=rnd(room),id2=rnd(room+7.),flick=step(.3,fract(sin(floor(clock*11.+id*50.)*12.9)*437.));
    // Decks are plated, overheads carry ducts, walls have frames, doors and lockers.
    vec3 c;
    if(N.y>.5)c=vec3(.13,.135,.14)*(.8+.35*shred(h*9.))*(.86+.14*step(.05,fract(h.x*3.2))*step(.05,fract(h.z*3.2)));
    else if(N.y<-.5)c=vec3(.075,.08,.088)*(.6+.7*step(.55,fract((id<.5?h.x:h.z)*5.)));
    else{float run=N.x!=0.?h.z:h.x,frame=step(.1,fract(run*3.1+id));c=vec3(.15,.16,.175)*(.62+.38*frame);
      float door=step(abs(fract(run*1.07+id2)-.5),.13)*step(f.y,.72);c=mix(c,vec3(.05,.058,.07),door*step(.4,id2));c*=.75+.25*step(.12,f.y);c*=.9+.3*shred(h*7.);}
    // Light: what comes in through the hole, the fire in it, and the lamps still burning.
    vec3 seat=A.xyz-face[a].xyz*wide*.32,l=seat-h;float far=length(l)/wide,fall=1./(1.+far*far*3.2);
    float beat=.75+.25*sin(clock*9.+A.x)*sin(clock*5.3);
    vec3 light=vec3(.95,1.02,1.15)*(.3+.7*max(0.,dot(N,normalize(face[a].xyz+vec3(-.4,.3,-.5)))))*exp(-t*.8);
    light+=vec3(2.9,.85,.2)*heat*heat*beat*fall*(.3+.7*max(0.,dot(N,normalize(l))));
    float lit=step(id,.24)*(.3+.7*flick);vec3 lampAt=(room+vec3(.5,.93,.5))*size-vec3(.31,.13,.27),q=h-lampAt;
    light+=mix(vec3(.75,.9,1.15),vec3(1.2,.85,.5),step(.6,id2))*lit*1.5/(1.+dot(q,q)*16.);
    float burn=step(.87,id2)*heat;light+=vec3(2.6,.7,.12)*burn*(.5+.5*flick)*(1.-f.y*.6);
    float soot=smoothstep(.5,.0,edge);c*=light*mix(1.,.32,soot);
    c+=vec3(.7,.9,1.1)*lit*step(N.y,-.5)*step(abs(f.x-.5),.2)*step(abs(f.z-.5),.09)*1.2;
    // Bitten edges: bright torn metal, still glowing while the fire is fresh.
    float torn=1.-smoothstep(.0,.05/wide+.015,edge);c=mix(c,vec3(.16,.165,.17)*(.4+shred(h*23.))*(light*.5+.12),torn*.8);
    c+=vec3(2.6,.5,.07)*(1.-smoothstep(.0,.022,edge))*heat*heat*smoothstep(.5,.8,shred(h*2.6+clock*.03))*shred(h*19.);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`})
// The open end left by a break: the whole ship in cross-section. Long decks run across it with
// rooms of every width between them, seen in depth; most are dark and a few still have power.
const cutaway=()=>new T.ShaderMaterial({uniforms:shared,side:T.DoubleSide,
 vertexShader:'varying vec2 at;varying vec3 eye,n,where;void main(){at=uv;where=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',
 fragmentShader:pars+`varying vec2 at;varying vec3 eye,n,where;
  float rnd(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
  void main(){
    float fresh=max(gone[0],max(gone[1],gone[2]));const float H=.235,D=1.7;
    vec3 dx=dFdx(-eye),dy=dFdy(-eye);vec2 ux=dFdx(at),uy=dFdy(at);float det=ux.x*uy.y-ux.y*uy.x;
    vec3 t=normalize((dx*uy.y-dy*ux.y)*sign(det)),b=normalize((dy*ux.x-dx*uy.x)*sign(det)),v=normalize(-eye);
    vec3 ray=vec3(dot(v,t),dot(v,b),max(.08,dot(v,-n*sign(dot(n,eye)))));
    // The break is not flat: bays are torn back by different depths.
    float rough=shred(vec3(at*1.3,3.))*.55+shred(vec3(at*vec2(4.,7.),1.))*.3;vec2 q=at+ray.xy/ray.z*rough*.5;
    float deck=floor(q.y/H),up=fract(q.y/H)*H;
    // Bulkheads stand at uneven intervals, different on every deck.
    float w=1.15+.9*rnd(vec2(deck,1.)),shift=rnd(vec2(deck,2.))*w,room=floor((q.x+shift)/w),x=q.x+shift-room*w;
    vec3 far3=vec3((ray.x>0.?w-x:-x)/ray.x,(ray.y>0.?H-up:-up)/ray.y,D/ray.z);float d=min(far3.x,min(far3.y,far3.z));
    vec3 hit=vec3(x,up,0.)+ray*d;float id=rnd(vec2(room,deck)),id2=rnd(vec2(room+7.,deck)),z=hit.z;
    vec3 c;
    if(d==far3.y)c=ray.y<0.?vec3(.1,.105,.11)*(.8+.2*step(.06,fract(z*3.))):vec3(.05,.055,.062)*(.7+.6*step(.75,fract(z*2.4)));
    else if(d==far3.x)c=vec3(.085,.09,.1)*(.75+.35*step(.5,fract(z*2.2+id)));
    else c=vec3(.07,.076,.086)*(.7+.5*step(.4,fract(hit.x*2.7+id)))*(hit.y<.05?.6:1.);
    // Furniture and machinery: dark shapes standing on the back half of the deck.
    float bulk=rnd(vec2(floor(hit.x*7.),deck+room*3.));if(d==far3.z&&hit.y<bulk*.15)c*=.3;
    // One lamp in some rooms, failing; fire in a few. Light falls off through the room.
    vec3 lampAt=vec3(w*(.25+.5*id2),H*.92,.45+.7*id),away=hit-lampAt;float near=1./(1.+dot(away,away)*34.);
    float live=step(id,.2)*(.35+.65*id2),flick=.55+.45*step(.3,rnd(vec2(floor(clock*9.+id*40.),id)));
    float burn=step(.86,id2)*fresh*(.6+.4*sin(clock*9.+id*30.)*sin(clock*5.3+id*11.));
    vec3 light=vec3(.03,.036,.045)*exp(-z*1.6)+vec3(.75,.9,1.1)*live*flick*near*1.5+vec3(1.8,.6,.13)*burn*near*2.2;
    c*=light*3.4;c+=vec3(.8,.95,1.1)*live*flick*smoothstep(.07,.0,abs(away.z))*smoothstep(.2,.15,abs(away.x))*step(H*.9,hit.y)*1.3;
    // The cut edges: deck plates with their beams under them, and thinner bulkheads.
    float fray=shred(vec3(at*vec2(9.,3.),5.)),slab=smoothstep(.03+.018*fray,.022,up)+smoothstep(.0,.006,up-H+.012);
    float beam=step(up,.052)*step(.62,fract(q.x*5.3+deck*.37)),wall=smoothstep(.013,.007,x)*step(.25,id);
    float metal=clamp(slab+beam*.8+wall,0.,1.);vec3 steel=vec3(.085,.09,.096)*(.45+.9*shred(vec3(at*21.,2.)));
    c=mix(c,steel*(.55+.45*smoothstep(-.2,.6,n.y+.4)),metal);
    float glow=smoothstep(.54,.78,shred(vec3(at*vec2(.8,1.7),9.)))*smoothstep(.35,.75,shred(vec3(at*17.,4.)));
    c+=vec3(2.4,.5,.08)*metal*glow*fresh*fresh;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`})
// A torn plate: rises from the hull at its root, then curls out and back.
function petal(){
 const pos=[],idx=[],rows=5
 for(let i=0;i<=rows;i++){const t=i/rows,w=(.36-.26*t)*(1+.35*Math.sin(t*9)),y=.72*t-.22*t*t,z=-.62*t+.95*t*t;pos.push(-w,y,z,w*(1-.4*t),y+.03*Math.sin(t*7),z)}
 for(let i=0;i<rows;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const flat=g.toNonIndexed();flat.computeVertexNormals();return flat
}
// A person, seen from far enough away that a silhouette is all there is.
function figure(){
 const parts=[[0,.5,0,.13,.42],[0,.93,0,.1,.04],[-.2,.62,.05,.045,.36,.7],[.2,.6,-.05,.045,.36,-.9],[-.09,.05,.06,.06,.42,.25],[.09,.07,-.06,.06,.42,-.3]],pos=[],nor=[]
 for(const [x,y,z,r,h,lean=0] of parts){const g=new T.CapsuleGeometry(r,h,3,8).toNonIndexed();g.rotateZ(lean);g.translate(x,y,z);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g
}
// A cut through the saucer along a line in plan: an upright face from the lower skin to the upper.
function section(line,inset=.03){
 const pos=[],uv=[],nor=[],idx=[];let run=0,last
 line.slice(1).forEach((to,i)=>{
   const from=line[i],[dx,dz]=[to[0]-from[0],to[1]-from[1]],long=Math.hypot(dx,dz),n=Math.max(2,Math.ceil(long/.14));last=null
   for(let j=0;j<=n;j++){
     const x=from[0]+dx*j/n,z=from[1]+dz*j/n,t=thickness(x,z);if(!t){last=null;continue}
     const k=pos.length/3;pos.push(x,t[0]-inset,z,x,t[1]+inset,z);uv.push(run+long*j/n,t[0],run+long*j/n,t[1]);nor.push(-dz/long,0,dx/long,-dz/long,0,dx/long)
     if(last!==null)idx.push(last,last+1,k,k,last+1,k+1);last=k
   }
   run+=long
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);return g
}
// Where the saucer breaks, for one beam: across the ring between bow and flank, and along the
// spine. `gap` moves the face to one side of the break or the other, clear of its ragged edge.
const radial=(a,side)=>[saucerAt(side*a,9.36),saucerAt(side*a,2.5/Math.sin(a))]
const flank=(x,side)=>[[side*x,-8.5],[side*x,1.5]],notch=(x,z,side)=>[[side*x,-8.3],[side*x,z],[0,z]]
// Saucer quarters break away as real pieces of the hull. Each has a centre to turn about and a
// heading; `from` is where wreckage scatters; `cuts` are the faces it leaves open.
const parts={
 bow:{k:1,at:[0,.9,-12.4],dir:[.05,.22,-1],spin:[-.05,.02,.07],from:[-.64,.64],cuts:[-1,1].flatMap(e=>[radial(.64,e),notch(2.72,-11.86,e)])},
 port:{k:2,at:[-7.6,.9,-4],dir:[-1,.12,-.22],spin:[.03,.05,.09],from:[-.8,-2.78],cuts:[radial(.8,-1),flank(2.72,-1)]},
 starboard:{k:3,at:[7.6,.9,-4],dir:[1,-.1,-.3],spin:[.04,-.06,-.08],from:[.8,2.78],cuts:[radial(.8,1),flank(2.72,1)]}}
export function ringBreaks(hull){
 const open=cutaway(),made={},fixed=[]
 // What each break exposes on the hull that stays: [when it shows, face].
 const expose=(when,line)=>{const o=mesh(hull,section(line),open);o.castShadow=o.receiveShadow=false;o.visible=false;fixed.push([when,o])}
 for(const side of [-1,1]){
   const me=side<0?1:2
   expose(g=>g[0]&&!g[me],radial(.8,side));expose(g=>!g[0]&&g[me],radial(.64,side));expose(g=>g[me],flank(2.2,side));expose(g=>g[0],notch(2.2,-11.35,side))
 }
 const build=name=>{
   const {k,at,cuts}=parts[name],g=group(hull),body=group(g),list=[],paints=new Map();body.position.set(...at.map(v=>-v))
   hull.traverse(o=>{if(o.isMesh&&o.material.userData.hull&&!o.material.isShaderMaterial&&!o.userData.shard&&!o.parent.userData.engine)list.push(o)})
   for(const o of list){let m=paints.get(o.material);if(!m)paints.set(o.material,m=piece(o.material,k));const q=copyMesh(o,m);q.userData.shard=true;body.add(q)}
   for(const line of cuts){const o=mesh(body,section(line),open);o.userData.shard=true;o.castShadow=false}
   return {g,paints}
 }
 return (frame,air)=>{
   quarters.forEach((name,i)=>{
     const at=frame.shed[name],since=at?frame.t-at:-1,{dir,spin,at:centre}=parts[name]
     shared.gone.value[i]=since<0?0:.02+Math.exp(-since*.07)
     if(since<0){const o=made[name];if(o){o.g.visible=false;if(o.fell){o.fell=false;hull.add(o.g)}}return}
     const o=made[name]??=build(name);if(!o.fell)o.g.visible=since<70
     for(const [from,to] of o.paints)to.color.copy(from.color)
     // In air it falls, and belongs to the land from then on.
     if(!o.fell&&air?.drop&&since<.4){o.g.position.set(...centre);o.g.rotation.set(0,0,0);o.fell=true;air.drop(o.g,{dir,size:5.4,spin:spin.map(v=>v*7)})}
     if(o.fell)return
     // It hangs for a moment on its last frames, then goes.
     const t=Math.max(0,since-.5),go=.16*t+.05*t*t/(1+t*.05)
     o.g.position.set(...centre.map((v,j)=>v+dir[j]*(.25*Math.min(1,since*2)+go*2.2)));o.g.rotation.set(spin[0]*t,spin[1]*t,spin[2]*t)
   })
   const gone=quarters.map(k=>!!frame.shed[k])
   for(const [when,o] of fixed)o.visible=!!when(gone)
 }
}
const GAS=2100,CHUNKS=260,PEOPLE=26,BOATS=24,PETALS=13,tall=.052
// Lifeboats: a hatch blows, the boat burns hard for a few seconds, then it coasts away with its
// lamp turning. The boat is an instanced shell; its flame and lamp are one point each.
function lifeboats(root){
 const shell=new T.InstancedMesh(new T.CapsuleGeometry(.085,.13,3,10),finish(0xaeb8c2,.35,.5),BOATS),lights=new T.BufferGeometry(),at=new Float32Array(BOATS*6),tone=new Float32Array(BOATS*8)
 lights.setAttribute('position',new T.BufferAttribute(at,3));lights.setAttribute('tone',new T.BufferAttribute(tone,4))
 const glow=new T.Points(lights,new T.ShaderMaterial({uniforms:{scale:{value:600}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'attribute vec4 tone;uniform float scale;varying vec3 hue;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;hue=tone.rgb;gl_PointSize=min(90.,max(2.,scale*tone.w/-p.z));}',
  fragmentShader:`varying vec3 hue;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(hue*(pow(max(0.,1.-d),3.)*.8+exp(-d*d*40.)*1.6),1.);${screenColor}}`}))
 for(const o of [shell,glow]){o.frustumCulled=false;o.visible=false;root.add(o)}
 const list=[],m=new T.Matrix4(),q=new T.Quaternion(),up=V(0,1,0),one=V(1,1,1),rand=rng(4417)
 return {launch({p,out,n}){for(let i=0;i<Math.ceil(n/2);i++){if(list.length>=BOATS)list.shift();const dir=V(...out).add(V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.5)).normalize();list.push({at:V(...p),dir,v:.6,age:0,k:rand()})}},
  update(dt,height){
   shell.visible=glow.visible=list.length>0;if(!list.length)return
   glow.material.uniforms.scale.value=height;at.fill(0);tone.fill(0)
   for(let i=list.length-1;i>=0;i--)if((list[i].age+=dt)>50)list.splice(i,1)
   list.forEach((o,i)=>{
     const burn=o.age<4?1:Math.max(0,1-(o.age-4)*.8);o.v+=burn*1.5*dt;o.at.addScaledVector(o.dir,o.v*dt)
     const s=Math.min(1,o.age*4);shell.setMatrixAt(i,m.compose(o.at,q.setFromUnitVectors(up,o.dir),one.set(s,s,s)))
     const tail=o.at.clone().addScaledVector(o.dir,-.24),beat=Math.max(0,Math.sin(o.age*4+o.k*9))**14;at.set([...tail,...o.at],i*6)
     const f=burn*(.8+.3*Math.sin(o.age*61));tone.set([.55*f,.8*f,1.3*f,.75, 1.5*beat,.25*beat,.12*beat,.5],i*8)
   })
   shell.count=list.length;lights.setDrawRange(0,list.length*2);shell.instanceMatrix.needsUpdate=lights.attributes.position.needsUpdate=lights.attributes.tone.needsUpdate=true
 }}
}
export function wreckage(hull,shells){
 const rand=rng(9124),root=group(hull),guts=inner(),liners=shells.map(([s,options,parent=root])=>{const o=mesh(parent,skin(s,{...options,gap:-.07,lip:0,round:0}),guts);o.castShadow=o.receiveShadow=false;o.visible=false;return o})
 const burnt=finish(0x23262a,.75,.55,{side:T.DoubleSide}),torn=new T.InstancedMesh(petal(),burnt,capacity*PETALS),beams=new T.InstancedMesh(new T.BoxGeometry(.05,1,.05),burnt,capacity*4)
 const chunks=new T.InstancedMesh(new T.TetrahedronGeometry(1).scale(1,.35,.7),burnt,CHUNKS),people=new T.InstancedMesh(figure(),finish(0x5d7896,.05,.8),PEOPLE)
 for(const o of [torn,beams,chunks,people]){o.count=0;o.frustumCulled=false;o.castShadow=o!==people;root.add(o)}
 const boats=lifeboats(root)
 // Air freezes as it escapes. Every particle is a function of the clock; nothing is simulated.
 const seed=new Float32Array(GAS*4);for(let i=0;i<GAS;i++)seed.set([i%capacity,rand(),rand(),rand()],i*4)
 const cloud=new T.BufferGeometry();cloud.setAttribute('position',new T.BufferAttribute(new Float32Array(GAS*3),3));cloud.setAttribute('seed',new T.BufferAttribute(seed,4))
 const gas=new T.Points(cloud,new T.ShaderMaterial({uniforms:{...shared,scale:{value:600},gust:{value:new T.Vector4()}},transparent:true,depthWrite:false,
  vertexShader:`uniform vec4 gust;attribute vec4 seed;uniform vec4 spot[${capacity}],face[${capacity}],state[${capacity}],slash[${capacity}];uniform int wounds;uniform float clock,scale;varying float alpha;varying vec3 hue;
   void main(){int i=int(seed.x);gl_Position=vec4(2.,2.,2.,1.);alpha=0.;gl_PointSize=1.;if(i>=wounds)return;
    float strength=state[i].y,spark=step(.86,seed.w),age=fract(clock*mix(.55,1.3,seed.y)*mix(1.,1.6,spark)+seed.z);
    if(strength<.01&&spark<.5)return;if(spark>.5&&face[i].w<.25&&strength<.01)return;
    vec3 n=face[i].xyz,a=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0))),b=cross(n,a);float turn=seed.w*97.+seed.y*31.,cone=sqrt(seed.y)*mix(.34,.8,spark);
    vec3 dir=normalize(n+(a*cos(turn)+b*sin(turn))*cone);float r=spot[i].w;
    vec3 at=spot[i].xyz+(a*cos(turn)+b*sin(turn))*r*.5*seed.z+slash[i].xyz*(seed.y-.5)*1.5*r*(1./(1.-slash[i].w)-1.)+dir*(1.-pow(1.-age,1.7))*mix(4.6,3.2,spark)*r*mix(.6,1.,strength);
    // In air it is smoke: blown back along her as it rises, and growing.
    at+=gust.xyz*age*age*(spark>.5?.5:1.);float smoky=gust.w*(1.-spark);
    vec4 p=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=min(190.,scale*(spark>.5?.028:mix(.1,.95,age)*r*(1.+smoky*1.6*age))/-p.z);
    alpha=spark>.5?(1.-age):strength*.075*pow(1.-age,1.4)*smoothstep(0.,.05,age);hue=spark>.5?mix(vec3(1.,.8,.45),vec3(1.,.3,.05),age)*2.6:mix(vec3(.95,.98,1.),vec3(.62,.76,.92),age);
    if(smoky>0.){hue=mix(hue,mix(vec3(.9,.3,.06)*face[i].w*face[i].w*2.,vec3(.05,.048,.046),smoothstep(0.,.3,age)),smoky);alpha*=mix(1.,3.4,smoky);}}`,
  fragmentShader:`varying float alpha;varying vec3 hue;void main(){if(alpha<.003)discard;float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(hue,alpha*pow(max(0.,1.-d),1.4));${screenColor}}`}))
 gas.frustumCulled=false;gas.renderOrder=6;root.add(gas)
 // Containment: a sheet of light across the hole, brightest where it meets the metal.
 const field=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{clock:shared.clock},
  vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 at;uniform float clock;void main(){float r=length(at);if(r>1.)discard;vec2 q=at*7.;float net=max(smoothstep(.42,.5,abs(fract(q.x+q.y*.577)-.5)),max(smoothstep(.42,.5,abs(fract(q.x-q.y*.577)-.5)),smoothstep(.42,.5,abs(fract(q.y*1.154)-.5))));
   float wave=.5+.5*sin(r*16.-clock*4.);gl_FragColor=vec4(vec3(.3,.68,1.)*(.06+.22*pow(r,5.)+net*.1*wave),1.);${screenColor}}`}),sheets=new T.InstancedMesh(new T.CircleGeometry(1,40),field,capacity)
 sheets.count=0;sheets.frustumCulled=false;sheets.renderOrder=5;root.add(sheets)

 const m=new T.Matrix4(),q=new T.Quaternion(),lean=new T.Quaternion(),e=new T.Euler(),up=V(0,1,0),fwd=V(0,0,1),flying=[],folk=[]
 let layout='',seen=-1
 const throwOut=(list,limit,w,n,make)=>{for(let i=0;i<n;i++){if(list.length>=limit)list.shift();const N=V(...w.n),d=V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.9);list.push({at:V(...w.p).addScaledVector(d,w.r*.7),v:N.clone().addScaledVector(d,1.1).normalize().multiplyScalar(make.speed*(.5+rand())),turn:e.set(rand()*6,rand()*6,0)&&new T.Quaternion().setFromEuler(e),spin:V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(make.spin),size:make.size*(.5+rand()),life:make.life})}}
 function arrange(wounds){
   let a=0,b=0,c=0
   wounds.forEach((o,i)=>{
     if(!o.deep||o.sealed==='gone')return
     const w={...o,r:o.show}
     const long=(w.along?w.long:1)-1,L=w.along?V(...w.along):null,drawn=v=>L?v.addScaledVector(L,v.dot(L)*long):v
     const N=V(...w.n),X=V(0,0,1).cross(N);if(X.lengthSq()<.02)X.set(1,0,0);X.normalize();const Y=N.clone().cross(X),k=bend[w.section]||0
     for(let j=0;j<PETALS;j++){
       const t=(j+rng(w.id*31+j)()*.7)/PETALS*Math.PI*2,r=w.r*(.78+.2*rng(w.id*7+j)()),u=Math.cos(t)*r,v=Math.sin(t)*r
       const at=V(...w.p).add(drawn(V().addScaledVector(X,u).addScaledVector(Y,v))).addScaledVector(N,-k*u*u-.02),out=X.clone().multiplyScalar(-Math.cos(t)).addScaledVector(Y,-Math.sin(t))
       const side=N.clone().cross(out);m.makeBasis(side,N,side.clone().cross(N));q.setFromRotationMatrix(m);const s=w.r*(.34+.34*rng(w.id*3+j)())
       torn.setMatrixAt(a++,m.compose(at,q,V(s,s*(.7+.8*rng(w.id+j*5)()),s)))
     }
     for(let j=0;j<4;j++){
       const t=rng(w.id*13+j)()*6.28;q.setFromUnitVectors(up,N);lean.setFromEuler(e.set(1.1*rng(w.id+j)()-.2,t,1.2*rng(w.id+j*3)()-.6));q.multiply(lean)
       beams.setMatrixAt(b++,m.compose(V(...w.p).add(drawn(V().addScaledVector(X,Math.cos(t)*w.r*.55).addScaledVector(Y,Math.sin(t)*w.r*.55))).addScaledVector(N,-w.r*.12),q,V(1,w.r*(.5+.6*rng(w.id*5+j)()),1)))
     }
     if(w.sealed==='field'){if(L)q.setFromRotationMatrix(m.makeBasis(L,N.clone().cross(L),N));else q.setFromUnitVectors(fwd,N);sheets.setMatrixAt(c++,m.compose(V(...w.p).addScaledVector(N,-.03),q,V(w.r*1.02*(1+long),w.r*1.02,1)))}
   })
   torn.count=a;beams.count=b;sheets.count=c;torn.instanceMatrix.needsUpdate=beams.instanceMatrix.needsUpdate=sheets.instanceMatrix.needsUpdate=true
 }
 const drift=(list,object,dt,air)=>{
   for(let i=list.length-1;i>=0;i--)if((list[i].life-=dt*(air?2.4:1))<0)list.splice(i,1)
   list.forEach((o,i)=>{if(air){const k=1-Math.exp(-dt*(.25+.03/(o.size+.02)));o.v.addScaledVector(air.down,1.64*dt);for(const j of 'xyz')o.v[j]+=(air.wind[j]-o.v[j])*k}
     o.at.addScaledVector(o.v,dt);q.setFromEuler(e.set(o.spin.x*dt,o.spin.y*dt,o.spin.z*dt));o.turn.premultiply(q);const s=o.size*Math.min(1,o.life/2);object.setMatrixAt(i,m.compose(o.at,o.turn,V(s,s,s)))})
   object.count=list.length;if(list.length)object.instanceMatrix.needsUpdate=true
 }
 // `air` says which way is down and how the wind goes past her. In space there is none.
 return {root,update(frame,dt,height,air=null){
   const list=frame.wounds.slice(0,capacity),open=list.some(w=>w.deep)
   shared.wounds.value=list.length;shared.clock.value=(shared.clock.value+dt)%1000;gas.material.uniforms.scale.value=height;const g=gas.material.uniforms.gust.value;if(air)g.set(air.wind.x*.42-air.down.x*1.4,air.wind.y*.42-air.down.y*1.4,air.wind.z*.42-air.down.z*1.4,air.thick);else g.set(0,0,0,0)
   // A hole burns open over its first seconds instead of appearing whole.
   list.forEach((w,i)=>{w.show=w.r*(1-.72*Math.exp(-(frame.t-w.born)*.62));shared.spot.value[i].set(...w.p,w.show);shared.face.value[i].set(...w.n,w.heat);if(w.along)shared.slash.value[i].set(...w.along,1-1/w.long);else shared.slash.value[i].set(0,0,0,0);const was=shared.state.value[i],venting=w.deep&&!w.sealed?1:0;was.x=w.deep||w.sealed==='field'?1:0;was.y+=(venting-was.y)*-Math.expm1(-dt*(venting?6:1.6))})
   for(let i=list.length;i<capacity;i++)shared.state.value[i].set(0,0,0,0)
   liners.forEach(o=>o.visible=open);gas.visible=list.length>0
   const key=list.map(w=>[w.id,(w.show*12|0),w.deep,w.sealed]).join();if(key!==layout){layout=key;arrange(list)}
   for(const event of frame.events)if(event.id>seen){
     seen=event.id;if(frame.t-event.t>1)continue
     const w=event.wound||event.p&&{p:event.p,n:event.n,r:.5*event.scale}
     if(event.kind==='torn'&&parts[event.section])for(const a of parts[event.section].from)throwOut(flying,CHUNKS,{p:ring.point(...ringAt(a,.25)),n:[0,.8,0],r:2.6},26,{speed:1.3,spin:4,size:.17,life:22})
     if(event.kind==='lifeboat')boats.launch(event)
     if(!w)continue
     if(event.kind==='blast')throwOut(flying,CHUNKS,w,7,{speed:2.1,spin:6,size:.07*event.scale,life:12})
     // A great hole throws out whole frames and plates, and keeps shedding small stuff.
     if(event.kind==='breach')throwOut(flying,CHUNKS,w,w.r>1.35?64:20,{speed:1.5,spin:5,size:.09*Math.min(1.5,w.r)+.02,life:w.r>1.35?34:16})
     if(event.kind==='breach'&&w.r>1.35)throwOut(flying,CHUNKS,w,9,{speed:.8,spin:1.6,size:.46,life:44})
     if(event.kind==='scorch')throwOut(flying,CHUNKS,w,5,{speed:1.1,spin:6,size:.03,life:7})
     if(event.kind==='lost'||event.kind==='hurt'&&w.deep&&event.killed)throwOut(folk,PEOPLE,w,event.kind==='lost'?event.n:Math.ceil(event.killed*.6),{speed:1.1,spin:2.4,size:tall*1.33,life:26})
   }
   drift(flying,chunks,dt,air);drift(folk,people,dt,air);boats.update(dt,height)
 }}
}
