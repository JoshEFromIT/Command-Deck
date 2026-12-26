// The parts of Concord you can walk through, in the same plain form as the ship's own decks (see
// floors.js), so collision, walls, lighting, people and the map need nothing new. `site` says
// where a district stands in the city, which decides what its windows look out on.
import {discs,berth,add,dot,unit,cross} from './concord.js'
const {PI}=Math,q=PI/2
const platform=(fore,more)=>({name:'Transit platform',x:[-2.75,2.75],z:[fore,39],lamp:.5,passage:true,...more})
const sit=(x,z,name='Sit down')=>['sofa',x,.9,z,name,2.4]
const alongside=(x,z,yaw)=>[['desk',x,z,yaw],['seat',x+(yaw>0?1.5:-1.5),z,yaw]]

// A place on the edge of one of the suspended towns, `out` past the rim, looking toward a point.
const rim=(i,toward,out=9,rise=7)=>{
 const d=discs[i],way=add(toward,d.at,-1),look=unit(add(way,d.up,-dot(way,d.up)))
 return {at:add(add(d.at,look,d.r+out),d.up,rise),up:d.up,look}
}
// The concourse stands on the pier, level with the top of the ship's saucer and abeam of it.
export const hall={at:[0,-9.7,berth[2]-5],up:[0,1,0],look:[0,0,-1]}
export const districts=[
 {name:'Harbour Concourse',note:'Arrivals, shops and the way to everywhere',tone:'cool',civil:true,arcade:true,crowd:18,
  site:hall,rooms:[
  platform(33),
  {name:'Harbour Concourse',use:'concourse',x:[-22,22],z:[-13,33],h:17,view:'rpsf',tone:0xeaf3ff,lamp:.7,enter:[0,30.4,0]},
  {name:'Travellers’ lounge',use:'lounge',x:[-15,-2.75],z:[33,39],view:'p',tone:0xffe6c8,lamp:.6},
  {name:'Harbour office',use:'registry',x:[2.75,15],z:[33,39],view:'s',tone:0xdceaff,lamp:.65}
 ],doors:[[0,33,0,'CONCOURSE'],[-2.75,36,1,'LOUNGE'],[2.75,36,1,'HARBOUR OFFICE']],
 rises:[{x:[13,22],z:[-13,33],y:4.2},{x:[10.2,13],z:[29.8,33],y:4.2}],stairs:[{x:[10.2,13],z:[22.6,29.8],from:0,to:4.2,along:'z',landing:'s'}],
 fit:[['citymodel',0,14,0],['tree',-8.6,24,0,{size:7.6,kind:1}],['tree',7,24.6,1,{size:7,kind:0}],['tree',-8.6,3.6,2,{size:8,kind:0}],['tree',7.4,3.2,3,{size:7.4,kind:1}],['tree',0,-7.4,4,{size:8.4,kind:2}],
  ['bench',-6.4,24,q],['bench',4.8,24.6,-q],['bench',-6.4,3.6,q],['bench',5.2,3.2,-q],['bench',-2.6,-7.4,-q],['bench',2.6,-7.4,q],
  ['helpdesk',-14.4,14,q],['pillarsign',-4.4,29.4,0],['pillarsign',4.4,29.4,0],['luggage',-12,28.8,.5],['luggage',-14.6,29.6,-.3],['luggage',7.6,17.4,1.2],['kiosk',-14.4,6,q],
  ...[-9.6,-6.2,-1.2,2.2,20,23.4].map(z=>['armchair',-20,z,q]),['lowtable',-20.2,-7.9,q],['lowtable',-20.2,.5,q],['lowtable',-20.2,21.7,q],['plant',-20.6,-11.6,0,{size:1.8}],['plant',-20.6,31.6,0,{size:1.8}],['plant',9,-11.4,0,{size:1.7}],
  ...[-8.6,-2,9.4,16,28].map((z,i)=>['cafe',15.6,z,i]),['bar',20.8,3.6,-q,{long:5}],['plant',20.8,-11.6,0,{size:1.5}],['plant',20.8,31.6,0,{size:1.5}],
  ['armchair',-12.4,35.4,.5],['armchair',-10,35.1,-.5],['lowtable',-11.2,36.8,0],['armchair',-6.4,34.8,.2],['shelves',-8.2,38.5,PI,{n:3}],['plant',-14.1,38,0,{size:1.5}],
  ['counter',8.6,36.2,-q],['desk',12,34.5,0],['desk',12,37.5,PI],['seat',12,35.9,0],['rack',5,38.4,PI],['plant',14.1,36,0,{size:1.4}]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['citymap',0,1.6,14,'City map',5.6],['berths',-14.4,1.5,14,'Ask the harbour guide',4],['drink',-14.4,1.3,6,'Order a coffee',3.2],['drink',20.8,1.2,3.6,'Order a coffee',3.6,4.2],
  ['trade',11.4,1.6,5.5,'Trade at the chandler',3.6],sit(-6.4,24),sit(5.2,3.2),sit(-20,-9.6),sit(-20,2.2),sit(-20,20),['service',8.6,1.3,36.2,'Order ship stores',3.4]],
 rounds:[[[0,29],[-3.6,21],[-5.2,8],[-3.4,-4],[3.6,-4],[4.6,10],[2,24]],[[2,28],[8.6,19],[10,9],[8.8,-3],[4,-10.6],[-6,-9],[-10.8,2],[-11,20]],[[-17,27],[-17.4,12],[-17,-4],[-11.4,-10],[-11,9]],[[14.2,31],[14,20],[17.8,12.6],[18,-6],[14,5.8],[18.4,20]],[[-1.4,31],[-10,18.6],[-17.6,18],[-11.6,25.6]],[[1,35],[1,23],[9.4,21],[9.4,12],[4.6,18]]]},

 {name:'Fleet Command',note:'Missions, crew and the seven systems',tone:'cool',crowd:15,
  site:rim(0,[0,0,0]),rooms:[
  platform(31),
  {name:'Fleet operations',use:'fleet',x:[-20,20],z:[-9,31],h:12.4,view:'fps',tone:0xd6e6ff,lamp:.6,enter:[0,28.4,0]},
  {name:'Council chamber',use:'council',x:[-15,-2.75],z:[31,39],view:'p',tone:0xffecd4,lamp:.6},
  {name:'Personnel office',use:'personnel',x:[2.75,15],z:[31,39],view:'s',tone:0xe0ecff,lamp:.65}
 ],doors:[[0,31,0,'FLEET OPERATIONS'],[-2.75,35,1,'COUNCIL'],[2.75,35,1,'PERSONNEL']],
 rises:[{x:[-20,-13.4],z:[-9,31],y:.96},{x:[13.4,20],z:[-9,31],y:.96}],
 stairs:[{x:[-13.4,-11.6],z:[12.4,15.6],from:.96,to:0,along:'x'},{x:[11.6,13.4],z:[12.4,15.6],from:0,to:.96,along:'x'}],
 fit:[['starmap',0,10,0],...[-5,0,5,20.4,25.4].flatMap(z=>[...alongside(-18,z,q),...alongside(18,z,-q)]),
  ['desk',-4.4,-3.2,-.42],['desk',0,-3.9,0],['desk',4.4,-3.2,.42],['seat',-5,-1.8,-.42],['seat',0,-2.4,0],['seat',5,-1.8,.42],['desk',-7.6,21,.5],['desk',7.6,21,-.5],
  ['plant',-9.4,29.4,0,{size:1.7}],['plant',9.4,29.4,0,{size:1.7}],['plant',-11,-7.4,0,{size:1.6}],['plant',11,-7.4,0,{size:1.6}],
  ['boardtable',-8.8,35,q],...[-11.6,-9.7,-7.8,-5.9].flatMap(x=>[['chair',x,33.35,PI],['chair',x,36.65,0]]),['plant',-14,38,0,{size:1.5}],['plant',-14,32,0,{size:1.5}],
  ['desk',8,33.4,0],['seat',8,34.9,0],['desk',12,33.4,0],['seat',12,34.9,0],['counter',8.8,37.4,0],['lockers',12.6,38.5,PI],['plant',4,38,0,{size:1.4}]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['starchart',0,1.6,10,'Star chart',6.4],['brief',0,1.6,-3.9,'Mission board',3.6],['log',-18,1.8,5,'Ship’s log',3.4],['status',18,1.8,5,'Meridian · Ship status',3.4],['recruit',8.8,1.3,37.4,'Take on crew',3.6],['review',-8.8,1.2,35,'Meet the council',4.2]],
 rounds:[[[0,27],[-7.4,14.4],[-9,2],[0,.6],[9,2],[7.4,14.4]],[[-10,26],[-10,14],[-15.4,14],[-15.4,22.8],[-15.4,2.4],[-10.6,14]],[[10,26],[10,14],[15.4,14],[15.4,2.4],[15.4,22.8],[10.6,14]],[[.8,37],[.8,28],[5,26],[4.4,36],[-.6,35]]]},

 {name:'Foundry Yard',note:'Refits, spares and new ships',tone:'work',crowd:13,
  site:rim(5,[berth[0],berth[1],berth[2]-60]),rooms:[
  platform(33),
  {name:'Assembly hall',use:'yard',x:[-22,22],z:[-19,33],h:18,view:'rf',tone:0xe6eefb,lamp:.8,enter:[0,30.4,0]},
  {name:'Parts store',use:'stores',x:[-14,-2.75],z:[33,39],tone:0xffeed8,lamp:.6},
  {name:'Drydock control',use:'drydock',x:[2.75,14],z:[33,39],tone:0xcfe4ff,lamp:.55}
 ],doors:[[0,33,0,'ASSEMBLY HALL'],[-2.75,36,1,'PARTS STORE'],[2.75,36,1,'DRYDOCK CONTROL']],
 rises:[{x:[16.6,22],z:[-8,33],y:4.2},{x:[13.8,16.6],z:[29.8,33],y:4.2}],stairs:[{x:[13.8,16.6],z:[22.6,29.8],from:0,to:4.2,along:'z',landing:'s'}],
 fit:[['hullframe',0,4,0],['robotarm',-6.8,-1.4,q,{i:0}],['robotarm',6.8,-1.4,-q,{i:1}],['robotarm',-6.8,9.4,q,{i:2}],['robotarm',6.8,9.4,-q,{i:3}],
  ...[[-18.4,-15,3],[-18.4,-8.4,2],[-13.6,-15,1],[17.8,-15,3],[13,-15,2]].map(([x,z,high])=>['stack',x,z,q,{high}]),['loader',-13,2,1.4],['loader',10.4,20,2.6],['pallet',-11,18.4,.3],['pallet',-13,19.6,1.1],['pallet',4.4,20,.4],['crates',-20.6,4,q],['crates',-20.6,7.6,q],
  ['workbench',-20.6,14,q],['toolchest',-20.8,18.4,q],['workbench',-20.6,24,q],['press',-20,29,q],['cargodesk',17.8,14,q],['cargodesk',17.8,2,q],['lockers',-9.6,32.3,PI],['toolchest',9.4,32,PI],
  ['shelves',-8.6,38.4,PI,{n:3,metal:true}],['counter',-6.4,35,0],['crates',-12.6,34.2,0],['desk',8,34.4,0],['desk',11,34.4,0],['seat',8,35.9,0],['seat',11,35.9,0],['rack',4.4,38.4,PI],['rack',13.1,37.4,-q]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['refit',17.8,1.6,14,'Order a full refit',3.4,4.2],['refit',8,1.7,34.4,'Order a full refit',3.4],['hullview',11,1.7,34.4,'Meridian · Hull survey',2.8],['craft',-20.6,1.4,14,'Make a spare part',3.4],['spares',-6.4,1.2,35,'Draw spares',3.2],['inspect',0,1.6,14.2,'Look over the new hull',4]],
 rounds:[[[0,29],[-9.6,16],[-9.8,-6],[0,-9.4],[9.8,-6],[9.4,16]],[[-17,27],[-17,9],[-16,-2],[-17.4,18]],[[15.4,31],[18.6,20],[18.8,-4],[18.6,8]],[[5,30],[11.4,14],[11.6,2],[5,17.4]],[[-5,36.6],[-9.6,36]]]},

 {name:'Asclepia Medical',note:'Wards, surgery and a garden to heal in',tone:'cool',civil:true,crowd:15,
  site:rim(2,[0,0,20]),rooms:[
  platform(33),
  {name:'Healing garden',use:'atrium',x:[-18,18],z:[5,33],h:13,view:'rps',tone:0xf4faff,lamp:.8,enter:[0,30.4,0]},
  {name:'Recovery ward',use:'ward',x:[-18,0],z:[-9,5],view:'pf',tone:0xeaf6ff,lamp:.58,enter:[-9,2.6,0]},
  {name:'Surgical suite',use:'theatres',x:[0,18],z:[-9,5],view:'sf',tone:0xf0fbff,lamp:.58,enter:[9,2.6,0]},
  {name:'Family rooms',use:'family',x:[-14,-2.75],z:[33,39],view:'p',tone:0xffe6c8,lamp:.6},
  {name:'Pharmacy',use:'pharmacy',x:[2.75,14],z:[33,39],view:'s',tone:0xecf8ff,lamp:.46}
 ],doors:[[0,33,0,'ASCLEPIA'],[-9,5,0,'RECOVERY'],[9,5,0,'SURGERY'],[-2.75,36,1,'FAMILY ROOMS'],[2.75,36,1,'PHARMACY']],
 fit:[['fountain',0,18,0],['tree',-6.6,26,0,{size:7,kind:1}],['tree',6.6,26,1,{size:7.4,kind:2}],['tree',-6.6,10.2,2,{size:7.6,kind:2}],['tree',6.6,10.2,3,{size:7,kind:1}],['tree',-14,19,4,{size:8,kind:0}],['tree',14,19,5,{size:8,kind:0}],
  ['bench',-4.4,26,q],['bench',4.4,26,-q],['bench',-4.4,10.2,q],['bench',4.4,10.2,-q],['bench',-11.6,19,q],['bench',11.6,19,-q],['helpdesk',12.6,28.4,-.6],['pillarsign',-3.6,30.6,0],
  ['armchair',-15.8,27.4,q],['armchair',-15.8,30,q],['lowtable',-15.8,28.7,q],['cafe',-14.6,12,1],['cafe',14.6,12,2],['plant',-16.8,31.8,0,{size:1.6}],['plant',16.8,6.4,0,{size:1.6}],['plant',-16.8,6.4,0,{size:1.6}],
  ...[-15.4,-11.6,-7.8,-4].map(x=>['biobed',x,-7,0]),['biobed',-15.4,3,PI],['biobed',-3,3,PI],['island',-9,-1.8,0],['cabinetry',-17.4,-2,q],['plant',-.9,-8,0,{size:1.3}],
  ['optable',9,-2.6,0],['column',5.6,-6.4,0],['column',12.4,-6.4,0],['cabinetry',16.9,-2,-q],['cabinetry',3,4.2,PI],['rack',1,-3.4,q],['desk',14.4,2.6,PI],
  ['armchair',-11.8,35.2,.4],['armchair',-9.6,35,-.4],['lowtable',-10.7,36.6,0],['armchair',-6,37.4,2.6],['plant',-13.1,38,0,{size:1.5}],['shelves',-6.2,33.6,0,{n:2}],
  ['counter',7,36,-q],['cabinetry',9.4,38.5,PI],['cabinetry',9.4,33.5,0],['rack',13,36,-q]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['admit',-9,1.4,-1.8,'Hand over the wounded',4.2],['treat',9,1.4,-2.6,'Scrub in',4],['medstores',7,1.3,36,'Draw medical stores',3.4],sit(-4.4,26),sit(4.4,10.2),sit(11.6,19),['wellness',0,1.4,18,'Take a quiet minute',4.6]],
 rounds:[[[0,29],[-4.6,20.6],[-4.8,14.4],[4.8,14.4],[4.6,20.6]],[[-9.4,29],[-9.6,14],[-9,7],[-9,2.4],[-12.6,-3.6],[-6,-3.8],[-9,2.4],[-9,7]],[[9.4,28],[9.6,14],[9,7],[9,2.4],[6.4,-1],[9,2.6]],[[.8,37],[.8,31],[-9,30.6],[-.8,31]],[[-5,35],[-8.4,37.6]]]},

 {name:'Observatory Heights',note:'The great telescope and star weather',tone:'cool',crowd:11,
  site:rim(3,[0,0,-420],9,9),rooms:[
  platform(31),
  {name:'Observation hall',use:'dome',x:[-17,17],z:[-9,31],h:16.5,arch:8,view:'rfps',tone:0xbcd4ff,lamp:.34,enter:[0,28.4,0]},
  {name:'Stellar archive',use:'archive',x:[-15,-2.75],z:[31,39],view:'p',tone:0xffe0bd,lamp:.55},
  {name:'Spectroscopy laboratory',use:'lab',x:[2.75,15],z:[31,39],view:'s',tone:0xdcebff,lamp:.65}
 ],doors:[[0,31,0,'OBSERVATORY'],[-2.75,35,1,'ARCHIVE'],[2.75,35,1,'SPECTROSCOPY']],
 rises:[{x:[-7,7],z:[-9,-1.6],y:1.2}],stairs:[{x:[-2.4,2.4],z:[-1.6,1],from:1.2,to:0,along:'z'}],
 fit:[['telescope',0,-5.4,0],['orrery',0,15,0],...alongside(-15.2,4,q),...alongside(-15.2,9,q),...alongside(15.2,4,-q),...alongside(15.2,9,-q),
  ['bench',-6.6,15,q],['bench',6.6,15,-q],['armchair',-13.8,20,q],['armchair',-13.8,22.6,q],['lowtable',-14,21.3,q],['armchair',13.8,20,-q],['armchair',13.8,22.6,-q],['lowtable',14,21.3,q],
  ['plant',-9,29.4,0,{size:1.8}],['plant',9,29.4,0,{size:1.8}],['plant',-12.4,-7.4,0,{size:1.6}],['plant',12.4,-7.4,0,{size:1.6}],
  ['shelves',-9,38.5,PI,{n:4}],['shelves',-10.6,31.6,0,{n:3}],['armchair',-6.2,34.4,.4],['armchair',-12,35,-.6],['lowtable',-7.4,35.7,.3],['plant',-14.1,38,0,{size:1.4}],
  ['bench-lab',7.4,33.4,0],['bench-lab',11.6,33.4,0],['containment',9.6,36.8,0],['rack',14.1,37.2,-q]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['gaze',0,1.7,-5.4,'Look through the telescope',4.4,1.2],['forecast',-15.2,1.7,4,'Star weather',3.4],['starchart',15.2,1.7,4,'Star chart',3.4],['publish',9.6,1.6,36.8,'Hand in survey data',4],sit(-6.6,15),sit(6.6,15),['log',-9,1.6,37.6,'Ship’s log',3.6]],
 rounds:[[[0,27],[-5,21],[-5.2,8],[0,4.4],[5.2,8],[5,21]],[[-10,26],[-10.6,12],[-11,-4],[-10.4,18]],[[10,26],[10.6,12],[11,-4],[10.4,18]],[[-5,36.6],[-9.4,35.6]]]},

 {name:'Lumen Park',note:'Trees, water, a market and a night’s sleep',tone:'warm',civil:true,crowd:18,
  site:rim(1,[berth[0],berth[1],berth[2]]),rooms:[
  platform(33),
  {name:'Lumen Park',use:'park',x:[-26,26],z:[-23,33],h:23,arch:11,view:'rfps',tone:0xfff6de,lamp:.95,enter:[0,30.4,0]},
  {name:'The Lock Keeper',use:'tea',x:[-14,-2.75],z:[33,39],view:'p',tone:0xffd6a4,lamp:.55},
  {name:'Harbour inn',use:'inn',x:[2.75,14],z:[33,39],view:'s',tone:0xffe6cc,lamp:.6}
 ],doors:[[0,33,0,'LUMEN PARK'],[-2.75,36,1,'THE LOCK KEEPER'],[2.75,36,1,'HARBOUR INN']],
 fit:[['pond',12.4,-1.4,0],['pavilion',0,-18.4,0],['bench',0,-19.9,0],
  ...[[-6,27.6,0],[-10,27,1],[-14,26,2],[6,27.6,3],[10,27,4],[14,26,5]].map(([x,z,i])=>['stall',x,z,PI-Math.sign(x)*.12,{i}]),['cafe',-9,22.4,0],['cafe',-13,21.6,1],['cafe',9,22.4,2],
  ...[[-20,28,11,0],[-22.6,20,12.6,1],[-16,13.4,11,0],[-23,8,13,2],[-12.4,3.6,9.6,1],[-20.4,-3,12,0],[-14,-10,11.6,2],[-22.4,-15,12.6,1],[-9,-18.6,9.6,0],[20,29,11,1],[23,19.6,12.4,0],[16,14.4,10.4,2],[23.4,9,12.6,1],[21.6,-9.6,12.4,0],[14.6,-13,10.6,1],[23,-19.4,12,2],[8,-19.4,9.4,1],[-7,13.4,8.4,2],[6.6,10.6,8.6,1],[-6,-8.4,8.8,0]].map(([x,z,size,kind],i)=>['tree',x,z,i,{size,kind,ground:true}]),
  ['bench',-3.4,17,q],['bench',3.4,7.4,-q],['bench',-3.4,-2.6,q],['bench',4,-10.4,-q],
  ['bar',-12.6,36,q,{long:4}],['teatable',-8.4,34.8,0],['teatable',-8.4,37.6,0],['teatable',-5,34.6,0],
  ['bed',12.6,37.2,PI],['nightstand',11.2,38.4,PI],['wardrobe',8.6,38.5,PI],['armchair',12.6,34.4,.7*PI],['side',11.2,33.8,0],['counter',6.4,35,-q],['plant',4,38.2,0,{size:1.4}]],
 points:[['transit',0,1.7,38,'Transit map',2.4],['provisions',-10,1.4,27,'Buy fresh food',3.8],['trade',10,1.4,27,'Trade at the market',3.8],sit(-3.4,17),sit(3.4,7.4),sit(-3.4,-2.6),sit(4,-10.4),sit(0,-19.9),['drink',-12.6,1.2,36,'Order a drink',3.4],['rest',12.6,1,36.6,'Stay the night',3.4],['leave',6.4,1.3,35,'Give the crew shore leave',3.2]],
 rounds:[[[0,29],[1.4,18],[-1,8],[1,-4],[-1,-13],[1,2],[1.6,14]],[[2,24],[9.6,17.6],[16,7.4],[18.6,-1],[15,-8],[5.6,-6],[1.2,1]],[[-1.4,24],[-9.6,17],[-17,8],[-15.4,-3],[-7.4,-4],[-1.4,2]],[[-3,25],[-12,24],[-16.6,24]],[[3,25],[12,24],[16.6,24]],[[.9,37],[.9,26],[-.9,26],[-.9,37]]]}
]
// Footprints of the fittings only the city has.
export const feet={citymodel:[7.4,7.4],helpdesk:[3.6,3.6],luggage:[1.5,1.1],starmap:[8.6,8.6],hullframe:[7.6,17],robotarm:[2.2,2.2],telescope:[4.4,4.4],orrery:[7.4,7.4],stall:[3.2,2]}
// A district's own axes in the city: x to its right, y up, z behind.
export const axes=({up,look})=>({x:unit(cross(look,up)),y:up,z:look.map(v=>-v)})
