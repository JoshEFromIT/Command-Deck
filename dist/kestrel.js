import {T,V,group,rng,lit,finish,mesh,oval,box,cyl,ring,halo,silver,rim,ink,bake,PI,tau,screenColor} from './art.js'
import {sweep} from './skin.js'

// Kestrel heavy interceptor, facing +Z. Weapon origins are defined in the
// ship's local frame so its banks and turns carry the firing ports with it.
export function kestrel(parent){
 const g=group(parent),body=group(g),ports=[],glows=[],damage=[]
 const ceramic=finish(0xb6afa1,.41,.38),slab=finish(0x746f6a,.58,.4),graphite=finish(0x22242b,.64,.4)
 const oxide=finish(0x9c3822,.47,.39),window=lit(0xffae70),hot=lit(0xff8556)
 const polygon=[[-.52,1],[.52,1],[1,.19],[.76,-.8],[.46,-1],[-.46,-1],[-.76,-.8],[-1,.19]]
 function forge(m,side,rows){
   sweep(body,m,rows.map(([x,y,z,w,h])=>polygon.map(([a,b])=>[x*side+a*w,y+b*h,z])))
 }
 forge(graphite,1,[[0,.51,-6.35,2.06,1.22],[0,.03,-2.51,2.94,1.9],[0,0,2,2.31,1.28],[0,-.16,5.49,.68,.59]])
 forge(slab,1,[[0,1.12,-5.8,1.54,.91],[0,1.47,-2,1.48,1.09],[0,1.27,.82,1.53,.47],[0,.23,4.38,.97,.45]])
 forge(ceramic,1,[[0,1.6,-4,1.12,.78],[0,2.18,-1.8,.91,.57],[0,1.62,.9,.49,.33]])
 forge(oxide,1,[[0,-.87,-2,1.46,.91],[0,-.81,2.89,1.14,.55],[0,-.51,5.18,.84,.37]])
 for(let s of [-1,1]){
   // Swept blades, broken leading edges and counter-canted tailplanes.
   forge(slab,s,[[10.2,.09,-5.6,.24,.16],[7.38,-.22,-3.38,2.18,.56],[4.26,-.33,-.41,2.68,.77],[2.39,.06,2.57,.47,.41]])
   forge(ceramic,s,[[10.16,.16,-5.39,.26,.11],[7.26,.05,-3.13,1.81,.39],[4.04,.26,.43,1.59,.39],[3.44,.25,2.45,.67,.24]])
   forge(oxide,s,[[8.24,.13,-4.11,.76,.35],[7.36,.12,-3.19,.88,.39],[5.76,.26,-1.21,.47,.33]])
   forge(graphite,s,[[6.4,1.18,-6.21,.23,.24],[5.84,.56,-5.39,.68,.82],[5.32,-.21,-2.07,.84,1.23],[4.86,-.58,.34,.46,.67]])
   forge(ceramic,s,[[6.15,3.41,-5.97,.09,.12],[5.93,2.34,-4.89,.17,1.07],[5.23,.49,-.91,.25,.44]])
   forge(oxide,s,[[6.11,3.31,-5.94,.104,.12],[6.04,3.08,-5.43,.14,.29],[5.61,1.84,-3.17,.14,.13]])
   // Longitudinal weapons sponsons, each with an exposed coil and a shroud.
   forge(graphite,s,[[3.18,-.22,-4.32,.76,.91],[3.72,-.28,-.9,1.22,1.19],[3.46,-.31,3.84,.85,.81],[3.24,-.26,6.64,.49,.39]])
   forge(ceramic,s,[[3.42,.32,-3.42,.94,.56],[3.47,.56,.77,1.01,.54],[3.24,.23,5.12,.55,.27],[3.24,.05,6.23,.32,.12]])
   for(let k=0;k<11;k++)box(body,k%4===0?oxide:graphite,s*3.53,1.064,-2.04+k*.23,.98,.081,.128,-.078)
   for(let k=0;k<4;k++)box(body,k===1?oxide:slab,s*3.31,-.29,4.34+k*.4,1.25,.79,.21)
   cyl(body,graphite,s*3.24,-.26,6.77,.32,.42,1.14,16,PI/2)
   for(let k=0;k<4;k++)ring(body,k===3?oxide:rim,s*3.24,-.26,6.62+k*.21,.35,.058,0,tau,18)
   cyl(body,hot,s*3.24,-.26,7.36,.15,.15,.05,16,PI/2)
   ports.push(V(s*3.24,-.26,7.43));glows.push(halo(g,s*3.24,-.26,7.5,3.61,3.61,0xff4222,.12))
   for(let i=0;i<7;i++)box(body,window,s*(.24+i*.147),1.49-i*.056,1.72-i*.093,.089,.064,.175)
   for(let i=0;i<3;i++)box(body,silver,s*(1.26+i*.19),-.06,4.19-i*.36,.082,.48,1.27)
   box(body,window,s*9.58,.11,-4.92,.34,.075,.12)
   halo(g,s*9.62,.16,-4.78,1.54,1.21,0xff7748,.55)
   for(let i=0;i<3;i++)damage.push(halo(g,s*(2.48+i*.66),.92-i*.21,1.52+i*.91,2.4,2.4,0xff6f22))
 }
 bake(body)
 const shield=oval(g,new T.ShaderMaterial({
   uniforms:{alpha:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 N,E;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;E=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 N,E;uniform float alpha;void main(){float f=1.-max(dot(normalize(N),normalize(E)),0.);gl_FragColor=vec4(.76,.34,.09,alpha*(.044+pow(f,2.)*.92));${screenColor}}`
 }),0,0,0,12.64,5.04,9.94)
 return {g,ports,update(s){
   shield.visible=s.enemyBlock&&s.enemyFlare>0;shield.material.uniforms.alpha.value=s.enemyFlare
   damage.forEach((o,k)=>{o.visible=s.enemy<47&&s.enemy>0;o.material.opacity=(.42+.28*Math.sin(s.t*13+k))*(1-s.enemy*.01)})
   glows.forEach((o,i)=>o.material.opacity=.16+(s.incoming&&i===s.n%2?Math.max(0,1-s.eta*.57):0))
 }}
}
// Expanding debris follows ballistic trajectories in the impact frame.
export function fragments(fx){
 const r=rng(883),n=140,buffer=new Float32Array(n*6),colors=[],velocity=[]
 const geo=new T.BufferGeometry()
 for(let i=0;i<n;i++){
   const t=tau*r(),u=2*r()-1,s=Math.sqrt(1-u*u),v=4+26*r()
   velocity.push(v*s*Math.cos(t),v*s*Math.sin(t),v*u)
   colors.push(1,.7,.28,.48,.065,.004)
 }
 geo.setAttribute('position',new T.BufferAttribute(buffer,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const obj=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false}))
 obj.frustumCulled=false;fx.add(obj)
 return function(point,remaining,scale){
   obj.visible=remaining>0
   if(!obj.visible)return
   obj.position.copy(point);obj.material.opacity=remaining
   const u=(1-remaining)*scale
   for(let i=0;i<n;i++)for(let j=0;j<3;j++){
     const p=velocity[i*3+j]*u
     buffer[6*i+j]=p;buffer[6*i+3+j]=p*.89
   }
   geo.attributes.position.needsUpdate=true
 }
}
