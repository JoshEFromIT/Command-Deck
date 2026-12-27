// Books. Every spine is painted once on one sheet, with its title, and each book on a shelf is a
// block that shows its own part of that sheet: a wall of books is one material and one drawing.
import {T,paint,finish,mesh,group,rng} from './art.js'
const {floor,min}=Math
const across=16,down=3,cell=[64,240],titles=['Tides','Low Orbit','Lichens','The Long Dark','Bread','Celestial Navigation','Halcyon Reefs','Knots','Small Engines','A Year in Glass','Weather','Salt','The Cartographers','Figures of Earth','Orchards','Night Watch','Counterpoint','Field Notes','The Third Moon','Harbours','Soil','Colour','On Balance','Letters Home','Silent Running','Mountains','A Cook’s Calendar','Birds of Vesper','First Light','The Yard','Ice','Quiet Hours','Rope and Canvas','Lanterns','Statics','The Garden Deck','Migrations','Chess Endings','Drift','Old Songs','Anatomy','Bridges','The Glass Sea','Clay','Rivers','Twelve Winters','Starfall','Paper']
const covers=['#22344d','#5b2327','#2e4a3a','#8a7350','#d2c7ae','#2a2c30','#7b4a2c','#4e6470','#b29d76','#3b2f45','#8c4030','#bfc1bc','#1c4a52','#66653f','#ddd6c4','#37474f'],pale=c=>parseInt(c.slice(1,3),16)>150
const sheet=(()=>{let m;return ()=>m??=finish(0xffffff,.02,.72,{map:paint(across*cell[0],down*cell[1]+48,(a,w,h)=>{
 const r=rng(77),[cw,ch]=cell
 for(let i=0;i<across*down;i++){
   const x=i%across*cw,y=floor(i/across)*ch,c=covers[(i*7+floor(i/across)*3)%16],ink=pale(c)?'#3b342b':i%3?'#d9c28a':'#e9e4d6';a.save();a.beginPath();a.rect(x,y,cw,ch);a.clip()
   a.fillStyle=c;a.fillRect(x,y,cw,ch);const g=a.createLinearGradient(x,0,x+cw,0);g.addColorStop(0,'rgba(0,0,0,.34)');g.addColorStop(.18,'rgba(255,255,255,.1)');g.addColorStop(.75,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.36)');a.fillStyle=g;a.fillRect(x,y,cw,ch)
   for(let k=0;k<26;k++){a.fillStyle='rgba(255,255,255,.045)';a.fillRect(x,y+r()*ch,cw,1)}
   a.fillStyle=ink;if(i%4!==2)for(const [t,b] of [[14,2],[ch-18,2],...i%2?[[20,1],[ch-24,1]]:[]])a.fillRect(x+6,y+t,cw-12,b);if(i%5===1){a.globalAlpha=.85;a.fillRect(x+4,y+34,cw-8,ch*.5);a.globalAlpha=1;a.fillStyle=c}
   a.translate(x+cw/2,y+(i%5===1?34+ch*.25:ch*.44));a.rotate(Math.PI/2);a.textAlign='center';a.textBaseline='middle';a.font=(i%2?'600 ':'500 ')+(i%3?25:29)+'px '+(i%4===1?'Georgia, serif':'"Inter Tight", sans-serif');a.fillText(titles[i],0,1,i%5===1?ch*.46:ch*.66);a.restore()
 }
 // The last strip is paper: what one sees of a book from above and from behind.
 a.fillStyle='#d9d0bb';a.fillRect(0,h-48,w,48);for(let i=0;i<w;i+=2){a.fillStyle='rgba(84,70,46,'+(.05+.14*r())+')';a.fillRect(i,h-48,1,48)}
})})})()
const tall=down*cell[1]+48
// One book into `out`: spine toward +z, `w` thick, `h` high and `d` deep, its lower left front corner at (x,y,z) and leaning by `lean`.
function volume(out,x,y,z,w,h,d,which,lean=0){
 const u0=which%across/across,u1=u0+1/across,v1=1-floor(which/across)*cell[1]/tall,v0=v1-cell[1]/tall,page=[.02+which*.017,.006,.1+which*.017,.028],edge=[u0+.004,v0+.02,u0+.006,v0+.03]
 const c=Math.cos(lean),s=Math.sin(lean),put=(a,b,e)=>[x+a*c+b*s,y+b*c-a*s,z-e]
 const face=(corners,n,[a,b,e,f])=>{const k=out.p.length/3;corners.forEach((q,i)=>{out.p.push(...q);out.n.push(...n);out.u.push(i===0||i===3?a:e,i<2?b:f)});out.i.push(k,k+1,k+2,k,k+2,k+3)}
 face([put(0,0,0),put(w,0,0),put(w,h,0),put(0,h,0)],[0,0,1],[u0,v0,u1,v1]);face([put(w,0,0),put(w,0,d),put(w,h,d),put(w,h,0)],[c,-s,0],edge);face([put(0,0,d),put(0,0,0),put(0,h,0),put(0,h,d)],[-c,s,0],edge)
 face([put(0,h-.003,0),put(w,h-.003,0),put(w,h-.003,d),put(0,h-.003,d)],[s,c,0],page);face([put(w,0,d),put(0,0,d),put(0,h,d),put(w,h,d)],[0,0,-1],page)
}
function bind(p,out,x,y,z,yaw=0){const g=new T.BufferGeometry();g.setIndex(out.i);g.setAttribute('position',new T.Float32BufferAttribute(out.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(out.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.u,2));const o=mesh(p,g,sheet(),x,y,z);o.rotation.y=yaw;return o}
const blank=()=>({p:[],n:[],u:[],i:[]})
// A row `long` metres from its left end, as full as `full` says, for a shelf `high` metres clear.
export function bookrow(p,x,y,z,long,{seed=1,high=.36,deep=.2,full=.9,yaw=0}={}){
 const r=rng(seed*131+17),out=blank();let at=0
 while(at<long*full){
   const n=1+floor(r()*5),h0=min(high-.02,.19+r()*.14),same=r()<.35,first=floor(r()*48)
   for(let k=0;k<n&&at<long-.012;k++){const w=min(long-at,same?.026:.016+r()*r()*.05),h=same?h0:min(high-.02,h0*(.88+r()*.24)),d=deep*(.72+r()*.24);if(r()<.05&&at<long-.12){volume(out,at,0,-.004*r(),w,h,d,(first+k)%48,.17);at+=w+h*.17;break}volume(out,at,0,-.012*r(),w,h,d,same?first:(first+k*5)%48);at+=w+.0015}
   if(r()<.12)at+=.03+r()*.09
 }
 return bind(p,out,x,y,z,yaw)
}
// A pile of them lying down, spines toward the room.
export function bookpile(p,x,y,z,n,{seed=1,yaw=0}={}){
 const r=rng(seed*57+3),g=group(p,x,y,z);let up=0;g.rotation.y=yaw
 for(let i=0;i<n;i++){const out=blank(),t=.018+r()*.024,h=.2+r()*.08,d=.14+r()*.05;volume(out,-t/2,-h/2,d/2,t,h,d,floor(r()*48));const o=bind(g,out,0,up+t/2,0);o.rotation.set(0,(r()-.5)*.4,Math.PI/2,'YXZ');up+=t}
 return up
}
