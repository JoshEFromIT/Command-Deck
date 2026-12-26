// What an explosion leaves lying about: chunks in the air, bowls in the ground, heaps where a
// building stood, and rings that run out over street or water. Pools of instances, all in the
// frame of the land; chunks and rings follow from the time they were thrown, like the smoke.
import {T,rng} from './art.js'
import {surface,shared} from './masonry.js'
import {bend,level,falls} from './air.js'
const {cos,sin,PI,hypot,min,max,sqrt,floor}=Math,tau=PI*2
export const weight=5.2                       // how fast a chunk falls; a little more than a tower
// One draw call for a pool of things that each carry sixteen numbers.
function pool(g,material,room,names){
 const own=new Float32Array(room*16),buffer=new T.InstancedInterleavedBuffer(own,16,1);buffer.setUsage(T.DynamicDrawUsage);names.forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(buffer,4,i*4)));g.instanceCount=0
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;let next=0,used=0,fresh=[]
 return {mesh,put(...numbers){own.set(numbers.flat(),next*16);fresh.push(next);next=(next+1)%room;used=min(room,used+1)},clear(){next=used=0;g.instanceCount=0},
   update(){g.instanceCount=used;if(!fresh.length)return;buffer.clearUpdateRanges();const a=min(...fresh),b=max(...fresh);buffer.addUpdateRange(a*16,(b-a+1)*16);buffer.needsUpdate=true;fresh=[]}}
}
const instanced=geometry=>{const g=new T.InstancedBufferGeometry();g.setIndex(geometry.index);for(const [k,a] of Object.entries(geometry.attributes))g.setAttribute(k,a);return g}

// ---- Chunks: slabs, bricks and bent plate. They fly, turn over and stay where they come down.
export function chunks(parent,room=900){
 const m=bend(surface('chunks',{varyings:'varying vec3 vLand,vBit;flat varying vec4 vSort;\n',tools:`attribute vec4 from,fly,about,look;vec3 home,big;vec3 whirl(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}\n`,
  normal:`float t0=clock-from.w,u0=clamp(t0,0.,fly.w);vec3 axis=normalize(about.xyz*2.-1.+.001);float ang=about.w*u0+about.x*6.;big=look.x*vec3(.5+about.y,.16+.5*about.z*about.x,.4+.8*about.x)*step(0.,t0)*(1.-smoothstep(44.,52.,t0));home=from.xyz+fly.xyz*u0-vec3(0.,.5*${weight.toFixed(1)}*u0*u0,0.);vec3 objectNormal=whirl(normal,axis,ang);`,
  vertex:`vBit=position;vSort=look;transformed=home+whirl(position*big,axis,ang);vLand=transformed;`,
  body:`day=daylight(vLand);{float s=vSort.y,n=n2(vBit.xz*3.+s*40.)*.6+n2(vBit.xy*7.+s*9.)*.4;vec3 c=s<.5?vec3(.33,.32,.3):s<.72?vec3(.26,.13,.085):s<.88?vec3(.2,.21,.22):vec3(.05,.08,.09);c*=.55+.8*n;c=mix(c,vec3(.02),vSort.z*smoothstep(.3,.7,n+vSort.z*.3));rough=s>.88?.15:.9;diffuseColor.rgb=c;}`})),box=new T.BoxGeometry(1,1,1)
 const p=pool(instanced(box),m,room,['from','fly','about','look']);p.mesh.renderOrder=-2.2;m.transparent=true;parent.add(p.mesh)
 // `floor` gives the ground under a place, so that a chunk knows when it will land.
 return {...p,material:m,throw(from,v,size,{sort=Math.random(),burnt=0,floor:under=()=>0,wait=0}={}){
   let t=2;for(let i=0;i<4;i++){const y=under(from[0]+v[0]*t,from[2]+v[2]*t)+size*.12,q=v[1]*v[1]+2*weight*max(0,from[1]-y);t=(v[1]+sqrt(q))/weight}
   p.put(from,shared.clock.value+wait,v,t,[Math.random(),Math.random(),Math.random()],(Math.random()-.5)*11,size,sort,burnt,0)}}
}

// ---- Rings: a shock running out over the ground, or foam and ripples over water.
export function rings(parent,room=20){
 const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2);q.rotateX(-PI/2);g.setIndex(q.index);g.setAttribute('position',q.attributes.position)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,side:T.DoubleSide,uniforms:{clock:shared.clock,upright:level.upright,pivot:level.pivot},
  vertexShader:`attribute vec4 from,span,tint,more;uniform float clock;varying vec2 at;varying float age,big;flat varying vec4 vSpan,vTint;${falls}
   void main(){age=(clock-from.w)/span.y;vSpan=span;vTint=tint;big=span.x;at=position.xz;float on=step(0.,age)*step(age,1.);vec4 w=modelMatrix*vec4(from.xyz+position*span.x*on,1.);w.xyz=falls(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 at;varying float age,big;flat varying vec4 vSpan,vTint;
   float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
   void main(){float r=length(at),a;if(r>1.)discard;vec2 p=at*big;float run=1.-pow(1.-age,2.4),left=1.-age;
    if(vSpan.z<.5){float front=run*.94,d=(r-front)*big;a=exp(-d*d/(1.+big*.02))*left*left+.35*smoothstep(front,front-.35,r)*step(r,front)*left*left*left;a*=.55+.45*nn(p*.8);}
    else{ // foam thrown from the middle, and rings of ripples outside it
     float n=nn(p*.55+age*1.5)*.55+nn(p*1.7-age*2.)*.3+nn(p*5.3)*.15,wide=.14+.3*run,k=(r-run*.95)*big;
     float foam=smoothstep(wide,wide*.45,r+.14*(n-.5))*smoothstep(.2+age*.55,.52+age*.42,n);
     a=(foam*.8+pow(.5+.5*sin(k*1.5+n*1.4),4.)*exp(-abs(k)*.2)*.34*(.35+n)*left)*smoothstep(1.,.6,age)*smoothstep(1.,.9,r);}
    gl_FragColor=vec4(vTint.rgb,a*vTint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const p=pool(g,m,room,['from','span','tint','more']);p.mesh.renderOrder=5;parent.add(p.mesh)
 return {...p,spread(at,radius,seconds,{water=false,tint=water?[.82,.9,.93,.95]:[.8,.74,.66,.5],wait=0}={}){p.put(at,shared.clock.value+wait,radius,seconds,water?1:0,Math.random(),tint,0,0,0,0)}}
}

// ---- Bowls. The ground is left out inside them (see `scars`), and this is what lies there instead.
export function bowls(parent,room){
 const p=[],index=[],rows=[[0,-.43],[.16,-.415],[.32,-.36],[.48,-.27],[.64,-.16],[.79,-.045],[.92,.052],[1.02,.085],[1.14,.072],[1.34,.036],[1.6,.018],[1.85,.012],[2.1,.009],[2.35,.006]],n=36,rand=rng(4021),wobble=Array.from({length:3},()=>[rand()*tau,floor(rand()*4)+3])
 for(const [r,y] of rows)for(let i=0;i<n;i++){const a=i/n*tau,w=1+.05*wobble.reduce((s,[f,k])=>s+sin(a*k+f),0)*min(1,r*1.4);p.push(cos(a)*r*w,y+(r>.3&&r<1.7?.032*(sin(a*9+r*7)+sin(a*4-r*11))*rand():0),sin(a)*r*w)}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;index.push(a,b,a+n,b,b+n,a+n)}
 // They all lie in one sheet, point by point on the real ground, so that a rim follows its slope.
 const m=p.length/3,g=new T.BufferGeometry(),place=new T.BufferAttribute(new Float32Array(room*m*3),3),normal=new T.BufferAttribute(new Float32Array(room*m*3),3),done=[]
 g.setAttribute('position',place);g.setAttribute('normal',normal);g.setAttribute('bit',new T.BufferAttribute(Float32Array.from({length:room*m*3},(_,i)=>p[i%p.length]),3));g.setIndex(Array.from({length:room*index.length},(_,i)=>index[i%index.length]+floor(i/index.length)*m));g.setDrawRange(0,0)
 const material=bend(surface('bowl',{varyings:'varying vec3 vLand,vBit;\n',tools:'attribute vec3 bit;\n',vertex:'vBit=bit;vLand=position;',
  // Earth in beds, with stones in it, burnt toward the middle and thrown out in rays round the rim.
  body:`day=daylight(vLand);{vec2 p=vLand.xz;float r=length(vBit.xz),n=n2(p*1.3)*.4+n2(p*4.1)*.3+n2(p*11.)*.3,fine=n2(p*27.),ray=n2(vec2(atan(vBit.z,vBit.x)*8.,r*1.3)),wall=smoothstep(1.,.75,r)*smoothstep(.1,.4,r);
   vec3 c=mix(vec3(.105,.08,.058),vec3(.25,.205,.155),n);c*=mix(1.,.72+.6*n2(vec2(vBit.y*34.+n*2.5,3.)),wall);c=mix(c,vec3(.23,.215,.19)*(.5+.7*fine),smoothstep(.7,.8,n2(p*8.3)*.65+fine*.35)*.8);
   c=mix(c,vec3(.02,.018,.016),smoothstep(1.3,.1,r+.7*(ray-.5))*.82);diffuseColor.rgb=c;diffuseColor.a*=(1.-smoothstep(1.15,2.05,r+(ray-.5)*1.1+(n-.5)*.5))*(1.-smoothstep(1.75,2.3,r));rough=.96;lean=vec3(n-.5,0.,n2(p*4.1+9.)-.5)*.7;}`,options:{polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}})),mesh=new T.Mesh(g,material)
 material.transparent=true;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;mesh.renderOrder=-1.9;parent.add(mesh)
 function drape(c,at,lie){
   const q=place.array,u=normal.array,k=at*m*3,y0=lie(c.x,c.z);u.fill(0,k,k+m*3)
   for(let i=0;i<m*3;i+=3){const x=c.x+p[i]*c.r,z=c.z+p[i+2]*c.r;q[k+i]=x;q[k+i+1]=max(lie(x,z),y0-c.r*1.4)+p[i+1]*c.r+.03;q[k+i+2]=z}
   for(let t=0;t<index.length;t+=3){const [a,b,d]=[index[t]*3+k,index[t+1]*3+k,index[t+2]*3+k],e=[q[b]-q[a],q[b+1]-q[a+1],q[b+2]-q[a+2]],f=[q[d]-q[a],q[d+1]-q[a+1],q[d+2]-q[a+2]],o=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],s=o[1]<0?-1:1;for(const v of [a,b,d]){u[v]+=o[0]*s;u[v+1]+=o[1]*s;u[v+2]+=o[2]*s}}
   for(let i=k;i<k+m*3;i+=3){const l=hypot(u[i],u[i+1],u[i+2])||1;u[i]/=l;u[i+1]/=l;u[i+2]/=l}
 }
 // `lie` tells the height of the ground at a place. Only a crater that is new or has grown is laid again.
 return {mesh,material,lay(list,lie){
   list.forEach((c,i)=>{const key=c.x+'|'+c.z+'|'+c.r;if(done[i]===key)return;done[i]=key;drape(c,i,lie);place.needsUpdate=normal.needsUpdate=true});done.length=list.length;g.setDrawRange(0,list.length*index.length)
 }}
}

// ---- Strips: what something heavy leaves behind it, laid one cross-section at a time. The sections
// go round in a ring, so a long run costs no more than a short one, and the oldest end is used again.
function strip(parent,{across,rise=across.map(()=>0),room,gap,lead=gap*1.6,material,order,above=.05}){
 const k=across.length,g=new T.BufferGeometry(),numbers=name=>{const a=new T.BufferAttribute(new Float32Array(room*k*3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a},place=numbers('position'),bit=numbers('bit'),aim=numbers('aim'),index=[],mesh=new T.Mesh(g,material)
 g.setAttribute('normal',new T.BufferAttribute(Float32Array.from({length:room*k*3},(_,i)=>i%3===1?1:0),3))
 for(let i=0;i<room;i++)for(let j=0;j<k-1;j++){const a=i*k+j,b=(i+1)%room*k+j;index.push(a,a+1,b,b,a+1,b+1)}
 g.setIndex(index);g.setDrawRange(0,0);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;mesh.renderOrder=order;parent.add(mesh);let next=0,used=0,last=null,run=0
 // `alive` is 0 at both ends of a strip, so that it fades in and out and separate ones do not join up:
 // the newest section stays at 0 until the next one follows it.
 const put=(x,z,way,w,lie)=>{
   for(let j=0;j<k;j++){const c=across[j]*w,px=x-way[2]*c,pz=z+way[0]*c,i=(next*k+j)*3;place.array.set([px,lie(px,pz)+rise[j]*min(1,w*.4)+above,pz],i);bit.array.set([across[j],0,run],i);aim.array.set([-way[2],way[0],shared.clock.value],i)}
   next=(next+1)%room;used=min(room,used+1)
   // The section after the newest is the oldest: the piece between them must not show.
   if(used===room)alive(next,0)
   place.needsUpdate=bit.needsUpdate=aim.needsUpdate=true;g.setDrawRange(0,(used===room?room:max(0,used-1))*(k-1)*6)
 },alive=(i,on)=>{for(let j=0;j<k;j++)bit.array[(i*k+j)*3+1]=on}
 return {mesh,material,clear(){next=used=0;last=null;g.setDrawRange(0,0)},
   mark([x,,z],way,w,lie){
     const gone=last?hypot(x-last[0],z-last[1]):1e9;if(gone<gap)return
     run+=min(gone,gap*4);if(gone>gap*5.4)put(x-way[0]*lead,z-way[2]*lead,way,w*.7,lie);else alive((next+room-1)%room,1)
     put(x,z,way,w,lie);last=[x,z]
   }}
}
// A furrow in the ground. Turned earth: dark and wet in the middle, clods along the banks, and long
// scratches the way she went.
export function furrows(parent){
 const material=bend(surface('furrow',{varyings:'varying vec3 vLand,vBit;\n',tools:'attribute vec3 bit;\n',vertex:'vBit=bit;vLand=position;',
  body:`day=daylight(vLand);{vec2 p=vLand.xz;float r=abs(vBit.x),n=n2(p*1.5)*.45+n2(p*4.7)*.33+n2(p*12.)*.22,line=n2(vec2(vBit.x*9.,vBit.z*.35))*.6+n2(vec2(vBit.x*23.,vBit.z*.9))*.4,bank=smoothstep(.62,.95,r)*smoothstep(1.65,1.,r);
   vec3 c=mix(vec3(.075,.056,.04),vec3(.2,.16,.115),n);c*=mix(.62+.7*line,1.,smoothstep(.5,.95,r));c=mix(c,vec3(.2,.185,.165)*(.6+.7*n),smoothstep(.66,.8,n2(p*7.1)*.6+n*.4)*.7*bank);
   c=mix(c,vec3(.018,.016,.015),(1.-smoothstep(.2,.9,r))*.45*line);diffuseColor.rgb=c;diffuseColor.a*=smoothstep(n*.7,n*.7+.3,vBit.y)*(1.-smoothstep(1.02,1.68,r+(n-.5)*.9));rough=.97;lean=vec3((n-.5)*.7-sign(vBit.x)*.75*smoothstep(.3,.7,r)*smoothstep(1.2,.8,r),0.,(line-.5)*.3);}`,options:{polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}}))
 material.transparent=true
 return strip(parent,{across:[-1.7,-1.25,-.92,-.5,0,.5,.92,1.25,1.7],rise:[0,.14,.34,.12,.02,.12,.34,.14,0],room:220,gap:1.3,material,order:-1.88})
}
// Foam on the sea behind her: white where the water has just closed, then lace that spreads and
// thins out, with a brighter line down each side where her bow wave runs away.
export function wakes(parent,look){
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:shared.clock,upright:level.upright,pivot:level.pivot,sunlight:look.sunlight,skylight:look.skylight},
  vertexShader:`attribute vec3 bit,aim;uniform float clock;varying vec3 vBit;varying vec2 at;varying float age;${falls}
   void main(){age=clock-aim.z;vBit=bit;vec3 p=position;p.xz+=aim.xy*bit.x*4.6*(1.-exp(-age*.32));at=position.xz+aim.xy*bit.x*age*.12;vec4 w=modelMatrix*vec4(p,1.);w.xyz=falls(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vBit;varying vec2 at;varying float age;uniform vec3 sunlight,skylight;
   float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
   // Bubbles gather along the edges of cells that turn slowly: near the edge of one it is white.
   float lace(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),c=g+.5+.42*sin(age*.5+6.283*vec2(hh(i+g),hh(i+g+31.)))-f;float d=dot(c,c);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
   void main(){float r=abs(vBit.x),n=nn(at*.55+age*.12)*.5+nn(at*1.7-age*.2)*.3+nn(at*5.3)*.2,edge=(r-.9)*6.;
    float cover=(smoothstep(1.05,.1,r)*exp(-age*.34)*1.05+exp(-edge*edge)*exp(-age*.2)*.6)*smoothstep(0.,.12,age)+(n-.5)*.7;
    float web=1.-smoothstep(0.,.42,min(lace(at*1.25+n*.8),lace(at*2.9+n)*1.4)),a=max(smoothstep(.5,1.,cover),smoothstep(0.,.62,cover)*(web*.62+.16))*vBit.y*smoothstep(1.3,1.,r)*smoothstep(15.,8.,age);
    gl_FragColor=vec4(vec3(.8,.86,.89)*(sunlight*.36+skylight*.7)*(.84+.3*n),a*.94);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 return strip(parent,{across:[-1.3,-1,-.75,-.4,0,.4,.75,1,1.3],room:130,gap:1.6,material,order:-.55,above:.08})
}

// ---- Heaps: a mound of broken floors with slabs and beams standing out of it.
export function heaps(parent,room=360){
 const rand=rng(7703),pos=[],nor=[],sort=[],m4=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),k=13
 const height=(x,z)=>{const r=hypot(x,z)*2;return max(-.12,(1-r**1.7)*.62*(.75+.5*sin(x*21+3)*sin(z*17+1)*.6+.12))}
 const tri=(a,b,c,s)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n)||1;for(const q of [a,b,c]){pos.push(...q);nor.push(n[0]/l,n[1]/l,n[2]/l);sort.push(s)}}
 const grid=(i,j)=>{const x=(i/k-.5)*1.24,z=(j/k-.5)*1.24;return [x+(rand()-.5)*.02,height(x,z),z]};const g0=Array.from({length:k+1},(_,i)=>Array.from({length:k+1},(_,j)=>grid(i,j)))
 for(let i=0;i<k;i++)for(let j=0;j<k;j++){tri(g0[i][j],g0[i][j+1],g0[i+1][j],0);tri(g0[i+1][j],g0[i][j+1],g0[i+1][j+1],0)}
 const box=new T.BoxGeometry(1,1,1).toNonIndexed(),bp=box.attributes.position,bn=box.attributes.normal
 for(let i=0;i<58;i++){
   const a=rand()*tau,r=sqrt(rand())*.56,x=cos(a)*r,z=sin(a)*r,long=rand()<.3,s=long?[.018,.05,.2+.3*rand()]:[.07+.17*rand(),.03+.03*rand(),.06+.16*rand()]
   m4.compose(new T.Vector3(x,max(0,height(x,z))+(long?.05:.015)+rand()*.04,z),new T.Quaternion().setFromEuler(new T.Euler((rand()-.5)*(long?1.5:1),rand()*tau,(rand()-.5)*1)),new T.Vector3(...s));nm.getNormalMatrix(m4);const t=.2+.8*rand()
   for(let q=0;q<bp.count;q++){v.fromBufferAttribute(bp,q).applyMatrix4(m4);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(bn,q).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);sort.push(t)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('sort',new T.Float32BufferAttribute(sort,1))
 const m=bend(surface('heap',{varyings:'attribute float sort;varying float vSort;varying vec3 vLand;\n',vertex:'vSort=sort;vLand=(instanceMatrix*vec4(position,1.)).xyz;',
  body:`day=daylight(vLand+vec3(0.,.3,0.));{float n=n2(vLand.xz*1.9+vLand.y)*.5+n2(vLand.xz*6.3+vLand.y*3.)*.3+n2(vLand.zy*15.)*.2,s=vSort;vec3 c=s<.01?mix(vec3(.2,.185,.165),vec3(.34,.325,.3),n):s<.62?vec3(.36,.35,.33):s<.82?diffuseColor.rgb:vec3(.13,.12,.115);c*=.5+.85*n;c=mix(c,vec3(.02,.018,.017),smoothstep(.5,.75,n2(vLand.xz*.6+4.)*.7+n*.3)*.75);diffuseColor.rgb=c;rough=.95;lean=vec3(n2(vLand.xz*4.)-.5,0.,n2(vLand.xz*4.+9.)-.5)*.6*step(s,.01);}`})),mesh=new T.InstancedMesh(g,m,room)
 m.transparent=true;mesh.count=0;mesh.setColorAt(0,new T.Color());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;mesh.renderOrder=-2.25;parent.add(mesh)
 const q=new T.Matrix4(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),size=new T.Vector3(),hue=new T.Color(),growing=[]
 return {mesh,material:m,clear(){mesh.count=0;growing.length=0},
   // A heap rises out of the dust while its building comes down.
   pile([x,y,z],w,d,h,angle,color=0x6b4a3a,now=false){const i=mesh.count<room?mesh.count++:floor(Math.random()*room),e={i,x,y,z,w,d,h,angle,t:now?1:0};mesh.setColorAt(i,hue.set(color));mesh.instanceColor.needsUpdate=true;if(now)this.set(e);else growing.push(e)},
   set(e){const k=e.t*(2-e.t);mesh.setMatrixAt(e.i,q.compose(at.set(e.x,e.y-.1-(1-k)*e.h,e.z),turn.setFromAxisAngle(up,-e.angle),size.set(e.w*1.12,max(.05,e.h*1.7),e.d*1.12)));mesh.instanceMatrix.needsUpdate=true},
   update(dt){for(let i=growing.length;i-->0;){const e=growing[i];e.t=min(1,e.t+dt/1.4);this.set(e);if(e.t>=1)growing.splice(i,1)}}}
}
