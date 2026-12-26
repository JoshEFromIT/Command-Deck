// What it has cost: lives, homes, property, and which weapon did it.
//
// The books are kept as an accountant keeps them. A loss is entered when it happens, once under
// what was lost and once under what caused it, so the two sides always come to the same sum.
// Everything that follows from a shot is put down to that shot: the tower it felled, the block
// the tower fell on, and the street that burned afterwards.
//
// No renderer and no page in this file. ruin.js makes the entries and board.js shows them.
import {plan,toTown,long,cross,street} from './capital.js'
const {max,min,abs,ceil,hypot,round}=Math

// What a building is called in the books, what one unit of its volume is worth in millions of
// credits, and how much of it people live in.
export const kinds={
 landmark:{name:'Landmarks',worth:.36,homes:.1},
 core:{name:'Towers',worth:.19,homes:.3},
 mid:{name:'Offices and flats',worth:.14,homes:.5},
 homes:{name:'Apartment blocks',worth:.11,homes:1},
 old:{name:'Old town',worth:.16,homes:.9},
 villa:{name:'Houses',worth:.17,homes:1},
 works:{name:'Works and port',worth:.07,homes:0},
 fuel:{name:'Fuel stores',worth:.09,homes:0},
 park:{name:'Park buildings',worth:.05,homes:0},
 street:{name:'Streets and vehicles'}
}
export const causes={beam:'Beams',missile:'Missiles',torpedo:'Torpedoes',rail:'Rail gun',ship:'The ship herself',other:'Other causes'}
export const worth=o=>o.w*o.d*o.h*kinds[o.kind].worth
let all=0
const fortune=()=>all||=plan().lots.reduce((n,o)=>n+worth(o),0)

// ---- The books
const blank=()=>({dead:0,injured:0,value:0,down:0,hurt:0,cars:0})
export const ledger=()=>({...blank(),homes:0,pits:0,emptied:0,own:{hull:0,crew:0,blows:0},kinds:{},by:{},swept:new Set(),since:null,last:-99})
const page=(toll,by)=>toll.by[by||'other']??={used:0,...blank()}
function enter({toll,t},kind,by,what){
 for(const book of [toll,toll.kinds[kind]??=blank(),page(toll,by)])for(const k in what)book[k]+=what[k]
 toll.since??=t;toll.last=t
}
// What a collision has cost the ship: how much of her hull, in hundredths, and how many of her crew.
export function dented(town,hull,crew){const {own}=town.toll;own.hull+=max(0,hull);own.crew+=max(0,crew);own.blows++}
// A shot fired, or for the beams the seconds they burned.
export const used=(town,by,n=1)=>{page(town.toll,by).used+=n}

// ---- Buildings
// How much of its worth a building has lost, 0 to 1. One that has partly come down is mostly written off.
export function loss(b){const cut=1-b.top/b.o.h;return b.gone?1:min(1,max((1-max(0,b.hp)/b.full)*.55,cut>.02||b.slant?.5+cut:0))}
export const struck=(town,b)=>{if(!b.hit){b.hit=true;enter(town,b.o.kind,b.by,{hurt:1})}}
export const fell=(town,b)=>{struck(town,b);if(!b.down){b.down=true;enter(town,b.o.kind,b.by,{hurt:-1,down:1})}}
// Looks at a building again and enters what it has lost since the last time. An empty city has no owners left.
export function assess(town,b){
 const now=loss(b),more=now-(b.booked||0);if(more<=0)return
 b.booked=now;if(!town.life)return
 enter(town,b.o.kind,b.by,{value:more*worth(b.o)});town.toll.homes+=more*(b.o.people||0)*town.life*kinds[b.o.kind].homes
}

// ---- People
// Of those who are caught by something, how many are killed and how many are hurt. The rest get out.
const fates={struck:[.34,.46],fallen:[.6,.27],burning:[.14,.5],street:[.42,.5]}
const befall=(town,kind,by,n,fate)=>{if(n>0)enter(town,kind,by,{dead:n*fates[fate][0],injured:n*fates[fate][1]})}
// `share` of the people who are still in a building.
export function caught(town,b,share,fate){
 const left=(b.o.people||0)*town.life*(1-b.lost)*share;b.lost+=(1-b.lost)*share
 town.toll.emptied+=left;befall(town,b.o.kind,b.by,left*(1-town.fled),fate)
}
// People still in the city: those who have not left yet, in the buildings that have not been emptied.
export const there=town=>max(0,(1-town.fled)*(plan().people*town.life-town.toll.emptied))

// ---- Streets
// The city's streets are counted in squares. Each has so many vehicles and people on it, and is
// swept clear once. The streets empty first when the warning is given.
const cell=2.2,vehicles=1.7,walkers=3.4,car=.04
const onStreet=(x,z)=>{const [u,v]=toTown(x,z);return street(x,z)!==null&&(long.some(([c,w])=>abs(u-c)<w/2)||cross.some(([c,w])=>abs(v-c)<w/2))}
export function sweep(town,[x,,z],r,by){
 const {toll,life}=town;if(!life)return;let n=0
 for(let i=ceil((x-r)/cell);i*cell<=x+r;i++)for(let j=ceil((z-r)/cell);j*cell<=z+r;j++){
   const key=i*8192+j;if(hypot(i*cell-x,j*cell-z)>r||toll.swept.has(key)||!onStreet(i*cell,j*cell))continue
   toll.swept.add(key);n++
 }
 if(!n)return
 const left=1-town.fled,cars=n*vehicles*life*(.35+.65*left),out=n*walkers*life*left*left
 enter(town,'street',by,{cars,value:cars*car});toll.emptied+=out/max(.05,left);befall(town,'street',by,out,'street')
}
// A crater in a street has to be filled, with everything that ran under it.
export function pit(town,[x,,z],r,by){town.toll.pits++;if(town.life&&street(x,z)!==null)enter(town,'street',by,{value:.8*r*r})}

// ---- The report
const listed=(book,names)=>Object.keys(names).filter(k=>book[k]).map(k=>({key:k,name:names[k].name||names[k],...book[k]}))
export function report(town){
 const {toll,life}=town,people=plan().people*life,here=there(town),{dead,injured}=toll
 return {
   name:town.name,lived:life>0,since:toll.since===null?0:town.t-toll.since,
   people:{all:people,dead,injured,here,away:max(0,people-here-dead-injured)},homes:toll.homes,
   down:toll.down,hurt:toll.hurt,of:plan().lots.length,cars:toll.cars,pits:toll.pits,
   fires:[...town.live].filter(b=>b.hot>.08&&!b.gone).length,
   value:toll.value,share:toll.value/fortune(),own:toll.own,
   kinds:listed(toll.kinds,kinds).filter(k=>k.down||k.hurt||k.value>.05).sort((a,b)=>b.value-a.value||b.down-a.down),
   causes:listed(toll.by,causes).filter(c=>c.used||c.hurt||c.down||c.value)
 }
}

// ---- Words for figures
export const count=n=>round(n).toLocaleString('en-US')
// Three figures are enough: 420 K, 12.3 M, 784 M, 4.21 bn. `m` is in millions.
export function money(m){
 const [v,unit]=m>=999.5?[m/1000,'bn']:m>=.9995?[m,'M']:[m*1000,'K']
 return (v===0?'0':v>=99.5?round(v):v>=9.95?v.toFixed(1):v.toFixed(2))+(v===0?'':' '+unit)
}
export const percent=v=>v>0&&v<.01?(v*100).toFixed(1)+'%':round(v*100)+'%'
// One line for the log.
export function summary(town){
 const r=report(town),s=(n,one,many)=>count(n)+' '+(round(n)===1?one:many)
 return r.name+' · '+[s(r.down,'building','buildings')+' down',...r.lived?[s(r.people.dead,'life','lives')+' lost',money(r.value)+' credits in property']:[]].join(' · ')
}
