// Who lives where. Eight homes in four floor plans, each with colours of its own and something its
// owner cares about. Plain data: floors.js turns it into things that stand on the deck, quarters.js
// builds the walls, ceilings and cloth round them.
//
// A plan is drawn for a cabin 9.75 m deep and 10 m wide: `a` runs from the door to the window, `b`
// along the corridor, with the door in the middle. Yaw 0 looks toward +b, a quarter turn toward the window.
const {PI,cos,sign,atan2}=Math,q=PI/2
export const DEPTH=9.75,WIDTH=10

// `fit` is [kind, a, b, yaw, more]. Things that belong to the owner are filled in where it says 'craft'.
// `lids` are the lowered ceilings, `coves` the edges light comes from, `line` the light that leads in from
// the door, `eye` a spot with room around it, from where reflections are taken.
const plans=[
 // The bed in an alcove behind a screen, the sofa across the room from it.
 {fit:[['washroom',1.56,1.53,0],['closet',.44,8.45,q,{long:2.84}],['hooks',.27,6.5,q],['galley',3.2,9.57,PI,{long:3}],['dining',3.25,7.3,.3,{seats:2,lid:2.78}],
   ['screen',4.95,1.75,q,{long:3.2,as:'slats'}],['berth',7.15,1.33,PI,{w:1.8}],['nightstand',5.74,.4,0],['nightstand',8.56,.4,0],
   ['settee',7.3,9.3,0,{long:2.5}],['lowtable',7.3,7.95,0],['armchair',5.45,7.8,-q],['floorlamp',8.85,9.45,0],'craft'],
  lids:[[0,4.95,0,10,2.8],[4.95,9.1,0,3.35,2.62,'wood'],[4.95,9.1,8.5,10,2.95]],coves:[[4.95,3.35,4.95,8.5],[4.95,3.35,9.1,3.35],[4.95,8.5,9.1,8.5]],line:[.45,4.6],
  slots:[[3.2,9.2,2.8],[6.1,.9,2.62],[8.2,.9,2.62],[7.3,9.2,2.95]],
  rugs:[[7.3,7.75,3.3,2.3],[7.15,2.5,2.9,1.5,'plain']],art:[[7.3,10,PI,0,1.5],[4.4,10,PI,2,.7]],craft:[8.5,5.5],eye:[6.6,5.2]},
 // One large room for something that needs it: the bed behind the books, the window left free.
 {fit:[['washroom',1.56,8.47,PI],['hooks',.27,3.45,q],['galley',2,.43,0,{long:3.2}],['dining',2.55,2.35,1.2,{seats:2,lid:2.78}],
   ['screen',3.95,8.3,q,{long:3,as:'shelf'}],['berth',5.7,8.62,0,{w:1.6}],['nightstand',4.5,9.58,PI],['nightstand',6.9,9.58,PI],['closet',8.14,9.55,PI,{long:1.9}],
   ['settee',5.7,.68,PI,{long:2.2}],['lowtable',5.7,2.05,0],['floorlamp',7.15,.5,0],'craft'],
  lids:[[0,3.95,0,10,2.8],[3.95,9.1,7.15,10,2.62,'wood'],[3.95,9.1,0,1.35,2.95]],coves:[[3.95,1.35,3.95,7.15],[3.95,1.35,9.1,1.35],[3.95,7.15,9.1,7.15]],line:[.45,3.6],
  slots:[[2,.8,2.8],[4.9,9,2.62],[6.5,9,2.62],[8.4,8.7,2.62],[5.7,.8,2.95]],
  rugs:[[5.7,2.1,2.9,2.1],[5.7,7.5,2.5,1.3,'plain']],art:[[5.7,0,0,1,1.4],[3.4,0,0,3,.6]],craft:[7.75,4.5],eye:[5.6,4.9]},
 // A study: books along one wall and a desk that looks out at the stars.
 {fit:[['washroom',1.56,1.53,0],['closet',.44,8.2,q,{long:3.3}],['galley',3.05,9.57,PI,{long:2.6}],
   ['screen',4.75,8.1,q,{long:3.4,as:'glass'}],['berth',7,8.62,0,{w:1.7}],['nightstand',5.55,9.58,PI],['nightstand',8.42,9.58,PI],
   ['armchair',4.9,3.2,-.75*q],['armchair',6.6,3.35,.6*q],['side',5.78,3.75,0],['arclamp',4.2,3.75,-.3],'craft'],
  lids:[[0,4.75,0,10,2.8],[4.75,9.1,6.7,10,2.62,'wood'],[4.75,9.1,0,1.2,2.95]],coves:[[4.75,1.2,4.75,6.7],[4.75,1.2,9.1,1.2],[4.75,6.7,9.1,6.7]],line:[.45,4.4],
  slots:[[3.05,9.2,2.8],[6.1,9,2.62],[7.9,9,2.62],[5.2,.8,2.95],[7,.8,2.95]],
  rugs:[[5.75,2.9,2.9,2.1],[7,7.5,2.8,1.3,'plain']],art:[[3.6,0,0,3,.8]],craft:[8.9,4.6],eye:[6.4,5.2]},
 // Made for two, with a table for their friends.
 {fit:[['washroom',1.56,8.47,PI],['closet',.44,1.62,q,{long:2.9}],['hooks',.27,3.52,q],['galley',3.3,.43,0,{long:3.1}],['dining',3.6,2.6,.78,{seats:4,lid:2.78}],
   ['screen',4.95,8.3,q,{long:3.1,as:'slats'}],['berth',7.2,8.62,0,{w:2}],['nightstand',5.8,9.58,PI],['nightstand',8.62,9.58,PI],
   ['settee',7.7,.68,PI,{long:2.5,chaise:1}],['solid',8.32,1.5,0,{size:[.86,.9]}],['lowtable',7.35,2.3,0],['floorlamp',6.15,.5,0],'craft'],
  lids:[[0,4.95,0,10,2.8,'wood'],[4.95,9.1,6.85,10,2.62],[4.95,9.1,0,1.4,2.95]],coves:[[4.95,1.4,4.95,6.85],[4.95,1.4,9.1,1.4],[4.95,6.85,9.1,6.85]],line:[.45,4.6],
  slots:[[3.3,.8,2.8],[6.2,9,2.62],[8.2,9,2.62],[7.7,.9,2.95]],
  rugs:[[7.4,2.2,3.1,2.3],[7.2,7.4,3.2,1.4,'plain']],art:[[7.7,0,0,2,1.6]],craft:[8.4,5],eye:[6.4,4.8]}
]
// What stands at the owner's own spot, seen from that spot.
const crafts={
 plants:[['greenery',.4,-.35,-q,{long:2.7}],['plant',.2,-2.1,0,{size:1.4}]],
 cello:[['cello',-.33,.03,1.1*q,{played:1}],['chair',-.75,.1,-.9*q],['plant',.95,-3.4,0,{size:1.5}]],
 stars:[['spyglass',-.32,1.0,.8*q],['bureau',-.12,-1.65,-q,{long:2.1}],['chair',-.95,-1.65,-q,{star:1}],['shelves',-3.5,-4.15,0,{n:3}],['plant',-.2,1.9,0,{size:1.3}]],
 table:[['chess',.1,.3,0],['chair',.1,-.55,PI],['chair',.1,1.15,0],['plant',.3,-2.5,0,{size:1.5}]],
 paint:[['easel',.25,-.35,-.75*q],['paints',-.95,.75,.3],['canvases',1.2,-2.7,-q],['side',1.2,1.35,0]],
 drones:[['craftbench',-3.3,-4.12,0,{long:3.4}],['bureau',-.12,-1.65,-q,{long:2.1}],['chair',-.95,-1.65,-q,{star:1}],['plant',-.2,1.6,0,{size:1.3}]],
 body:[['training',.0,.1,q],['plant',.25,-2.15,0,{size:1.4}]],
 tea:[['teatable',.0,.1,0],['plant',.3,-2.4,0,{size:1.5}]]
}
// wall, fabric, accent, cover, headboard, curtain: the dyes of a home. `rug` is a pattern and its colours.
export const homes=[
 {who:'Ilse Ward',folk:[['Ilse Ward',1,'work',8.02,5.15,1,0]],says:['The basil is doing better than I am this week.','All of these came up from one tray of seeds.','They lean toward whatever star we pass. I turn the pots back.'],work:'Botanist',plan:0,craft:'plants',floor:'oak',wall:0xa3ab98,fabric:0xc2baa8,accent:0x5f7752,cover:0xd9d5c8,head:0x7f8c74,curtain:0xcfcab9,rug:['lattice',[0xdcd6c8,0x555b50]]},
 {who:'Tomas Novak',folk:[['Tomas Novak',3,'work',7,4.6,.98,-.16,1]],says:['Third suite. The slow part is harder than the fast part.','Sound carries on this deck. Nobody has complained. Yet.','She was built the year the ship was. We are both still in tune.'],work:'Cellist',plan:1,craft:'cello',floor:'smoked',wall:0x5a6d84,fabric:0x3d5269,accent:0xc0914c,cover:0x46586d,head:0x2d3f54,curtain:0x8795a3,rug:['kilim',[0x553632,0xb7a98f,0x9c7a48,0x2b3746]]},
 {who:'Priya Rao',folk:[['Priya Rao',2,'look',7.78,5.42,.96,.2],['Pavel Lund',7,'read',4.9,3.2,.92,.38,1]],says:['Look while we are holding still. Once we move, everything smears.','That faint one is where I was born. The light left before I did.','The science deck has better glass. This one is mine.'],work:'Astronomer',plan:2,craft:'stars',floor:'smoked',wall:0x46566e,fabric:0x54657c,accent:0xb99a5e,cover:0x33435a,head:0x2a384c,curtain:0x64748a,rug:['orbits',[0x2a3a53,0xb39a68,0xe8d7aa]]},
 {who:'Kofi and Lena Mensah',folk:[['Kofi Mensah',5,'desk',8.5,4.45,0,1,1],['Lena Mensah',4,'idle',8.5,6.15,0,-1,1]],says:['Stew tonight. Come before nineteen hundred.','One of us always wins on Thursdays. We do not say who.','Everyone tells the cook everything. Go on.'],work:'Galley crew',plan:3,craft:'table',floor:'oak',wall:0xcdbca6,fabric:0x93604d,accent:0xd2bb90,cover:0xe4d9c6,head:0x85594a,curtain:0xd9ccb6,rug:['kilim',[0xc4b69b,0x7b4a3b,0x3d535e,0x9a7447]]},
 {who:'Rafael Silva',folk:[['Rafael Silva',7,'work',7.22,4.5,.92,-.38]],says:['It is the coast at Halcyon. From memory, so it is mostly wrong.','Mind the floor. Some of it is still wet.','I paint what the window shows me. Lately that is mostly black.'],work:'Painter',plan:1,flip:true,craft:'paint',floor:'limed',wall:0xe4e1da,fabric:0x98a2aa,accent:0xbd8648,cover:0xe6e3dc,head:0x7c868e,curtain:0xe9e6de,rug:['strata',[0xd8d3c7,0x5b6f7e,0xa58a60,0x363e49,0x7a5449]]},
 {who:'Yuna Seo',folk:[['Yuna Seo',6,'desk',5.75,1.42,0,-1]],says:['She flies. Landing is next week.','I fix a large ship all day. Then I come home and fix small ones.','If it hums, it is happy. That goes for the drive too.'],work:'Flight engineer',plan:2,flip:true,craft:'drones',floor:'felt',wall:0x98a1a8,fabric:0x59636c,accent:0xd4692f,cover:0x6a757e,head:0x434c54,curtain:0xa7afb5,rug:['dunes',[0x4b545c,0x7f8a93,0xd4692f]]},
 {who:'Marcus Reid',folk:[['Marcus Reid',0,'work',3,8.72,0,1]],says:['Forty push-ups, then coffee. In that order.','I have dived under the ice at Lyra. Ask me about the light down there.','Water or vacuum, the rule is the same. Check your seals twice.'],work:'Dive master',plan:0,flip:true,craft:'body',floor:'limed',wall:0xa9bdc7,fabric:0xd6d9da,accent:0x2f7288,cover:0xdfe6e8,head:0x7e9aa6,curtain:0xdbe3e6,rug:['dunes',[0xd3dcde,0x86a9b5,0x2f7288]]},
 {who:'Guest suite',work:'For visitors',plan:3,flip:true,craft:'tea',floor:'oak',wall:0xd3cbbd,fabric:0x77847a,accent:0xc49a5a,cover:0xece7db,head:0x8a7a62,curtain:0xe0d8c8,rug:['field',[0x553c39,0xc2ad86,0xd8cdb4]]}
]
export const planOf=h=>plans[h.plan]
// From a plan onto the deck: `side` is 1 to starboard and -1 to port, z0 where the cabin begins.
export function onto(h,side,z0){
 const at=(a,b)=>[side*(2.75+a),z0+(h.flip?WIDTH-b:b)],turn=yaw=>side*(h.flip?PI-yaw:yaw)
 // Which of its own sides a thing turns toward the window: for what is not the same left and right.
 return {at,turn,toward:yaw=>side*sign(cos(h.flip?PI-yaw:yaw)||1)}
}
// The people of a home: where each of them is, turned the way the plan says.
export function residents(k,side,z0){
 const h=homes[k],{at}=onto(h,side,z0);return (h.folk||[]).map(([name,body,clip,a,b,da,db,sit])=>{const [x,z]=at(a,b);return {name,body,x,z,clip,sit:!!sit,yaw:atan2(side*da,h.flip?-db:db),says:name.includes(h.who.split(' ').pop())?h.says:null}})
}
export function furnishing(k,side,z0){
 const h=homes[k],{fit,craft}=planOf(h),{at,turn,toward}=onto(h,side,z0)
 return fit.flatMap(item=>item==='craft'?crafts[h.craft].map(([kind,a,b,yaw,o])=>[kind,craft[0]+a,craft[1]+b,yaw,o]):[item]).map(([kind,a,b,yaw,o])=>[kind,...at(a,b),turn(yaw),{...o,home:k,out:toward(yaw)}])
}
