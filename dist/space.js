import {stars} from './stars.js'
import {T,V,group,rng,paint,lit,finish,mesh,oval,box,cyl,ring,pipe,halo,red,blue,gold,ice,white,ivory,ink,rim,trim,black,silver,bake,PI,tau} from './art.js'
const rand=rng(9924)
export const home=V(-.825,.403,-.51).normalize()
export function universe(scene){
 const sky=group(scene),loader=new T.TextureLoader()
 const nebula=loader.load('assets/starmap.jpg');nebula.colorSpace=T.SRGBColorSpace
 const backdrop=mesh(sky,new T.SphereGeometry(2800,56,40),lit(0xb4c2dc,{map:nebula,side:T.BackSide,depthWrite:false}))
 backdrop.material.fog=false;backdrop.rotation.set(.1,1.86,-.27);backdrop.renderOrder=-5
 // Colored gas behind the star field.
 const gas=loader.load('vapor.jpg');gas.colorSpace=T.SRGBColorSpace
 const nebulae=mesh(backdrop,new T.SphereGeometry(2750,48,32),lit(0x35598c,{map:gas,side:T.BackSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,fog:false}))
 nebulae.rotation.set(.5,2.3,.6);nebulae.renderOrder=-5
 for(let i=0;i<3;i++){
   let pts=[],col=[]
   for(let j=0;j<[8200,2500,320][i];j++){
     let v=V().randomDirection().multiplyScalar(2500),s=(.18+rand()*.8)*[.8,1,2.6][i]
     pts.push(...v.toArray());const heat=rand();col.push(s*(.62+heat*.5),s*(.78+.1*heat),s*(1.1-heat*.42))
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   const dots=new T.Points(g,new T.PointsMaterial({sizeAttenuation:false,size:[1,1.5,2][i],vertexColors:true,transparent:true,opacity:[.46,.65,.9][i],blending:T.AdditiveBlending,depthWrite:false}))
   sky.add(dots)
 }
 let f=home.clone().negate(),right=f.clone().cross(V(0,1,0)).normalize(),up=right.clone().cross(f)
 const world=group(sky)
 world.position.copy(f.clone().addScaledVector(right,.50).addScaledVector(up,.27).normalize().multiplyScalar(1250))
 const light=right.clone().negate().addScaledVector(up,.4).addScaledVector(f,.45).normalize()
 const tex=loader.load('assets/globe.jpg'),clouds=loader.load('assets/clouds.jpg')
 tex.wrapS=clouds.wrapS=T.RepeatWrapping
 // Linear HDR shading: sunlit surface, ocean glint, raised cloud deck, a reddened
 // terminator, settlements on the night side and haze that thickens toward the limb.
 const mat=new T.ShaderMaterial({
 transparent:true,toneMapped:true,uniforms:{fade:{value:1},globe:{value:tex},sun:{value:light},vapor:{value:clouds},time:{value:0},lunar:{value:0},kind:{value:0},cloud:{value:1},town:{value:1},
  landA:{value:V(.171,.182,.213)},landB:{value:V(.763,.742,.73)},seaA:{value:V(.0098,.0478,.0994)},air:{value:V(.113,.312,.542)}},
 vertexShader:`varying vec2 tex;varying vec3 n,eye,ball;
 void main(){tex=uv;ball=normalize(position);n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);eye=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec2 tex;varying vec3 n,eye,ball;
 uniform sampler2D globe,vapor;uniform vec3 sun,landA,landB,seaA,air;uniform float time,lunar,fade,kind,cloud,town;
 float hash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
 float h3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(1.,0.);return mix(mix(mix(h3(i),h3(i+o.xyy),f.x),mix(h3(i+o.yxy),h3(i+o.xxy),f.x),f.y),mix(mix(h3(i+o.yyx),h3(i+o.xyx),f.x),mix(h3(i+o.yxx),h3(i+1.),f.x),f.y),f.z);}
 // A gas giant: belts sheared by the wind, curls along their edges and one old storm.
 vec3 giant(vec3 q){
   float a=time*.0011,c=cos(a),s=sin(a);q=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c);
   float curl=(n3(q*vec3(4.,13.,4.))-.5)+.55*(n3(q*vec3(11.,30.,11.)+4.)-.5)+.3*(n3(q*vec3(31.,70.,31.)+9.)-.5)+.16*(n3(q*vec3(80.,150.,80.))-.5);
   float y=q.y*8.5+curl*.62,belt=.5+.5*sin(y*2.3+1.2*sin(y*.8)),fine=n3(vec3(y*3.1,2.,5.));
   vec3 g=mix(landA,landB,smoothstep(.12,.9,belt*.68+fine*.42));g=mix(g,seaA,smoothstep(.62,.95,n3(vec3(y*1.3,7.,1.)))*.55);
   vec2 e=vec2(atan(q.z,q.x)+1.9,(q.y+.3)*2.6);float r=length(e*vec2(1.5,1.9)),swirl=sin(atan(e.y,e.x)*2.+r*26.+curl*5.);
   g=mix(g,mix(seaA*1.3,landB,.3+.25*swirl),smoothstep(.36,.24,r));return mix(g,vec3(.5,.52,.6)*dot(g,vec3(.4)),.5*smoothstep(.72,1.,abs(q.y)));
 }
 vec3 surface(){
   vec3 v=normalize(eye),N=normalize(n),d=pow(texture2D(globe,tex).rgb,vec3(2.2));
   float l=dot(N,sun),lit=max(l,0.),edge=1.-clamp(dot(v,N),0.,1.);
   if(lunar>.5)return d*landB*(.012+2.6*pow(lit,.85));
   if(kind>.5&&kind<1.5){vec3 g=giant(ball);return g*(.006+1.25*pow(lit,.8))*(1.-.55*pow(edge,2.6))+air*smoothstep(-.12,.4,l)*.35*pow(edge,3.);}
   vec2 uv=tex+vec2(time*.00029,0.);
   float vap=cloud*smoothstep(.06,.8,texture2D(vapor,uv).r);
   float upwind=cloud*smoothstep(.06,.8,texture2D(vapor,uv+vec2(.0024,.0014)).r);
   float sea=smoothstep(.004,.05,d.b-d.r*1.1);
   float tone=dot(d,vec3(.3,.6,.1));
   vec3 land=mix(landA,landB,smoothstep(.0,.34,tone));
   vec3 ocean=seaA+d*.12*(kind>1.5?0.:1.);
   vec3 ground=mix(land,ocean,sea)*(1.-.6*upwind);
   float glint=pow(max(dot(normalize(v+sun),N),0.),60.)*sea*(1.-vap);
   vec3 c=ground*lit*1.15+vec3(1.,.82,.6)*glint*lit*1.6;
   vec3 deck=vec3(.93,.95,1.)*lit*(.74+.8*(vap-upwind));
   c=mix(c,deck,vap*.94);
   float dusk=exp(-pow((l-.05)/.09,2.));
   c*=mix(vec3(1.),vec3(1.2,.8,.62),dusk);
   vec2 grid=tex*vec2(900.,450.);
   float lights=town*step(.93,hash(floor(grid)))*smoothstep(.55,.1,length(fract(grid)-.5))*smoothstep(.62,.8,hash(floor(grid/14.)));
   c+=vec3(1.,.55,.2)*lights*(1.-sea)*(1.-vap)*smoothstep(.04,-.12,l)*.9;
   // Lava shows through the crust wherever it is dark enough to see it.
   if(kind>1.5){float f=n3(ball*7.)*.5+n3(ball*17.)*.3+n3(ball*41.)*.2,crack=pow(1.-abs(f*2.-1.),15.)+.6*pow(1.-abs(n3(ball*26.)*2.-1.),22.)*smoothstep(.45,.7,f);c+=mix(vec3(1.,.13,.02),vec3(1.,.62,.2),crack)*(crack*1.7+sea*.28*n3(ball*60.))*(1.-vap*.8)*(1.-.86*smoothstep(-.1,.45,l));}
   float day=smoothstep(-.16,.3,l);
   vec3 sky=mix(vec3(.3,.1,.05),air,smoothstep(-.06,.2,l));
   c=c*(1.-.6*pow(edge,3.))+sky*day*(.03+.95*pow(edge,3.));
   return c;
 }
 void main(){
   gl_FragColor=vec4(surface(),fade);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
 const orb=mesh(world,new T.SphereGeometry(484,128,88),mat)
 mesh(world,new T.SphereGeometry(510,120,72),new T.ShaderMaterial({
   side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
   uniforms:{fade:{value:1},sun:{value:light},air:{value:V(.2,.52,1.)}},vertexShader:`varying vec3 n,v;void main(){n=mat3(modelMatrix)*normal;v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 n,v;uniform vec3 sun,air;uniform float fade;
   void main(){
     vec3 N=normalize(n);float l=dot(N,sun),depth=abs(dot(N,normalize(v)))/.315;
     // The shell also covers the disc, so it stops at the limb instead of veiling the surface.
     float limb=pow(min(depth,1.),4.4)*smoothstep(1.12,.99,depth);
     vec3 c=mix(vec3(1.,.34,.12),air,smoothstep(-.14,.24,l));
     gl_FragColor=vec4(c*1.1,fade*smoothstep(-.3,.35,l)*limb);
     #include <colorspace_fragment>
   }`
 }))
 const moon=group(sky,-182,98,-970)
 const moonBall=mesh(moon,new T.SphereGeometry(137,80,50),mat.clone());moonBall.material.uniforms.globe.value=loader.load("assets/moon.jpg");moonBall.material.uniforms.lunar.value=1;moonBall.material.uniforms.vapor.value=clouds;moonBall.material.uniforms.sun.value=V(.74,.58,.24).normalize()
 moonBall.rotation.y=2.24
 let source=group(sky)
 source.position.copy(f.clone().addScaledVector(right,-.31).addScaledVector(up,.159).normalize().multiplyScalar(1700))
 // The disc is far brighter than the screen can show; the lens turns the excess into glare.
 halo(source,0,0,0,520,520,0xbcd8ff,.16);halo(source,0,0,0,170,170,0xe6f0ff,.7)
 halo(source,0,0,0,60,60,0xf6faff,1).material.color.multiplyScalar(5)
 oval(source,lit(0xfffaf0),0,0,0,10,10,10).material.color.multiplyScalar(22)
 const companion=[halo(sky,350,90,-900,150,150,0x7fbcff,.5),halo(sky,350,90,-900,34,34,0xdcecff,1)];companion[1].material.color.multiplyScalar(5)
 // Rings: thousands of ringlets, with the planet's shadow lying across them.
 const rings=mesh(world,new T.RingGeometry(600,1080,220,1),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{fade:{value:1},sun:{value:light},size:{value:484}},
  vertexShader:'varying vec3 at;varying float r;void main(){r=length(position.xy);at=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 at;varying float r;uniform vec3 sun;uniform float fade,size;float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
  void main(){float t=(r-600.)/480.,px=fwidth(r),d=n(r*.021)*.5+n(r*.09)*.3+mix(n(r*.42),.5,clamp(px*.4,0.,1.))*.2;d*=smoothstep(0.,.05,t)*smoothstep(1.,.94,t)*(1.-.93*smoothstep(.02,.012,abs(t-.61)))*(.35+.8*smoothstep(.1,.35,t));
   float along=dot(at,sun),off=length(at-along*sun),dark=along<0.?smoothstep(size*.97,size*1.02,off):1.;vec3 c=mix(vec3(.5,.42,.36),vec3(.95,.88,.78),n(r*.05+9.));gl_FragColor=vec4(c*(.05+.95*dark)*.95,fade*clamp(d*1.25,0.,.95));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));rings.rotation.set(1.36,.32,0);rings.renderOrder=-10;rings.visible=false
 const arc=world.position.clone(),studio=light.clone(),blaze=source.children.map(o=>o.material.color.clone()),tone=new T.Color()
 // Dust, each grain drawn as long as it travels while a shutter would be open. The grains stay
 // among the stars and the ship moves through them, so they stream from wherever the bow points
 // and swing round in a turn. The graphics card moves them; nothing is uploaded after the start.
 const box=190,spots=[],ends=[];for(let i=0;i<450;i++){const at=[rand()*box,rand()*box,rand()*box];spots.push(...at,...at);ends.push(0,1)}
 const grains=new T.BufferGeometry();grains.setAttribute('position',new T.Float32BufferAttribute(spots,3));grains.setAttribute('end',new T.Float32BufferAttribute(ends,1))
 const dust=new T.LineSegments(grains,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{past:{value:V()},blur:{value:V()},fade:{value:0}},
  vertexShader:`attribute float end;uniform vec3 past,blur;uniform float fade;varying float f;
  void main(){vec3 q=mod(position+past,190.)-95.;float r=length(q);f=fade*(1.-end)*smoothstep(17.,34.,r)*smoothstep(95.,58.,r);gl_Position=projectionMatrix*modelViewMatrix*vec4(q-blur*end,1.);}`,
  fragmentShader:'varying float f;void main(){gl_FragColor=vec4(vec3(.8,.92,1.)*f,1.);}'}));dust.frustumCulled=false;sky.add(dust)
 const flow=V(),aside=V(),still=new T.Quaternion()
 return {sky,world,moon,source,arc,light:studio.clone(),backdrop:new T.Color(0xb4c2dc),gas:.55,
  // Turns the sky into that of another system. Returns the direction of its planet.
  chart(name){
   const {sky:k,globe:g}=stars[name],u=mat.uniforms,put=(q,v)=>q.value.set(...v)
   backdrop.rotation.y=1.86+k.turn;this.backdrop.set(k.tint);nebulae.material.color.set(k.gas);this.gas=k.veil?1:.55
   source.position.set(...k.sun).normalize().multiplyScalar(1700);source.scale.setScalar(k.size);source.children.forEach((o,i)=>{o.material.color.copy(blaze[i]).multiply(tone.set(k.hue));if(i>1&&k.size>1.6)o.material.color.multiplyScalar(k.size>4?.13:.4)})
   for(const o of companion)o.visible=!!k.companion
   moon.position.set(...k.moon.dir).multiplyScalar(k.moon.far);moon.scale.setScalar(k.moon.size);put(moonBall.material.uniforms.landB,k.moon.tint);moonBall.material.uniforms.sun.value.set(...k.sun).addScaledVector(V(...k.moon.dir),-.5).normalize()
   arc.set(...g.dir).normalize().multiplyScalar(1250);g.light==='studio'?this.light.copy(studio):this.light.set(...k.sun)
   u.kind.value=g.kind==='giant'?1:g.kind==='molten'?2:0;u.cloud.value=g.cloud??1;u.town.value=g.town;put(u.landA,g.landA);put(u.landB,g.landB);put(u.seaA,g.seaA);put(u.air,g.air)
   const shell=world.children[1].material.uniforms.air.value.set(...g.air);shell.multiplyScalar(1/Math.max(shell.x,shell.y,shell.z));if(name==='Vesper')shell.set(.2,.52,1.)
   world.scale.setScalar(g.size||1);rings.visible=!!g.rings;rings.material.uniforms.size.value=484*(g.size||1);world.children[1].visible=g.kind!=='giant'
   return g.dir
  },update(s,dt,open=1,drift=null){
   sky.rotation.set(s.angle,s.bearing,0,'XYZ');orb.rotation.y=.86+s.t*.002;mat.uniforms.time.value=s.t
   // Aft along the keel, as seen from among the stars.
   const {past,blur,fade}=dust.material.uniforms,wrap=x=>((x%box)+box)%box
   flow.set(0,0,1).applyQuaternion(still.copy(sky.quaternion).invert());blur.value.copy(flow).multiplyScalar(s.speedNow*.03)
   const at=past.value.addScaledVector(flow,dt*s.speedNow*.72)
   // Under thrusters alone the grains barely streak, but they still slide past.
   const across=drift?Math.hypot(drift.x,drift.y,drift.z):0
   if(across>.05){aside.set(-drift.x,-drift.y,drift.z).applyQuaternion(still);at.addScaledVector(aside,dt*1.6);blur.value.addScaledVector(aside,.055)}
   at.set(wrap(at.x),wrap(at.y),wrap(at.z))
   fade.value=Math.min(.8,s.speedNow*.0085+across*.075)*open;dust.visible=fade.value>.004
 }}
}
import {warhead,platePoint,effects} from './ordnance.js'
import {kestrel,fragments} from './kestrel.js'
import {hardpoints} from './hullform.js'
import {fleet} from './fleet.js'
export {cruiser} from './meridian.js'

export function weaponry(scene,hull){
 // Flush mounts: a lens at each wing root for the beams, a shutter under the prow per tube.
 const mount=group(hull)
 const origin=hardpoints.guns.map(p=>V(...p)),launch=hardpoints.tubes.map(p=>V(...p))
 for(const p of origin){
   oval(mount,rim,p.x,p.y,p.z+.1,.2,.09,.34);oval(mount,ice,p.x,p.y,p.z-.12,.075,.045,.14)
   p.z-=.28
 }
 for(const p of launch){
   cyl(mount,ink,p.x,p.y+.1,p.z+.62,.15,.19,1.3,20,-PI/2)
   ring(mount,trim,p.x,p.y+.1,p.z-.04,.145,.018,0,tau,24)
   p.y+=.1;p.z-=.12
 }
 bake(mount)
 const fx=group(scene)
 const outTube=warhead(fx,false),inTube=warhead(fx,true),detonations=effects(fx)
 const enemy=kestrel(fx),hostile=enemy.g
 const scatter=fragments(fx),shrapnel=fragments(fx)
 const barrage=[]
 function ray(color){
   let g=group(fx)
   for(let i=0;i<3;i++)cyl(g,lit(i===0?0xffffff:color,{transparent:true,opacity:[1,.52,.12][i],depthWrite:false,blending:T.AdditiveBlending}),0,0,0,[.044,.108,.27][i],[.045,.11,.27][i],1,8)
   g.visible=false;return g
 }
 function align(o,a,b){
   const d=b.clone().sub(a);o.position.lerpVectors(a,b,.5)
   o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.visible=true
 }
 const beams=origin.map(()=>ray(0x7dcfff)),enemyRay=ray(0xff4821)
 const flashes=origin.map(v=>halo(fx,...v.toArray(),3,3,0x25dfff))
 for(let j=0;j<6;j++){
   let g=group(fx),trail=ray(0xff8d31)
   cyl(g,ivory,0,0,0,.11,.11,.86,12);cyl(g,ink,0,.57,0,.005,.13,.31,12)
   halo(g,0,-.44,0,1.92,1.92,0xff9f2a)
   g.visible=false;barrage.push({g,trail,t:1,source:V(),end:V(),pos:V()})
 }
 const attackers=fleet(fx,{ray,align})
 const blast=halo(fx,0,0,0,16,16,0xff813c)
 const shock=halo(fx,0,0,0,9,9,0xff7333)
 const spark=halo(fx,0,0,0,4,4,0xffac52)
 const arcs=halo(fx,0,0,0,5,5,0x8cdcff)
 const hostileFlash=halo(fx,0,0,0,3.4,3.4,0xff6421)
 let prev=0,count=0,hit=V(),laser=0,volley=-1,attacker=V(),lastPoint=V()
 const missileV=V(),previousV=V(),up=V(0,1,0)
 function moveRound(m,from,to,t,side){
   const fly=(pos,u)=>{
     pos.lerpVectors(from,to,u)
     const h=Math.sin(u*PI)
     pos.y+=h*1.82;pos.x+=side*h*2.25
   }
   fly(missileV,t);fly(previousV,Math.max(0,t-.1))
   m.g.visible=true;m.g.position.copy(missileV)
   m.g.quaternion.setFromUnitVectors(up,missileV.sub(previousV).normalize())
   align(m.trail,previousV,m.g.position)
 }
 return {fx,hostile,update(s,dt,indoors){
   const v=hostile.position
   attackers.update(s,dt,indoors)
   if(s.battle)v.copy(attackers.target)
   else if(!s.explosion){
     if(s.combat)v.set(s.offset*s.distance,s.enemyY,-s.distance)
     else if(s.incoming)v.set(-11,6,-88)
     else v.set(0,3,-150)
   }
   hostile.rotation.set(Math.atan2(v.y,s.distance)*.73,-Math.atan2(v.x,-v.z)+.21*Math.sin(s.t*.42),.19*Math.sin(s.t*.8),'YXZ')
   hostile.visible=!s.battle&&(s.enemy>0||!!(s.incoming&&!s.combat))
   enemy.update(s)
   const worldPort=p=>p.clone().applyQuaternion(hostile.quaternion).add(v)
   const target=worldPort(V(0,.23,s.enemyBlock&&s.enemyFlare>0?9.73:4.8))
   if(!s.battle&&!s.locked&&Math.abs(s.offset)>.065)target.set(0,3,-s.distance)
   laser=Math.max(0,laser-dt*5.8)
   if(s.shots!==prev){
     laser=1;hit.copy(target)
     if(!s.duel&&!s.battle&&s.shotMissile){
       let m=barrage[2+(count++%4)];m.t=0;m.source.copy(launch[count%2]);m.end.copy(target)
     }
   }
   prev=s.shots
   beams.forEach((o,j)=>{
     o.visible=flashes[j].visible=laser>0
     if(o.visible){align(o,origin[j],s.locked?target:hit);o.scale.x=o.scale.z=laser*.73;flashes[j].material.opacity=laser}
   })
   const aim=platePoint(s.incoming||s.lastHit)
   if(indoors)aim.z=-12.84
   if(s.torpedo){
     const r=s.torpedo
     outTube(launch[r.side],r.test?V(0,4,-90):target,r.age/r.duration,r.side?1:-1)
   }else outTube()
   inTube()
   detonations(s,dt,v,indoors)
   const muzzle=worldPort(enemy.ports[s.n%2])
   if(s.incoming)lastPoint.copy(aim);else if(s.battle)lastPoint.copy(attackers.struck)
   enemyRay.visible=!!s.incoming&&s.enemyGun==='Lance'&&s.eta<.17
   if(enemyRay.visible)align(enemyRay,muzzle,aim)
   hostileFlash.visible=!!s.incoming&&(enemyRay.visible||s.enemyGun!=='Lance'&&Math.abs(s.eta-s.flightTime)<.12)
   hostileFlash.position.copy(muzzle)
   for(const m of barrage)m.g.visible=m.trail.visible=false
   if(s.incoming&&s.enemyGun!=='Lance'&&s.eta<=s.flightTime){
     if(volley!==s.volleyId){attacker.copy(muzzle);volley=s.volleyId}
     if(s.evade>=1)aim.add(V(-13,5,-.22))
     if(s.enemyGun==='Torpedo')inTube(attacker,aim,1-s.eta/s.flightTime,-1)
     else moveRound(barrage[0],attacker,aim,1-s.eta/s.flightTime,-1)
   }
   if(s.duel||s.battle){
     for(const r of s.rounds)moveRound(barrage[1+r.side],launch[r.side],target,r.age/r.duration,r.side?1:-1)
   }else for(let i=2;i<6;i++){
     const m=barrage[i]
     if(m.t>=1)continue
     m.t+=dt/.76
     if(m.t<1)moveRound(m,m.source,m.end,m.t,i%2?1:-1)
   }
   // Glows sized for the outside camera would fill the glazing, so the bridge sees them smaller.
   const flash=s.enemyFlare,near=indoors?.5:1;shock.scale.setScalar(9*near);arcs.scale.setScalar(5*near);spark.scale.setScalar(4*near)
   spark.position.copy(target);spark.visible=flash>0;spark.material.opacity=flash
   spark.material.color.set(s.enemyBlock?0xffce8c:0xff6a25)
   scatter(s.explosion?v:target,s.explosion||(!s.enemyBlock?flash:0),s.explosion?1:.119)
   shrapnel(lastPoint,s.blocked?0:s.hit,.12)
   blast.visible=s.explosion>0;blast.position.copy(v);blast.material.opacity=s.explosion*.75;blast.scale.setScalar(33*(1-s.explosion)+12)
   shock.visible=!!s.hit&&!s.blocked;shock.position.copy(lastPoint);shock.material.opacity=s.hit*.7
   arcs.visible=!!s.hit&&s.blocked;arcs.position.copy(lastPoint);arcs.material.opacity=s.hit*.5
   // All muzzles and trails are outside the forward glazing in both cameras.
   fx.position.set(0,indoors?1.01:hull.position.y,indoors?18:0)
   if(indoors)fx.quaternion.identity();else fx.quaternion.copy(hull.quaternion)
 }}
}
export {warpEffect} from './cinema.js'
