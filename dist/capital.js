// The city on the coast as data: its ground, its water, its streets and every building in it.
// Nothing is drawn here. The renderer, the flight model, the weapons and the tests all read
// this one plan, so what you see is what you can land on, hit or fly into.
//
// Town coordinates: `u` runs inland from the harbour and `v` runs south, in units of six metres.
const {cos,sin,hypot,sqrt,min,max,abs,floor,PI,round,exp,sign,atan2}=Math
export const origin={x:-20,z:-440},turn=.1
const C=cos(turn),S=sin(turn)
export const toTown=(x,z)=>{const a=x-origin.x,b=z-origin.z;return [a*C+b*S,b*C-a*S]}
export const toWorld=(u,v)=>[origin.x+u*C-v*S,origin.z+u*S+v*C]
export const bounds={west:-226,east:206,north:-258,south:254,round:44}
export const bed=-12                        // floor of the harbour and the canal
export const storey=.62
const smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
// Small seeded generator, so the city is the same city every time.
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}

// ---- Ground. Distances are negative inside, as is usual for shapes described this way.
const box=(u,v,cu,cv,a,b,r)=>{const x=abs(u-cu)-a+r,y=abs(v-cv)-b+r,p=max(x,0),q=max(y,0);return sqrt(p*p+q*q)+min(max(x,y),0)-r}
const mid=[(bounds.west+bounds.east)/2,(bounds.north+bounds.south)/2],half=[(bounds.east-bounds.west)/2,(bounds.south-bounds.north)/2]
// The landward edge wanders, as the edges of cities do; the sea wall is straight.
const stray=(u,v)=>smooth(bounds.west+20,bounds.west+90,u)*(8*sin(u*.031+1.3)*sin(v*.027+.4)+5*sin(u*.083+2)*sin(v*.071)-3)
export const outline=(u,v)=>box(u,v,mid[0],mid[1],half[0],half[1],bounds.round)-stray(u,v)
export const channel={half:10.5,at:u=>14+13*sin(u*.0175+.8),end:150,pond:23,basin:[-196,6,36,38,9]}
export function water(u,v){
 const {half:w,at,end,pond,basin}=channel
 return min(max(abs(v-at(u))-w,u-end),hypot(u-end,v-at(end))-pond,box(u,v,...basin))
}
export const dry=(u,v)=>max(outline(u,v),-water(u,v))
export const level=u=>-3.3+6*smooth(-130,210,u)
// The same shapes for the shaders.
export const shapes=`
float townBox(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float channelAt(float u){return 14.+13.*sin(u*.0175+.8);}
float townWater(vec2 p){return min(min(max(abs(p.y-channelAt(p.x))-${channel.half.toFixed(1)},p.x-${channel.end.toFixed(1)}),length(p-vec2(${channel.end.toFixed(1)},channelAt(${channel.end.toFixed(1)})))-${channel.pond.toFixed(1)}),townBox(p,vec2(${channel.basin[0].toFixed(1)},${channel.basin[1].toFixed(1)}),vec2(${channel.basin[2].toFixed(1)},${channel.basin[3].toFixed(1)}),${channel.basin[4].toFixed(1)}));}
float townEdge(vec2 p){return townBox(p,vec2(${mid.map(v=>v.toFixed(1))}),vec2(${half.map(v=>v.toFixed(1))}),${bounds.round.toFixed(1)})-smoothstep(${(bounds.west+20).toFixed(1)},${(bounds.west+90).toFixed(1)},p.x)*(8.*sin(p.x*.031+1.3)*sin(p.y*.027+.4)+5.*sin(p.x*.083+2.)*sin(p.y*.071)-3.);}
vec2 toTown(vec2 g){vec2 a=g-vec2(${origin.x.toFixed(1)},${origin.z.toFixed(1)});return vec2(a.x*${C.toFixed(6)}+a.y*${S.toFixed(6)},a.y*${C.toFixed(6)}-a.x*${S.toFixed(6)});}`
// What the city does to the land it stands on. `h` is the natural height; the answer is the
// height of the coarse mesh, which stays just under the streets and well under the water.
export function shape(x,z,h){
 if(x<-430||x>420||z<-890||z>-10)return h
 const [u,v]=toTown(x,z),d=outline(u,v)
 if(d>165)return h
 if(d<0)return water(u,v)<9||u<bounds.west+9?bed:level(u)-1.2
 const edge=bed+(level(u)-bed)*smooth(bounds.west-20,bounds.west+12,u),t=smooth(0,165,d)
 return edge+(h-edge)*t
}
// ---- Pad 07's port: a quay in the shape of a slice of a ring round the landing pad, from one
// bearing to another in degrees, and a causeway that slopes down to it.
export const deck=21                         // the landing deck, in the middle of it all
export const port={r0:50,r1:101,from:-46,to:36,y:-1.2,way:{x0:20,x1:51.2,half:2.7}},degree=PI/180
export const causeway=x=>-.64-.036*(x-35.6)
// How far a place is from the port's own ground; below zero on it.
export function offPort(x,z){
 const r=hypot(x,z),{r0,r1,from,to,way}=port,m=(way.x0+way.x1)/2
 return min(max(r0-r,r-r1,(abs(atan2(z,x)/degree-(from+to)/2)-(to-from)/2)*degree*r),max(abs(x-m)-(way.x1-way.x0)/2,abs(z)-way.half))
}
// The same for the nearest edge of anything built: the city or the port.
export const offTown=(x,z)=>min(outline(...toTown(x,z)),offPort(x,z))
// Height of the streets, or the floor of the water between them; null outside the city and the port.
export function street(x,z){
 if(z>-75&&z<62&&x>19&&x<103)return offPort(x,z)>0?null:hypot(x,z)>port.r0?port.y:causeway(x)
 if(x<-280||x>230||z<-740||z>-150)return null
 const [u,v]=toTown(x,z);if(outline(u,v)>0)return null
 return water(u,v)<0?bed:level(u)
}

// ---- Streets: lines at these places, this wide. `long` ones run along the coast, `cross` ones inland.
export const long=[[-214,4.4],[-184,2.6],[-152,2.6],[-118,4.8],[-88,2.6],[-56,2.6],[-22,5.4],[12,2.6],[44,2.6],[78,4.8],[108,2.6],[140,2.6],[172,3.8],[199,2.6]]
export const cross=[[-250,2.6],[-222,2.6],[-194,2.6],[-164,4.4],[-134,2.6],[-104,2.6],[-72,5.4],[-42,2.6],[-12,2.6],[48,2.6],[78,4.4],[106,2.6],[134,2.6],[164,4.4],[192,2.6],[220,2.6],[246,2.6]]
export const walk=.9                        // width of the pavements
export const lane=.62
export const bridges=[[3,1],[5,0],[6,2],[8,0],[9,1],[10,0]].map(([i,kind])=>{const [u,w]=long[i],v=channel.at(u);return {u,v,w:w+1.6,span:channel.half*2+5,kind,y:level(u)}})
// How tall the city wants to be at a place: two centres, and a rise along the waterfront.
const lift=(u,v)=>98*exp(-(((u+42)/68)**2+((v+76)/70)**2))+64*exp(-(((u-62)/50)**2+((v-122)/52)**2))+20*exp(-(((u+168)/22)**2))*smooth(-150,-80,v)+6
export const field={u:-183,v:163,r:21}       // open ground kept for ships: the Skyport
const districts={
 park:[[7,7],[8,7],[7,8],[8,8],[1,11],[4,3],[11,4],[2,5]],field:[[0,12],[0,13],[1,12],[1,13]],arena:[[10,5]],arcology:[[10,12]],spire:[[4,5]],hall:[[0,9]],plant:[[3,0]]}
const named=new Map(Object.entries(districts).flatMap(([k,list])=>list.map(at=>[at.join(),k])))
function kindOf(i,j,u,v){
 const own=named.get(i+','+j);if(own)return own
 if(v<-166&&u<20)return 'works'
 if(u>150)return 'villa'
 if(u<-112&&v>48&&v<165)return 'old'
 const h=lift(u,v);return h>38?'core':h>15?'mid':v>195||v<-190?'villa':'homes'
}
// Shapes, in the order the renderer builds them.
export const shapesOf=['stepped','glass','drum','twin','terraces','sail','hexagon','needle','spire','plain','court','corner','gable','shed','tank','stack','cooling','podium','arcology','arena','hall','block','control']
const F=Object.fromEntries(shapesOf.map((k,i)=>[k,i]))
let made=null
export const plan=()=>made??=build()
function build(){
 const rand=dice(20417),lots=[],trees=[],blocks=[],pick=a=>a[floor(rand()*a.length)],near=(a,b)=>a+(b-a)*rand()
 const fits=(u,v,w,d,gap=1.6)=>[[-1,-1],[1,-1],[1,1],[-1,1],[0,0],[0,1],[0,-1],[1,0],[-1,0]].every(([a,b])=>dry(u+a*w/2,v+b*d/2)<-gap)
 // `style`: 0 glass, 1 stone, 2 white bands, 3 brick, 4 sheet metal, 5 bare concrete.
 const put=(form,u,v,w,d,h,style,{turned=0,kind='homes',gap}={})=>{
   if(!fits(u,v,w,d,gap))return null
   const o={id:lots.length,form:F[form],u,v,w,d,h,y:level(u),turn:turned,style,seed:rand(),kind,name:form};[o.x,o.z]=toWorld(u,v);lots.push(o);return o
 }
 const tree=(u,v,s=1)=>{if(dry(u,v)<-.8)trees.push([u,v,s*near(1.1,1.75),rand()])}
 const fill={
   core(b,h){
     const {u,v,w,d}=b,tall=h*near(.72,1.12)
     if(rand()<.42||min(w,d)<19){
       const q=min(near(11,15.5),w-4,d-4),style=rand()<.72?0:2;put('podium',u,v,w-1.6,d-1.6,near(2.6,5),pick([0,1,2]),{kind:'core'})
       put(pick(['stepped','glass','glass','drum','twin','sail','hexagon','needle']),u+near(-2,2),v+near(-2,2),q,q*near(.82,1.1),tall,style,{turned:rand()<.5?PI/2:0,kind:'core'})
     }else for(const k of [-1,1]){
       const wide=w>d,q=min((wide?w:d)/2-2.4,(wide?d:w)-3,14);put('podium',u+(wide?k*w/4:0),v+(wide?0:k*d/4),wide?w/2-1.2:w-1.6,wide?d-1.6:d/2-1.2,near(2,4),pick([0,1,2]),{kind:'core'})
       put(pick(['stepped','glass','twin','drum','hexagon','sail','block']),u+(wide?k*w/4:near(-2,2)),v+(wide?near(-2,2):k*d/4),q,q*near(.8,1),tall*near(.55,1),pick([0,0,2,1]),{kind:'core'})
     }
   },
   mid(b,h){
     const {u,v,w,d}=b,m=w>28?3:2,n=d>28?3:2
     for(let i=0;i<m;i++)for(let j=0;j<n;j++){
       const a=w/m,c=d/n,x=u-w/2+a*(i+.5),z=v-d/2+c*(j+.5);if(rand()<.09){for(let k=0;k<5;k++)tree(x+near(-3,3),z+near(-3,3));continue}
       const tower=rand()<.42,tall=tower?h*near(.7,1.25):h*near(.28,.55)
       put(tower?pick(['stepped','glass','twin','drum','block','block','terraces']):pick(['plain','plain','corner','terraces','block']),x,z,a-near(1.2,2.6),c-near(1.2,2.6),max(4,tall),pick(tower?[0,2,1,0]:[1,2,3,1]),{turned:rand()<.5?PI/2:0,kind:'mid'})
     }
   },
   homes(b,h){
     const {u,v,w,d}=b,k=rand()
     if(k<.4){put('court',u,v,w-1,d-1,near(4,7.4),pick([1,3,2,1]));for(let i=0;i<9;i++)tree(u+near(-.2,.2)*w,v+near(-.2,.2)*d,.8)}
     else if(k<.72){for(let i=0;i<3;i++){const x=u-w/2+w*(i+.5)/3;put(pick(['block','plain','terraces']),x,v,w/3-3.2,d-2,near(4.5,10)*(rand()<.2?1.8:1),pick([1,2,2,3]));for(let j=0;j<4;j++)tree(x+w/6,v-d/2+d*(j+.5)/4,.8)}}
     else for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=u+(i-.5)*w/2,z=v+(j-.5)*d/2;put(pick(['corner','plain','court','block']),x,z,w/2-2,d/2-2,near(3.4,9),pick([1,3,2]),{turned:pick([0,PI/2])});if(rand()<.6)tree(u+near(-1,1),v+near(-1,1)*d*.4)}
   },
   old(b){
     const {u,v,w,d}=b,nu=round(w/5.4),nv=round(d/5.4)
     for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
       if(i>0&&i<nu-1&&j>0&&j<nv-1){if(rand()<.7)tree(u-w/2+w*(i+.5)/nu,v-d/2+d*(j+.5)/nv,.7);continue}
       if(rand()<.06)continue
       const side=i===0||i===nu-1;put('gable',u-w/2+w*(i+.5)/nu,v-d/2+d*(j+.5)/nv,w/nu-.12,d/nv-.12,near(2.3,4.1),pick([3,3,1]),{turned:side?PI/2:0,kind:'old'})
     }
   },
   works(b){
     const {u,v,w,d}=b,k=rand()
     if(k<.3){for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(rand()<.86)put('tank',u-w/2+w*(i+.5)/3,v-d/2+d*(j+.5)/3,w/3-2.2,w/3-2.2,near(2.2,3.6),5,{kind:'fuel'})}
     else if(k<.42){put('shed',u,v,w-2,d*.5,near(3,4.4),4,{kind:'works'});for(let i=0;i<3;i++)put('stack',u-w*.3+i*w*.3,v+d*.36,1.7,1.7,near(11,17),5,{kind:'works'})}
     else{const n=rand()<.5?2:3;for(let i=0;i<n;i++){const x=u-w/2+w*(i+.5)/n;put(rand()<.66?'shed':'plain',x,v,w/n-1.8,d-near(1.5,6),near(2.4,4.4),4,{kind:'works'})}}
   },
   villa(b){
     const {u,v,w,d}=b,nu=max(2,round(w/7.6)),nv=max(2,round(d/7.6))
     for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
       const x=u-w/2+w*(i+.5)/nu,z=v-d/2+d*(j+.5)/nv
       if(rand()<.88)put(rand()<.62?'gable':'plain',x+near(-.8,.8),z+near(-.8,.8),near(3,4.4),near(2.6,3.6),near(1.4,2.5),pick([1,3,2]),{turned:pick([0,PI/2]),kind:'villa'})
       for(let k=0;k<4;k++)tree(x+near(-3.4,3.4),z+near(-3.4,3.4),.95)
     }
   },
   park(b){const {u,v,w,d}=b;for(let k=0;k<w*d*.11;k++)tree(u+near(-.5,.5)*w,v+near(-.5,.5)*d,1.1);if(rand()<.6)put('hall',u+near(-3,3),v+near(-3,3),8,6,2.6,0,{kind:'park'})},
   field(){},
   arena(b){put('arena',b.u,b.v,min(b.w,b.d)-1,min(b.w,b.d)-1,6.4,2,{kind:'landmark'})},
   arcology(b){put('arcology',b.u,b.v,b.w-1.5,b.d-1.5,34,2,{kind:'landmark'})},
   spire(b){put('podium',b.u,b.v,b.w-2,b.d-2,4.2,0,{kind:'landmark'});put('spire',b.u,b.v,15,15,116,0,{kind:'landmark'})},
   hall(b){for(let i=0;i<3;i++)put('hall',b.u-6+i*6,b.v+4-i*4,15-i*2.5,12,10-i*2,2,{kind:'landmark',gap:.8})},
   plant(b){for(const [a,c] of [[-1,-1],[1,-1]])put('cooling',b.u+a*b.w*.24,b.v+c*b.d*.22,11.5,11.5,15,5,{kind:'fuel'});put('shed',b.u,b.v+b.d*.27,b.w-3,b.d*.32,5,4,{kind:'fuel'});put('stack',b.u+b.w*.4,b.v-b.d*.05,1.9,1.9,23,5,{kind:'works'})}
 }
 // One block at a time: the ground between two streets each way, less the pavement.
 for(let i=0;i<long.length-1;i++)for(let j=0;j<cross.length-1;j++){
   const u0=long[i][0]+long[i][1]/2+walk,u1=long[i+1][0]-long[i+1][1]/2-walk,v0=cross[j][0]+cross[j][1]/2+walk,v1=cross[j+1][0]-cross[j+1][1]/2-walk
   const b={i,j,u:(u0+u1)/2,v:(v0+v1)/2,w:u1-u0,d:v1-v0};b.kind=kindOf(i,j,b.u,b.v)
   // The two rows of blocks along the canal are cut in half by it, so each bank is filled on its own.
   if(j===8){
     b.kind='bank';blocks.push(b);if(!named.has(i+','+j))for(const s of [-1,1]){
       const at=channel.at(b.u)+s*(channel.half+2.2),end=s<0?v0:v1,room=abs(end-at)-1
       if(room>5.5)for(let k=0;k<3;k++){const w=b.w/3-1;put(pick(['plain','terraces','block']),u0+b.w*(k+.5)/3,end-s*(min(room,9)/2+.4),w,min(room,9)-1.2,near(5,13)*(b.u<80?1.2:.7),pick([0,2,1]),{kind:'mid',gap:2})}
       else for(let k=0;k<5;k++)tree(u0+b.w*(k+.5)/5,end-s*2)
     }
     if(named.has(i+','+j))fill.park(b);continue
   }
   blocks.push(b);fill[b.kind](b,lift(b.u,b.v))
 }
 // Trees along the wide streets.
 const clear=(list,x)=>list.every(([c,w])=>abs(x-c)>w/2+1.3)            // none in the crossings
 for(const [at,w] of long)if(w>=3.8)for(let v=bounds.north+8;v<bounds.south-8;v+=3.7)for(const s of [-1,1])if(clear(cross,v)&&water(at+s*(w/2+.7),v)>1.5)tree(at+s*(w/2+.55),v,.7)
 for(const [at,w] of cross)if(w>=3.8)for(let u=bounds.west+16;u<bounds.east-8;u+=3.7)for(const s of [-1,1])if(clear(long,u)&&water(u,at+s*(w/2+.7))>1.5)tree(u,at+s*(w/2+.55),.7)
 // A belt of trees where the city meets the country.
 for(let k=0;k<5200;k++){const u=near(bounds.west+50,bounds.east+12),v=near(bounds.north-12,bounds.south+12),d=outline(u,v);if(d<-1&&d>-11)tree(u,v,1.05)}
 harbour(lots,rand)
 const souls=o=>round(o.w*o.d*o.h*({core:2.1,mid:1.9,landmark:1.4,homes:2.2,old:1.7,villa:.5}[o.kind]||.12))
 let people=0;for(const o of lots)people+=o.people=souls(o)
 return {lots,trees,blocks,people,index:hash(lots)}
}
// What stands on the quay: a terminal along the water, the towers of a small town, hangars,
// fuel tanks, stores and the control tower. Places are given as a distance and a bearing from the
// pad. It comes after the city, so that the city stays the one it was.
const towers=[['glass',78,-9,8.4,27,0],['needle',86,4,7,33,2],['sail',79,9,7.6,22,0],['stepped',88,-19,9,17,1],['drum',77,-24,7.4,13,2],['terraces',90,15,10,12,1,8],['hexagon',92,-6,7,21,0],['twin',78,20,9,15,2],['stepped',95,24,8,9,1],['terraces',96,-30,10,8,1],['drum',74.5,2,5.4,8,0],['glass',95,-13,6.4,14,2],['stepped',86,29,7,7,1,9]]
function harbour(lots,rand){
 const own=[],put=(form,r,deg,w,h,d,style,{kind='works',skew=0,clear=0}={})=>{
   const x=r*cos(deg*degree),z=r*sin(deg*degree),[u,v]=toTown(x,z),o={id:lots.length,form:F[form],u,v,x,z,w,d,h,y:port.y,turn:(deg+skew)*degree-turn,style,seed:rand(),kind,name:form}
   if(clear&&(own.some(q=>hypot(q.x-x,q.z-z)<(max(q.w,q.d)+max(w,d))*.56+clear)||r-w/2<71.8))return
   own.push(o);lots.push(o)
 }
 // The terminal follows the quay in eight parts; the middle of it has a second hall on top.
 for(let i=0;i<8;i++)put('podium',59.2,-22.5+i*5,7.6,i>1&&i<6?4.4:2.9,5.24,0)
 put('control',53.6,22.4,4.6,20,4.6,5)
 for(const [form,r,deg,w,h,style,d=w] of towers)put(form,r,deg,w,h,d,style,{kind:'mid',skew:rand()*24-12})
 put('shed',60,-33.5,10.4,4.2,14,4);put('shed',74.5,-36,10.4,4.2,14,4)
 for(let i=0;i<6;i++)put('tank',56+i%3*4.4,28.4+floor(i/3)*4.2,3.3,3.2,3.3,5,{kind:'fuel'})
 for(let i=0;i<600&&own.length<56;i++){const w=2.6+rand()*3.4;put(['plain','block','corner'][floor(rand()*3)],74+rand()*24.5,-42.5+rand()*75,w,1.4+rand()*2.8,2.6+rand()*3.4,[1,3,1,5][floor(rand()*4)],{skew:rand()<.5?0:90,clear:.5})}
}
// ---- Finding what is near a place: the lots by the squares of ground they touch.
export const square=24
function hash(lots){
 const cells=new Map(),key=(i,j)=>i*4096+j
 for(const o of lots){
   const r=hypot(o.w,o.d)/2
   for(let i=floor((o.x-r)/square);i<=floor((o.x+r)/square);i++)for(let j=floor((o.z-r)/square);j<=floor((o.z+r)/square);j++){const k=key(i,j);cells.has(k)?cells.get(k).push(o):cells.set(k,[o])}
 }
 return {at:(x,z)=>cells.get(key(floor(x/square),floor(z/square)))||[],
   // Every lot whose centre circle reaches within r of the place, each once.
   near(x,z,r){
     const out=[],seen=new Set()
     for(let i=floor((x-r)/square);i<=floor((x+r)/square);i++)for(let j=floor((z-r)/square);j<=floor((z+r)/square);j++)for(const o of cells.get(key(i,j))||[]){
       if(seen.has(o.id))continue;seen.add(o.id);if(hypot(o.x-x,o.z-z)<r+hypot(o.w,o.d)/2)out.push(o)}
     return out
   }}
}
// A place in the frame of a lot: across, along and up from the middle of its base.
export function within(o,x,y,z){
 const a=x-o.x,b=z-o.z,t=turn+o.turn,c=cos(t),s=sin(t);return [a*c+b*s,y-o.y,b*c-a*s]
}
export function without(o,a,y,b){const t=turn+o.turn,c=cos(t),s=sin(t);return [o.x+a*c-b*s,o.y+y,o.z+a*s+b*c]}
export const standing=o=>o.top??o.h
// A block with one side gone ends in a slope: `cut` is how fast that falls across and along, and its height in the middle.
export const reach=(o,a,b)=>o.cut?min(standing(o),max(0,o.cut[1]+o.cut[0]*a+o.cut[2]*b)):standing(o)
// The nearest street: a place on its middle line, which way it runs, and how far off that is.
export function avenue(x,z){
 const [u,v]=toTown(x,z),closest=(list,q)=>list.reduce((m,[c])=>abs(c-q)<abs(m-q)?c:m,1e9),a=closest(long,u),b=closest(cross,v),along=abs(a-u)<abs(b-v),[x0,z0]=along?toWorld(a,v):toWorld(u,b),[x1,z1]=along?toWorld(a,v+1):toWorld(u+1,b)
 return {at:[x0,z0],way:[x1-x0,z1-z0],off:along?abs(a-u):abs(b-v)}
}
// The building at a place, or null for open ground.
export const lotAt=(x,z)=>plan().index.at(x,z).find(o=>{const [a,,b]=within(o,x,0,z);return abs(a)<o.w/2&&abs(b)<o.d/2&&standing(o)>1})||null
// The top of whatever stands at a place, or the street. One building can be left out of it.
export function roof(x,z,but=null){
 const base=street(x,z);if(base===null)return null
 let top=base;for(const o of plan().index.at(x,z)){if(o===but)continue;const [a,,b]=within(o,x,0,z);if(abs(a)<o.w/2&&abs(b)<o.d/2)top=max(top,o.y+reach(o,a,b))}
 return top
}
// Whether a ship this wide can come down here: on clear ground, or on water with room for her.
export function open(x,z,r){
 const [u,v]=toTown(x,z),d=outline(u,v),q=offPort(x,z);if(d>r)return q>r||q<-r&&plan().index.near(x,z,r).every(o=>standing(o)<1)
 const w=water(u,v);if(d>-r||abs(w)<r)return false
 return w<0||plan().index.near(x,z,r).every(o=>standing(o)<1)
}
// First thing a line meets: `t` along it, the lot, and which face. Boxes stand in for buildings.
// Lots whose number is in `skip` are looked through.
export function trace(from,dir,far,skip=null){
 const {index}=plan(),flat=hypot(dir[0],dir[2]);let best=null
 const visit=o=>{
   // Most of them are passed at a distance.
   if(abs((o.x-from[0])*dir[2]-(o.z-from[2])*dir[0])>flat*sqrt(o.w*o.w+o.d*o.d)/2+1e-6)return
   const [a,y,b]=within(o,...from),t=turn+o.turn,c=cos(t),s=sin(t),p=[a,y,b],d=[dir[0]*c+dir[2]*s,dir[1],dir[2]*c-dir[0]*s],lo=[-o.w/2,0,-o.d/2],hi=[o.w/2,standing(o),o.d/2]
   let near=0,out=far,face=[0,0,0]
   for(let k=0;k<3;k++){
     if(abs(d[k])<1e-9){if(p[k]<lo[k]||p[k]>hi[k])return;continue}
     let q=(lo[k]-p[k])/d[k],r=(hi[k]-p[k])/d[k];if(q>r)[q,r]=[r,q]
     if(q>near){near=q;face=[0,0,0];face[k]=-sign(d[k])}
     out=min(out,r);if(near>out)return
   }
   if(o.cut){
     // Above the slope there is nothing left to hit.
     const [i,h,j]=o.cut,over=q=>p[1]+d[1]*q-h-i*(p[0]+d[0]*q)-j*(p[2]+d[2]*q),above=over(near),after=over(out)
     if(above>0){if(after>0)return;near+=(out-near)*above/(above-after);const l=hypot(i,1,j);face=[-i/l,1/l,-j/l]}
   }
   if(near<out&&(!best||near<best.t))best={t:near,lot:o,n:[face[0]*c-face[2]*s,face[1],face[0]*s+face[2]*c],inside:near===0}
 }
 // Walk the squares under the line, nearest first, and stop at the first that holds a hit.
 const step=square*.5/max(flat,.05),seen=new Set()
 for(let t=0;t<=far+step;t+=step){
   for(const o of index.at(from[0]+dir[0]*t,from[2]+dir[2]*t))if(!seen.has(o.id)){seen.add(o.id);if(!skip?.has(o.id))visit(o)}
   if(best&&best.t<t-step)break
   if(flat<.05)break
 }
 return best
}
