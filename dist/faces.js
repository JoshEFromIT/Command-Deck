import {T,PI,tau,group,mesh,oval,lit,paint,finish,rng,pipe,box,ink,rim,silver,amber,ivory} from './art.js'

// Each face uses separate camera landmarks and a curved, indexed mesh. Back,
 // temples, ears and hair are fully three dimensional from all directions.
export const roster=[
 ['Elias Vale','Chief engineer','Engines','drive',6],
 ['Nia Okafor','Flight director','Navigation','nav',0],
 ['Mara Ellis','Medical officer','Life support','air',4],
 ['Arun Desai','Weapons officer','Weapons','guns',16],
 ['Hana Park','Science officer','Survey','science',14],
 ['Jon Bell','Chief of security','Shield grid','field',16],
 ['Freya Byrne','Hangar chief','Shuttles','bay',15],
 ['Mateo Cruz','First officer','Hull','hull',0]
]
const ref=[
 [223,197,276,324,419,115,0xb57857,0x241b16],
 [665,206,276,330,406,119,0x915939,0x21191b],
 [1109,201,274,326,405,114,0xda9b82,0x553b2a],
 [1554,199,274,323,410,114,0xac704f,0x201e21],
 [226,201,276,336,411,115,0xddab8b,0x1e191d],
 [666,194,267,330,420,119,0x754630,0x555052],
 [1110,199,276,328,409,118,0xdba383,0x87482d],
 [1556,197,274,330,423,116,0xac7055,0x89817b]
]
const atlas=new T.TextureLoader().load('./officers.png')
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
const complexion=finish(0xfff9f5,.0,.71,{map:atlas,bumpMap:atlas,bumpScale:.00029})
const fuzz=paint(256,256,(c,w,h)=>{
 const random=rng(1843)
 c.fillStyle='#d7d3cf';c.fillRect(0,0,w,h)
 for(let i=0;i<1250;i++){
   const x=random()*w,y=random()*h
   c.strokeStyle=random()<.5?'#17121166':'#fff8f13d'
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+random()*3,y+17,x+random()*6,y+36);c.lineWidth=.66;c.stroke()
 }
})
fuzz.wrapS=fuzz.wrapT=T.RepeatWrapping;fuzz.repeat.set(5,1)
const smooth=(x,c,w)=>Math.exp(-(((x-c)/w)**2))
const skin=ref.map(row=>finish(row[6],.01,.74))
const hair=ref.map(row=>finish(row[7],0,.73,{map:fuzz,bumpMap:fuzz,bumpScale:.0009}))
const geometryCache=[]
export function identity(index){return skin[index]}
export function portrait(head,id){
 const [cx,ey,ny,ly,cy,eyeSpread]=ref[id]
 const woman=[1,2,4,6].includes(id)
 head.scale.set(woman?.92:1,.96,.99)
 if(!geometryCache[id]){
   const lines=[
     [-.033,.017,.062,.023,cy-8,31],
     [-.024,.043,.083,.012,cy-19,63],
     [-.002,.066,.098,.002,ly+21,95],
     [.011,.074,.103,0,ly,108],
     [.039,.081,.105,-.002,ny,116],
     [.061,.087,.107,-.006,(ny+ey)/2,121],
     [.081,.087,.104,-.007,ey,122],
     [.097,.088,.106,-.006,ey-25,122],
     [.123,.088,.105,-.009,ey-66,121],
     [.153,.086,.101,-.010,ey-108,116],
     [.176,.076,.091,-.012,ey-139,106],
     [.192,.057,.076,-.012,33,77],
     [.207,.036,.049,-.013,18,54],
     [.214,.001,.001,-.013,11,2]
   ]
   const rows=52,cols=64,pts=[],uv=[],indices=[]
   for(let j=0;j<=rows;j++){
      const y=-.033+.247*j/rows
      const i=Math.max(1,lines.findIndex(row=>row[0]>=y-.000001))
      const a=lines[i-1],b=lines[i]
      const [_,w,d,o,v,width]=a.map((n,k)=>n+(b[k]-n)*(y-a[0])/(b[0]-a[0]))
      for(let k=0;k<=cols;k++){
        const angle=tau*(k/cols-.5),t=Math.sin(angle),c=Math.cos(angle),x=t*w
        const eye=Math.abs(x)
        const depth=.034*smooth(x,0,.012)*smooth(y,.046,.018)+.017*smooth(x,0,.011)*smooth(y,.074,.029)
          +.009*smooth(eye,.012,.009)*smooth(y,.039,.008)
          -.008*smooth(eye,.038,.02)*smooth(y,.081,.011)
          +.004*smooth(eye,.036,.026)*smooth(y,.098,.011)
          +.006*smooth(eye,.052,.023)*smooth(y,.051,.015)
          +.005*smooth(x,0,.029)*smooth(y,.01,.007)+.006*smooth(x,0,.026)*smooth(y,-.018,.012)
        pts.push(x,y,o+d*(c<0?c:c**.72)+(c>.02?depth:0))
        const temple=c<.01?Math.sign(t||1)*.986:t
        const side=width+smooth(y,.081,.044)*(eyeSpread*.5/.45-width)
        const u=cx+side*temple
        uv.push(u/1774,1-(v+(id>3?443.5:0))/887)
        if(j&&k){let q=j*(cols+1)+k;indices.push(q-cols-2,q-cols-1,q,q-cols-2,q,q-1)}
      }
   }
   const geo=new T.BufferGeometry()
   geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
   geometryCache[id]=geo
 }
 const face=mesh(head,geometryCache[id],complexion)
 face.userData.keep=true
 for(let sign of [-1,1]){
    const ear=oval(head,skin[id],sign*.086,.064,-.008,.014,.034,.019)
    ear.rotation.x=-.23
    oval(head,finish(new T.Color(ref[id][6]).multiplyScalar(.48),.02,.7),sign*.097,.063,-.004,.003,.02,.011)
 }
 // Crown, cropped sideburns and nape leave the photographic hairline exposed.
 const cap=hair[id]
 const cut=id===5?.96:1
 oval(head,cap,0,.116,-.052,.091*cut,.105*cut,.086)
 oval(head,cap,0,.171,-.016,.088*cut,.052*cut,.103*cut).rotation.z=(id%2?-.041:.036)
 for(let side of [-1,1]){
   oval(head,cap,side*.078,.127,-.015,.015,.054,.044)
   oval(head,cap,side*.083,.097,.005,.005,.025,.017)
 }
 if([1,2,6].includes(id)){
   oval(head,cap,0,.092,-.137,.063,.059,.066)
   oval(head,cap,0,.077,-.16,.052,.039,.045)
 }
 if(id===4)for(let s of [-1,1])oval(head,cap,s*.068,.081,-.051,.027,.099,.067)
 if(id!==5&&id!==1)for(let k=0;k<7;k++){
   let side=k/6-.5
   let a=oval(head,cap,side*.108,.191+Math.cos(side*3)*.009,.009,.027,.022,.073)
   a.rotation.y=(id%2?.27:-.24)+side*.27;a.rotation.x=.112
 }
}
export function boots(leg,shin,side,jacket){
 const trousers=finish(0x202e3d,.035,.82)
 const leather=finish(0x141e2a,.12,.45)
 oval(leg,trousers,0,-.198,0,.093,.292,.104)
 oval(shin,trousers,0,-.122,-.008,.069,.213,.077)
 oval(shin,trousers,0,-.256,-.002,.053,.128,.061)
 for(let j=0;j<3;j++)oval(shin,trousers,0,-.045+j*.026,.016,.066,.017,.062).rotation.z=side*.077
 oval(shin,leather,0,-.329,.003,.055,.095,.068)
 oval(shin,leather,0,-.391,.042,.062,.057,.137)
 oval(shin,ink,0,-.427,.049,.062,.017,.142)
 box(shin,rim,.051*side,-.337,0,.014,.027,.069)
}
export function sleeve(arm,elbow,side,jacket,skin,division){
 oval(arm,jacket,side*.004,-.104,0,.079,.178,.086)
 oval(arm,jacket,side*.012,-.209,0,.061,.11,.069)
 for(let i=0;i<3;i++)oval(elbow,jacket,0,.018-i*.02,0,.062,.019,.061).rotation.x=-.11
 oval(elbow,jacket,0,-.11,0,.056,.157,.059)
 oval(elbow,ink,0,-.226,0,.048,.033,.046)
 oval(elbow,division,0,-.226,0,.049,.009,.048)
 oval(elbow,skin,0,-.286,.004,.031,.065,.043)
 for(let j=0;j<4;j++){
   let finger=oval(elbow,skin,-side*.005,-.348+.004*Math.abs(j-1),.029-j*.018,.012,.04,.011)
   finger.rotation.z=-side*.19
 }
 oval(elbow,skin,-side*.018,-.303,.039,.014,.034,.014).rotation.z=side*.51
}
