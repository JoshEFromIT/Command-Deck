import {T,paint,finish,lit,rng,PI,tau,box,ring,mesh,panel,group,ink} from './art.js'
const rand=rng(2028)
function grained(a,w,h,n,scale=1){
 for(let i=0;i<n;i++){
  a.fillStyle=rand()>.5?'#ffffff14':'#0c1e3310'
  a.fillRect(rand()*w,rand()*h,(2+rand()*13)*scale,1)
 }
}
function bolt(a,x,y,r=5){
 a.beginPath();a.arc(x,y,r,0,tau);a.fillStyle='#647489';a.fill();a.strokeStyle='#f1f9ff';a.lineWidth=1.6;a.stroke()
 a.fillStyle='#263a4f';a.fillRect(x-r*.67,y-1,r*1.34,1.9)
}
function path(a,x,y,w,h,b=12){
 a.beginPath();a.moveTo(x+b,y);a.lineTo(x+w-b,y);a.lineTo(x+w,y+b);a.lineTo(x+w,y+h-b);a.lineTo(x+w-b,y+h);a.lineTo(x+b,y+h);a.lineTo(x,y+h-b);a.lineTo(x,y+b);a.closePath()
}
function inset(a,x,y,w,h,colors,b=12){
 const grad=a.createLinearGradient(x,y,x+w,y+h);colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
 path(a,x,y,w,h,b);a.fillStyle=grad;a.fill()
 a.strokeStyle='#596772';a.lineWidth=2;a.stroke();a.beginPath();a.moveTo(x+b,y+2);a.lineTo(x+w-b,y+2)
 a.strokeStyle='#fff';a.lineWidth=2;a.stroke()
}
function louver(a,x,y,w,n=6){
 inset(a,x-8,y-9,w+16,14+n*10,['#738692','#e0e8ea'],6)
 for(let j=0;j<n;j++){a.fillStyle='#263747';a.fillRect(x,y+j*10,w,5);a.fillStyle='#f3fbff';a.fillRect(x,y+j*10+5,w,2)}
}
const wall=paint(768,1024,(a,w,h)=>{
 a.fillStyle='#5a6878';a.fillRect(0,0,w,h)
 const c1=['#c5cdd2','#f6f8fb','#e1e5e8','#c7d0d8'],c2=['#adb8c3','#dbe1e6','#b2c0c9']
 inset(a,4,2,760,172,c2);inset(a,4,181,760,511,c1,24);inset(a,4,699,760,323,c2)
 inset(a,23,195,114,479,c2);inset(a,149,195,589,479,c1,22)
 a.fillStyle='#344d62';a.fillRect(58,240,42,274);a.fillStyle='#a8df98';a.fillRect(65,247,28,257)
 louver(a,204,106,347,4);louver(a,55,803,241,9);louver(a,471,803,241,9)
 inset(a,330,740,110,174,c1,11)
 a.fillStyle='#607287';a.fillRect(344,768,19,61);a.fillStyle='#162237';a.fillRect(347,774,12,47)
 for(let y of [223,645])for(let x of [46,112,182,710])bolt(a,x,y,5)
 for(let x of [41,728])for(let y of [719,909])bolt(a,x,y)
 a.fillStyle='#344a5b';a.font='bold 16px monospace';a.fillText('M E R I D I A N   /   07',198,258)
 a.fillStyle='#977141';a.fillRect(198,273,105,6)
 a.fillStyle='#506676';a.font='14px monospace';a.fillText('ACCESS  •  12B',566,627)
 a.fillStyle='#a8b7c0';a.fillRect(177,578,516,2)
 for(let i=0;i<15;i++)a.fillRect(179+i*12,592,6,12)
 for(let y of [154,677,695,735]){a.fillStyle='#8191a8';a.fillRect(9,y,750,2)}
 grained(a,w,h,64000)
})
const ceiling=paint(768,768,(a,w,h)=>{
 a.fillStyle='#586272';a.fillRect(0,0,w,h)
 inset(a,2,2,764,764,['#bbc4cb','#edf1f5','#c6cdd3'],24)
 inset(a,39,39,690,690,['#e5e9ed','#f6f9fa','#d2d9df'],58)
 for(let x of [100,668])for(let y of [100,668])bolt(a,x,y,9)
 louver(a,216,94,336,5);louver(a,216,630,336,5)
 a.fillStyle='#9aa8b2';a.fillRect(80,385,608,2)
 grained(a,w,h,48000)
})
export const floors=paint(768,768,(a,w,h)=>{
 a.fillStyle='#536573';a.fillRect(0,0,w,h)
 inset(a,2,2,764,764,['#9faab3','#c9d0d4','#a3b0ba'],17)
 inset(a,27,27,714,714,['#bfc8cd','#cad2d6','#b7c0c8'],30)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   a.fillStyle='#64768833';a.fillRect(54+i*226,54+j*226,218,218)
 }
 for(let x of [30,738])for(let y of [30,738])bolt(a,x,y,9)
 for(let y of [52,700]){
   a.fillStyle='#536373';a.fillRect(329,y,110,13);a.fillStyle='#dfe6eb';a.fillRect(334,y+6,100,5)
 }
 for(let x=68;x<730;x+=12)for(let y=68;y<730;y+=12){a.fillStyle='#273c4d1b';a.fillRect(x,y,3,3)}
 grained(a,w,h,105000,.86)
})
function repeating(texture){
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 return finish(0xeee5cc,.23,.5,{map:texture,bumpMap:texture,bumpScale:.007})
}
export const floorM=repeating(floors),bulkhead=repeating(wall),headliner=repeating(ceiling)
export function mapped(p,m,x,y,z,w,h,countX,countY,rx=0){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*countX,uv.getY(i)*countY)
 const o=mesh(p,g,m,x,y,z);o.rotation.x=rx;return o
}
const doorMap=paint(512,1024,(a,w,h)=>{
 a.fillStyle='#a1b0bd';a.fillRect(0,0,w,h)
 inset(a,5,7,502,1011,['#a3b0ba','#eef2f5','#c6ced7'],20)
 inset(a,44,100,424,684,['#b0bec7','#eef2f5','#c2cad1'],60)
 a.fillStyle='#283d53';a.fillRect(49,322,414,88);a.fillStyle='#dbb174';a.fillRect(49,411,414,5)
 a.textAlign='center';a.font='bold 30px monospace';a.fillStyle='#beebae';a.fillText('A U T O M A T I C',256,378)
 louver(a,139,837,220,6)
 for(let x of [64,448])for(let y of [64,941])bolt(a,x,y,7)
 grained(a,w,h,80000)
})
export const doorM=repeating(doorMap)
export function cloth(color,coarse=false){
 let map=paint(128,128,(a,w,h)=>{
   a.fillStyle='#d9dbe0';a.fillRect(0,0,w,h)
   for(let i=0;i<128;i+=4){
     a.fillStyle='#121b2833';a.fillRect(i,0,1,h);a.fillRect(0,i,w,1)
     a.fillStyle='#ffffff44';a.fillRect(i+1,0,1,h)
   }
   grained(a,w,h,2300,.21)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(coarse?3:2,coarse?4:1)
 return finish(color,.02,.75,{map,bumpMap:map,bumpScale:.002})
}


const scans=new T.TextureLoader()
function tile(file,color=false){
 const map=scans.load('assets/'+file+'.jpg')
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 if(color)map.colorSpace=T.SRGBColorSpace
 return map
}
const deckChannels=tile('metal_plate_02-arm')
export const serviceDeck=finish(0xabbccd,.59,.89,{
 map:tile('metal_plate_02-Diffuse',true),metalnessMap:deckChannels,roughnessMap:deckChannels,
 normalMap:tile('metal_plate_02-nor_gl'),normalScale:new T.Vector2(.67,.67),envMapIntensity:.38
})
export const veneer=finish(0xe2bf99,.03,.77,{map:tile('walnut_veneer-Diffuse',true),normalMap:tile('walnut_veneer-nor_gl'),normalScale:new T.Vector2(.4,.4),roughnessMap:tile('walnut_veneer-arm')})
const weave=tile('denim_fabric-nor_gl'),nap=tile('denim_fabric-arm'),denim=tile('denim_fabric-Diffuse',true)
weave.repeat.set(2,2);nap.repeat.set(2,2);denim.repeat.set(2,2)
export const upholsteryM=finish(0xa0a691,.05,.88,{map:denim,normalMap:weave,normalScale:new T.Vector2(.45,.45),roughnessMap:nap})
