// Meridian hull form: pure geometry with no renderer dependency, so the tests can
// check it directly. The bow points along -Z and distances are local hull units.
//
// Every surface is a function (u, v) -> [x, y, z]. Meshes, windows, lettering,
// weapon ports and damage decals all sample these functions, so a change to the
// form moves everything attached to it.
const {sin,cos,abs,sign,hypot,min,max,PI}=Math

// Monotone cubic interpolation through [station, ...values] rows. Unlike a plain
// Catmull-Rom spline it cannot overshoot, which would show up as ripples in the plating.
export function track(rows){
  const n=rows.length,width=rows[0].length-1
  const gap=rows.slice(1).map((r,i)=>r[0]-rows[i][0])
  const slopes=Array.from({length:width},(_,k)=>{
    const d=gap.map((h,i)=>(rows[i+1][k+1]-rows[i][k+1])/h)
    return rows.map((_,i)=>{
      if(i===0)return d[0]
      if(i===n-1)return d[n-2]
      if(d[i-1]*d[i]<=0)return 0
      const a=2*gap[i]+gap[i-1],b=gap[i]+2*gap[i-1]
      return (a+b)/(a/d[i-1]+b/d[i])
    })
  })
  return x=>{
    x=min(max(x,rows[0][0]),rows[n-1][0])
    let i=0
    while(i<n-2&&x>rows[i+1][0])i++
    const h=gap[i],t=(x-rows[i][0])/h,t2=t*t,t3=t2*t
    return slopes.map((m,k)=>
      (2*t3-3*t2+1)*rows[i][k+1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*rows[i+1][k+1]+(t3-t2)*h*m[i+1])
  }
}

const power=(x,e)=>sign(x)*Math.pow(abs(x),e)
// Lofted body. v runs around the section: 0 starboard, .25 dorsal, .5 port, .75 ventral.
// `edge` below 1 rounds the section off, above 1 pulls it into a chine.
function body(stations,{edge=1,x:cx=0,y:base=0}={}){
  const at=track(stations),z0=stations[0][0],z1=stations.at(-1)[0]
  const point=(u,v)=>{
    const z=z0+(z1-z0)*u,[w,top,bottom,y]=at(z),a=2*PI*v
    const px=w*power(cos(a),edge),py=y+(sin(a)>0?top:bottom)*power(sin(a),edge)
    return [cx+px,base+py,z]
  }
  return {point,u:z=>(z-z0)/(z1-z0),at}
}

// Primary hull: an elliptical saucer, longer in beam than in length. Its outer part is a ring;
// `deck` and `belly` below close the middle.
// u runs around the ring with the bow at .5, so the join is hidden under the truss aft.
// v runs from the top edge of the rim trench, inward over the top, down the bay wall and
// back out along the underside. The trench itself is the gap between v = 1 and v = 0.
const ringCentre=-6.05,rimRadius=9.42,squash=.83
const bay=a=>4.79-1.27*cos(a)
const ringProfile=track([
  [0,1,.8],[.02,.992,.9],[.07,.93,1.02],[.2,.68,1.24],[.34,.34,1.5],[.43,.1,1.66],[.47,.022,1.62],[.5,0,1.46],
  [.56,-.002,.7],[.62,0,-.06],[.655,.03,-.32],[.7,.13,-.42],[.8,.42,-.3],[.92,.86,.1],[.98,.985,.3],[1,1,.42]
])
const polar=(a,r,y)=>[sin(a)*r,y,ringCentre-squash*r*cos(a)]
export const ringAt=(a,v)=>[a/(2*PI)+.5,v]
export const ring={point(u,v){
  const a=2*PI*(u-.5),[k,y]=ringProfile(v)
  return polar(a,bay(a)+k*(rimRadius-bay(a)),y)
}}
// The recessed band behind the rim, v from its lower to its upper edge.
export const trench={point(u,v){return polar(2*PI*(u-.5),rimRadius-.13,.36+.5*v)}}

// The middle of the saucer, as a fraction of the way out to the ring. Above, a plateau steps
// down into a channel along the ring's inner edge; below, a shallow belly does the same.
// v runs inward over the deck and outward over the belly, so both face out of the hull.
const plateau=track([[0,1.04,1.02],[.06,.955,1.04],[.1,.925,1.16],[.17,.88,1.5],[.23,.82,1.6],[.5,.5,1.72],[1,.05,1.8]])
const keelson=track([[0,.05,-.48],[.5,.5,-.48],[.72,.8,-.45],[.8,.87,-.38],[.88,.92,-.14],[.94,.96,-.08],[1,1.04,-.08]])
const inboard=profile=>({point(u,v){const a=2*PI*(u-.5),[k,y]=profile(v);return polar(a,bay(a)*k,y)}})
export const deck=inboard(plateau),belly=inboard(keelson)

// Height of the saucer's upper and lower skin over a point, or null outside the rim.
const height=(profile,a,b,k)=>{for(let i=0;i<22;i++){const m=(a+b)/2;if(profile(m)[0]>k)a=m;else b=m}return profile((a+b)/2)[1]}   // profile falls from a to b
export function thickness(x,z){
  const across=(z-ringCentre)/squash,r=hypot(x,across),inner=bay(Math.atan2(x,-across))
  if(r>rimRadius)return null
  if(r<inner)return [height(plateau,0,1,r/inner),height(q=>[-keelson(q)[0],keelson(q)[1]],0,1,-r/inner)]
  const k=(r-inner)/(rimRadius-inner)
  return [height(ringProfile,0,.46,k),height(q=>[-ringProfile(q)[0],ringProfile(q)[1]],.655,1,-k)]
}
export const saucerAt=(a,r)=>{const [x,,z]=polar(a,r,0);return [x,z]}

// Lofted bodies: [station, half beam, dorsal height, ventral depth, waterline]
export const truss=body([
  [-11.5,.3,.06,.06,1.36],[-11.2,.62,.17,.17,1.38],[-9.1,1.2,.62,.62,1.2],[-7.4,1.32,.94,.94,1.04],[-4.2,1.24,.98,.98,.92],
  [-2,1.85,.9,.9,.82],[.9,2.36,.82,.86,.58],[3.4,1.5,.72,.8,-.2],[5.6,.5,.4,.4,-.7]
],{edge:.92})
export const crown=body([
  [-10.4,.03,.02,.1,1.62],[-9.8,.36,.14,.2,1.7],[-7.6,.96,.32,.4,1.84],[-5,1,.42,.5,1.84],[-2.4,.74,.32,.5,1.68],[1.4,.4,.2,.5,1.28],[4.2,.05,.04,.3,.6]
],{edge:.9})
export const drum=body([
  [-6.75,.98,.62,.62,-1.24],[-6.5,1.12,.72,.72,-1.25],[-5.6,1.5,.94,.96,-1.28],[-3.1,2.02,1.22,1.36,-1.34],[.8,2.3,1.5,1.62,-1.46],
  [4.8,2,1.34,1.36,-1.44],[7.6,1.42,.96,.92,-1.16],[9.6,.82,.6,.52,-.92],[10.3,.58,.42,.36,-.84]
])
export const fairing=body([
  [-5.2,.05,.03,.2,-.74],[-4.4,.62,.26,.4,-.6],[-2.4,1.3,.74,.7,-.24],[.3,1.9,.92,.9,-.24],[4,1.36,.8,.8,-.62],[8.9,.4,.3,.4,-.62],[10,.04,.04,.2,-.7]
])
export const pod=body([
  [.94,.7,.52,.52,0],[1.02,.84,.68,.67,0],[1.25,.99,.85,.84,0],[1.8,1.19,1.03,1.01,0],[3.1,1.38,1.2,1.16,0],[6.7,1.3,1.13,1.06,0],
  [11.8,1.04,.84,.8,0],[14.2,.78,.58,.55,0],[14.7,.7,.5,.48,0]
],{edge:.74,x:7.42,y:2.58})

// Starboard engine strut. v runs from the leading edge over the top to the trailing
// edge (.5) and back: [span, x, y, station of the leading edge, chord, thickness]
const strutAt=track([
  [0,1.1,-1.42,.9,5.7,.66],[.28,2.8,-1.02,2.6,4.3,.42],[.55,4.7,.42,4.5,3.5,.3],[.82,6.5,2.02,6.05,3.4,.3],[1,7.42,2.58,6.2,4.3,.42]
])
export const strut={point(u,v){
  const [x,y,front,chord,thick]=strutAt(u),a=2*PI*v,k=(1-cos(a))/2
  // Blunt leading edge, fine trailing edge. The section leans with the strut's cant.
  const h=thick*2.6*(Math.sqrt(k)-k)*(1.17-.32*k)*(v<=.5?1:-1)
  return [x-h*.62,y+h*.78,front+chord*k]
}}

export const mirrored=s=>({...s,point:(u,v)=>{const [x,y,z]=s.point(u,v);return [-x,y,z]},flip:!s.flip})

const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// Position, outward unit normal and the surface stretch along u and v.
export function frame(s,u,v,e=.0012){
  const a=min(max(u,e),1-e)
  const du=minus(s.point(a+e,v),s.point(a-e,v)),dv=minus(s.point(a,v+e),s.point(a,v-e))
  let n=cross(dv,du);const len=hypot(...n)
  n=len>1e-12?n.map(q=>q/len*(s.flip?-1:1)):[0,0,-1]
  return {p:s.point(u,v),n,along:du.map(q=>q/(2*e)),around:dv.map(q=>q/(2*e))}
}
export const lifted=(s,u,v,gap=0)=>{const {p,n}=frame(s,u,v);return p.map((q,i)=>q+n[i]*gap)}

// Places a flat w by h rectangle on a surface. `right` and `up` choose which way the
// rectangle's axes run along u and v, so text reads correctly on either beam.
export function decal(s,{u,v,w,h,right=1,up=1,nu=24,nv=6,gap=.02}){
  const {along,around}=frame(s,u,v),ku=w/hypot(...along),kv=h/hypot(...around),rows=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const x=i/nu,y=j/nv
    rows.push({uv:[x,y],p:lifted(s,u+(x-.5)*ku*right,v+(y-.5)*kv*up,gap)})
  }
  return {rows,nu,nv,flip:right*up<0!==!!s.flip}
}

const pair=p=>[-1,1].map(k=>[k*p[0],p[1],p[2]])
const plate=(s,u,v)=>({s,u,v,p:s.point(u,v),n:frame(s,u,v).n})
const rim=a=>polar(a,rimRadius,.61)
export const hardpoints={
  // Beam emitters and torpedo tubes are recessed into the forward rim.
  guns:pair(rim(.46)),
  tubes:pair(polar(.2,9.1,.12)),
  jets:pair([7.42,2.58,14.7]),
  // Starboard airlock on the rim, where Haven's collar has a clear run.
  dock:rim(1.82),
  bridge:[0,2.2,-6.68],
  gear:[[-5.75,.1,-5],[5.75,.1,-5],[-1.3,-2.3,5],[1.3,-2.3,5]],
  feet:[[-4,-4.71,-5],[4,-4.71,-5],[-4,-4.71,5],[4,-4.71,5]],
  // Where incoming fire lands, and where the scars stay.
  plates:{
    air:plate(ring,...ringAt(1.24,.24)),
    guns:plate(ring,...ringAt(-.52,.16)),
    hull:plate(ring,...ringAt(-1.84,.22)),
    field:plate(ring,...ringAt(.3,.24)),
    drive:plate(pod,pod.u(7.6),.25)
  }
}
