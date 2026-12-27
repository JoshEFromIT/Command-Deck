// Deck plans for the larger ship, as plain data: rooms are rectangles in metres, doors are
// points on the lines between them, and everything that stands on the deck has a footprint.
// Collision, the map, the lift, the walls, the lighting and the crew all read this one table,
// so adding a room is one more row. Nothing here needs a renderer, which keeps it testable.
import {districts,feet} from './districts.js'
import {homes,furnishing,onto,planOf} from './homes.js'
const {PI,abs,min,max,hypot,sin,cos}=Math,q=PI/2
export const FIRST=6,BASE=20            // first deck and first room number described here

// x and z are the extents; h the ceiling. `view` names the glazed sides: f fore, a aft, p port,
// s starboard, r roof. `part` is the section of the hull a hit must strike to be felt here.
const passage=(name,fore,more)=>({name,x:[-2.75,2.75],z:[fore,39],lamp:.45,tone:0xf3f5f8,passage:true,...more})
const cabins=[29,19,9,-1].flatMap((z,i)=>[-1,1].map(s=>{const k=i*2+(s<0?0:1);return {name:'Cabin 10-0'+(k+1),use:'cabin',home:k,floor:homes[k].floor,x:s<0?[-12.5,-2.75]:[2.75,12.5],z:[z,z+10],view:s<0?'p':'s',tone:0xffe6cc,lamp:.6,part:s<0?'port':'starboard',eye:(([x,at])=>[x,1.9,at])(onto(homes[k],s,z).at(...planOf(homes[k]).eye))}}))
const ship=[
 {name:'Operations',tone:'cool',rooms:[
  passage('Operations corridor',29,{part:'bridge'}),
  {name:'Operations centre',use:'operations',x:[-12,12],z:[3,29],h:7.4,tone:0xcfe2ff,lamp:.62,part:'bridge',enter:[0,26,0]},
  {name:'Computer core',eye:[8.7,2.3,31],use:'computer',x:[2.75,14],z:[29,39],tone:0xbfdcff,lamp:.5,part:'bridge'},
  {name:'Briefing room',use:'briefing',x:[-14,-2.75],z:[29,39],view:'p',tone:0xffecd6,lamp:.6,part:'bridge'}
 ],doors:[[0,29,0,'OPERATIONS'],[2.75,34,1,'COMPUTER CORE'],[-2.75,34,1,'BRIEFING ROOM']],
 rises:[{x:[-12,-7.2],z:[3,29],y:.96},{x:[7.2,12],z:[3,29],y:.96}],
 stairs:[{x:[-7.2,-5.4],z:[14.4,17.6],from:.96,to:0,along:'x'},{x:[5.4,7.2],z:[14.4,17.6],from:0,to:.96,along:'x'}],
 fit:[['holotable',0,14.5,0],['desk',-3.6,7.4,-.42],['desk',0,6.7,0],['desk',3.6,7.4,.42],
  ...[6.6,11,21,25.4].flatMap(z=>[['desk',-10.4,z,q],['seat',-8.9,z,q],['desk',10.4,z,-q],['seat',8.9,z,-q]]),['seat',-4.2,8.8,-.42],['seat',0,8.2,0],['seat',4.2,8.8,.42],['plant',-6.1,27.4,0,{size:1.5}],['plant',6.1,27.4,0,{size:1.5}],
  ['corecolumn',8.6,34,0],...[4.4,6.1,11.2,12.9].flatMap(x=>[['rack',x,30.15,0],['rack',x,37.85,PI]]),
  ['boardtable',-8.6,34,q],...[-11.4,-9.5,-7.6,-5.7].flatMap(x=>[['chair',x,32.35,PI],['chair',x,35.65,0]]),['plant',-13,37.9,0,{size:1.4}],['plant',-13,30.1,0,{size:1.4}]],
 points:[['status',0,1.3,14.5,'Ship status',5.2],['hullview',0,3.2,4,'Hull and crew board',5],['compartments',-10.4,1.8,11,'Compartment control',3.2],['compartments',10.4,1.8,11,'Compartment control',3.2],['systems',-10.4,1.8,21,'Damage control',3],['nav',10.4,1.8,21,'Flight control',3],['log',8.6,1.6,34,'Ship’s log',4.2],['log',-8.6,1.1,34,'Read the log',4]]},

 {name:'Promenade',tone:'warm',civil:true,arcade:true,rooms:[
  passage('Promenade lobby',33,{part:'starboard'}),
  {name:'Promenade',use:'promenade',x:[-15,15],z:[-5,33],h:13.5,view:'r',tone:0xffecd2,lamp:.62,part:'starboard',enter:[0,30.6,0]},
  {name:'Theatre',use:'theatre',x:[-10,10],z:[-21,-5],h:7.6,tone:0xffd9b8,lamp:.35,part:'bow',enter:[0,-6.6,0]},
  {name:'Reading room',use:'library',x:[-15,-2.75],z:[33,39],view:'p',tone:0xffe0bd,lamp:.6,part:'port'},
  {name:'Tailor and outfitter',use:'shop',x:[2.75,15],z:[33,39],view:'s',tone:0xfff0dc,lamp:.7,part:'starboard'}
 ],doors:[[0,33,0,'PROMENADE'],[0,-5,0,'THEATRE'],[-2.75,36,1,'READING ROOM'],[2.75,36,1,'TAILOR']],
 rises:[{x:[-15,-9.6],z:[-5,33],y:3.72},{x:[9.6,15],z:[-5,33],y:3.72},{x:[-9.6,-6.7],z:[31.4,33],y:3.72},{x:[6.7,9.6],z:[-5,-3.4],y:3.72}],
 stairs:[{x:[-9.6,-6.7],z:[24.6,31.4],from:0,to:3.72,along:'z',landing:'p'},{x:[6.7,9.6],z:[-3.4,3.4],from:3.72,to:0,along:'z',landing:'s'}],
 fit:[['fountain',0,13.6,0],['tree',-4.6,20.6,0,{size:7.4,kind:0}],['tree',4.6,20.6,1,{size:7,kind:1}],['tree',-4.6,6.6,2,{size:7,kind:1}],['tree',4.6,6.6,3,{size:7.6,kind:0}],
  ['bench',-2.6,20.6,q],['bench',2.6,20.6,-q],['bench',-2.6,6.6,q],['bench',2.6,6.6,-q],['kiosk',0,-1.6,0],['pillarsign',0,26.4,0],
  ...[-1,8,17].flatMap((z,i)=>[['cafe',-12.4,z+1,i],['cafe',12.4,z+[4.5,3,4.5][i],i+1]]),['cafe',-12.4,24.8,2],['bar',-14,4.6,q,{long:4.6}],['bar',14,14,-q,{long:4.6}],['plant',-14,31.8,0,{size:1.5}],['plant',10.6,31.8,0,{size:1.5}],['plant',14,-3.8,0,{size:1.5}],['plant',-10.6,-3.8,0,{size:1.5}],
  ...[-9.6,-12,-14.4].flatMap(z=>[-5.4,5.4].map(x=>['stalls',x,z,0])),['stage',0,-18.9,0],
  ['shelves',-8.6,38.5,PI,{n:4}],['armchair',-12.6,35.2,.6],['armchair',-10.2,34.9,-.5],['lowtable',-11.4,36.7,0],['armchair',-6.2,34.7,.2],['plant',-14.1,38,0,{size:1.5}],
  ['rail',6,34,0],['rail',9.6,34,0],['counter',9,37.6,PI],['mirror',14.2,37.9,PI],['mannequin',12.6,34.6,2.6],['mannequin',13.8,35.4,3.4]],
 points:[['drink',-14,1.2,4.6,'Order a coffee',3.6,3.72],['drink',14,1.2,14,'Order a coffee',3.6,3.72],['sofa',-2.6,.9,20.6,'Sit down',2.3],['sofa',2.6,.9,20.6,'Sit down',2.3],['sofa',-2.6,.9,6.6,'Sit down',2.3],['sofa',2.6,.9,6.6,'Sit down',2.3],['notices',0,1.8,26.4,'Town notices',3.4],['drink',0,1.3,-1.6,'Order a coffee',3],['show',0,3,-20.6,'Next performance',9],['sofa',-11.4,.9,35.4,'Read a while',3.2],['livery',9,1.3,37.6,'Interior finish',3.4]]},

 {name:'Arboretum',tone:'warm',civil:true,rooms:[
  passage('Arboretum lobby',31,{part:'port'}),
  {name:'Arboretum',use:'garden',x:[-17,17],z:[-9,31],h:14.5,view:'rps',tone:0xfff4d8,lamp:.9,part:'port',enter:[0,28.6,0]},
  {name:'Tea house',use:'tea',x:[-13,-2.75],z:[31,39],view:'p',tone:0xffdcb0,lamp:.55,part:'port'},
  {name:'Botany laboratory',eye:[7.7,2.3,36.2],use:'botany',x:[2.75,13],z:[31,39],view:'s',tone:0xeaffdf,lamp:.7,part:'starboard'}
 ],doors:[[0,31,0,'ARBORETUM'],[-2.75,35,1,'TEA HOUSE'],[2.75,35,1,'BOTANY']],
 rises:[{x:[-6,6],z:[-9,-3.4],y:1.2}],stairs:[{x:[-2.2,2.2],z:[-3.4,-1],from:1.2,to:0,along:'z'}],
 fit:[['pond',8.2,9.5,0],...[[-12.6,25,9.4,0],[-6.6,20.4,8,1],[-14,15.6,10.4,0],[-7.4,8.6,9,2],[-13.4,3.8,9.6,1],[-9.6,-4.4,8,0],[13.6,26.2,9.2,1],[6.4,24.4,7.6,2],[14.6,18.6,8.6,0],[14.2,-1.6,9.8,1],[8.8,-5.4,8.4,0],[4.2,17.2,6.6,2]].map(([x,z,size,kind],i)=>['tree',x,z,i,{size,kind,ground:true}]),
  ['bench',-3.3,24.4,q],['bench',3.4,12.6,-q],['bench',-3.4,2.6,q],['pavilion',0,-6.4,0],['bench',0,-7.9,0],
  ['teatable',-8,33.4,0],['teatable',-8,36.8,0],['bar',-11.9,35.2,q,{long:4}],['plant',-4,38.2,0,{size:1.3}],
  ['growrack',5.2,38.2,PI],['growrack',8.2,38.2,PI],['growrack',11.2,38.2,PI],['bench-lab',8.4,34,0],['plant',12.1,31.9,0,{size:1.3}]],
 points:[['sofa',-3.3,.9,24.4,'Sit down',2.4],['sofa',3.4,.9,12.6,'Sit down',2.4],['sofa',-3.4,.9,2.6,'Sit down',2.4],['sofa',0,.9,-7.9,'Sit down',2.6,1.2],['drink',-11.9,1.2,35.2,'Pour tea',3.4],['harvest',8.2,1.6,37.8,'Check the seedlings',3.6]]},

 {name:'Quarters',tone:'warm',rooms:[passage('Quarters corridor',-1,{view:'f',part:'port'}),...cabins],
 // A home has a door of its own size, not one that a stretcher and a cargo sled have to pass at once.
 doors:cabins.map(c=>[c.x[0]<0?-2.75:2.75,c.z[0]+5,1,c.name.toUpperCase(),c.home]),
 fit:cabins.flatMap(({home,x,z})=>furnishing(home,x[0]<0?-1:1,z[0])),
 points:cabins.flatMap(c=>{const own=furnishing(c.home,c.x[0]<0?-1:1,c.z[0]),bed=own.find(f=>f[0]==='berth'),sofa=own.find(f=>f[0]==='settee');return [['rest',bed[1],1,bed[2],'Rest',3.4],...sofa?[['sofa',sofa[1],.9,sofa[2],'Sit down',2.6]]:[]]})},

 {name:'Medical and research',tone:'cool',rooms:[
  passage('Research corridor',9,{view:'f',part:'starboard'}),
  {name:'Main sickbay',eye:[-8,2.3,33.5],use:'sickbay',x:[-18,-2.75],z:[21,39],view:'p',tone:0xeaf6ff,lamp:.8,part:'port'},
  {name:'Surgery',eye:[-7.5,2.3,16.5],use:'surgery',x:[-18,-2.75],z:[9,21],tone:0xf0fbff,lamp:.75,part:'port'},
  {name:'Materials laboratory',eye:[13.7,2.3,30],use:'lab',x:[2.75,18],z:[21,39],view:'s',tone:0xe4efff,lamp:.7,part:'starboard'},
  {name:'Xenobiology',use:'xeno',x:[2.75,18],z:[9,21],tone:0xc6e6ff,lamp:.4,part:'starboard'}
 ],doors:[[-2.75,30,1,'SICKBAY'],[-2.75,15,1,'SURGERY'],[2.75,30,1,'MATERIALS LAB'],[2.75,15,1,'XENOBIOLOGY']],
 fit:[...[-6.2,-10.2,-14.2].flatMap(x=>[['biobed',x,23,0],['biobed',x,37,PI]]),['island',-10.4,30,0],['cabinetry',-17.4,26,q,{low:1}],['plant',-17,32,0,{size:1.4}],
  ['optable',-10.6,15,0],['cabinetry',-6,20,PI],['cabinetry',-14,20,PI],['cabinetry',-10.6,10,0],['column',-16.4,11,0],['column',-16.4,19,0],
  ['bench-lab',7,25,0],['bench-lab',7,35,0],['bench-lab',13,25,0],['bench-lab',13,35,0],['containment',10.4,30,0],['rack',16.9,24,-q],['rack',16.9,36,-q],
  ['tank',7,10.6,0],['tank',11,10.6,0],['tank',15,10.6,0],['tank',7,19.4,PI],['tank',11,19.4,PI],['tank',15,19.4,PI],['desk',13.6,15,-q]],
 points:[['treat',-10.4,1.4,30,'Treat the wounded',4.4],['scan',-6.2,1.6,23.6,'Run scanner',3],['treat',-10.6,1.4,15,'Prepare surgery',4.2],['survey',10.4,1.8,30,'Analyse samples',4],['specimen',11,2,11.6,'Observe the specimen',3.6],['specimen',11,2,18.4,'Observe the specimen',3.6]]},

 {name:'Recreation',tone:'warm',civil:true,rooms:[
  passage('Recreation corridor',17,{part:'bow'}),
  {name:'Gymnasium',use:'gym',x:[-18,-2.75],z:[17,39],h:6.6,view:'p',tone:0xfff1de,lamp:.75,part:'bow'},
  {name:'Lightroom',use:'lightroom',x:[2.75,18],z:[17,39],h:6.6,tone:0xffe9d0,lamp:.3,part:'bow',enter:[4.6,28,-q]},
  {name:'Pool',use:'pool',x:[-14,14],z:[-15,17],h:8.6,view:'psf',tone:0xe0f4ff,lamp:.7,part:'bow',enter:[0,15.2,0]}
 ],doors:[[0,17,0,'POOL'],[-2.75,28,1,'GYMNASIUM'],[2.75,28,1,'LIGHTROOM']],
 fit:[...[20,23,26].flatMap(z=>[['treadmill',-15.4,z,q]]),['weights',-10.4,18,0],['pressbench',-9,20.6,0],['pressbench',-12,20.6,0],['mat',-10.6,33.6,0],['ringframe',-10.6,33.6,0],['lockers',-6,38.4,PI],['bench',-4.4,22,q],['plant',-3.8,37.9,0,{size:1.4}],
  ['lightpost',4.2,30.6,0],['water',0,2,0],['lounger',-10.6,-6,.0],['lounger',-10.6,-2.6,0],['lounger',-10.6,3,0],['lounger',-10.6,6.4,0],['lounger',10.6,-4,0],['lounger',10.6,0,0],['lounger',10.6,5,0],['plant',-12.8,15.8,0,{size:1.7}],['plant',12.8,15.8,0,{size:1.7}],['plant',-12.8,-13.8,0,{size:1.7}],['plant',12.8,-13.8,0,{size:1.7}],['towels',9.4,15.6,PI]],
 points:[['workout',-15.4,1.2,23,'Run a mile',3.4],['scene',4.2,1.4,30.6,'Change the scene',3.4],['sofa',-10.6,.8,3,'Lie back',2.8],['sofa',10.6,.8,0,'Lie back',2.8]]},

 {name:'Cargo hold',tone:'work',rooms:[
  passage('Cargo passage',33,{part:'engineering'}),
  {name:'Main cargo hold',use:'cargo',x:[-20,20],z:[-19,33],h:16,tone:0xdfeaff,lamp:.8,part:'engineering',enter:[0,30.4,0]},
  {name:'Quartermaster',use:'stores',x:[-13,-2.75],z:[33,39],tone:0xffeed8,lamp:.6,part:'engineering'},
  {name:'Machine shop',use:'workshop',x:[2.75,13],z:[33,39],tone:0xfff0dc,lamp:.7,part:'engineering'}
 ],doors:[[0,33,0,'CARGO HOLD'],[-2.75,36,1,'QUARTERMASTER'],[2.75,36,1,'MACHINE SHOP']],
 rises:[{x:[14.6,20],z:[-8,33],y:4.2},{x:[11.8,14.6],z:[29.8,33],y:4.2}],stairs:[{x:[11.8,14.6],z:[22.6,29.8],from:0,to:4.2,along:'z',landing:'s'}],
 fit:[...[-16.4,-11.6].flatMap(x=>[-15,-8.4,-1.8,4.8,11.4,18].map((z,i)=>['stack',x,z,q,{high:2+((i*7+(x>-14?2:0))%4)}])),...[[8.4,-15,3],[8.4,-8.4,2],[8.4,4.8,4],[8.4,11.4,1],[3,-15,1],[-6.8,24.6,2],[16.6,-14.6,3]].map(([x,z,high])=>['stack',x,z,q,{high}]),
  ['loader',2.6,3.6,.5],['loader',-4,-9,2.6],['pallet',2.4,18.6,.2],['pallet',4.8,19.4,1.2],['pallet',-2.6,25.4,.4],['cargodesk',16,11,q],['cargodesk',16,1,q],['tank-large',18,25,0],['lockers',-19.4,28.6,q],
  ['shelves',-8.6,38.4,PI,{n:3,metal:true}],['counter',-6.4,35,0],['crates',-11.8,34.2,0],['workbench',7.8,38.2,PI],['toolchest',4.2,38.1,PI],['press',11.6,34.6,-q],['crates',5.2,33.9,0]],
 points:[['hold',16,1.6,11,'Cargo doors',3.4,4.2],['crane',16,1.6,1,'Move the crane',3.4,4.2],['restock',-6.4,1.2,35,'Check the stores',3],['craft',7.8,1.4,37.8,'Make a spare part',3.6]]},

 {name:'Reactor',tone:'work',rooms:[
  passage('Reactor passage',29,{part:'engineering'}),
  {name:'Reactor hall',eye:[0,3.4,17.5],use:'reactor',x:[-16,16],z:[-5,29],h:20,tone:0xd4e8ff,lamp:.8,part:'engineering',enter:[0,26.4,0]},
  {name:'Reactor control',use:'control',x:[2.75,14],z:[29,39],tone:0xcfe4ff,lamp:.55,part:'engineering'},
  {name:'Coolant plant',use:'coolant',x:[-14,-2.75],z:[29,39],tone:0xc9f0ff,lamp:.55,part:'engineering'}
 ],doors:[[0,29,0,'REACTOR HALL'],[2.75,34,1,'REACTOR CONTROL'],[-2.75,34,1,'COOLANT PLANT']],
 rises:[{x:[-16,16],z:[-5,-.6],y:2.7},{x:[-16,-12.2],z:[-.6,20],y:2.7},{x:[12.2,16],z:[-.6,20],y:2.7}],
 stairs:[{x:[-16,-12.2],z:[20,24.8],from:2.7,to:0,along:'z'},{x:[12.2,16],z:[20,24.8],from:2.7,to:0,along:'z'}],
 fit:[['core',0,11,0],['desk',-5.6,20.4,-.5],['desk',5.6,20.4,.5],['desk',0,21.6,0],['desk',-7.4,-2.4,PI],['desk',7.4,-2.4,PI],['tower',-9.4,4,0],['tower',9.4,4,0],['tower',-9.4,15,0],['tower',9.4,15,0],['lockers',-6,28.4,PI],['toolchest',6.4,28.2,PI],
  ['desk',10.6,31.4,0],['desk',10.6,36.6,PI],['rack',13.1,34,-q],['rack',4.6,30.15,0],['rack',4.6,37.85,PI],['seat',10.6,32.9,0],['seat',10.6,35.1,PI],
  ['tower-small',-6.4,31.4,0],['tower-small',-6.4,36.6,PI],['tower-small',-10.8,31.4,0],['tower-small',-10.8,36.6,PI]],
 points:[['corestate',0,1.7,21.6,'Reactor status',3.6],['reactor',-5.6,1.6,20.4,'Service engines',3],['core',5.6,1.6,20.4,'Eject reactor',3.2],['cool',-8.6,1.7,34,'Boost coolant',4],['flush',10.6,1.6,31.4,'Purge heat',3.2],['systems',10.6,1.6,36.6,'Ship systems',3.2]]}
]
// The ship's own larger decks first, then the districts of Concord, which work the same way.
export const plan=[...ship,...districts]
export const ASHORE=FIRST+ship.length      // the first level that is not on the ship
export const ashore=deck=>deck>=ASHORE

// Footprint of everything that stands on a deck: width and depth in metres before it is turned.
const foot={desk:[2.4,1.2],seat:null,chair:null,plant:([,,,,o])=>[.75*o.size,.75*o.size],tree:([,,,,o])=>o.ground?[.9,.9]:[2.6,2.6],holotable:[5.6,5.6],corecolumn:[2.8,2.8],rack:[1.6,.9],boardtable:[2.2,7],
 fountain:[6.4,6.4],bench:[2.2,.6],kiosk:[2.6,1.7],pillarsign:[.8,.8],cafe:[1.9,1.9],bar:([,,,,o])=>[o.long,1.1],stalls:[6.6,1],stage:[15,3.8],shelves:([,,,,o])=>[o.n*1.25,.7],armchair:[1,1],lowtable:[1.2,.8],rail:[2,.7],counter:[2.6,.9],mirror:[1,.5],mannequin:[.6,.6],
 pond:[8.6,8],pavilion:null,teatable:[1.5,1.5],growrack:[2.4,.9],'bench-lab':[3.4,1.3],bed:[1.5,2.6],nightstand:[.6,.6],wardrobe:[1.9,.8],side:[.6,.6],workdesk:[1.9,.8],couch:[1.9,1],
 biobed:[1.3,2.7],island:[3.6,1.6],cabinetry:[3.2,.8],optable:[1.3,2.7],column:[1.4,1.4],containment:[3,3],tank:[2.8,1.7],treadmill:[1.1,2.2],
 // What stands in a home.
 washroom:[2.9,2.84],closet:([,,,,o])=>[o.long,.66],hooks:[.95,.4],galley:([,,,,o])=>[o.long,.68],dining:([,,,,o])=>o.seats>2?[1.9,1.9]:[2,1],screen:([,,,,o])=>[o.long,o.as==='shelf'?.38:.16],berth:([,,,,o])=>[o.w+.34,2.5],settee:([,,,,o])=>[o.long,.95],solid:([,,,,o])=>o.size,
 floorlamp:[.34,.34],arclamp:[.34,.34],bureau:([,,,,o])=>[o.long,.72],greenery:([,,,,o])=>[o.long,.5],cello:[.7,.7],spyglass:[.9,.9],chess:[.8,.8],easel:[.8,.8],paints:[.7,.5],canvases:[1.3,.4],craftbench:([,,,,o])=>[o.long,.75],training:null,
 weights:[3,.8],pressbench:[1.4,1.7],mat:null,ringframe:null,lockers:[3,.7],lightpost:[.6,.6],
 water:[11.4,22.4],lounger:[.9,2.1],towels:[2.2,.7],stack:[6.2,2.6],loader:[2.2,3.6],pallet:[1.4,1.4],cargodesk:[2.4,1.2],'tank-large':[3,3],crates:[1.8,1.2],workbench:[4,1],toolchest:[1.6,.8],press:[1.7,1.5],core:[7,7],tower:[3,3],'tower-small':[2.4,2.4],...feet}
export function footprint(item){
 const f=foot[item[0]],[w,d]=(typeof f==='function'?f([...item.slice(0,4),item[4]||{}]):f)||[0,0];if(!w)return null
 if(w===d)return [w,d]
 const c=abs(cos(item[3])),s=abs(sin(item[3]));return [w*c+d*s,w*s+d*c]
}

export const names=ship.map(d=>d.name)
// Every room of the new decks in order, numbered from BASE.
export const rooms=plan.flatMap((d,i)=>d.rooms.map(r=>({h:4.44,view:'',tone:0xeef5ff,...r,deck:FIRST+i})))
rooms.forEach((r,i)=>r.id=BASE+i)
export const deckOf=deck=>plan[deck-FIRST]
// Half the clear width of a door: a home has a narrow one.
export const clear=door=>door[4]===undefined?1.31:.6
const inside=(r,x,z)=>x>=r.x[0]&&x<r.x[1]&&z>=r.z[0]&&z<r.z[1]
export const roomAt=(x,z,deck)=>rooms.find(r=>r.deck===deck&&inside(r,x,z))?.id??-1
// Where to stand on arriving: a pace inside the door, facing the room.
export const entry=r=>{
 if(r.enter)return [r.enter[0],r.enter[1],r.enter[2],r.deck]
 if(r.passage)return [0,37,0,r.deck]
 const s=r.x[0]<0?-1:1,door=deckOf(r.deck).doors.find(d=>d[2]&&abs(d[0]-s*2.75)<.01&&d[1]>r.z[0]&&d[1]<r.z[1]);return [s*4.5,door[1],-s*q,r.deck]
}
// Height of the deck underfoot, in metres above the lift.
export function rise(x,z,deck){
 const d=deckOf(deck);if(!d)return 0
 for(const s of d.stairs||[])if(inside(s,x,z)){const [a,b]=s[s.along];return s.from+(s.to-s.from)*((s.along==='x'?x:z)-a)/(b-a)}
 return d.rises?.find(r=>inside(r,x,z))?.y||0
}
export const blockers=plan.flatMap((d,i)=>d.fit.map(item=>{const f=footprint(item);return f&&[FIRST+i,item[1],item[2],f[0]/2+.28,f[1]/2+.28]}).filter(Boolean))
const byDeck=new Map(plan.map((_,i)=>[FIRST+i,blockers.filter(b=>b[0]===FIRST+i)]))
// Whether someone can stand here. A drop or a wall of steps within a stride counts as an edge,
// so terraces need no list of railings: the stairs are simply where the height changes slowly.
export function free(x,z,deck){
 const d=deckOf(deck);if(!d)return false
 const r=rooms.find(r=>r.deck===deck&&inside(r,x,z));if(!r)return false
 const gap=min(x-r.x[0],r.x[1]-x,z-r.z[0],r.z[1]-z)
 if(gap<.46&&!d.doors.some(o=>o[2]?abs(x-o[0])<.6&&abs(z-o[1])<clear(o):abs(z-o[1])<.6&&abs(x-o[0])<clear(o))&&!(r.passage&&39-z<.6&&abs(x)<1.34))return false
 const h=rise(x,z,deck);if(d.rises)for(const [a,b] of [[.28,0],[-.28,0],[0,.28],[0,-.28]])if(abs(rise(x+a,z+b,deck)-h)>.3&&inside(r,x+a,z+b))return false
 return !byDeck.get(deck).some(([,cx,cz,w,k])=>abs(cx-x)<w&&abs(cz-z)<k)
}
// The walls of a deck, each once: every room edge laid on its line, overlaps merged and door
// openings cut out. `tall` is the height it must reach; `glass` whether it looks into space.
export function walls(deck){
 const lines=new Map(),list=rooms.filter(r=>r.deck===deck),out=[]
 const add=(axis,at,a,b,r,side)=>{const k=axis+at.toFixed(2);if(!lines.has(k))lines.set(k,{axis,at,edges:[]});lines.get(k).edges.push({a,b,r,side})}
 for(const r of list){add('x',r.z[0],...r.x,r,'f');add('x',r.z[1],...r.x,r,'a');add('z',r.x[0],...r.z,r,'p');add('z',r.x[1],...r.z,r,'s')}
 for(const {axis,at,edges} of lines.values()){
   const cuts=deckOf(deck).doors.filter(d=>abs((d[2]?d[0]:d[1])-at)<.01&&(axis==='z')===!!d[2]).map(d=>{const m=d[2]?d[1]:d[0],w=clear(d)+.61;return [m-w,m+w]})
   if(axis==='x'&&abs(at-39)<.01)cuts.push([-1.92,1.92])
   const marks=[...new Set([...edges.flatMap(e=>[e.a,e.b]),...cuts.flat()])].sort((a,b)=>a-b);let last=null
   for(let i=0;i<marks.length-1;i++){
     const a=marks[i],b=marks[i+1],m=(a+b)/2,on=edges.filter(e=>m>e.a&&m<e.b);if(b-a<.02||!on.length||cuts.some(([c,d])=>m>c&&m<d)){last=null;continue}
     const w={axis,at,a,b,tall:max(...on.map(e=>e.r.h)),glass:on.length===1&&on[0].r.view.includes(on[0].side),rooms:on.map(e=>e.r.id),side:on.length===1?on[0].side:''}
     if(last&&last.tall===w.tall&&last.glass===w.glass&&last.rooms.join()===w.rooms.join())last.b=b;else out.push(last=w)
   }
 }
 return out
}
// Open edges of the terraces and stairs: where a railing goes, with the height at each end. Where
// the next room begins there is a wall, and no need of one.
export function rails(deck){
 const d=deckOf(deck),out=[],edges=[]
 for(const r of d.rises||[]){edges.push(['x',r.z[0],...r.x,-1,r.y],['x',r.z[1],...r.x,1,r.y],['z',r.x[0],...r.z,-1,r.y],['z',r.x[1],...r.z,1,r.y])}
 for(const [axis,at,a,b,dir,y] of edges){
   const n=max(1,Math.ceil((b-a)/.1)),step=(b-a)/n;let from=null
   for(let i=0;i<=n;i++){
     const m=a+step*(i+.5),x=axis==='x'?m:at+dir*.05,z=axis==='x'?at+dir*.05:m,open=i<n&&roomAt(x,z,deck)>=0&&roomAt(x,z,deck)===roomAt(axis==='x'?m:at-dir*.05,axis==='x'?at-dir*.05:m,deck)&&rise(x,z,deck)<y-.35
     if(open&&from===null)from=a+step*i
     if(!open&&from!==null){if(a+step*i-from>.3)out.push({axis,at,a:from,b:a+step*i,y,dir});from=null}
   }
 }
 return out
}
// Whether a point on a terrace can be reached from the lift is checked by walking there.
export const points=plan.flatMap((d,i)=>d.points.map(([action,x,y,z,name,radius,up])=>({deck:FIRST+i,id:roomAt(x,z,FIRST+i),action,x,y:y+(up??rise(x,z,FIRST+i)),z,name,radius})))
