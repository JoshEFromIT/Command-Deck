// ESV-07 Meridian. The bow points along -Z. Distances are local hull units.
import {T,V,group,rng,paint,lit,finish,mesh,oval,box,cyl,ring,pipe,halo,ink,rim,silver,bake,PI,tau} from './art.js'
export const gunPorts=[-1,1].map(s=>V(s*4.21,1.18,-13.62))
export const tubes=[-1,1].map(s=>V(s*1.92,.62,-14.20))
const {sin,cos,abs}=Math
const pattern=paint(1536,768,(a,w,h)=>{
 const random=rng(221)
 a.fillStyle='#535456';a.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=48)for(let x=0;x<w;){
   let b=24*(1+Math.floor(random()*5)),v=173+random()*56
   a.fillStyle='rgb('+v+','+v+','+(v+2)+')';a.fillRect(x+1,y+1,b-1,47)
   a.fillStyle='#ffffff5e';a.fillRect(x+1,y+1,b-1,1)
   a.fillStyle='#10141b85'
   if(random()<.09)for(let k=0;k<6;k++)a.fillRect(x+4,y+6+k*3,13,1.5)
   if(random()<.15){a.strokeStyle='#20212963';a.strokeRect(x+4,y+24,b-8,18)}
   for(let i=0;i<13;i++)a.fillRect(x+random()*b,y+random()*45,random()*2,1)
   x+=b
 }
 for(let i=0;i<7000;i++){a.fillStyle=i%2?'#ffffff0d':'#0000000c';a.fillRect(random()*w,random()*h,random()*45,1)}
})
pattern.wrapS=pattern.wrapT=T.RepeatWrapping
// Sweep beveled sections. Duplicate the corner normals across the section
// but interpolate along the spine so the chamfers hold their highlights.
export function sweep(parent,mat,rows,closed=true,cap=true,reverse=false){
 const pos=[],uv=[],idx=[],m=rows[0].length
 function tri(a,b,c){if(reverse)idx.push(c,b,a);else idx.push(a,b,c)}
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
 for(let j=0;j<(closed?m:m-1);j++){
   let u=0
   rows.forEach((row,i)=>{
     const a=row[j],b=row[(j+1)%m],k=pos.length/3
     if(i)u+=dist(a,rows[i-1][j])
     pos.push(...a,...b);uv.push(u/9,j*.11,u/9,j*.11+dist(a,b)/4.5)
     if(i){tri(k-2,k,k+1);tri(k-2,k+1,k-1)}
   })
 }
 if(closed&&cap)for(const end of [0,1]){
   const row=rows[end?rows.length-1:0],k=pos.length/3
   row.forEach(([x,y,z])=>{pos.push(x,y,z);uv.push((x+z)/9,y/4.5)})
   for(let i=1;i<m-1;i++)end?tri(k,k+i+1,k+i):tri(k,k+i,k+i+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();mesh(parent,g,mat)
}
export function cruiser(scene){
 const hull=group(scene),fixed=group(hull),rand=rng(214),jets=[],lamps=[]
 const plate=(color,metalness=.53,roughness=.55)=>finish(color,metalness,roughness,{map:pattern,bumpMap:pattern,bumpScale:.011,roughnessMap:pattern,envMapIntensity:.44})
 const iron=plate(0x48505a),slate=plate(0x313943),edge=plate(0x737b81,.6,.43),keel=plate(0x242b32),carbon=finish(0x0e141b,.35,.55,{envMapIntensity:.22})
 const bronze=finish(0x967457,.68,.39),al=finish(0x858e92,.62,.37),pane=lit(0x8bb6ca),pilot=lit(0xcde7ec)
 const drive=lit(0x80c1ef),windows=[lit(0xe2d1b4),lit(0x78919e),lit(0xb2bfc2),lit(0x4a5f72)]
 const contour=[[-.59,1],[.59,1],[.93,.51],[1,.07],[.92,-.58],[.56,-1],[-.56,-1],[-.92,-.58],[-1,.07],[-.93,.51]]
 // [station, half beam, half depth, waterline, optional lateral offset]
 const spine=(mat,x,stations)=>sweep(fixed,mat,stations.map(([z,w,h,y,dx=0])=>contour.map(([a,b])=>[x+dx+a*w,y+b*h,z])))
 const cz=-6.05
 function polar(a,r,y){return [sin(a)*r,y,cz-.83*r*cos(a)]}
 const inner=a=>4.79-1.27*cos(a)
 function arc(mat,a,b,section,n=6,full=false){
   const rows=Array.from({length:n+1},(_,i)=>{
     const t=i/n,angle=a+t*(b-a)
     return section(angle,t).map(([r,y])=>polar(angle,r,y))
   })
   sweep(fixed,mat,rows,true,!full)
 }
 const band=(m,profile)=>arc(m,0,tau,typeof profile==='function'?profile:()=>profile,160,true)
 // Two open bays, an armored toroidal rim, inset trench and a ventral lip.
 band(slate,a=>[[inner(a),1.21],[inner(a)+.28,1.55],[7.59,1.17],[9.27,.94],[9.41,.81],[9.41,.42],[9.2,.27],[6.45,-.32],[inner(a)+.31,-.45],[inner(a),-.21]])
 band(carbon,[[9.26,.81],[9.48,.81],[9.48,.43],[9.26,.43]])
 band(edge,[[9.25,.95],[9.54,.85],[9.53,.79],[9.25,.78]])
 band(iron,[[9.18,.46],[9.54,.44],[9.5,.35],[9.16,.24]])
 band(keel,a=>[[inner(a)-.07,1.22],[inner(a)+.03,1.26],[inner(a)+.03,-.06],[inner(a)-.07,-.04]])
 for(let j=0;j<48;j++){
   const a=(j-.5)*tau/48,b=(j+.5)*tau/48
   const lift=j%4===0?.048:0
   arc(j%4===0?edge:iron,a+.003,b-.003,t=>[[inner(t)+.02,1.28],[inner(t)+.28,1.64+lift],[7.34,1.32+lift],[7.52,1.23],[7.52,1.13],[inner(t)+.04,1.1]])
   arc(j%3?slate:iron,a+.003,b-.003,()=>[[7.7,1.13],[7.81,1.27],[9.14,1.05],[9.36,.91],[9.26,.86],[7.72,1.1]])
   arc(j%3?iron:slate,a+.002,b-.002,t=>[[inner(t)+.23,-.3],[9.21,.33],[9.21,.23],[6.5,-.42],[inner(t)+.38,-.53]])
   // Segmented inner tracks and recessed service bays.
   arc(j%6?al:bronze,a+.011,b-.011,t=>[[inner(t)-.11,1.13],[inner(t)+.02,1.13],[inner(t)+.02,1.03],[inner(t)-.11,1.03]],4)
   if(j%4===2){
     arc(carbon,a+.013,b-.013,()=>[[7.92,1.27],[8.91,1.12],[8.9,1],[7.92,1.16]],4)
     for(let k=0;k<7;k++){
       const r=8.01+k*.13
       box(fixed,edge,...polar((a+b)/2,r,1.28-(r-7.92)*.16),.69,.045,.046,0,-(a+b)/2)
     }
   }
   for(let i=0;i<9;i++){
     let angle=a+.014+i*.0126
     const yaw=-Math.atan2(.83*sin(angle),cos(angle))
     if(j%6===0&&i<3)continue
     for(let row of [0,1])if(rand()>.39)box(fixed,windows[Math.floor(rand()*4)],...polar(angle,9.489,.55+row*.135),.058,.036,.022,0,yaw)
     if(i%2&&j%4)box(fixed,windows[j%4],...polar(angle,inner(angle)-.085,.58),.04,.04,.035,0,yaw)
   }
 }
 // The registration follows the curved forward plating.
 const id=paint(768,96,(a,w,h)=>{
   a.fillStyle='#c5c8c4';a.textAlign='center';a.font='bold 46px Arial';a.fillText('M E R I D I A N',w/2,44)
   a.font='bold 26px monospace';a.fillText('E S V   /   0 7',w/2,81)
 })
 const letters=new T.PlaneGeometry(1,1,48,1),attr=letters.attributes.position
 for(let i=0;i<attr.count;i++){
    const r=8.45-attr.getY(i)*.96
    attr.setXYZ(i,...polar(-attr.getX(i)*.86,r,1.285-(r-7.81)*.1654))
 }
 letters.computeVertexNormals()
 mesh(fixed,letters,finish(0xffffff,.17,.56,{map:id,alphaTest:.44,side:T.DoubleSide}))
 // Narrow bridge truss. The deck is open to space on both sides.
 spine(iron,0,[[-11.2,.69,.19,1.41],[-9.1,1.23,.65,1.21],[-7.4,1.32,.94,1.04],[-4.2,1.16,.97,.92],[-2.2,1.85,.85,.85],[.82,2.42,.77,.64],[3.3,1.31,.67,-.33]])
 spine(keel,0,[[-10,.33,.12,1.76],[-7.5,1.01,.32,1.89],[-4.8,.99,.39,1.85],[-.95,.52,.09,1.58]])
 for(let [y,r,m,h] of [[2.12,.96,edge,.18],[2.25,.82,carbon,.16],[2.36,.79,iron,.10],[2.47,.54,slate,.16],[2.57,.33,al,.045]]){
   cyl(fixed,m,0,y,-6.68,r*.91,r,h,48).scale.z=1.49
 }
 for(let i=-15;i<=15;i++)box(fixed,i%5?pane:pilot,.806*sin(i*.115),2.26,-6.68-1.2*cos(i*.115),.054,.045,.042,0,-i*.115)
 // Low keel, secondary hull and forward sensor aperture.
 spine(slate,0,[[-6.66,.92,.55,-1.21],[-5.95,1.44,.87,-1.28],[-3.1,2.05,1.26,-1.32],[.8,2.35,1.55,-1.49],[4.8,2.03,1.35,-1.49],[7.42,1.56,.94,-1.19],[9.68,.73,.57,-.87]])
 spine(iron,0,[[-4.6,.69,.24,-.62],[-2.46,1.37,.79,-.22],[.24,2.31,.92,-.22],[4,1.45,.84,-.66],[8.85,.47,.31,-.54]])
 spine(keel,0,[[-5.7,.91,.16,-1.96],[-2,1.41,.35,-2.46],[1.5,1.35,.29,-2.94],[6.1,.91,.22,-2.41],[8.93,.38,.09,-1.47]])
 for(let [r,z,m] of [[1.02,-6.64,edge],[.87,-6.72,carbon],[.64,-6.76,bronze],[.56,-6.79,carbon],[.33,-6.82,pane],[.19,-6.84,pilot]]){
   cyl(fixed,m,0,-1.2,z,r,r,.08,48,PI/2).scale.z=.49
 }
 for(let side of [-1,1]){
   const x=side*7.42,y=2.58
   // Reverse winding on port; the struts have a structural core and two skins.
   function strut(m,stations){
     sweep(fixed,m,stations.map(([r,h,z,w,d])=>contour.map(([a,b])=>[side*r,h+b*d,z-a*w])),true,true,side<0)
   }
   strut(iron,[[1.18,-1.47,3.65,2.71,.81],[2.8,-1.14,4.76,2.05,.53],[4.7,.38,6.3,1.67,.34],[6.38,2.06,7.81,1.66,.39],[7.4,2.55,8.35,2.22,.55]])
   strut(slate,[[1.32,-1.01,4,1.23,.66],[2.93,-.82,5.3,1.18,.34],[5.91,1.94,7.97,.83,.27],[7.32,2.84,9.15,1.33,.33]])
   strut(edge,[[1.7,-1.1,1.65,.22,.22],[2.86,-1.02,2.9,.24,.2],[6.62,2.34,6.52,.21,.23]])
   for(let i=0;i<10;i++)box(fixed,i%3?keel:edge,side*(2.88+i*.316),-.62+i*.294,5.27+i*.281,.074,.066,1.43,0,0,side*.76)
   // Separate nacelle shoulder, channel, heat vanes and aft exhaust.
   const shape=[[1.05,.64,.58],[1.73,1.21,1.05],[3.14,1.46,1.19],[6.72,1.34,1.11],[11.87,1.13,.84],[14.51,.83,.58]]
   spine(carbon,x,shape.map(([z,w,h])=>[z,w*.96,h*.81,y]))
   for(const dir of [-1,1]){
     spine(dir>0?iron:slate,x,shape.map(([z,w,h])=>[z+(dir>0?-.12:.16),w,h*.44,y+dir*h*.61]))
     spine(edge,x,shape.map(([z,w,h])=>[z,w*.56,h*.13,y+dir*h*.973]))
     for(let k=0;k<shape.length-1;k++){
       let [a,w]=shape[k],[b,v]=shape[k+1]
       const dx=dir*(v-w)*.955
       box(fixed,drive,x+dir*(w+v)*.478,y,(a+b)/2,.058,.064,Math.hypot(b-a,dx),0,Math.atan2(dx,b-a))
     }
     for(let i=0;i<26;i++){
       let z=3.22+i*.31,w=1.46-(z-3.14)*.037
       box(fixed,i%9===0?bronze:keel,x+dir*w*.96,y,z,.064,.43,.062,.32)
     }
   }
   for(let k=0;k<12;k++)box(fixed,slate,x,y+1.318-.025*k,3.42+k*.294,1.14,.07,.092,.085)
   for(let [z,w,h,m] of [[1.04,.65,.43,edge],[.97,.59,.34,carbon],[.91,.46,.116,drive],[14.54,.8,.45,edge],[14.61,.71,.39,carbon],[14.69,.54,.152,drive],[14.73,.43,.054,pilot]]){
     spine(m,x,[[z-.046,w,h,y],[z+.046,w,h,y]])
   }
   jets.push(halo(hull,x,y,14.86,3.88,1.76,0x76bcff),halo(hull,x,y,.78,1.84,.87,0x79baff))
   lamps.push(halo(hull,9.57*side,.71,cz,.69,.69,side<0?0xff483a:0x61e4cb))
   for(let i=0;i<3;i++){
     let a=side*[.46,1.09,1.94][i],pos=polar(a,8.62,1.18)
     cyl(fixed,keel,...pos,.34,.45,.18,16)
     cyl(fixed,iron,pos[0],1.299,pos[2],.22,.29,.12,12)
   }
   for(let j=0;j<2;j++){
     let z=j?3.56:.42
     for(let k=0;k<9;k++)box(fixed,k%4?al:pane,side*(j?2.05:2.29),-1.35,z+k*.13,.06,.05,.058)
   }
   for(let k=0;k<4;k++)box(fixed,k===2?pane:carbon,side*.86,-.64+k*.105,8.78,.6,.048,.09)
 }
 bake(fixed)
 const gear=group(hull)
 for(let s of [-1,1])for(let z of [-5,5]){
   pipe(gear,silver,[s*(z<0?5.75:1.18),z<0?.55:-2,z],[s*4,-4.48,z],.36,.19)
   const rootY=z<0?.13:-2.11,rootX=z<0?5.88:1.22
   for(let side of [-1,1]){
     pipe(gear,ink,[s*rootX,rootY,z+side*.94],[s*4,-4.22,z+side*.27],.159,.118)
     pipe(gear,iron,[s*rootX,rootY,z+side*.94],[s*(rootX*.36+2.56),rootY*.36-2.70,z+side*.51],.222,.187)
   }
   cyl(gear,rim,s*4,-4.22,z,.24,.4,.49)
   cyl(gear,ink,s*4,-4.56,z,.58,.85,.27)
   for(let j=0;j<4;j++)ring(gear,silver,s*4,-4.35+.065*j,z,.36-j*.021,.024)

   ring(gear,pane,s*4,-4.45,z,.61,.047)
 }
 bake(gear)
 const shield=oval(hull,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{opacity:{value:0},blocked:{value:1}},
   vertexShader:`varying vec3 N;varying vec3 E;varying vec3 P;void main(){P=position;N=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);E=-v.xyz;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec3 N;varying vec3 E;varying vec3 P;uniform float opacity;uniform float blocked;
   void main(){float f=1.-max(dot(normalize(N),normalize(E)),0.);float c=pow(f,2.)+.09+.065*sin(P.y*114.);
   gl_FragColor=vec4(mix(vec3(1.,.25,.08),vec3(.13,.75,1.),blocked),opacity*c);}`
 }),0,0,0,14.1,7.8,20.5)
 return {hull,gear,update(s){
   shield.visible=s.hit>0;shield.material.uniforms.opacity.value=s.hit;shield.material.uniforms.blocked.value=+(s.blocked)
   lamps.forEach(o=>o.material.opacity=.15+.85*Math.pow(Math.max(0,Math.cos(s.t*4)),14))
   drive.color.set(0x90ceff).multiplyScalar((.45+s.speedNow*.007)*s.hp.drive/100)
   jets.forEach(o=>o.material.opacity=(.23+s.speedNow*.007)*s.hp.drive/100)
 }}
}
