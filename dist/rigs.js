// Reflection rigs. Each is a small set of glowing cards, prefiltered once into an
// environment map, so polished surfaces have something believable to reflect.
import {T,V} from './art.js'

function studio(dome,cards){
  const scene=new T.Scene()
  scene.add(new T.Mesh(new T.SphereGeometry(40,32,24),new T.ShaderMaterial({side:T.BackSide,
    uniforms:Object.fromEntries(['top','middle','bottom'].map((k,i)=>[k,{value:V(...dome[i])}])),
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 top,middle,bottom;void main(){float y=normalize(d).y;
      gl_FragColor=vec4(y>0.?mix(middle,top,sqrt(y)):mix(middle,bottom,sqrt(-y)),1.);}`})))
  for(const [direction,w,h,color,gain] of cards){
    const material=new T.MeshBasicMaterial({color,side:T.DoubleSide});material.color.multiplyScalar(gain)
    const card=new T.Mesh(new T.PlaneGeometry(w,h),material)
    card.position.copy(V(...direction).normalize().multiplyScalar(20));card.lookAt(0,0,0);scene.add(card)
  }
  return scene
}
export function reflections(renderer){
  let source=new T.PMREMGenerator(renderer)
  const outside=[[[.42,.62,1],[.95,.85,.74],[.24,.2,.17]],[[[14,15,20],7,7,0xfff0d2,22]]]
  const develop=(dome,cards,blur)=>{
    const scene=studio(dome,cards),map=source.fromScene(scene,blur).texture
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    return map
  }
  const maps={
    // Key from the bow quarter, long strips for highlights along the hull, planet glow to port.
    space:develop([[.035,.05,.09],[.02,.028,.05],[.012,.018,.034]],[
      [[-14,25,-29],12,8,0xfff0d8,4.5],[[3,20,4],3.4,34,0xdcebff,1.5],[[20,5,12],9,24,0x66b4ff,1.05],[[-20,4,10],1.6,34,0xbfe0ff,1.5],[[0,-20,-3],14,20,0x4b86c4,.3]],.02),
    day:develop(...outside,.03),
    cabin:develop([[.86,.93,1],[.6,.66,.74],[.24,.27,.32]],[
      [[0,20,0],5,34,0xf7fbff,5.5],[[12,18,0],2.5,34,0xeaf4ff,4],[[-12,18,0],2.5,34,0xeaf4ff,4],[[0,3,-20],26,9,0x26456e,1.3]],.03)
  }
  source.dispose()
  // The open sky where nothing photographs it: by day, and in two or three steps down to night. The
  // darker ones are only made when somebody stays out that long.
  const darker=[];maps.sky=k=>{
    const step=k>.8?0:k>.42?1:k>.2?2:3;if(!step)return maps.day
    if(!darker[step]){source=new T.PMREMGenerator(renderer);const by=[1,.6,.3,.075][step],[dome,[[at,w,h,color,gain]]]=outside;darker[step]=develop(dome.map((c,i)=>c.map(v=>v*by*(i===1&&step===1?.9:1))),[[at,w,h,step<3?0xffcf98:0xbcd0ff,gain*by*by]],.03);source.dispose()}
    return darker[step]
  }
  return maps
}
