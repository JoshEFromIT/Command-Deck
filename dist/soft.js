// Soft furnishings: cushions, bedding, curtains, rugs and shaded lamps. Cloth is modelled as what it
// is, a sheet that is stuffed, draped or gathered, so that light rolls over it.
import {T,V,PI,tau,group,mesh,box,rounded,cyl,ring,pipe,panel,paint,tile,finish,rng,creased,ink,silver,rim} from './art.js'
import {cloth,bulb} from './materials.js'
import {walnut,pearl,sheet,shadow,shadowMat} from './joinery.js'
import {lathe,curve,brass} from './props.js'
const {sin,cos,abs,sqrt,max,min,round,sign:side}=Math
const made=new Map(),once=(key,make)=>{let g=made.get(key);if(!g)made.set(key,g=make());return g}
// The same cloth for something that is seen from behind as well.
const hung=new Map()
export const loose=(color,repeat=2)=>{const k=color+'/'+repeat;if(!hung.has(k)){const m=cloth(color,repeat);m.side=T.DoubleSide;hung.set(k,m)}return hung.get(k)}
// Dyes are shared too: the same colour on two chairs is one material.
const dyes=new Map()
export const dyed=(color,repeat=2)=>{const k=color+'/'+repeat;if(!dyes.has(k))dyes.set(k,cloth(color,repeat));return dyes.get(k)}

// A sheet of cloth. `at(a,b)` gives the point, and where on the bolt it was cut, for a and b from 0 to 1.
export function spread(nu,nv,at,flip=false){
 const n=(nu+1)*(nv+1),pos=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[]
 for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,k++){
   const [x,y,z,u,v]=at(i/nu,j/nv);pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;uv[k*2]=u;uv[k*2+1]=v
   if(i<nu&&j<nv){const a=k,b=k+1,c=k+nu+1,d=c+1;flip?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}
 }
 const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();return g
}
function join(a,b){
 const g=new T.BufferGeometry(),n=a.attributes.position.count;g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+n)])
 for(const k of ['position','normal','uv']){const p=a.attributes[k],q=b.attributes[k],v=new Float32Array(p.array.length+q.array.length);v.set(p.array);v.set(q.array,p.array.length);g.setAttribute(k,new T.BufferAttribute(v,p.itemSize))}
 return g
}
// Two cloths sewn together at the edge and stuffed. `e` says how: 7 is firm and square, 2.6 a soft pillow.
export const cushion=(w,h,d,{e=6,n=12,seed=0}={})=>once(['cushion',w,h,d,e,n,seed].join(),()=>{
 const half=s=>spread(n,n,(a,b)=>{
   const u=sin((a-.5)*PI),v=sin((b-.5)*PI),t=sqrt(max(0,(1-abs(u)**e)*(1-abs(v)**e))),k=1-(e<4?.09:.03)*u*u*v*v
   const lumps=1+(e<4?.13:.05)*sin(u*3.3+seed*2.1)*cos(v*2.9+seed)-(e<4?.1:.03)*(1-t)*sin(u*9+v*7+seed*3)
   return [u*w/2*k,s*h/2*t*lumps,v*d/2*k,u*w/2,v*d/2]
 },s>0);return join(half(1),half(-1))})
// The cord along a cushion's seam.
const cord=(w,d,e)=>once(['cord',w,d,e].join(),()=>{const c=e<4?.09:.03,pts=[];for(let i=0;i<44;i++){const a=i/44*tau,x=cos(a),z=sin(a),m=max(abs(x),abs(z)),u=x/m,v=z/m,k=1-c*u*u*v*v;pts.push(V(u*w/2*k,0,v*d/2*k))}return new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),56,.0065,5,true)})
export function stuffed(p,m,w,h,d,{x=0,y=0,z=0,rx=0,ry=0,rz=0,e=6,seed=0,seam=m}={}){
 const g=group(p,x,y,z);g.rotation.set(rx,ry,rz,'YXZ');mesh(g,cushion(w,h,d,{e,seed}),m);if(seam)mesh(g,cord(w,d,e),seam);return g
}
// Cloth laid over something: it follows `points` in x and y and is `wide` along z.
export function over(p,m,points,wide,{x=0,y=0,z=0,yaw=0,ripple=.01,seed=0,n=36}={}){
 const c=new T.CatmullRomCurve3(points.map(([a,b])=>V(a,b,0))),long=c.getLength()
 const g=spread(n,12,(a,b)=>{const q=c.getPointAt(a),t=c.getTangentAt(a),k=ripple*(sin(b*9+seed+a*5)+.6*sin(b*23+a*9+seed*3));return [q.x-t.y*k,q.y+t.x*k,(b-.5)*wide*(1+.03*sin(a*8+seed)),a*long,b*wide]})
 const o=mesh(p,g,m,x,y,z);o.rotation.y=yaw;return o
}
// How far out and how far down cloth has come, `e` metres past an edge it rolls over with radius r.
const roll=(e,r)=>e<=0?[0,0]:e<r*PI/2?[r*sin(e/r),r*(1-cos(e/r))]:[r,r+e-r*PI/2]
// Bedding hangs over both sides and the foot; at the corners it hangs lower, as cloth does.
const quilt=(w,l,seed)=>once(['quilt',w,l,seed].join(),()=>{
 const r=.09,drop=.32,W=w/2-r+.03,from=-l/2-.03+r-drop-.1,to=l/2-.56
 return spread(46,40,(a,b)=>{
   const s=(a-.5)*2*(W+drop+.12),t=from+(to-from)*b,[ox,dx]=roll(abs(s)-W,r),[oz,dz]=roll(-l/2-.03+r-t,r),hang=min(1,(dx+dz)/.16)
   const puff=.02*sin(s*4.7+1.4*sin(t*3.4+seed))*sin(t*4.1+seed*1.7+1.2*sin(s*2.6))+.008*sin(s*13+t*6+seed)*sin(t*11-s*4),fold=hang*(.016*sin((dx>dz?t:s)*21+seed)+.01*sin((dx>dz?t:s)*9.3+seed*2))
   return [side(s)*(min(abs(s),W)+ox+(dx?fold:0)),max(.07,.565-dx-dz+puff*(1-hang)),max(t,-l/2-.03+r)-oz-(dz?fold:0),s,t]
 },true)})
// Upright channels, stitched over padding.
const channels=(w,h)=>once(['channels',w,h].join(),()=>{const n=round(w/.17);return spread(n*6,8,(a,b)=>{const c=abs(sin(a*n*PI)),end=min(1,min(b,1-b)*9);return [(a-.5)*w,(b-.5)*h,(.018+.05*sqrt(c))*sqrt(end),(a-.5)*w,(b-.5)*h]})})
// A bed, with its head toward +z. `look` has the colours: cover, lining, accent, head.
export function berth(p,{w=1.7,l=2.1,cover,lining=sheet,accent,head=cover,wood=walnut,high=1.12,seed=0}){
 box(p,ink,0,.05,0,w-.1,.1,l-.12);rounded(p,wood,0,.19,.02,w+.22,.17,l+.2,.045);rounded(p,sheet,0,.4,0,w,.27,l,.08)
 mesh(p,quilt(w,l,seed),loose(cover));stuffed(p,lining,w+.1,.075,.34,{y:.575,z:l/2-.63,e:7,seed,seam:null})
 for(const s of [-1,1])stuffed(p,sheet,.7,.2,.46,{x:s*(w/4+.01),y:.68,z:l/2-.23,rx:-.52,ry:s*.05,e:2.7,seed:seed+s,seam:null})
 if(accent){stuffed(p,accent,.46,.16,.44,{x:-.16,y:.72,z:l/2-.5,rx:-.75,ry:.12,e:2.7,seed});over(p,loose(accent.color.getHex()),[[-w/2-.13,.22],[-w/2-.115,.42],[-w/2-.02,.59],[-w/4,.612],[0,.618],[w/4,.612],[w/2+.02,.59],[w/2+.115,.42],[w/2+.13,.2]],.62,{z:-l/2+.44,seed,ripple:.007})}
 rounded(p,wood,0,high/2+.12,l/2+.155,w+.34,high+.1,.05,.02);const b=mesh(p,channels(w+.24,high-.32),head,0,high/2+.32,l/2+.13);b.rotation.y=PI
 shadow(p,0,0,w+1.1,l+1.2,shadowMat)
}
// The ship's chair: one moulded shell, seat and back in a single sweep and thin at the rim, with a
// pad to sit on. It stands on four legs, or with `star` on a column that turns.
const sweep=new T.CatmullRomCurve3([[.418,-.258],[.443,-.232],[.452,-.15],[.438,-.01],[.44,.1],[.482,.172],[.57,.204],[.7,.232],[.845,.264]].map(([y,z])=>V(0,y,z)))
const shell=k=>once('shell'+k,()=>spread(16,26,(a,b)=>{
 const u=(a-.5)*2,v=(b-.5)*2,c=sweep.getPoint(b),t=sweep.getTangent(b),wide=(.236+.014*cos(b*7.2))*max(0,1-abs(v)**7)**.3
 const curl=min(1,b/.3)*min(1,(1.12-b)/.4)*(1-.4*Math.exp(-(((b-.56)/.12)**2))),off=.066*abs(u)**2.5*curl*curl+k*.0055*(1-max(abs(u),abs(v))**9);return [u*wide,c.y+t.z*off,c.z-t.y*off,u*wide,b*.9]
},k>0))
export function chair(p,{body=pearl,pad,legs=rim,star,soft}={}){
 mesh(p,shell(1),body);mesh(p,shell(-1),body);if(pad){stuffed(p,pad,.385,.045,.37,{y:.458,z:-.045,e:4.6,seam:null});if(soft)stuffed(p,pad,.36,.045,.3,{y:.69,z:.216,rx:PI/2-.22,e:4.6,seam:null})}
 if(star){cyl(p,legs,0,.24,.02,.022,.022,.38,18);cyl(p,legs,0,.415,.02,.1,.06,.025,24);for(let i=0;i<5;i++){const a=i*tau/5+.3;pipe(p,legs,[0,.085,.02],[sin(a)*.29,.05,.02+cos(a)*.29],.019,.012);cyl(p,ink,sin(a)*.29,.024,.02+cos(a)*.29,.024,.024,.03,14)}}
 else for(const s of [-1,1]){pipe(p,legs,[s*.13,.428,-.13],[s*.225,.006,-.235],.013,.009);pipe(p,legs,[s*.13,.43,.1],[s*.225,.006,.235],.013,.009);pipe(p,legs,[s*.135,.41,-.13],[s*.135,.41,.1],.009)}
 shadow(p,0,0,.8,.8,shadowMat)
}
// A sofa of loose cushions, facing -z like every seat. `chaise` makes one end long enough to lie on.
export function settee(p,{long=2.3,fabric,accent,chaise=0,seed=1}){
 const deep=.94,arm=.18,inner=long-2*arm,n=max(2,round(inner/.74)),w=inner/n
 for(const x of [-1,1])for(const z of [-1,1])cyl(p,ink,x*(long/2-.12),.045,z*(deep/2-.12),.022,.018,.09,12)
 rounded(p,fabric,0,.2,.01,long-.02,.22,deep-.04,.05);for(const s of [-1,1])rounded(p,fabric,s*(long/2-arm/2),.36,.0,arm,.52,deep,.07);rounded(p,fabric,0,.45,deep/2-.1,inner,.56,.19,.07)
 for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w;stuffed(p,fabric,w-.008,.17,.71,{x,y:.385,z:-.12,e:8,seed:seed+i});stuffed(p,fabric,w-.02,.2,.44,{x,y:.655,z:.21,rx:PI/2+.2,e:4.4,seed:seed+i*2})}
 if(chaise){const x=chaise*(long/2-arm-w/2);rounded(p,fabric,x,.2,-.72,w+.1,.22,.62,.05);stuffed(p,fabric,w,.17,.72,{x,y:.385,z:-.8,e:8,seed:seed+9})}
 if(accent){const s=chaise||(seed%2?1:-1);stuffed(p,accent,.44,.17,.44,{x:-s*(inner/2-.2),y:.6,z:.04,rx:PI/2+.32,ry:-s*.3,e:2.6,seed});stuffed(p,accent,.4,.15,.4,{x:-s*(inner/2-.56),y:.58,z:.0,rx:PI/2+.42,ry:s*.18,e:2.6,seed:seed+4})}
 shadow(p,0,0,long+.9,1.9,shadowMat)
}
// Curtains gathered on a rail: they hang from y = `top` and pool a little fuller at the hem.
export function drapes(p,m,x,z,w,top,{yaw=0,seed=0,low=.015}={}){
 const n=max(3,round(w/.105)),h=top-low
 const g=once(['drapes',w,h,seed].join(),()=>spread(n*7,6,(a,b)=>{const f=a*n*tau,k=.026+.03*b,s=sin(f+.5*sin(a*7+seed));return [(a-.5)*w+.013*cos(f)*(1+b)+.012*sin(a*5+seed)*b,h/2-b*h,k*s+.012*sin(f*.41+seed)*b,a*w*1.7,b*h]},true))
 const o=mesh(p,g,m,x,low+h/2,z);o.rotation.y=yaw;return o
}

// Rugs. Each pattern is drawn once in the colours of its room and laid over a photographed pile.
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const patterns={
 // A plain field with a double border.
 field(a,w,h,[base,line,mark]){a.fillStyle=hex(base);a.fillRect(0,0,w,h);a.strokeStyle=hex(line);a.lineWidth=16;a.strokeRect(34,34,w-68,h-68);a.lineWidth=4;a.strokeRect(58,58,w-116,h-116);a.fillStyle=hex(mark);for(const x of [58,w-58])for(const y of [58,h-58])a.fillRect(x-12,y-12,24,24)},
 // Lines of a dune, raked close and wide.
 dunes(a,w,h,[base,line,mark]){a.fillStyle=hex(base);a.fillRect(0,0,w,h);a.lineWidth=5;for(let i=-6;i<34;i++){a.strokeStyle=hex(i%7===3?mark:line);a.globalAlpha=i%7===3?.9:.75;a.beginPath();for(let x=-10;x<=w+10;x+=10)a.lineTo(x,i*h/26+42*sin(x/w*4.2+i*.05)+18*sin(x/w*9+i*.21));a.stroke()}a.globalAlpha=1},
 // A lattice of hand-knotted diamonds, no two the same.
 lattice(a,w,h,[base,line],r){a.fillStyle=hex(base);a.fillRect(0,0,w,h);a.strokeStyle=hex(line);a.lineCap='round';const k=w/5;for(const s of [-1,1])for(let i=-6;i<12;i++){a.lineWidth=6+r()*4;a.beginPath();for(let t=0;t<=1.001;t+=.05)a.lineTo(i*k+s*t*h*.72+(s<0?h*.72:0)+(r()-.5)*7-k,t*h);a.stroke()}},
 // Stripes of every width.
 strata(a,w,h,c,r){for(let x=0,i=0;x<w;i++){const d=8+r()*(i%3?26:92);a.fillStyle=hex(c[i%c.length]);a.fillRect(x,0,d+1,h);x+=d}},
 // Orbits round a sun that stands off the edge.
 orbits(a,w,h,[base,line,mark]){a.fillStyle=hex(base);a.fillRect(0,0,w,h);for(let i=1;i<13;i++){a.strokeStyle=hex(line);a.lineWidth=i%4===0?12:4;a.beginPath();a.ellipse(w*.24,h*.62,i*54,i*46,-.2,0,7);a.stroke()}a.fillStyle=hex(mark);for(const [i,t,s] of [[3,.6,15],[6,2.4,22],[8,5.6,13],[10,.1,26]]){const x=cos(t)*i*54,y=sin(t)*i*46;a.beginPath();a.arc(w*.24+x*cos(.2)+y*sin(.2),h*.62-x*sin(.2)+y*cos(.2),s,0,7);a.fill()}a.beginPath();a.arc(w*.24,h*.62,34,0,7);a.fill()},
 // Bands of triangles and steps, woven flat.
 kilim(a,w,h,[base,line,mark,dark=line]){a.fillStyle=hex(base);a.fillRect(0,0,w,h);const n=9,k=h/n;for(let j=0;j<n;j++){const y=j*k;if(j%2){a.fillStyle=hex(j%4===1?line:dark);for(let x=-k;x<w+k;x+=k*1.1){a.beginPath();a.moveTo(x,y+k);a.lineTo(x+k*.55,y);a.lineTo(x+k*1.1,y+k);a.fill()}a.fillStyle=hex(mark);for(let x=-k*.45;x<w+k;x+=k*1.1)a.fillRect(x,y+k*.1,k*.2,k*.2)}else{a.fillStyle=hex(dark);a.fillRect(0,y+k*.42,w,k*.16);a.fillStyle=hex(mark);for(let x=k*.3;x<w;x+=k*1.1){a.beginPath();a.moveTo(x,y+k*.5);a.lineTo(x+k*.24,y+k*.22);a.lineTo(x+k*.48,y+k*.5);a.lineTo(x+k*.24,y+k*.78);a.fill()}}}}
}
const looms=new Map()
export function rug(p,x,z,w,d,design,colours,yaw=0){
 const key=[design,...colours,w>d].join();let m=looms.get(key)
 if(!m){
   const map=paint(640,round(640*min(1,max(.5,min(w,d)/max(w,d)))),(a,W,H)=>{const r=rng(design.length*31+7);patterns[design](a,W,H,colours,r)
     // The weave: every row a shade of its own, and worn a little toward the middle.
     for(let y=0;y<H;y+=2){a.fillStyle=(y/2)%2?'rgba(0,0,0,.05)':'rgba(255,255,255,.04)';a.fillRect(0,y,W,1)}for(let i=0;i<5200;i++){a.fillStyle=r()<.5?'rgba(255,250,240,.07)':'rgba(10,12,20,.09)';a.fillRect(r()*W,r()*H,3+r()*9,1+r())}})
   const nor=tile('wool-nor',false,1);nor.repeat.set(max(w,d)*1.6,min(w,d)*1.6);m=finish(0xffffff,0,1,{map,normalMap:nor});looms.set(key,m)
 }
 const g=group(p,x,0,z);g.rotation.y=yaw+(w<d?PI/2:0);const [a,b]=w<d?[d,w]:[w,d];rounded(g,dyed(colours[0]),0,.009,0,a,.018,b,.008);panel(g,m,0,.0188,0,a-.014,b-.014,-PI/2);return g
}

// Shaded lamps. The cloth is brightest where the bulb is and falls off toward the hems.
const drum=paint(32,128,(a,w,h)=>{const g=a.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d98f4c');g.addColorStop(.2,'#ffcf92');g.addColorStop(.5,'#fff0d2');g.addColorStop(.8,'#ffcb8a');g.addColorStop(1,'#cf8142');a.fillStyle=g;a.fillRect(0,0,w,h);for(let x=0;x<w;x+=2){a.fillStyle='rgba(120,60,20,.05)';a.fillRect(x,0,1,h)}})
export const shade=bulb(0xffffff,9,{map:drum,side:T.DoubleSide}),slot=bulb(0xfff0da,26),line=bulb(0xfff3e0,17)
export const drumShade=(p,x,y,z,r,h,r2=r*.84)=>{mesh(p,once(['drum',r,r2,h].join(),()=>new T.CylinderGeometry(r2,r,h,36,1,true)),shade,x,y,z);for(const [a,b] of [[r,-h/2],[r2,h/2]])ring(p,brass,x,y+b,z,a,.004,PI/2,tau,36)}
export function floorlamp(p,high=1.52){cyl(p,rim,0,.012,0,.15,.155,.024,36);cyl(p,brass,0,high/2,0,.011,.011,high,12);drumShade(p,0,high,0,.21,.27);shadow(p,0,0,.7,.7,shadowMat)}
// An arc of brass that brings its light over the middle of a seat, toward +x.
export function arclamp(p,reach=1.15,high=1.9){rounded(p,rim,0,.03,0,.3,.06,.3,.02);curve(p,brass,[[0,.05,0],[0,high*.62,0],[reach*.25,high*.97,0],[reach*.7,high,0],[reach,high*.86,0]],.012);lathe(p,rim,[[.02,.12],[.1,.1],[.19,.0],[.185,-.005],[0,.09]],reach,high*.86-.12,0,32);cyl(p,slot,reach,high*.86-.105,0,.1,.1,.01,24)}
export function tablelamp(p,x,y,z,m=pearl,k=1){lathe(p,m,[[0,0],[.06*k,0],[.085*k,.05*k],[.07*k,.13*k],[.022*k,.19*k],[.014*k,.22*k],[0,.22*k]],x,y,z,28);cyl(p,brass,x,y+.25*k,z,.007,.007,.1*k,8);drumShade(p,x,y+.36*k,z,.13*k,.17*k)}
// A line of light let into a ceiling from one point to another, as thin as a finger.
export function lightline(p,x0,z0,x1,z1,y){const w=abs(x1-x0),d=abs(z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;box(p,ink,x,y+.003,z,w+.05||.05,.012,d+.05||.05);box(p,line,x,y-.003,z,max(w,.036),.01,max(d,.036))}
// A slot of light let into a soffit: it shines down, half a metre long.
export const downlight=(p,x,y,z,yaw=0,long=.5)=>{const g=group(p,x,y,z);g.rotation.y=yaw;box(g,ink,0,.004,0,long+.05,.012,.085);box(g,slot,0,-.001,0,long,.01,.045)}
