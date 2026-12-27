// What grows where. A plant belongs to a cell of a grid laid over the land, and everything about it
// follows from the number of that cell, so nothing has to be stored: whoever asks gets the same
// answer. The drawing (woods.js), the fires (wildfire.js) and the tests all ask here. The ground
// asks the same question on the graphics card, in `grove` below, to colour the soil under the trees.
import {elevation,lie,reach,sites,ground} from './world.js'
import {shapes,offTown} from './capital.js'
import {sea} from './aero.js'
const {floor,abs,max,min,ceil,hypot}=Math
const fract=v=>v-floor(v),mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}

// Each kind: how common it is, how tall (at least, and how much more), and between which heights it
// likes to stand. `patchy` ones keep to themselves. `tint` colours the picture for this world.
const stones=(tint,share=1)=>({kind:'boulder',share,tall:[.22,1.05],tint})
export const flora={
 Vesper:{alive:1,thick:.62,line:132,crowns:[.032,.05,.019],trees:[{kind:'fir',share:1,tall:[2.5,2.9],from:14,to:500},{kind:'oak',share:1,tall:[1.9,1.7],from:-9,to:62},{kind:'aspen',share:.8,tall:[2,1.5],from:0,to:96,patchy:1}],
  brush:[{kind:'shrub',share:1,tall:[.32,.5]},{kind:'reed',share:1,tall:[.26,.3]},stones([1,1,1])]},
 Lyra:{thick:.42,line:150,crowns:[.17,.21,.23],trees:[{kind:'fir',share:1,tall:[2.1,2.5],from:-9,to:500,tint:[.8,.95,1]},{kind:'snag',share:.12,tall:[1.6,1.4],from:-9,to:500}],
  brush:[{kind:'shrub',share:.5,tall:[.3,.4],tint:[.8,.8,.7]},{kind:'reed',share:.3,tall:[.2,.2],tint:[1.2,1,.8]},stones([.95,1,1.08])]},
 Cinder:{thick:.3,line:170,crowns:[.03,.027,.025],trees:[{kind:'snag',share:1,tall:[1.5,2],from:-9,to:500,tint:[.16,.14,.13]}],
  brush:[stones([.3,.25,.24],1.8)]},
 Halcyon:{alive:1,thick:.8,line:330,crowns:[.032,.07,.018],trees:[{kind:'fig',share:1,tall:[2.2,2.2],from:7,to:400},{kind:'palm',share:1.3,tall:[2.1,1.5],from:-9,to:15},{kind:'ash',share:.7,tall:[1.9,1.6],from:12,to:400,patchy:1,tint:[.8,1,.7]}],
  brush:[{kind:'shrub',share:1.6,tall:[.36,.6],tint:[.75,1.05,.7]},{kind:'reed',share:1.4,tall:[.3,.34],tint:[.6,1,.6]},stones([.86,.9,.8])]},
 Morrow:{thick:.5,line:240,crowns:[.055,.045,.1],trees:[{kind:'lantern',share:1,tall:[1.5,2.6],from:-9,to:400},{kind:'crystal',share:.3,tall:[1.4,3.4],from:-9,to:500,patchy:1}],
  brush:[{kind:'crystal',share:.5,tall:[.24,.7]},{kind:'reed',share:.9,tall:[.26,.34],tint:[.75,.55,1.5]},stones([.72,.62,.92])]},
 Harrow:{thick:.2,line:150,crowns:[.1,.08,.035],trees:[{kind:'acacia',share:1,tall:[1.3,1.1],from:-9,to:170},{kind:'snag',share:.4,tall:[1,1.1],from:-9,to:300,tint:[1.3,1.05,.8]}],
  brush:[{kind:'shrub',share:.5,tall:[.24,.3],tint:[1.25,.95,.6]},{kind:'reed',share:.5,tall:[.2,.24],tint:[1.6,1.1,.6]},stones([1.7,1.1,.7],1.5)]}
}
// The state of the current world, in the form the shaders take it.
export const wild={thick:{value:0},line:{value:150},crowns:{value:null}}
let here=flora.Vesper
export function plantWorld(key){here=flora[key]||{thick:0,line:0,trees:[],brush:[]};wild.thick.value=here.thick;wild.line.value=here.line;wild.crowns.value=here.crowns||[0,0,0];return [...here.trees,...here.brush]}

const open=Object.values(sites).filter(s=>s.kind==='land').map(s=>[s.x,s.z,s.r*1.5+(s.x?0:30),s.r*2.6+(s.x?0:46)])
// How close the trees stand at a place, from open ground to forest. Needs value2 and hash2.
export const grove=`${shapes}uniform float thick,line;
float grove(vec2 g,float y){
  float n=value2(g*.0057+11.)*.5+value2(g*.019+3.)*.3+value2(g*.057+7.)*.2;
  return thick<=0.?0.:smoothstep(.66-.3*thick,.78-.3*thick,n)*smoothstep(3.5,8.,y)*(1.-smoothstep(line-54.,line+4.,y+(n-.5)*60.))*${open.map(([x,z,a,b])=>`smoothstep(${a.toFixed(1)},${b.toFixed(1)},length(g-vec2(${x.toFixed(1)},${z.toFixed(1)})))`).join('*')}*smoothstep(6.,46.,townEdge(toTown(g)));}`
const hash=(x,y)=>{let a=fract(x*.1031),b=fract(y*.113);const d=a*(b+33.33)+b*(a+33.33);a+=d;b+=d;return fract((a+b)*a)}
const value=(x,y)=>{const i=floor(x),j=floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),f),mix(hash(i,j+1),hash(i+1,j+1),f),g)}
const free=(x,z)=>{let k=smooth(6,46,offTown(x,z));for(const [a,b,r,q] of open)if(k>0)k*=smooth(r,q,hypot(x-a,z-b));return k}
// The same question asked by the program.
export function wooded(x,z,y=ground(x,z)){
 const {thick,line}=here;if(thick<=0||y<3.5||max(abs(x),abs(z))>reach-30)return 0
 const n=value(x*.0057+11,z*.0057+11)*.5+value(x*.019+3,z*.019+3)*.3+value(x*.057+7,z*.057+7)*.2,k=smooth(.66-.3*thick,.78-.3*thick,n)*smooth(3.5,8,y)*(1-smooth(line-54,line+4,y+(n-.5)*60))
 return k>0?k*free(x,z):0
}

export const gap=2.5,sprig=1.5             // how far apart the cells are, for trees and for what grows below them
// The tree of a cell, if one stands there: place, height, turn, kind and tone.
export function tree(i,j){
 const h1=hash(i*.731+.17,j*.731+.17),h2=hash(i*1.37+5.3,j*1.37+5.3),h3=hash(i*.913+9.7,j*.913+9.7),x=(i+.5+(h1-.5)*.9)*gap,z=(j+.5+(h2-.5)*.9)*gap
 if(max(abs(x),abs(z))>reach-30)return null
 const [y,sx,sz]=lie(x,z);if(y<3.5)return null
 const dense=wooded(x,z,y),steep=hypot(sx,sz);if(h3*.92+.04>dense*(1-smooth(.62,.95,steep)))return null
 let pick=hash(i*2.11+1.9,j*2.11+4.1),total=0;const {trees}=here,mood=value(x*.021+19,z*.021+19),shares=trees.map((t,k)=>{const w=t.share*smooth(t.from-12,t.from+12,y)*(1-smooth(t.to-14,t.to+14,y))*(t.patchy?smooth(.5,.62,value(x*.031+k*7,z*.031))*3:1)*(k?1.5-mood:.5+mood);total+=w;return w})
 if(total<=0)return null
 pick*=total;let kind=0;while(kind<trees.length-1&&(pick-=shares[kind])>0)kind++
 const {tall:[least,more]}=trees[kind],size=(least+more*(.75*h2*h2+.25*h1))*mix(.62,1,dense)
 return {x,y:y-.02*size-.06*steep*size,z,tall:size,turn:h1*47,kind,tone:.78+.4*h3+.24*(mood-.5),sx,sz,dense}
}
// The same for the undergrowth: shrubs along the edge of a wood, reeds by the water, stones below the cliffs.
export function brush(i,j){
 const h1=hash(i*.617+3.1,j*.617+7.7),h2=hash(i*1.19+2.3,j*1.19+9.1),h3=hash(i*.877+6.7,j*.877+1.3),x=(i+.5+(h1-.5)*.95)*sprig,z=(j+.5+(h2-.5)*.95)*sprig
 if(max(abs(x),abs(z))>reach-30)return null
 const [y,sx,sz]=lie(x,z);if(y<sea+.35)return null
 const steep=hypot(sx,sz),wood=wooded(x,z,y),patch=value(x*.13+31,z*.13+17),edge=wood*(1-wood)*4,first=here.trees.length;let pick=h3
 for(let k=0;k<here.brush.length;k++){
   const b=here.brush[k],stone=b.kind==='boulder'
   const w=b.share*(stone?.004+.13*smooth(.5,.95,steep)*(1-smooth(1.5,2.1,steep))*patch+.05*smooth(5,0,y)*smooth(.56,.75,patch):b.kind==='reed'?.42*smooth(6.5,1.5,y)*smooth(.46,.66,patch)*(1-smooth(.4,.7,steep))+.07*wood:(.02*smooth(3,8,y)+.2*edge+.2*wood)*(1-smooth(.6,.9,steep))*(.4+patch)*(y>here.line+20?0:1))
   pick-=w;if(pick<0){if(!(stone||y>2.2||b.kind==='reed')||free(x,z)<.35)return null;const size=b.tall[0]+b.tall[1]*(stone?h1**4:h2*h2);return {x,y:y-(stone?.12:.05)*size,z,tall:size,turn:h1*47,kind:first+k,tone:.8+.4*h2,sx,sz,dense:0}}
 }
 return null
}

// Cells within reach of a point that moves. Whatever comes within reach is looked up, nearest first
// and only so many at a time, and what falls behind makes room for it. The ring follows only when the
// point is `slack` cells from its middle: at its rim a few cells more or less are not seen.
export function ring({every=1,reach:far,cell,make,skip,slack=0}){
 const step=cell*every,n=2*ceil(far/step)+2,held=new Array(n*n).fill(null),name=new Float64Array(n*n).fill(NaN),order=[],wrap=v=>((v%n)+n)%n
 for(let i=-n/2+1;i<n/2;i++)for(let j=-n/2+1;j<n/2;j++){const l=hypot(i,j);if(l*step<far)order.push([i,j,l])}
 order.sort((a,b)=>a[2]-b[2]);let ci=NaN,cj=NaN,from=0,seen=NaN
 return {size:order.length,step,
  // Moves to a place, or goes on with what is left to look up. True if anything has changed.
  move(x,z,most=1500,world=0){
    const i=floor(x/step),j=floor(z/step);if(world!==seen){name.fill(NaN);held.fill(null);seen=world;ci=NaN}
    if(!(abs(i-ci)<=slack&&abs(j-cj)<=slack)){ci=i;cj=j;from=0}
    if(from>=order.length)return false
    let left=most,k=from
    for(;k<order.length&&left>0;k++){const a=ci+order[k][0],b=cj+order[k][1],at=wrap(a)*n+wrap(b),id=a*1e5+b;if(name[at]!==id){name[at]=id;held[at]=skip?.(a*every,b*every)?null:make(a*every,b*every);left--}}
    from=k;return true
  },
  get done(){return from>=order.length},
  each(use){for(let k=0;k<from;k++){const o=held[wrap(ci+order[k][0])*n+wrap(cj+order[k][1])];if(o)use(o)}},
  // What stands within r of a place.
  about(x,z,r,use){for(let a=floor((x-r)/step);a<=(x+r)/step;a++)for(let b=floor((z-r)/step);b<=(z+r)/step;b++){const at=wrap(a)*n+wrap(b),o=name[at]===a*1e5+b?held[at]:null;if(o&&hypot(o.x-x,o.z-z)<r)use(o)}},
  // Takes plants away for good, as far as this ring knows them: felled, or blown over.
  fell(x,z,r,test){let gone=0;for(let a=floor((x-r)/step);a<=(x+r)/step;a++)for(let b=floor((z-r)/step);b<=(z+r)/step;b++){const at=wrap(a)*n+wrap(b),o=name[at]===a*1e5+b?held[at]:null;if(o&&hypot(o.x-x,o.z-z)<r&&(!test||test(o))){held[at]=null;gone++}}return gone}
 }
}
