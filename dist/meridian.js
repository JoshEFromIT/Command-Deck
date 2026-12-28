// ESV-07 Meridian: a broad saucer with a bridge spine, an engineering hull and twin engine pods.
// hullform.js owns the shape; this module chooses materials and fits the details.
import {T,V,group,rng,paint,lit,finish,mesh,oval,box,cyl,ring as hoop,pipe,halo,ink,rim,silver,bake,PI,tau} from './art.js'
import {ring,ringAt,deck,belly,trench,truss,crown,drum,fairing,pod,strut,mirrored,frame,hardpoints} from './hullform.js'
import {skin,cap,decalGeometry} from './skin.js'
import {plated,vanes,intake,dish} from './plating.js'
import {coat} from './livery.js'
import {woundable,wreckage,ringBreaks} from './wounds.js'

const glowing=(color,gain)=>{const m=lit(color);m.color.multiplyScalar(gain);return m}

// One instanced quad per lit window, oriented to the hull beneath it.
function windows(parent,sites,w,h){
  const o=new T.InstancedMesh(new T.PlaneGeometry(w,h),woundable(lit(0xffffff)),sites.length),m=new T.Matrix4(),c=new T.Color()
  sites.forEach(({s,u,v,gap=.012,color,gain},i)=>{
    const {p,n,along}=frame(s,u,v),z=V(...n),x=V(...along).normalize(),y=z.clone().cross(x).normalize()
    x.crossVectors(y,z)
    o.setMatrixAt(i,m.makeBasis(x,y,z).setPosition(...p.map((q,k)=>q+n[k]*gap)))
    o.setColorAt(i,c.set(color).multiplyScalar(gain))
  })
  o.userData.keep=true;o.frustumCulled=false;parent.add(o);return o
}
// Tall slot windows in concentric bands. Most are dark: the pattern of lit cabins among unlit
// ones is what gives a hull its size.
function slots(){
  const rand=rng(977),lit=[],dark=[],tone=[0xf4f8ff,0xffedd0,0xdcecff,0xffdca4]
  const band=(s,v,n,a0,a1,share,cut=0)=>{
    let on=rand()<share
    for(let i=0;i<n;i++){
      const a=a0+(a1-a0)*(i+.5)/n;if(i%9===8||rand()<cut)continue
      if(rand()<.34)on=rand()<share
      ;(on?lit:dark).push({s,u:a/tau+.5,v,color:on?tone[Math.floor(rand()*4)]:0x05080c,gain:on?.75+rand()*1.25:1,gap:.01})
    }
  }
  // Underside: five bands on the ring and three on the belly. Topside: the shoulder and one row out.
  for(const [v,n,k] of [[.755,150,.4],[.795,168,.46],[.835,186,.32],[.905,216,.42],[.935,226,.3]])band(ring,v,n,-PI,PI,k,.06)
  for(const [v,n,k] of [[.6,64,.4],[.68,80,.5],[.755,96,.45]])for(const e of [0,1])band(belly,v,n/2,e*PI+.42,e*PI+PI-.42,k,.05)
  for(const e of [0,1]){band(deck,.145,52,e*PI+.3,e*PI+PI-.3,.55,.04);band(deck,.3,30,e*PI+.45,e*PI+PI-.45,.35,.2)}
  band(ring,.335,120,-2.7,2.7,.3,.25)
  return [...lit,...dark]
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
// Escape pods ride in rows of square hatches, lids flush with the hull.
function lifeboats(parent){
  const at=[];for(const v of [.4,.76])for(let i=0;i<84;i++){const a=-2.5+5*i/83;if(i%7<5&&Math.abs(a)>.3)at.push([a,v])}
  const o=new T.InstancedMesh(new T.BoxGeometry(.17,.03,.17),woundable(coat(finish(0xffffff,.55,.55),0x3d4650,0x9aa6b3)),at.length),m=new T.Matrix4()
  at.forEach(([a,v],i)=>{const {p,n,along}=frame(ring,...ringAt(a,v)),y=V(...n),x=V(...along).normalize(),z=x.clone().cross(y).normalize();o.setMatrixAt(i,m.makeBasis(x,y,z).setPosition(...p.map((q,k)=>q+n[k]*.004)))})
  o.userData.keep=true;o.frustumCulled=false;parent.add(o);return o
}
const wordmark=(w,h,lines)=>paint(w,h,(a,W)=>{
  a.fillStyle='#fff';a.textAlign='center';a.textBaseline='middle'
  for(const [str,size,y,spacing] of lines){a.letterSpacing=spacing;a.font=size*.8+'px Michroma, sans-serif';a.fillText(str,W/2,y)}
})

export function cruiser(scene){
  const hull=group(scene),fixed=group(hull),jets=[],lamps=[],strobes=[],rimLights=[],beacons=[],wingtips=[]
  // Bare, dark metal by default: light belongs to the windows, the markings and the engines.
  const shell={metalness:.5,roughness:.5,clearcoat:.14}
  const iron=coat(plated({...shell,contrast:.34,weave:.55}),0x454a50,0x7b8794),slate=coat(plated({...shell,contrast:.34,scale:.86,weave:.5}),0x4a5059,0x5d6874)
  const saucer=coat(plated({...shell,contrast:.3,weave:.6,grid:true}),0x4b4f53,0x828e9b),keel=coat(plated({...shell,metalness:.6,roughness:.4,contrast:.1,scale:.7}),0x16293f,0x21456f)
  const edge=coat(plated({...shell,metalness:.6,roughness:.42,contrast:.2,scale:2}),0x5d646b,0x9aa6b3),bronze=finish(0x7d5a3c,.85,.38),nozzle=finish(0x9a927f,.4,.5)
  const recess=finish(0x080c11,.5,.5),glass=finish(0x07111b,.7,.08),trim=coat(finish(0xffffff,.85,.38),0x6f7a86,0xb9c6d2),steel=coat(finish(0xffffff,.8,.42),0x252b32,0x4a545e)
  const channel=vanes(),domes=intake(),bowl=dish(),thrust=glowing(0x90ceff,1.6),seam=glowing(0x7fd0ff,1.1),amber=glowing(0xf2ba65,1.3),core=glowing(0xd9f4ff,2.4),impulse=glowing(0xff5a2a,1.2)
  for(const m of [iron,slate,saucer,keel,edge,bronze,nozzle,recess,glass,trim,steel,channel,domes,bowl,thrust,seam,amber,core,impulse])woundable(m)
  // Each engine is its own assembly so that it can be shot away.
  const engines={starboardPod:group(hull),portPod:group(hull)}
  for(const o of Object.values(engines))o.userData.engine=true
  const lay=(geo,mat,to=fixed)=>mesh(to,geo,mat)
  const stripe=(s,u,v,mat,nu=90)=>lay(skin(s,{u,v,nu,nv:1,gap:.009}),mat)

  // Saucer: the ring's upper and lower shells meet at the dark rim trench; a raised deck and a
  // shallow belly close the middle, each parted from the ring by a channel.
  lay(skin(ring,{v:[0,.5],nu:220,nv:46}),saucer)
  lay(skin(ring,{v:[.5,.635],nu:180,nv:8}),steel)
  lay(skin(deck,{v:[.115,1],nu:200,nv:30}),saucer);lay(skin(deck,{v:[0,.115],nu:180,nv:6}),steel)
  lay(skin(belly,{v:[0,.86],nu:180,nv:26}),slate);lay(skin(belly,{v:[.86,1],nu:180,nv:6}),steel)
  stripe(deck,[0,1],[.118,.126],trim,180);stripe(belly,[0,1],[.838,.848],trim,180)
  // Fittings on the deck: tapered recesses to either side of the spine, sensor blisters, hatches.
  for(const side of [-1,1]){
    const span=(a,b)=>[ringAt(side*(side>0?a:b),0)[0],ringAt(side*(side>0?b:a),0)[0]]
    for(const [a,b,v0,v1,m] of [[.8,1.34,.44,.455,recess],[1.6,2.14,.44,.455,recess],[.66,.7,.2,.62,recess],[2.36,2.4,.2,.62,recess],[1.05,1.09,.24,.4,steel],[1.83,1.87,.24,.4,steel]])lay(skin(deck,{u:span(a,b),v:[v0,v1],nu:30,nv:8,gap:.014,lip:.03}),m)
    for(const [s,a,v,r] of [[deck,1.46,.42,.24],[deck,.98,.62,.17],[deck,2.02,.64,.17],[belly,1.2,.45,.2],[belly,1.95,.45,.2]]){const {p,n}=frame(s,...ringAt(side*a,v)),o=oval(fixed,edge,...p,r,.07,r);o.quaternion.setFromUnitVectors(V(0,1,0),V(...n))}
    for(let i=0;i<6;i++)lay(skin(belly,{u:span(.62+i*.32,.72+i*.32),v:[.2,.32],nu:5,nv:3,gap:.012,lip:.02}),i%2?bronze:recess)
  }
  // Lower sensor dome, a little ahead of the engineering hull.
  oval(fixed,edge,0,-.46,-8.35,.74,.2,.66);oval(fixed,glass,0,-.56,-8.35,.5,.2,.45);mesh(fixed,new T.SphereGeometry(1,24,10),seam,0,-.755,-8.35).scale.set(.1,.03,.1)
  lay(skin(ring,{v:[.635,1],nu:200,nv:30}),slate)
  // The trench surface faces outward with v rising, opposite in sense to the ring.
  lay(skin({...trench,flip:true},{nu:200,nv:2}),recess)
  stripe(ring,[0,1],[.026,.034],trim,200);stripe(ring,[0,1],[.449,.457],trim,200)
  // Beam arrays: bronze emitter strips let into the upper and lower hull, cut into segments.
  for(const [v,a0,a1] of [[.105,.62,1.1],[.105,-1.1,-.62],[.36,-.72,.72],[.86,-1.5,-.35],[.86,.35,1.5]]){
    const n=Math.round(Math.abs(a1-a0)*22)
    lay(skin(ring,{u:[ringAt(a0-.012,0)[0],ringAt(a1+.012,0)[0]],v:[v-.013,v+.013],nu:60,nv:2,gap:.008,lip:.02}),recess)
    for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n;lay(skin(ring,{u:[ringAt(a+.003,0)[0],ringAt(a+(a1-a0)/n-.003,0)[0]],v:[v-.008,v+.008],nu:3,nv:1,gap:.022,lip:.02}),bronze)}
  }
  // Manoeuvring quads round the rim, and the sublight engines on its after face.
  for(const a of [.92,2.02,-.92,-2.02,2.72,-2.72])for(const v of [.052,.955]){
    const u=ringAt(a,0)[0];lay(skin(ring,{u:[u-.0075,u+.0075],v:[v-.017,v+.017],nu:4,nv:3,gap:.012,lip:.02}),nozzle)
    for(const [du,dv] of [[-1,-1],[1,-1],[-1,1],[1,1]])lay(skin(ring,{u:[u+du*.0036-.0021,u+du*.0036+.0021],v:[v+dv*.0075-.005,v+dv*.0075+.005],nu:2,nv:2,gap:.02}),recess)
  }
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
  ;[[1,0,bronze],[.93,-.02,recess]].forEach(([k,dz,m])=>lay(cap(drum,0,k,dz,false),m))
  // The bowl is a shallow dish set back inside its rim.
  const face=new T.LatheGeometry([[0,-.2],[.2,-.17],[.5,-.09],[.8,-.02],[1,.03]].map(q=>new T.Vector2(...q)),64).rotateX(-PI/2)
  const array=mesh(hull,face,bowl,0,-1.24,-6.79);array.scale.set(.9,.57,1);array.castShadow=false
  mesh(fixed,new T.TorusGeometry(1,.035,10,80),bronze,0,-1.24,-6.8).scale.set(.93,.595,1.4)
  for(let i=0;i<3;i++){const t=i*tau/3+PI/2;pipe(fixed,trim,[Math.cos(t)*.86,-1.24+Math.sin(t)*.55,-6.82],[Math.cos(t)*.1,-1.24+Math.sin(t)*.064,-7.02],.018)}
  lay(cap(drum,1,1),recess);lay(cap(drum,1,.66,.02),thrust)

  for(const side of [1,-1]){
    const arm=side>0?strut:mirrored(strut),b=side>0?pod:mirrored(pod)
    lay(skin(arm,{nu:60,nv:56}),iron)
    lay(skin(arm,{u:[.3,.86],v:[.15,.36],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    lay(skin(arm,{u:[.3,.86],v:[.64,.85],nu:56,nv:10,gap:.014,lip:.03,round:.3}),keel)
    stripe(arm,[.2,.9],[-.022,.022],trim,50)
    // Engine pod: a glazed intake dome, then two shells around the luminous channel.
    const name=side>0?'starboardPod':'portPod',pack=engines[name],works=group(pack)
    lay(skin(b,{u:[0,.17],nu:26,nv:56}),edge,works)
    lay(skin(b,{u:[.17,1],v:[.045,.455],nu:80,nv:34,lip:.12}),iron,works)
    lay(skin(b,{u:[.17,1],v:[.545,.955],nu:80,nv:34,lip:.12}),slate,works)
    for(const u of [.03,.164])lay(skin(b,{u:[u,u+.008],nu:1,nv:56,gap:.013}),u<.1?bronze:trim,works)
    for(const v of [[.44,.56],[-.06,.06]])lay(skin(b,{u:[.17,.95],v,nu:80,nv:6,gap:-.09}),channel,works)
    lay(skin(b,{u:[.95,1],nu:4,nv:56,gap:-.06}),recess,works)
    lay(skin(b,{u:[.27,.82],v:[.2,.3],nu:44,nv:8,gap:.014,lip:.03,round:.3}),keel,works)
    for(let i=0;i<9;i++)lay(skin(b,{u:[.3+i*.062,.306+i*.062],v:[.13,.18],nu:1,nv:4,gap:.01}),recess,works)
    ;[[1,0,trim],[.94,-.012,recess]].forEach(([k,dz,m])=>lay(cap(b,0,k,dz,false),m,works))
    const glow=mesh(pack,new T.SphereGeometry(1,48,24,0,tau,0,PI/2).rotateX(-PI/2),domes,side*7.42,2.58,.95);glow.scale.set(.63,.47,.52);glow.castShadow=false
    lay(cap(b,1,1),recess,works);lay(cap(b,1,.74,.02),channel,works);lay(cap(b,1,.42,.035),core,works)

    const [jx,jy,jz]=hardpoints.jets[side>0?1:0]
    jets.push(halo(pack,jx,jy,jz+.2,3.2,2.4,0x6cc4ff))
    const tip=trench.point(ringAt(side*1.5,0)[0],.5)
    lamps.push(halo(hull,tip[0]+side*.2,tip[1],tip[2],.9,.9,side<0?0xff4238:0x4dffb0))
    const top=b.point(.93,.25);strobes.push(halo(pack,top[0],top[1]+.06,top[2],1.6,1.6,0xf2fbff))
    // Coloured navigation lamps on the outboard shoulders of the engine pods.
    const wing=frame(b,pod.u(3.2),.07),winglight=halo(pack,wing.p[0]+wing.n[0]*.08,wing.p[1]+wing.n[1]*.08,wing.p[2]+wing.n[2]*.08,1.05,1.05,side<0?0xff4238:0x4dffb0)
    winglight.userData={mark:'wingtip',part:name};wingtips.push(winglight)
    // Sublight exhausts glow in the after quarters of the rim trench.
    lay(skin({...trench,flip:true},{u:[ringAt(side>0?2.2:-2.6,0)[0],ringAt(side>0?2.6:-2.2,0)[0]],v:[.12,.88],nu:20,nv:2,gap:.012}),impulse)
    bake(works)
  }
  // Blinking marker lights round the rim chase, with alternating anti-collision beacons on the
  // bridge and under the lower sensor dome.
  ;[[-2.65,'port'],[-2.05,'port'],[-.85,'port'],[-.45,'bow'],[.45,'bow'],[.85,'starboard'],[2.05,'starboard'],[2.65,'starboard']]
   .forEach(([a,part],i)=>{
     const {p,n}=frame(trench,ringAt(a,0)[0],.5),o=halo(hull,p[0]+n[0]*.08,p[1],p[2]+n[2]*.08,.82,.82,i%2?0xffe0a8:0xffb45c)
     o.userData={mark:'rim',part,phase:i*.78};rimLights.push(o)
   })
  ;[[0,2.78,-6.62,'bridge',1.2],[0,-.86,-8.35,'engineering',1.05]].forEach(([x,y,z,part,size],i)=>{
    const o=halo(hull,x,y,z,size,size,0xff8a3d);o.userData={mark:'beacon',part,phase:i?Math.PI:0};beacons.push(o)
  })
  bake(fixed)
  const ports=windows(hull,cabinLights(),.082,.05),cabins=windows(hull,slots(),.05,.15)
  lifeboats(hull)

  // Ship's name across the bow, hull number on the flank of each pod.
  const paintwork=map=>woundable(new T.MeshStandardMaterial({map,color:0xc9d6e2,emissive:0x8fa4b8,emissiveMap:map,emissiveIntensity:.16,metalness:.1,roughness:.6,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  const name=paintwork(wordmark(1536,256,[['MERIDIAN',132,86,'.34em'],['ESV – 07',74,198,'.3em']])),number=paintwork(wordmark(512,96,[['ESV–07',84,50,'.12em']]))
  const mark=(to,s,o,m)=>{const q=mesh(to,decalGeometry(s,o),m);q.castShadow=false}
  mark(hull,ring,{u:.5,v:.185,w:7.6,h:1.27,right:-1,up:1,nu:60,nv:10},name)
  mark(engines.starboardPod,pod,{u:pod.u(5.6),v:.11,w:2.4,h:.45,right:-1,up:1},number)
  mark(engines.portPod,mirrored(pod),{u:pod.u(5.6),v:.11,w:2.4,h:.45,right:1,up:1},number)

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
  const damage=wreckage(hull,[[ring,{v:[0,1],nu:150,nv:44}],[deck,{nu:110,nv:24}],[belly,{nu:110,nv:24}],[truss,{nu:70,nv:30}],[drum,{nu:80,nv:40}],[fairing,{nu:60,nv:28}],[crown,{nu:40,nv:20}],[strut,{nu:36,nv:30}],[mirrored(strut),{nu:36,nv:30}],
    [pod,{nu:60,nv:36},engines.starboardPod],[mirrored(pod),{nu:60,nv:36},engines.portPod]])
  const breaks=ringBreaks(hull)
  // An engine that has been shot away tumbles aft and is left behind. In air it is handed over to
  // the land, turning about its own middle, and falls from there.
  const fallen={}
  const part=(frame,air)=>{for(const [k,o] of Object.entries(engines)){
    const since=frame.shed[k]?frame.t-frame.shed[k]:-1,side=k==='portPod'?-1:1
    if(since<0&&fallen[k]){hull.add(o);fallen[k].removeFromParent();delete fallen[k];o.position.set(0,0,1e-6)}
    if(fallen[k])continue
    if(air?.drop&&since>=0&&since<.4){const g=fallen[k]=group(hull,side*7.42,1.6,8.8);g.add(o);o.position.set(-side*7.42,-1.6,-8.8);o.rotation.set(0,0,0);air.drop(g,{dir:[side,.25,.35],size:4.6,spin:[.5,-side*.35,side*.8]});continue}
    if(since<0){if(o.position.lengthSq()){o.position.set(0,0,0);o.rotation.set(0,0,0)}o.visible=true;continue}
    o.visible=since<30;o.position.set(side*since*.9,since*.35,since*(.6+since*.22));o.rotation.set(since*.07,-side*since*.05,side*since*.16)
  }}
  return {hull,stance,
    // Exterior surfaces reflect whichever light rig surrounds the ship.
    // `air`: which way is down and how the wind goes past, in her own frame. Null in space.
    update(s,dt=0,height=720,air=null){
      const drive=s.frame.dying>8?0:s.hp.drive/100
      damage.update(s.frame,dt,height,air);part(s.frame,air);breaks(s.frame,air)
      // The lights fail in stages when the ship is dying.
      const {dying}=s.frame,alive=!dying?1-.75*Math.min(1,s.blackout||0):dying>10.4?0:Math.sin(s.t*23)*Math.sin(s.t*7.3)>-.25+dying*.09?.8:.05
      ports.material.color.setScalar(alive);cabins.material.color.setScalar(alive);seam.color.set(0x7fd0ff).multiplyScalar(1.1*alive)
      shield.update(s)
      const flash=(offset,rate,sharp)=>Math.pow(Math.max(0,Math.cos(s.t*rate+offset)),sharp)
      lamps.forEach((o,i)=>{o.material.opacity=.3+.7*flash(0,2.4,6);o.visible=!s.frame.shed[i?'port':'starboard']})
      strobes.forEach((o,i)=>o.material.opacity=flash(i*.5,3.1,60))
      rimLights.forEach(o=>{o.material.opacity=.06+.94*flash(-o.userData.phase,2.05,7);o.visible=!s.frame.shed[o.userData.part]})
      beacons.forEach(o=>{o.material.opacity=.08+.92*flash(o.userData.phase,2.1,4);o.visible=!s.frame.shed[o.userData.part]})
      wingtips.forEach((o,i)=>{o.material.opacity=.28+.72*flash(i?1.1:0,1.8,5);o.visible=!s.frame.shed[i?'portPod':'starboardPod']})
      channel.uniforms.power.value=(.28+s.speedNow*.0085)*drive
      channel.uniforms.flow.value=s.t*(1.5+s.speedNow*.03)
      domes.uniforms.power.value=bowl.uniforms.power.value=(.3+s.speedNow*.007)*drive;domes.uniforms.flow.value=s.t*(1.1+s.speedNow*.02);bowl.uniforms.flow.value=s.t
      impulse.color.set(0xff5a2a).multiplyScalar((.35+s.speedNow*.012)*drive)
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
        float a=near*(.18+1.2*grid)+wave*(.2+.6*grid)+rim*.16;
        gl_FragColor=vec4(c*1.35,min(1.,a*opacity));
        #include <colorspace_fragment>
      }`
  }),0,.6,0,13.2,6.4,18.6)
  return {update(s){
    o.visible=s.hit>0&&s.shield>0&&!s.perish&&s.running   // the envelope answers weapons, not blasts from inside
    if(!o.visible)return
    uniforms.opacity.value=Math.min(1,s.hit*(s.blocked?2:1));uniforms.blocked.value=+!!s.blocked
    const plate=hardpoints.plates[s.lastHit]||hardpoints.plates.guns
    uniforms.origin.value.set(...plate.p).sub(o.position).divide(o.scale).normalize()
  }}
}
