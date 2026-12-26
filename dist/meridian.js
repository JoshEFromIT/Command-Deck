// ESV-07 Meridian: a ring hull around two open bays, a bridge truss, and twin engine pods.
// hullform.js owns the shape; this module chooses materials and fits the details.
import {T,V,group,rng,paint,lit,finish,mesh,oval,box,cyl,ring as hoop,pipe,halo,ink,rim,silver,bake,PI,tau} from './art.js'
import {ring,ringAt,trench,truss,crown,drum,fairing,pod,strut,mirrored,frame,hardpoints} from './hullform.js'
import {skin,cap,decalGeometry} from './skin.js'
import {plated,vanes} from './plating.js'

const glowing=(color,gain)=>{const m=lit(color);m.color.multiplyScalar(gain);return m}

// One instanced quad per lit window, oriented to the hull beneath it.
function windows(parent,sites,w,h){
  const o=new T.InstancedMesh(new T.PlaneGeometry(w,h),lit(0xffffff),sites.length),m=new T.Matrix4(),c=new T.Color()
  sites.forEach(({s,u,v,gap=.012,color,gain},i)=>{
    const {p,n,along}=frame(s,u,v),z=V(...n),x=V(...along).normalize(),y=z.clone().cross(x).normalize()
    x.crossVectors(y,z)
    o.setMatrixAt(i,m.makeBasis(x,y,z).setPosition(...p.map((q,k)=>q+n[k]*gap)))
    o.setColorAt(i,c.set(color).multiplyScalar(gain))
  })
  o.userData.keep=true;o.frustumCulled=false;parent.add(o)
}
function cabinLights(){
  const rand=rng(214),sites=[],warm=[0xffe2b0,0xfff1d6,0xffd394,0xcfe9ff]
  // Lit cabins come in runs, the way occupied sections do, rather than as even noise.
  const row=(s,u0,u1,v,count,density)=>{
    let on=true
    for(let i=0;i<count;i++){
      if(rand()<.16)on=rand()<density
      if(on&&rand()<.93)sites.push({s,u:u0+(u1-u0)*(i+.5)/count,v,color:warm[Math.floor(rand()*4)],gain:.6+rand()*1.3})
    }
  }
  for(const v of [.3,.68])row(trench,.004,.996,v,330,.62)
  for(const [v,n,k] of [[.545,190,.5],[.6,190,.36]])row(ring,.02,.98,v,n,k)
  for(const v of [.03,.47])row(crown,.16,.72,v,38,.7)
  for(const v of [.02,.48,-.035,.535])row(drum,.13,.86,v,70,.55)
  for(const v of [.075,.425])row(truss,.14,.62,v,48,.5)
  return sites
}
const wordmark=(w,h,lines)=>paint(w,h,(a,W)=>{
  a.fillStyle='#fff';a.textAlign='center';a.textBaseline='middle'
  for(const [str,size,y,spacing] of lines){a.letterSpacing=spacing;a.font='600 '+size+'px Chakra, sans-serif';a.fillText(str,W/2,y)}
})

export function cruiser(scene){
  const hull=group(scene),fixed=group(hull),jets=[],lamps=[],strobes=[]
  const iron=plated({color:0x48505a,metalness:.62,roughness:.4,contrast:.5}),slate=plated({color:0x313943,metalness:.6,roughness:.44,contrast:.5,scale:.86})
  const keel=plated({color:0x21456f,metalness:.6,roughness:.34,contrast:.1,scale:.7}),edge=plated({color:0x8793a0,metalness:.62,roughness:.36,contrast:.2,scale:2})
  const recess=finish(0x080c11,.5,.5),glass=finish(0x07111b,.7,.08),trim=finish(0xb9c6d2,.9,.3),steel=finish(0x3a424c,.85,.36)
  const channel=vanes(),thrust=glowing(0x90ceff,1.6),seam=glowing(0x9fe4ff,1.5),amber=glowing(0xffb65e,1.5),core=glowing(0xd9f4ff,2.4)
  const lay=(geo,mat)=>mesh(fixed,geo,mat)
  const stripe=(s,u,v,mat,nu=90)=>lay(skin(s,{u,v,nu,nv:1,gap:.009}),mat)

  // Ring: upper and lower shells meet the dark rim trench, with open bays inside.
  lay(skin(ring,{v:[0,.5],nu:220,nv:46}),iron)
  lay(skin(ring,{v:[.5,.635],nu:180,nv:8}),steel)
  lay(skin(ring,{v:[.635,1],nu:200,nv:30}),slate)
  // The trench surface faces outward with v rising, opposite in sense to the ring.
  lay(skin({...trench,flip:true},{nu:200,nv:2}),recess)
  stripe(ring,[0,1],[.026,.034],trim,200);stripe(ring,[0,1],[.449,.457],trim,200)
  for(const side of [-1,1]){
    // Blue inlays between the floodlit name and the airlocks.
    const band=(a,b)=>[ringAt(side*(side>0?a:b),0)[0],ringAt(side*(side>0?b:a),0)[0]]
    lay(skin(ring,{u:band(.86,1.42),v:[.13,.27],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    lay(skin(ring,{u:band(1.98,2.5),v:[.13,.27],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    lay(skin(ring,{u:band(.5,2.5),v:[.3,.306],nu:90,nv:1,gap:.012}),seam)
    for(const a of [.7,1.7,2.62]){const {p,n}=frame(ring,...ringAt(side*a,.36)),o=oval(fixed,edge,...p,.27,.07,.27);o.quaternion.setFromUnitVectors(V(0,1,0),V(...n))}
  }

  // Bridge truss, crown and dome.
  lay(skin(truss,{nu:110,nv:44}),iron)
  lay(skin(crown,{nu:80,nv:36}),edge)
  const [bx,by,bz]=hardpoints.bridge
  oval(fixed,edge,bx,by,bz,.84,.42,1.26)
  const visor=mesh(fixed,new T.SphereGeometry(1,72,10,0,tau,PI*.33,PI*.09),glass,bx,by,bz);visor.scale.set(.85,.428,1.272)
  oval(fixed,edge,bx,by+.34,bz+.08,.36,.12,.54)
  mesh(fixed,new T.SphereGeometry(1,24,10),seam,bx,by+.46,bz+.08).scale.set(.06,.035,.1)
  stripe(crown,[.52,.94],[.24,.26],seam,40)

  // Engineering drum with a trim survey aperture.
  lay(skin(drum,{nu:120,nv:56}),slate);lay(skin(fairing,{nu:100,nv:44}),iron)
  for(const v of [[.058,.063],[.437,.442]])stripe(drum,[.06,.94],v,trim)
  for(const v of [[.6,.68],[.82,.9]])lay(skin(drum,{u:[.3,.78],v,nu:50,nv:8,gap:.014,lip:.03,round:.3}),keel)
  stripe(drum,[.2,.8],[.745,.755],amber,50)
  ;[[1,0,trim],[.92,-.02,recess],[.76,-.03,trim],[.7,-.04,recess],[.54,-.05,amber],[.44,-.06,recess],[.24,-.07,core]].forEach(([k,dz,m])=>lay(cap(drum,0,k,dz,false),m))
  lay(cap(drum,1,1),recess);lay(cap(drum,1,.66,.02),thrust)

  for(const side of [1,-1]){
    const arm=side>0?strut:mirrored(strut),b=side>0?pod:mirrored(pod)
    lay(skin(arm,{nu:60,nv:56}),iron)
    lay(skin(arm,{u:[.3,.86],v:[.15,.36],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    lay(skin(arm,{u:[.3,.86],v:[.64,.85],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    stripe(arm,[.2,.9],[-.022,.022],trim,50)
    // Engine pod: a closed intake cowl, then two shells around the luminous channel.
    lay(skin(b,{u:[0,.17],nu:26,nv:56}),edge)
    lay(skin(b,{u:[.17,1],v:[.045,.455],nu:80,nv:34,lip:.12}),iron)
    lay(skin(b,{u:[.17,1],v:[.545,.955],nu:80,nv:34,lip:.12}),slate)
    lay(skin(b,{u:[.164,.172],nu:1,nv:56,gap:.013}),trim)
    for(const v of [[.44,.56],[-.06,.06]])lay(skin(b,{u:[.17,.95],v,nu:80,nv:6,gap:-.09}),channel)
    lay(skin(b,{u:[.95,1],nu:4,nv:56,gap:-.06}),recess)
    lay(skin(b,{u:[.27,.82],v:[.2,.3],nu:44,nv:8,gap:.014,lip:.03,round:.3}),keel)
    // Slab-nosed cowl with a wide lit intake, as on the original pods.
    ;[[1,0,trim],[.93,-.012,recess]].forEach(([k,dz,m])=>lay(cap(b,0,k,dz,false),m))
    lay(cap({...b,point:(u,v)=>{const [x,y,z]=b.point(u,v);return [x,2.58+(y-2.58)*.3,z]}},0,.8,-.024,false),channel)
    lay(cap(b,1,1),recess);lay(cap(b,1,.74,.02),channel);lay(cap(b,1,.42,.035),core)

    const [jx,jy,jz]=hardpoints.jets[side>0?1:0]
    jets.push(halo(hull,jx,jy,jz+.2,3.2,2.4,0x6cc4ff))
    const tip=trench.point(ringAt(side*1.5,0)[0],.5)
    lamps.push(halo(hull,tip[0]+side*.2,tip[1],tip[2],.9,.9,side<0?0xff4238:0x4dffb0))
    const top=b.point(.93,.25);strobes.push(halo(hull,top[0],top[1]+.06,top[2],1.6,1.6,0xf2fbff))
  }
  bake(fixed)
  windows(hull,cabinLights(),.082,.05)

  // Ship's name across the bow, hull number on the flank of each pod.
  const paintwork=map=>new T.MeshStandardMaterial({map,color:0xb9c5cf,metalness:.2,roughness:.5,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
  const name=paintwork(wordmark(1536,256,[['MERIDIAN',132,86,'.34em'],['ESV – 07',74,198,'.3em']])),number=paintwork(wordmark(512,96,[['ESV–07',84,50,'.12em']]))
  const mark=(s,o,m)=>{const q=mesh(hull,decalGeometry(s,o),m);q.castShadow=false}
  mark(ring,{u:.5,v:.185,w:7.6,h:1.27,right:-1,up:1,nu:60,nv:10},name)
  mark(pod,{u:pod.u(5.6),v:.11,w:2.4,h:.45,right:-1,up:1},number)
  mark(mirrored(pod),{u:pod.u(5.6),v:.11,w:2.4,h:.45,right:1,up:1},number)

  // Each leg hangs from its own hinge, so it can swing aft into the hull. The foot slides on
  // the strut, which is how the ship visibly settles when it lands.
  const legs=hardpoints.gear.map((root,i)=>{
    const [x,y,z]=hardpoints.feet[i].map((v,k)=>v-root[k]),leg=group(hull,...root),foot=group(leg)
    pipe(leg,rim,[0,.2,0],[x*.55,y*.55,z*.55],.3,.24)
    for(const e of [-1,1])pipe(leg,rim,[0,0,e*.8],[x*.55,y*.55,z*.55+e*.12],.12,.09)
    box(leg,iron,-x*.12,-.12,0,.9,.1,2.1)
    pipe(foot,silver,[x*.4,y*.4,z*.4],[x,y+.36,z],.15,.13)
    cyl(foot,rim,x,y+.42,z,.2,.34,.34);cyl(foot,ink,x,y+.15,z,.52,.8,.3)
    hoop(foot,trim,x,y+.3,z,.52,.03)
    bake(foot);return {leg,foot,side:Math.sign(root[0])}
  })
  // gear 0 stowed to 1 locked down; squat is strut travel in units, negative when compressed.
  const stance=(gear,squat=0)=>legs.forEach(({leg,foot,side},i)=>{
    const g=Math.min(1,Math.max(0,gear*1.25-(i>>1)*.25)),e=g*g*(3-2*g)
    leg.visible=e>.01;leg.rotation.set((1-e)*1.75,0,(1-e)*-.5*side);leg.scale.setScalar(.55+.45*e);foot.position.y=-squat
  })
  stance(0)
  const shield=deflector(hull)
  return {hull,stance,
    // Exterior surfaces reflect whichever light rig surrounds the ship.
    update(s){
      const drive=s.hp.drive/100
      shield.update(s)
      const flash=(offset,rate,sharp)=>Math.pow(Math.max(0,Math.cos(s.t*rate+offset)),sharp)
      lamps.forEach(o=>o.material.opacity=.3+.7*flash(0,2.4,6))
      strobes.forEach((o,i)=>o.material.opacity=flash(i*.5,3.1,60))
      channel.uniforms.power.value=(.28+s.speedNow*.0085)*drive
      channel.uniforms.flow.value=s.t*(1.5+s.speedNow*.03)
      thrust.color.set(0x90ceff).multiplyScalar((.5+s.speedNow*.024)*drive)
      jets.forEach(o=>o.material.opacity=(.16+s.speedNow*.0042)*drive)
    }}
}

// Shield envelope. A hexagonal lattice lights up around the point of impact and a
// wavefront spreads from it; the rest of the envelope shows only at grazing angles.
function deflector(hull){
  const uniforms={opacity:{value:0},blocked:{value:1},origin:{value:V(0,0,-1)}}
  const o=oval(hull,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 N,E,P;void main(){P=position;N=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);E=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 N,E,P;uniform float opacity,blocked;uniform vec3 origin;
      float cells(vec2 p){
        const vec2 r=vec2(1.,1.7320508);
        vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5,g=dot(a,a)<dot(b,b)?a:b;g=abs(g);
        return smoothstep(.4,.5,max(dot(g,normalize(r)),g.x));
      }
      void main(){
        float rim=pow(1.-abs(dot(normalize(N),normalize(E))),2.6);
        float d=distance(normalize(P),origin),age=1.-opacity;
        float wave=exp(-pow((d-age*1.7)*7.,2.));
        float near=exp(-d*d*3.2);
        float grid=cells(vec2(atan(P.x,-P.z)*13.,P.y*15.));
        vec3 c=mix(vec3(1.,.32,.1),vec3(.2,.82,1.),blocked);
        float a=near*(.3+1.5*grid)+wave*(.35+.8*grid)+rim*.3;
        gl_FragColor=vec4(c*1.7,min(1.,a*opacity));
        #include <colorspace_fragment>
      }`
  }),0,.6,0,13.2,6.4,18.6)
  return {update(s){
    o.visible=s.hit>0
    if(!o.visible)return
    uniforms.opacity.value=Math.min(1,s.hit*(s.blocked?2:1));uniforms.blocked.value=+!!s.blocked
    const plate=hardpoints.plates[s.lastHit]||hardpoints.plates.guns
    uniforms.origin.value.set(...plate.p).sub(o.position).divide(o.scale).normalize()
  }}
}
