import {paint,panel,T,PI,tau,V,group,rng,lit,finish,mesh,oval,box,cyl,ring,pipe,halo,gold,ice,white,ivory,ink,rim,silver,bake,screenColor} from './art.js'
export function landscape(parent){
 const land=group(parent),seed=rng(4703)
 const sky=mesh(land,new T.SphereGeometry(2350,44,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,uniforms:{air:{value:1},fade:{value:1},cold:{value:0}},
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dir;uniform float air;uniform float fade;uniform float cold;void main(){
   vec3 d=normalize(dir);float f=pow(max(0.,d.y),.52);float s=max(dot(d,normalize(vec3(.67,.32,.48))),0.);
   vec3 c=mix(vec3(.97,.77,.56),vec3(.036,.24,.53),min(1.,f*1.26));
   c=mix(c,vec3(.44,.71,.88)*(.96-.53*f),cold*.43);
   vec3 edge=mix(vec3(.055,.137,.25),vec3(.93,.76,.55),air);
   c=mix(vec3(.012,.029,.09)+edge*exp(-abs(d.y)*8.),c,air);
   c+=vec3(1.,.77,.4)*(pow(s,38.)*.54+pow(s,1900.));
   gl_FragColor=vec4(c,fade);${screenColor}}`
 }))
 sky.renderOrder=-4
 let moon=oval(land,lit(0xd5efff,{transparent:true,opacity:.56,fog:false}),165,255,430,68,68,68)
 const ridge=new T.PlaneGeometry(704,704,198,198);ridge.rotateX(-PI*.5)
 const pts=ridge.attributes.position,colors=[]
 const noiseGrid=Float32Array.from({length:65536},()=>seed())
 function n(x,y){
   let i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
   const a=(x,y)=>noiseGrid[(y&255)*256+(x&255)]
   return ((1-fx)*a(i,j)+fx*a(i+1,j))*(1-fy)+((1-fx)*a(i,j+1)+fx*a(i+1,j+1))*fy
 }
 for(let i=0;i<pts.count;i++){
   const x=pts.getX(i),z=pts.getZ(i),r=Math.hypot(x,z)
   let h=-.5
   for(let j=0;j<7;j++)h+=(1-Math.abs(n(x/99*2**j,z/99*2**j)*2-1))*.49**j
   h=h*Math.min(1,Math.max(0,(r-43)/170))*54-7
   pts.setY(i,h)
   let color=new T.Color(h>29+seed()*6?0xf2fbff:h>19?0x6e7580:h>4?0x8e7465:0x665654).multiplyScalar(.6+seed()*.6)
   colors.push(color.r,color.g,color.b)
 }
 ridge.setAttribute('color',new T.Float32BufferAttribute(colors,3));ridge.computeVertexNormals()
 const sediment=paint(512,512,(a,w,h)=>{
   a.fillStyle='#cccccc';a.fillRect(0,0,w,h)
   for(let i=0;i<36000;i++){
     const y=seed()*h
     a.fillStyle=seed()>.41?'#19222a36':'#ffffff61'
     a.fillRect(seed()*w,y,seed()*13,seed()*3)
   }
 })
 sediment.wrapS=sediment.wrapT=T.RepeatWrapping;sediment.repeat.set(15,15)
 const mountains=mesh(land,ridge,finish(0xffffff,0,.88,{vertexColors:true,map:sediment,bumpMap:sediment,bumpScale:.42}));mountains.castShadow=false
 const sea={time:{value:0},fade:{value:0}}
 const water=mesh(land,new T.CircleGeometry(640,100),new T.ShaderMaterial({
   uniforms:sea,transparent:true,
   vertexShader:`varying vec3 positionWS;varying vec2 waterXZ;
   void main(){waterXZ=position.xy;vec4 wp=modelMatrix*vec4(position,1.);positionWS=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
   fragmentShader:`varying vec3 positionWS;varying vec2 waterXZ;uniform float time;uniform float fade;
   float wave(vec2 p){return .43*sin(p.x+p.y*.55+time*.93)+.24*cos(p.y*1.47+p.x*.26+time*.74)+.21*sin(3.1*p.y+p.x-time*1.34)+.12*sin(p.x*4.3-p.y*.69-time*.69);}
   void main(){
    vec2 p=waterXZ*1.16;
    vec3 toEye=cameraPosition-positionWS;
    vec3 view=normalize(toEye);
    float z=wave(p);
    vec3 n=normalize(vec3(z-wave(p+vec2(.09,0.)),1.,z-wave(p+vec2(0.,.09))));
    float grazing=pow(1.-max(0.,dot(n,view)),3.);
    vec3 r=reflect(-view,n);
    vec3 sun=normalize(vec3(.67,.32,.48));
    float shine=pow(max(0.,dot(r,sun)),76.);
    vec3 water=mix(vec3(.073,.285,.348),vec3(.55,.77,.88),grazing);
    water+=vec3(.89,.75,.46)*shine+.022*z;
    float haze=1.-exp(-pow(length(toEye)*.0053,2.));
    gl_FragColor=vec4(mix(water,vec3(.88,.78,.73),haze),fade);${screenColor}
   }`}),0,-4.43,0)
 water.rotation.x=-PI/2;water.renderOrder=-3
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
 const windows=paint(768,1024,(a,w,h)=>{
   a.fillStyle='#d2dee6';a.fillRect(0,0,w,h)
   for(let i=0;i<32;i++){
      a.fillStyle='#394959';a.fillRect(0,i*32,w,17)
      for(let j=0;j<20;j++){
        a.fillStyle=seed()<.27?'#fff3c3':'#789aae';a.fillRect(j*39,i*32+3,24,10)
      }
      a.fillStyle='#899498';a.fillRect(0,i*32+17,w,3)
   }
   for(let j=0;j<6;j++){a.fillStyle='#e9ebea';a.fillRect(j*128,0,14,h)}
 })
 const highRise=finish(0xffffff,.29,.48,{map:windows,bumpMap:windows,bumpScale:.03})
 cyl(pad,rim,0,-2.04,0,21,19,4,80)
 const surfaceMap=paint(1024,1024,(a,w,h)=>{
   a.fillStyle='#a1aab2';a.fillRect(0,0,w,h)
   for(let j=0;j<32;j++)for(let k=0;k<32;k++){
     a.fillStyle=seed()>.5?'#e6efff33':'#22335518';a.fillRect(j*32+1,k*32+1,31,31)
     a.strokeStyle='#25364688';a.lineWidth=.7;a.strokeRect(j*32,k*32,32,32)
   }
   a.fillStyle='#eee6be';a.textAlign='center';a.font='bold 42px Arial';a.fillText('L  Z    /    0  7',512,831)
 })
 cyl(pad,finish(0xd7e1f1,.3,.68,{map:surfaceMap,bumpMap:surfaceMap,bumpScale:.011}),0,-.13,0,20.86,20.86,.26,96)
 for(let i=0;i<80;i++){
   let a=i*tau/80,x=Math.sin(a),z=Math.cos(a)
   box(pad,i%4?ivory:gold,x*18,.015,z*18,.45,.018,1.6,0,a)
   if(i%4===0){
     cyl(pad,ink,x*20,.56,z*20,.11,.18,1.17,12);cyl(pad,ice,x*20,1.21,z*20,.102,.102,.28,12)
   }
   if(i%5===0)box(pad,rim,x*9.9,.006,z*9.9,.046,.01,19.75,0,a)
 }
 for(let i of [4,11,16,19])ring(pad,i===16?gold:ink,0,.014,0,i,.057,PI/2,tau,126)
 for(let j=0;j<14;j++){
   let x=50+seed()*16,z=4+seed()*24,h=5+seed()*23
   cyl(pad,highRise,x,h/2-11,z,1.35,1.91,h+16,24)
   cyl(pad,rim,x,-7.55,z,2.35,3.5,14.5,12)
   ring(pad,gold,x,-.28,z,2.33,.12)
   cyl(pad,silver,x,h-2,z,.13,.24,2.05,10)
   cyl(pad,white,x,h-.98,z,.15,.15,.12,10)
   for(let k=0;k<4;k++)ring(pad,ink,x,h-4-k,z,1.37,.248)
   cyl(pad,white,x,h-3,z,1.52,1.51,.12)
 }
 bake(pad)
 const elevation=(x,z)=>{
   const u=Math.min(197.999,Math.max(0,x*198/704+99)),v=Math.min(197.999,Math.max(0,z*198/704+99))
   const a=Math.floor(u),b=Math.floor(v),j=a+b*199
   const line=i=>pts.getY(i)+(pts.getY(i+1)-pts.getY(i))*(u-a)
   return line(j)+(line(j+199)-line(j))*(v-b)
 }
 // Fade in the valley beyond the limb before leaving the high cloud layers.
 const terrain=group(land)
 for(const child of [...land.children])if(child!==sky&&child!==moon&&child!==terrain)terrain.add(child)
 const copies=new Map()
 terrain.traverse(o=>{
   if(!o.material||o===water)return
   if(!copies.has(o.material))copies.set(o.material,o.material.clone())
   o.material=copies.get(o.material)
   if(!o.material.transparent){
     o.material.transparent=true
     o.renderOrder=-2
   }
 })
 return {land,sky,under,moon,elevation,fade(value,time=0){
   for(const [base,m] of copies)m.opacity=value*base.opacity
   terrain.visible=value>.002
   sea.time.value=time;sea.fade.value=value
 },setBiome(cold){
   sky.material.uniforms.cold.value=cold?1:0
   mountains.material.color.set(cold?0xaaccee:0xffdda9)
   moon.position.x=cold?195:-228;moon.position.y=cold?141:115
   moon.scale.setScalar(cold?73:41)
   moon.material.color.set(cold?0xe4f5ff:0xffdaab)
 }}
}
