// What stands on the larger decks. One builder per kind of thing; the plan says where each goes.
// A builder draws at the origin with its front toward +z, except seats and desks, which face -z.
import {T,V,PI,tau,group,mesh,box,rounded,cyl,ring,pipe,oval,panel,halo,lit,finish,ivory,ink,rim,trim,silver,gold,red,neat,creased,sign,bake,baking,rng,dot} from './art.js'
import {furnish,potted} from './dress.js'
import {serviceDeck,cloth,hide} from './materials.js'
import {tint,seat,desk,bottle,walnut,pearl,ash,gloss,glowLine,lightStrip,lampshade,shadow,shadowMat,blanket,sheet} from './joinery.js'
import {build,glassPane,stone,springing} from './shells.js'
import {tree,meadow,bed,clearance,water,soil,air} from './flora.js'
import {rooms,roomAt,deckOf,footprint,rise,FIRST,ashore} from './floors.js'
import {boards} from './boards.js'
import {lightroom} from './lightroom.js'
import {linen,navy,tan,rubber,brass,paintY,steel,crateM,jade,warm,glass,gravel,lathe,curve,screenOn,planter,paints} from './props.js'
import {civicFit,civicTrims} from './civics.js'
import {whitewash} from './whitewash.js'
import {dress,garment} from './gallery.js'
import {homeFit,cabin} from './quarters.js'
import {chair,dyed} from './soft.js'
import {bookrow,bookpile} from './books.js'
import {homes} from './homes.js'
const {sin,cos,abs,max,min,round}=Math,q=PI/2
// Cargo containers: corrugated sides with corner castings, in four company colours.
function container(p,y,m,turn=0){
 const g=group(p,0,y,0);g.rotation.y=turn;box(g,m,0,1.22,0,5.9,2.3,2.3)
 for(const s of [-1,1]){for(let i=0;i<19;i++)box(g,m,-2.7+i*.3,1.22,1.17*s,.15,2.1,.06);for(let i=0;i<7;i++)box(g,m,2.97*s,1.22,-.9+i*.3,.06,2.1,.15);for(const t of [-1,1]){box(g,rim,2.93*s,1.22,1.13*t,.16,2.44,.16);for(const y of [.06,2.38])box(g,steel,2.94*s,y,1.14*t,.2,.14,.2)}for(const y of [.06,2.38]){box(g,rim,0,y,1.14*s,5.9,.12,.14);box(g,rim,2.94*s,y,0,.14,.12,2.3)}}
 for(const z of [-.4,.4]){pipe(g,steel,[3.03,.15,z],[3.03,2.3,z],.025);box(g,steel,3.04,1.05,z,.05,.05,.3)}
}
const fit={...civicFit,...homeFit,
 desk(p,o,c){desk(p,0,0,0,c.pick())},
 seat(p){seat(p,0,0,0)},chair(p,o){const h=homes[o.home];chair(p,{pad:h?dyed(h.fabric):saddle,star:o.star,soft:o.soft})},armchair(p){furnish(p,'armchair',0,0,0)},couch(p){furnish(p,'couch',0,0,0)},lowtable(p,o){furnish(p,'lowtable',0,0,q);const n=(o.home??1)%3,h=bookpile(p,.2,.402,.03,2+n,{seed:n+4,yaw:.25});if(n)oval(p,n>1?brass:jade,.2,.402+h+.032,.03,.05,.034,.05);furnish(p,'vase',-.24,-.02,n,.8,.4)},side(p){furnish(p,'side',0,0,0);furnish(p,'herb',0,0,1,.9,.57)},
 plant(p,o){shadow(p,0,0,1.5*o.size,1.5*o.size,shadowMat);potted(p,0,0,o.size)},
 holotable(p,o,c){
  lathe(p,pearl,[[0,0],[2.1,0],[1.7,.12],[1.55,.6],[2.3,.86],[2.42,.94],[2.42,1],[2.2,1.02],[0,1.02]],0,0,0,72);cyl(p,gloss,0,1.02,0,2.1,2.1,.02,72);ring(p,glowLine,0,1.035,0,2.13,.018);ring(p,glowLine,0,.5,0,1.6,.014);ring(p,silver,0,.96,0,2.44,.03)
  for(let i=0;i<8;i++){const a=i/8*tau,g=group(p,sin(a)*2.24,1.03,cos(a)*2.24);g.rotation.y=a;const s=panel(g,c.screens[['engine','tactical','flight','habitat'][i%4]],0,.012,0,.62,.31,-q);s.rotation.z=0}
  c.keep.push(hologram(p))
 },
 corecolumn(p,o,c){
  cyl(p,pearl,0,.3,0,1.36,1.42,.6,56);cyl(p,pearl,0,4.2,0,1.42,1.36,.6,56);const core=lit(0x9fdcff);cyl(p,core,0,2.25,0,.34,.34,3.3,32);for(let i=0;i<9;i++){ring(p,i%3?trim:silver,0,.78+i*.37,0,1.12,.035);for(let k=0;k<12;k++){const a=k/12*tau;box(p,(i*5+k*7)%4?ink:glowLine,sin(a)*.86,.96+i*.37-.02,cos(a)*.86,.18,.26,.1,0,a)}}
  mesh(p,new T.CylinderGeometry(1.14,1.14,3.3,48,1,true),glass,0,2.25,0);c.keep.push({update:s=>core.color.setRGB(.35,.75,1).multiplyScalar(1.2+.35*sin(s.t*3.1)*sin(s.t*7.7))})
 },
 rack(p,o,c){rounded(p,rim,0,1.55,0,1.52,3.1,.8,.05);for(let i=0;i<11;i++){box(p,ink,0,.32+i*.245,.41,1.36,.2,.03);for(let k=0;k<9;k++)if((i*7+k*5)%3)box(p,(i+k*3)%7?glowLine:warm,-.56+k*.09,.32+i*.245,.43,.03,.02,.01);box(p,silver,.42,.32+i*.245,.435,.36,.012,.012)}box(p,lightStrip,0,3.12,.36,1.3,.02,.05)},
 boardtable(p,o,c){const s=new T.Shape();for(let i=0;i<=64;i++){const a=i/64*tau,x=1.08*Math.sign(cos(a))*abs(cos(a))**.7,z=3.4*Math.sign(sin(a))*abs(sin(a))**.8;i?s.lineTo(x,z):s.moveTo(x,z)}const g=new T.ExtrudeGeometry(neat(s,12),{depth:.05,bevelThickness:.02,bevelSize:.03,bevelSegments:3});g.rotateX(q);mesh(p,creased(g),walnut,0,.77,0);for(const z of [-2,0,2])rounded(p,pearl,0,.36,z,.5,.7,.9,.12);box(p,gloss,0,.778,0,.6,.01,5.4);box(p,glowLine,0,.784,0,.02,.006,5.2);for(let i=0;i<6;i++)rounded(p,gloss,(i%2?.72:-.72),.785,-2.2+Math.floor(i/2)*2.2,.3,.012,.42,.004);furnish(p,'vase',0,1.2,0,.8,.78);furnish(p,'vase',0,-1.2,1,.7,.78)},
 fountain(p,o,c){
  lathe(p,stone,[[3.1,0],[3.12,.5],[3.05,.56],[2.62,.56],[2.6,.5],[2.6,.1]],0,0,0,72);ring(p,glowLine,0,.06,0,3.13,.02);lathe(p,pearl,[[.5,0],[.42,.3],[.3,.7],[.28,1.1],[.6,1.26],[1.15,1.42],[1.2,1.47],[1.1,1.49],[.2,1.4]],0,0,0,56);lathe(p,pearl,[[.24,1.4],[.16,1.8],[.2,2.05],[.5,2.18],[.54,2.22],[.1,2.2]],0,0,0,48)
  c.water(water(p,{x:0,y:.42,z:0,w:5.2,d:5.2,depth:.5,round:true,kind:'pond',roof:9,lamps:6}));c.water(water(p,{x:0,y:1.46,z:0,w:2.2,d:2.2,depth:.1,round:true,kind:'pond',roof:9,lamps:6}));c.keep.push(jets(p))
 },
 tree(p,o,c){
  if(!o.ground){planter(p,0,0,2.5,2.5,.55);for(let i=0;i<4;i++){const a=i*q;box(p,walnut,sin(a)*1.32,.5,cos(a)*1.32,abs(cos(a))>.5?2.6:.34,.06,abs(cos(a))>.5?.34:2.6)}bed(p,[0,.52,0],{seed:o.i,tall:.5,n:22,spread:1})}
  c.live.push(tree(p,0,0,{size:o.size,kind:o.kind,seed:o.i,y:o.ground?0:.5}));if(o.ground&&o.i%2)bed(p,[.8,0,.5],{seed:o.i+3,tall:.6,n:16,spread:1})
 },
 bench(p){for(const x of [-.85,.85])rounded(p,ivory,x,.22,0,.12,.44,.5,.04);for(let i=0;i<5;i++)box(p,walnut,0,.46,-.2+i*.1,2.1,.035,.082);for(let i=0;i<4;i++)box(p,walnut,0,.62+i*.1,-.28-i*.02,2.1,.08,.03,-.18);for(const x of [-.85,.85])pipe(p,silver,[x,.42,-.24],[x,.98,-.36],.018);box(p,glowLine,0,.03,0,1.8,.012,.012)},
 kiosk(p,o,c){rounded(p,walnut,0,.55,0,2.5,1.1,1.5,.1);rounded(p,pearl,0,1.12,0,2.6,.06,1.6,.025);for(const s of [-1,1]){pipe(p,silver,[s*1.1,1.1,-.6],[s*1.1,2.7,-.6],.03);pipe(p,silver,[s*1.1,1.1,.6],[s*1.1,2.7,.6],.03)}rounded(p,pearl,0,2.78,0,3,.14,2,.06);box(p,warm,0,2.7,0,2.7,.02,1.7);machine(p,-.5,1.15,-.2);for(let i=0;i<8;i++)cyl(p,pearl,.3+i%4*.14,1.2+(i>3?.09:0),-.35,.042,.032,.09,16);furnish(p,'herb',.95,.3,1,1,1.15);sign(p,'COFFEE',0,2.95,1.02,1.5,.22)},
 pillarsign(p,o,c){rounded(p,rim,0,1.4,0,.78,2.8,.3,.06);for(const s of [0,PI]){const g=group(p);g.rotation.y=s;panel(g,c.boards.notices.material,0,1.5,.155,.66,1.02)};box(p,glowLine,0,.06,0,.8,.02,.32);box(p,lightStrip,0,2.82,0,.6,.02,.16)},
 cafe(p){lathe(p,walnut,[[0,.72],[.48,.72],[.5,.735],[.48,.75],[0,.75]]);lathe(p,silver,[[.27,0],[.26,.02],[.05,.06],[.035,.7],[.1,.72]]);for(let i=0;i<3;i++){const a=i*tau/3+.4;const g=group(p,sin(a)*.78,0,cos(a)*.78);g.rotation.y=a;chair(g,{pad:saddle})}for(const a of [.4,2.6]){cyl(p,pearl,sin(a)*.26,.8,cos(a)*.26,.04,.03,.08,18);cyl(p,pearl,sin(a)*.26,.755,cos(a)*.26,.075,.07,.012,20)}furnish(p,'herb',0,0,0,.7,.75);shadow(p,0,0,2.6,2.6,shadowMat)},
 bar(p,o){const w=o.long;rounded(p,ash,0,.54,0,w,1.08,.7,.06);for(let i=0;i<w*9;i++)box(p,walnut,-w/2+.06+i*.111,.56,.36,.06,1,.03);rounded(p,walnut,0,1.12,.04,w+.14,.08,.9,.035);box(p,glowLine,0,1.05,.42,w,.014,.012);rounded(p,rim,0,1.6,-1.02,w,3.2,.1,.03);for(let i=0;i<4;i++){box(p,walnut,0,1.2+i*.44,-.86,w-.2,.04,.3);box(p,warm,0,1.19+i*.44,-.98,w-.3,.012,.02);for(let k=0;k<w*2.6;k++)bottle(p,-w/2+.3+k*.37,1.22+i*.44,-.86,(k*5+i*3)%4,.8+((k*7+i)%5)*.05)}for(let i=0;i<w-.6;i++)furnish(p,'stool',-w/2+.7+i*1.05,.95,(i%3-1)*.2);machine(p,w*.3,1.16,-.05);for(let i=0;i<3;i++)pendant(p,-w/3+i*w/3,2.5,.1)},
 stalls(p){for(let i=0;i<9;i++){const g=group(p,(i-4)*.72,0,(i-4)**2*.022);g.rotation.y=(i-4)*.045;rounded(g,navy,0,.48,.05,.58,.16,.56,.07);const b=rounded(g,navy,0,.86,.32,.58,.86,.14,.07);b.rotation.x=.16;rounded(g,walnut,-.35,.66,.05,.07,.05,.5,.02);rounded(g,rim,-.35,.32,.05,.05,.64,.4,.02);if(i===8){rounded(g,walnut,.35,.66,.05,.07,.05,.5,.02);rounded(g,rim,.35,.32,.05,.05,.64,.4,.02)}}box(p,glowLine,0,.02,-.42,6.4,.012,.012)},
 stage(p,o,c){rounded(p,walnut,0,.28,0,15,.56,3.6,.05);box(p,lightStrip,0,.5,1.83,14.6,.02,.02);for(const s of [-1,1])for(let i=0;i<9;i++)cyl(p,drape,s*(5.9+i*.2),3.5,-1.1+(i%2)*.16,.13,.15,6.9,10);for(let i=0;i<60;i++)cyl(p,drape,-7.3+i*.25,6.7,-1+(i%2)*.1,.14,.13,1,8);panel(p,c.boards.show.material,0,3.55,-1.62,11,4.95);for(let i=0;i<6;i++){const g=group(p,-5+i*2,6.6,1.5);g.rotation.x=-.7;cyl(g,rubber,0,0,0,.12,.17,.36,18);cyl(g,warm,0,-.19,0,.14,.14,.01,18)}},
 shelves(p,o){for(let i=0;i<o.n;i++){const g=group(p,(i-(o.n-1)/2)*1.24);if(o.metal){for(const x of [-.6,.6])for(const z of [-.28,.28])box(g,steel,x,1.2,z,.05,2.4,.05);for(let k=0;k<4;k++){box(g,serviceDeck,0,.25+k*.66,0,1.2,.03,.6);for(let j=0;j<3;j++)if((i+k+j)%4)rounded(g,[crateM,rim,ash][(i+j+k)%3],-.38+j*.38,.43+k*.66,0,.32,.3+.04*((j+k)%2),.44,.03)}}else{rounded(g,walnut,0,1.3,-.27,1.22,2.6,.04,.01);for(const x of [-.6,.6])box(g,walnut,x,1.3,0,.035,2.6,.56);for(let k=0;k<6;k++){box(g,walnut,0,.08+k*.5,0,1.2,.035,.54);if(k<5){box(g,warm,0,.55+k*.5,.2,1.1,.008,.02);books(g,.1+k*.5,i*7+k)}}}}},
 rail(p){for(const x of [-.9,.9]){pipe(p,silver,[x,0,0],[x,1.7,0],.02);box(p,silver,x,.02,0,.05,.03,.6)}pipe(p,silver,[-.9,1.7,0],[.9,1.7,0],.018);for(let i=0;i<13;i++){const g=group(p,-.8+i*.133,1.62,0);g.rotation.y=.12*sin(i*3);garment(g,garments[i%garments.length],i);pipe(g,silver,[0,0,0],[0,.08,0],.006)}},
 counter(p,o){rounded(p,walnut,0,.5,0,2.5,1,.7,.05);rounded(p,pearl,0,1.03,0,2.6,.06,.86,.025);box(p,glowLine,0,.06,.36,2.4,.014,.01);const s=group(p,-.7,1.06,0);s.rotation.y=PI;rounded(s,gloss,0,.2,.02,.5,.32,.02,.01).rotation.x=-.2;for(let i=0;i<4;i++)rounded(p,garments[(i+2)%garments.length],.3+(i%2)*.4,1.1+(i>1?.07:0),0,.34,.06,.3,.02)},
 mirror(p){const g=group(p,0,1.05,0);g.rotation.x=-.08;rounded(g,walnut,0,0,0,.86,2,.05,.025);panel(g,mirrorM,0,0,.03,.74,1.88);box(p,rim,0,.03,-.1,.7,.06,.5)},
 mannequin(p){cyl(p,silver,0,.02,0,.22,.24,.04,28);pipe(p,silver,[0,.02,0],[0,.9,0],.014);lathe(p,linen,[[0,.86],[.14,.88],[.17,.98],[.13,1.14],[.17,1.36],[.19,1.46],[.09,1.54],[.05,1.62],[0,1.63]],0,0,0,28);lathe(p,garments[3],[[.2,.62],[.19,.95],[.15,1.13],[.19,1.35],[.21,1.45],[.1,1.53]],0,0,0,28)},
 pond(p,o,c){
  const rand=rng(77);for(let i=0;i<46;i++){const a=i/46*tau,r=1+.05*sin(a*5),s=.24+rand()*.3,g=mesh(p,rockShape,rockM,cos(a)*4.05*r,s*.24,sin(a)*3.75*r);g.scale.set(s*1.3,s*.8,s*1.1);g.rotation.set(rand(),rand()*6,rand())}
  c.water(water(p,{x:0,y:.1,z:0,w:8.2,d:7.6,depth:1.1,round:true,kind:'pond',roof:14,lamps:7}));for(let i=0;i<9;i++){const a=i*2.4,r=1.6+(i%3)*.8;const l=mesh(p,new T.CircleGeometry(.2+.06*(i%3),20,.3,5.9).rotateX(-q),lily,cos(a)*r,.125,sin(a)*r);l.rotation.y=i}for(const a of [.4,1.5,2.7,3.9,5.2])bed(p,[cos(a)*4.4,0,sin(a)*4.1],{seed:round(a*9),tall:.95,n:16,spread:.6})
 },
 pavilion(p){for(let i=0;i<8;i++){const a=(i+.5)/8*tau,x=sin(a)*4.2,z=cos(a)*2.2;pipe(p,ivory,[x,0,z],[x,3.4,z],.07)}const s=new T.Shape();s.absellipse(0,0,4.9,2.7,0,tau);const h=new T.Path();h.absellipse(0,0,2.1,1.1,0,tau);s.holes.push(h);const g=new T.ExtrudeGeometry(neat(s,48),{depth:.12,bevelThickness:.04,bevelSize:.05,bevelSegments:3});g.rotateX(q);mesh(p,creased(g),pearl,0,3.55,0);for(let i=0;i<40;i++){const a=i/40*tau;box(p,walnut,sin(a)*3.4,3.38,cos(a)*1.85,.06,.1,1.4,0,a)}mesh(p,new T.TorusGeometry(1,.012,6,60).rotateX(q),lightStrip,0,3.4,0).scale.set(4.5,1,2.35)},
 teatable(p){lathe(p,walnut,[[0,.38],[.6,.38],[.62,.41],[.6,.44],[0,.44]],0,0,0,48);cyl(p,walnut,0,.19,0,.2,.32,.38,32);for(let i=0;i<4;i++){const a=i*q+.78;rounded(p,garments[i%4+1],sin(a)*.98,.09,cos(a)*.98,.56,.16,.56,.07,a)}lathe(p,jade,[[0,.44],[.1,.45],[.13,.52],[.1,.6],[.04,.62],[.03,.65],[0,.66]]);for(const a of [.5,2.4,4])cyl(p,jade,sin(a)*.34,.475,cos(a)*.34,.036,.028,.06,16)},
 growrack(p,o,c){for(const x of [-1.15,1.15])for(const z of [-.38,.38])box(p,silver,x,1.6,z,.05,3.2,.05);for(let k=0;k<4;k++){rounded(p,ivory,0,.38+k*.76,0,2.3,.14,.8,.05);box(p,soil,0,.46+k*.76,0,2.1,.03,.62);box(p,sprout,0,1.06+k*.76,0,2.2,.02,.2);bed(p,[0,.46+k*.76,0],{seed:k+o.i,tall:.24+.06*k%.16,n:34,spread:.9}).scale.z=.36;pipe(p,silver,[-1.05,.6+k*.76,.32],[1.05,.6+k*.76,.32],.012)}},
 'bench-lab'(p,o,c){rounded(p,pearl,0,.45,0,3.2,.86,1,.05);rounded(p,gloss,0,.92,0,3.4,.05,1.2,.02);for(let i=0;i<5;i++)box(p,silver,-1.2+i*.6,.68,.51,.26,.02,.02);microscope(p,-.9,.95,0);for(let i=0;i<6;i++)flaskOn(p,.1+i*.17,.95,.1*sin(i*4),i);const s=group(p,1.15,1.2,-.1);s.rotation.y=-.25;rounded(s,gloss,0,.08,0,.86,.52,.03,.02);panel(s,c.pick(),0,.08,.018,.8,.44);cyl(s,silver,0,-.22,0,.02,.02,.14,12);ring(p,silver,.35,2.2,0,.5,.02);pipe(p,silver,[.35,2.2,-.5],[.35,4.4,-.5],.012);pipe(p,silver,[.35,2.2,.5],[.35,4.4,.5],.012);ring(p,lightStrip,.35,2.18,0,.48,.014)},
 bed(p){rounded(p,walnut,0,.22,0,1.5,.3,2.4,.06);rounded(p,sheet,0,.46,0,1.42,.22,2.3,.1);rounded(p,blanket,0,.52,-.32,1.46,.2,1.62,.09);rounded(p,sheet,0,.6,.5,1.44,.05,.26,.02);for(const x of [-.34,.34]){const w=rounded(p,sheet,x,.66,.86,.6,.16,.38,.08);w.rotation.x=-.22}rounded(p,navy,0,.86,1.22,1.6,1,.1,.05);box(p,warm,0,1.4,1.2,1.5,.014,.02);shadow(p,0,0,2.4,3.4,shadowMat)},
 nightstand(p){rounded(p,walnut,0,.26,0,.5,.5,.46,.04);box(p,silver,0,.3,.235,.2,.014,.01);lathe(p,pearl,[[0,.52],[.08,.52],[.03,.56],[.025,.76]]);lathe(p,lampshade,[[.13,.74],[.09,.94]])},
 wardrobe(p){rounded(p,walnut,0,1.22,0,1.86,2.44,.66,.03);for(let i=0;i<3;i++){rounded(p,ash,-.61+i*.61,1.24,.335,.58,2.3,.02,.008);box(p,silver,-.36+i*.61,1.2,.355,.012,.4,.02)}box(p,warm,0,2.46,.3,1.7,.012,.02)},
 workdesk(p,o,c){rounded(p,walnut,0,.74,0,1.86,.05,.76,.02);for(const x of [-.84,.84])rounded(p,ivory,x,.36,0,.05,.72,.7,.02);const s=group(p,-.2,1.1,-.24);rounded(s,gloss,0,0,0,.84,.5,.03,.02);panel(s,c.pick(),0,0,.018,.78,.44);cyl(s,silver,0,-.28,0,.02,.02,.14,12);furnish(p,'books',.6,0,.3,.9,.77);lathe(p,pearl,[[0,.77],[.07,.77],[.02,.8],[.018,1.2]],.7,0,-.2);oval(p,warm,.7,1.22,-.2,.06,.03,.06)},
 biobed(p,o,c){lathe(p,pearl,[[.5,0],[.42,.06],[.24,.2],[.24,.6],[.4,.7]],0,0,.2);rounded(p,pearl,0,.78,.1,1.06,.18,2.24,.08);rounded(p,navy,0,.9,.1,.94,.1,2.1,.05);const h=rounded(p,navy,0,1.02,-.74,.9,.1,.7,.05);h.rotation.x=.35;rounded(p,linen,0,1.16,-.86,.52,.1,.32,.05);curve(p,pearl,[[-.72,.7,-.2],[-.74,1.5,-.2],[-.5,2,-.2],[0,2.16,-.2],[.5,2,-.2],[.74,1.5,-.2],[.72,.7,-.2]],.075);curve(p,glowLine,[[-.64,.8,-.2],[-.66,1.48,-.2],[-.44,1.92,-.2],[0,2.07,-.2],[.44,1.92,-.2],[.66,1.48,-.2],[.64,.8,-.2]],.012);screenOn(p,c.boards.medical.material,0,2.55,-1.18,1.6,.78,0,.1);shadow(p,0,.1,2.4,3.6,shadowMat)},
 island(p,o,c){rounded(p,pearl,0,.5,0,3.4,1,1.3,.2);rounded(p,gloss,0,1.03,0,3.6,.06,1.5,.025);box(p,glowLine,0,.08,0,3.3,.02,1.32);for(const s of [-1,1]){const g=group(p,s*.95,1.36,0);g.rotation.y=s>0?.5:-.5;rounded(g,gloss,0,.05,0,1,.56,.03,.02);panel(g,s>0?c.boards.medical.material:c.screens.habitat,0,.05,.018,.94,.5);panel(g,s>0?c.screens.habitat:c.boards.medical.material,0,.05,-.018,.94,.5).rotation.y=PI}for(let i=0;i<4;i++)furnish(p,'stool',-1.2+i*.8,i%2?1.15:-1.15,0,.9);ring(p,rim,0,3.6,0,1.5,.07);ring(p,lightStrip,0,3.55,0,1.5,.045);for(let i=0;i<3;i++){const a=i*tau/3;pipe(p,silver,[sin(a)*1.5,3.6,cos(a)*1.5],[sin(a)*.5,4.44,cos(a)*.5],.014)}},
 cabinetry(p,o){rounded(p,pearl,0,.46,0,3.1,.9,.66,.03);rounded(p,gloss,0,.94,0,3.2,.05,.74,.02);for(let i=0;i<5;i++){box(p,trim,-1.24+i*.62,.46,.335,.006,.8,.01);box(p,silver,-1.24+i*.62+.24,.7,.345,.16,.014,.016)}
   // Glass cases above, unless it stands under a window.
   if(o.low){for(let k=0;k<5;k++)flaskOn(p,-1.3+k*.14,.97,-.1,k);return}
   rounded(p,pearl,0,2.3,-.14,3.1,1,.4,.03);for(let i=0;i<5;i++){panel(p,glass,-1.24+i*.62,2.3,.07,.58,.9);for(let k=0;k<4;k++)flaskOn(p,-1.42+i*.62+k*.12,1.9+(k%2)*.44,-.04,i+k)}box(p,lightStrip,0,1.79,.02,2.9,.012,.05)},
 optable(p,o,c){lathe(p,pearl,[[.56,0],[.5,.06],[.2,.16],[.2,.66],[.5,.76]]);rounded(p,silver,0,.8,0,.9,.08,2.3,.03);rounded(p,navy,0,.88,0,.76,.09,2.16,.04);for(const [x,z,r] of [[-.5,-.3,.52],[.55,.1,.42]]){lathe(p,pearl,[[0,.14],[r*.6,.12],[r,.02],[r,-.02],[0,-.02]],x,2.5,z);for(let i=0;i<7;i++){const a=i/7*tau;cyl(p,lightStrip,x+sin(a)*r*.62,2.475,z+cos(a)*r*.62,.07,.07,.01,18)}cyl(p,lightStrip,x,2.475,z,.07,.07,.01,18);curve(p,ivory,[[x,2.62,z],[x*.6,3.2,z*.4],[x*.1,3.5,0],[0,4.4,0]],.035)}for(const s of [-1,1]){const g=group(p,s*1.4,0,-.8);cyl(g,rubber,0,.05,0,.26,.3,.1,24);pipe(g,silver,[0,.1,0],[0,1.5,0],.025);screenOn(g,c.boards.medical.material,0,1.7,0,.9,.44,-s*.6);rounded(g,pearl,0,1,0,.44,.5,.36,.05)}shadow(p,0,0,3,3.6,shadowMat)},
 column(p){cyl(p,pearl,0,2.25,0,.56,.56,4.4,40);for(const y of [.5,1.2,3.6])ring(p,glowLine,0,y,0,.565,.012);for(let i=0;i<6;i++){const a=i/6*tau;box(p,silver,sin(a)*.56,2.3,cos(a)*.56,.03,4.2,.02,0,a)}},
 containment(p,o,c){lathe(p,pearl,[[1.5,0],[1.5,.5],[1.36,.62],[1.2,.64],[0,.64]],0,0,0,64);lathe(p,pearl,[[0,3.5],[1.2,3.5],[1.36,3.54],[1.5,3.7],[1.5,4.44]],0,0,0,64);mesh(p,new T.CylinderGeometry(1.22,1.22,2.9,56,1,true),glass,0,2.07,0);ring(p,glowLine,0,.64,0,1.26,.03);ring(p,glowLine,0,3.5,0,1.26,.03);const g=group(p,0,2.05,0);g.userData.keep=true;for(let i=0;i<7;i++){const s=mesh(g,rockShape,crystal,sin(i*2.4)*.22,(i-3)*.12,cos(i*2.4)*.22);s.scale.set(.14,.42-.03*i,.14);s.rotation.set(i*.5,i,.4*i)}halo(p,0,2.05,0,2.6,2.6,0x7f9dff,.35);c.keep.push({update(s){g.rotation.y=s.t*.35;g.position.y=2.05+.09*sin(s.t*.9)}})},
 tank(p,o,c){rounded(p,rim,0,.4,0,2.7,.8,1.6,.05);rounded(p,rim,0,3.3,0,2.7,.5,1.6,.05);const lum=finish(0x05222e,.1,.6,{emissive:o.i%2?0x0b5a52:0x123c7a,emissiveIntensity:.9});box(p,lum,0,1.93,-.7,2.5,2.26,.06);for(const x of [-1.28,1.28])box(p,ivory,x,1.93,0,.08,2.26,1.5);panel(p,aqua,0,1.93,.72,2.5,2.26);const rand=rng(41+o.i*7);for(let i=0;i<9;i++){const h=.5+rand()*1.1,x=-1+rand()*2,z=-.4+rand()*.8;curve(p,i%2?frond:coral,[[x,.8,z],[x+.08*sin(i),.8+h*.5,z],[x+.16*sin(i*2),.8+h,z+.05]],.03+.02*rand(),10)}for(let i=0;i<8;i++){const g=mesh(p,rockShape,rockM,-1.1+i*.31,.86,-.2+.4*sin(i*5));g.scale.setScalar(.14+.05*(i%3))}c.keep.push(swimmers(p,o.i));sign(p,['COLD VENT','REEF LIGHT','DRIFTERS','TIDE POOL','SHELF ICE','KELP'][o.i%6],0,3.32,.82,1.3,.16);box(p,lightStrip,0,3.03,0,2.3,.02,.5)},
 treadmill(p,o,c){rounded(p,rim,0,.12,.1,.86,.2,2,.05);box(p,rubber,0,.225,.15,.6,.015,1.7);for(const s of [-1,1]){pipe(p,ivory,[s*.42,.15,-.7],[s*.42,1.25,-.86],.035);pipe(p,silver,[s*.42,1.05,-.82],[s*.42,1,.1],.022)}const g=group(p,0,1.36,-.88);g.rotation.x=-.4;rounded(g,gloss,0,0,0,.86,.44,.04,.02);panel(g,c.screens.habitat,0,0,.024,.8,.38)},
 weights(p){for(const x of [-1.4,1.4])box(p,rim,x,.6,0,.08,1.2,.6);for(let k=0;k<3;k++){box(p,rim,0,.3+k*.4,0,2.9,.05,.3,.25);for(let i=0;i<8;i++){const x=-1.25+i*.36,r=.05+.012*((i+k*3)%8);for(const z of [-.12,.12])cyl(p,rubber,x,.42+k*.4,z,r*1.5,r*1.5,.07,14,q);pipe(p,silver,[x,.42+k*.4,-.12],[x,.42+k*.4,.12],.014)}}},
 pressbench(p){rounded(p,navy,0,.48,.1,.34,.1,1.3,.04);for(const z of [-.4,.6])box(p,rim,0,.22,z,.4,.44,.06);for(const x of [-.52,.52]){pipe(p,ivory,[x,0,-.5],[x,1.2,-.5],.03)}pipe(p,silver,[-.95,1.2,-.5],[.95,1.2,-.5],.014);for(const s of [-1,1])for(let i=0;i<3;i++){const c=cyl(p,rubber,s*(.72+i*.06),1.2,-.5,.23-.03*i,.23-.03*i,.045,28);c.rotation.z=q}},
 mat(p){rounded(p,finish(0x3d5a78,0,.9),0,.05,0,7,.1,6,.03);ring(p,lit(0x8fb4d8),0,.105,0,2.3,.02)},
 ringframe(p){for(const x of [-2.2,2.2]){pipe(p,ivory,[x,0,-1.2],[x,4.6,0],.05);pipe(p,ivory,[x,0,1.2],[x,4.6,0],.05)}pipe(p,ivory,[-2.2,4.6,0],[2.2,4.6,0],.05);for(const x of [-.35,.35]){pipe(p,linen,[x,4.6,0],[x,2.6,0],.012);ring(p,walnut,x,2.48,0,.11,.016,0)}},
 lockers(p){for(let i=0;i<6;i++){rounded(p,ash,-1.25+i*.5,1.05,0,.48,2.1,.56,.02);box(p,ink,-1.25+i*.5,1.7,.285,.26,.06,.01);box(p,i%4?glowLine:warm,-1.1+i*.5,1.1,.286,.03,.03,.01)}rounded(p,rim,0,2.13,0,3.04,.06,.6,.02)},
 lightpost(p,o,c){rounded(p,pearl,0,.55,0,.5,1.1,.3,.08);const g=group(p,0,1.16,.02);g.rotation.x=-.7;rounded(g,gloss,0,0,0,.56,.36,.03,.02);panel(g,c.screens.habitat,0,0,.018,.5,.3);box(p,glowLine,0,.05,0,.52,.02,.32)},
 water(p,o,c){const edge=[[0,-11.25,11.4,.7],[0,11.25,11.4,.7],[-5.55,0,.7,22.4],[5.55,0,.7,22.4]];for(const [x,z,w,d] of edge)rounded(p,ivory,x,.1,z,w,.2,d,.06);for(const [x,z,w,d] of edge)box(p,glowLine,x*.945,.17,z*.968,w>1?w-.8:.02,.02,d>1?d-.8:.02);c.water(water(p,{x:0,y:.12,z:0,w:10.6,d:21.8,depth:2,kind:'pool',roof:8.4,lamps:5}));for(const s of [-1,1])for(const x of [-.35,.35])curve(p,silver,[[x+s*3.4,.2,11.2],[x+s*3.4,1,11],[x+s*3.4,.9,10.4],[x+s*3.4,-.2,10.4]],.022);for(let i=0;i<5;i++)rounded(p,rim,-4.2+i*2.1,.32,-11.3,.6,.3,.6,.04)},
 lounger(p){rounded(p,walnut,0,.26,.2,.68,.05,1.5,.02);rounded(p,linen,0,.34,.2,.66,.1,1.46,.05);const b=rounded(p,linen,0,.56,-.74,.66,.1,.8,.05);b.rotation.x=.75;for(const x of [-.3,.3])for(const z of [-.4,.8])box(p,silver,x,.12,z,.03,.24,.03);rounded(p,garments[2],.1,.42,.7,.4,.05,.3,.02)},
 towels(p){rounded(p,walnut,0,.5,0,2.1,1,.6,.03);for(let i=0;i<4;i++)for(let k=0;k<4;k++)rounded(p,k%2?linen:sheet,-.75+i*.5,1.05+k*.08,0,.4,.075,.4,.03)},
 stack(p,o){for(let i=0;i<o.high;i++)container(p,i*2.46,paints[(o.i*3+i*5)%4],i%2?PI:0);shadow(p,0,0,8,4.4,shadowMat)},
 loader(p){rounded(p,paintY,0,.85,.5,1.5,.9,1.9,.12);rounded(p,rim,0,.42,.2,1.7,.36,2.8,.08);for(const x of [-.82,.82])for(const z of [-.7,1])cyl(p,rubber,x,.36,z,.36,.36,.26,28).rotation.z=q;for(const x of [-.6,.6])for(const z of [-.4,1.1])pipe(p,rim,[x,1.2,z],[x*.9,2.5,z*.85],.045);rounded(p,rim,0,2.52,.3,1.3,.07,1.6,.03);seat(p,0,.5,0);for(const x of [-.35,.35]){box(p,steel,x,1.3,-1.05,.1,2.5,.12);box(p,steel,x,.12,-1.65,.14,.05,1.3)}box(p,steel,0,.5,-1.12,1,.5,.06);cyl(p,gold,.45,2.62,.8,.07,.07,.12,16);shadow(p,0,0,3,4.4,shadowMat)},
 pallet(p,o){for(let i=0;i<5;i++)box(p,walnut,0,.13,-.5+i*.25,1.3,.03,.16);for(const x of [-.55,0,.55])box(p,walnut,x,.06,0,.1,.1,1.2);const r=rng(5+o.i);for(let k=0;k<2+o.i%2;k++)for(let i=0;i<4;i++)rounded(p,[crateM,ash,rim][(i+k+o.i)%3],i%2?.31:-.31,.38+k*.48,i>1?.31:-.31,.58,.46,.58,.03);void r},
 cargodesk(p,o,c){rounded(p,pearl,0,.45,0,2.2,.9,.6,.08);const g=group(p,0,.98,0);g.rotation.x=.35;rounded(g,gloss,0,0,0,2.2,.04,.72,.018);panel(g,c.boards.cargo.material,-.5,.03,0,.9,.56,-q);panel(g,c.screens.engine,.5,.03,0,.9,.45,-q);box(p,glowLine,0,.06,-.31,2,.02,.01)},
 'tank-large'(p){cyl(p,pearl,0,2.2,0,1.36,1.36,3.6,48);oval(p,pearl,0,4,0,1.36,.7,1.36);for(const y of [.8,2.2,3.6])ring(p,silver,0,y,0,1.38,.05);for(let i=0;i<4;i++){const a=i*q+.78;box(p,rim,sin(a)*1.1,.24,cos(a)*1.1,.18,.5,.18)}for(let i=0;i<10;i++)box(p,silver,-1.42,.4+i*.36,0,.04,.03,.4);for(const z of [-.2,.2])pipe(p,silver,[-1.42,.2,z],[-1.42,4,z],.02);sign(p,'WATER',0,2.7,1.38,.9,.24)},
 crates(p){for(const [x,y,z,s,t] of [[-.4,.36,0,.7,.1],[.45,.31,.1,.6,-.2],[-.3,.98,.05,.52,.3]])rounded(p,crateM,x,y,z,s,s*1.02,s,.04,t)},
 workbench(p,o,c){rounded(p,walnut,0,.9,0,3.9,.08,.9,.02);for(const x of [-1.7,0,1.7])rounded(p,rim,x,.43,0,.5,.86,.8,.03);rounded(p,rim,0,1.9,-.4,3.9,1.5,.05,.02);for(let i=0;i<15;i++){const x=-1.75+i*.25,h=.24+.1*(i%3);box(p,i%4?steel:paintY,x,2-.12*(i%2),-.35,.035,h,.03);box(p,steel,x,2+h/2-.12*(i%2),-.35,.09,.05,.03)}box(p,lightStrip,0,2.72,-.2,3.6,.02,.08);microscope(p,1.2,.94,0);rounded(p,steel,-.9,1.04,.05,.4,.2,.26,.03);cyl(p,steel,-.9,1.14,.05,.03,.03,.5,12).rotation.z=q},
 toolchest(p){rounded(p,paints[1],0,.52,0,1.5,.96,.66,.04);for(let i=0;i<5;i++){box(p,rim,0,.22+i*.17,.335,1.36,.012,.01);box(p,steel,0,.28+i*.17,.35,.8,.02,.03)}rounded(p,rubber,0,1.02,0,1.5,.04,.66,.015)},
 press(p,o,c){rounded(p,pearl,0,1.05,0,1.6,2.1,1.3,.1);rounded(p,gloss,0,1.25,.62,1.2,1,.08,.05);box(p,warm,0,1.25,.64,1,.8,.01);panel(p,glass,0,1.25,.68,1.15,.95);cyl(p,steel,0,1.5,.5,.05,.02,.4,14);box(p,steel,0,.88,.5,.8,.03,.3);screenOn(p,c.screens.engine,.45,1.95,.66,.5,.25)},
 core(p,o,c){c.keep.push(reactorCore(p))},
 tower(p,o,c){lathe(p,pearl,[[1.5,0],[1.5,.4],[1.1,.8],[1.1,1.2]],0,0,0,48);cyl(p,rim,0,5.4,0,.86,.86,8.6,40);for(let i=0;i<11;i++){ring(p,i%2?silver:pearl,0,1.5+i*.78,0,1.02,.12);if(i%2)ring(p,glowLine,0,1.5+i*.78,0,1.15,.018)}lathe(p,pearl,[[.86,9.4],[1.25,9.8],[1.25,10.5],[.5,11.2],[.42,20]],0,0,0,48);for(let k=0;k<3;k++){const a=k*tau/3;pipe(p,steel,[sin(a)*1.16,.4,cos(a)*1.16],[sin(a)*1.16,10,cos(a)*1.16],.06)}},
 'tower-small'(p,o){lathe(p,pearl,[[1.2,0],[1.2,.3],[.9,.6],[.9,3.6],[1.2,3.9],[1.2,4.44]],0,0,0,44);for(let i=0;i<5;i++)ring(p,i%2?glowLine:silver,0,.9+i*.6,0,.93,.03);const g=frost;cyl(p,g,0,2.1,0,.94,.94,.7,40);pipe(p,steel,[0,4.1,0],[0,4.1,2.6],.14)}
}
const garments=[0x35506e,0x7d8a97,0x4c5f52,0x8b3f38,0xb9a88b,0x2b323c].map(c=>cloth(c,2)),drape=cloth(0x5a1f2b,1),mirrorM=finish(0xdfe8ee,1,.03),sprout=lit(0xffe9f4),lily=finish(0x3f6b2f,0,.6,{side:T.DoubleSide}),rockM=finish(0x7a7f80,0,.92),crystal=finish(0x8fa6ff,.1,.15,{emissive:0x3350c8,emissiveIntensity:.8}),frond=finish(0x2f7a55,0,.6,{emissive:0x0a2a1c}),coral=finish(0xc26a5a,0,.7,{emissive:0x2a0d0a}),aqua=lit(0x49b4d8,{transparent:true,opacity:.13,depthWrite:false}),frost=finish(0xcfeaf5,.1,.75,{emissive:0x2c6f8c,emissiveIntensity:.35})
const rockShape=(()=>{const g=new T.IcosahedronGeometry(1,2),v=g.attributes.position,r=x=>sin(x*12.9898)*.5;for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),k=1+.12*r(round(x*3)+round(y*3)*3.1+round(z*3)*7.7)+.08*sin(x*4+y*3);v.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g})()
// A shelf 1.2 m wide: books from end to end, or some books and something that was brought home.
function books(g,y,seed){
 const k=(seed*3)%7;bookrow(g,-.57,y+.018,.19,k===2?.62:k===5?.5:1.13,{seed,high:.42,deep:.24});if(k===2){bookpile(g,.32,y+.018,.02,4,{seed});oval(g,brass,.31,y+.2,.02,.05,.055,.05)}
 else if(k===5){lathe(g,pearl,[[0,0],[.07,0],[.12,.09],[.07,.22],[.035,.28],[.05,.3]],.12,y+.018,0,26);lathe(g,jade,[[0,0],[.05,0],[.09,.06],[.06,.13],[.045,.14]],.38,y+.018,.02,26)}
}
const saddle=hide(0x5d3322,3)
function machine(p,x,y,z){rounded(p,silver,x,y+.2,z,.62,.4,.4,.05);rounded(p,rim,x,y+.02,z+.12,.56,.03,.4,.01);for(const s of [-.14,.14]){cyl(p,rubber,x+s,y+.2,z+.24,.03,.04,.06,14);pipe(p,rubber,[x+s,y+.2,z+.25],[x+s,y+.18,z+.4],.014)}pipe(p,steel,[x+.34,y+.3,z+.1],[x+.36,y+.08,z+.2],.01)}
function pendant(p,x,y,z){pipe(p,rim,[x,y+.2,z],[x,4.4,z],.008);lathe(p,brass,[[.02,.2],[.06,.18],[.16,.02],[.17,0]],x,y,z,28);oval(p,warm,x,y+.02,z,.07,.05,.07)}
function microscope(p,x,y,z){const g=group(p,x,y,z);rounded(g,rim,0,.03,0,.24,.06,.32,.02);curve(g,pearl,[[0,.05,-.12],[0,.24,-.16],[0,.4,-.1],[0,.44,0]],.035);cyl(g,pearl,0,.36,.04,.035,.045,.24,16);cyl(g,steel,0,.2,.04,.018,.026,.1,14);box(g,ink,0,.14,.03,.16,.015,.16)}
const liquids=[0x3fa7c8,0xc8783f,0x5fae72,0x8f6fc0].map(c=>finish(c,0,.2,{emissive:c,emissiveIntensity:.18}))
function flaskOn(p,x,y,z,i){lathe(p,liquids[i%4],i%2?[[0,0],[.05,0],[.05,.09],[0,.09]]:[[0,0],[.065,0],[.03,.08],[0,.08]],x,y,z,14);lathe(p,silver,i%2?[[.052,.12],[.052,.14],[.045,.14]]:[[.018,.13],[.022,.14]],x,y,z,14)}
// A ship of light above the plotting table, with the traffic and planet around her.
function hologram(p){
 const g=group(p,0,1.9,0);g.userData.keep=true
 const ghost=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{t:{value:0},c:{value:new T.Color(0x6cc6ff)}},vertexShader:`varying vec3 n,e,w;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-q.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*q;}`,fragmentShader:`varying vec3 n,e,w;uniform float t;uniform vec3 c;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),1.6);float s=.7+.3*sin(w.y*260.-t*5.);gl_FragColor=vec4(c*(.12+1.5*r)*s,1.);\n#include <colorspace_fragment>\n}`})
 const add=(geo,x,y,z)=>{const o=mesh(g,geo,ghost,x,y,z);return o},dish=add(new T.SphereGeometry(1,48,12),0,.06,-.42);dish.scale.set(.72,.07,.62)
 const hull=add(new T.SphereGeometry(1,36,12),0,-.05,.28);hull.scale.set(.15,.12,.5);for(const s of [-1,1]){const n=add(new T.CapsuleGeometry(.055,.72,6,20).rotateX(q),s*.52,.2,.62);void n;const a=add(new T.BoxGeometry(.46,.02,.2),s*.28,.09,.46);a.rotation.z=s*.48}
 const rings=[1.3,1.62].map((r,i)=>{const o=mesh(g,new T.TorusGeometry(r,.006,6,96).rotateX(q),new T.MeshBasicMaterial({color:0x4fa8ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}),0,-.2,0);return o})
 const blips=Array.from({length:7},(_,i)=>halo(g,0,0,0,.16,.16,i<2?0xffb060:0x9fdcff,.9)),world=add(new T.SphereGeometry(.3,30,20),1.12,.25,-.5)
 halo(g,0,-.4,0,4.4,1.6,0x3f8fff,.16)
 return {update(s){const t=s.t;ghost.uniforms.t.value=t;ghost.uniforms.c.value.set(s.alert?0xff7050:0x6cc6ff);g.rotation.y=t*.12;blips.forEach((b,i)=>{const a=t*(.1+.03*i)+i*2.1,r=1+.09*i;b.position.set(cos(a)*r,.12*sin(i*3+t*.4),sin(a)*r);b.visible=i>1||s.enemy>0})}}
}
// Fountain water: arcs of drops from the upper bowl, as one set of points.
function jets(p){
 const n=520,pos=new Float32Array(n*3),g=new T.BufferGeometry(),r=rng(9),seed=Array.from({length:n},()=>[r(),r()*tau,r()]);g.setAttribute('position',new T.BufferAttribute(pos,3))
 const o=new T.Points(g,new T.PointsMaterial({color:0xdff3ff,size:.05,map:dot,transparent:true,opacity:.75,depthWrite:false}));o.userData.keep=true;o.frustumCulled=false;p.add(o)
 return {update(s){for(let i=0;i<n;i++){const [a,b,c]=seed[i],arm=Math.floor(i%8),t=(s.t*.85+a)%1,turn=arm/8*tau+(b-3)*.012,up=arm%2;const v=up?1.05:.62,R=.15+t*v*(1+c*.05),y=2.2+t*(up?2.5:1.9)-t*t*(up?4.3:3.7);pos[i*3]=sin(turn)*R;pos[i*3+1]=max(.44,y);pos[i*3+2]=cos(turn)*R}g.attributes.position.needsUpdate=true}}
}
// Things that live in the tanks: soft bells that pulse, or a small shoal.
function swimmers(p,i){
 const list=[],bells=i%2===0,m=bells?new T.MeshBasicMaterial({forceSinglePass:true,color:[0x8fd8ff,0xd89bff,0x8fffd8][i%3],transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}):finish([0xe8b35a,0x6fb6d8,0xd86f5a][i%3],.3,.35)
 for(let k=0;k<(bells?4:11);k++){const g=group(p);g.userData.keep=true;if(bells){mesh(g,new T.SphereGeometry(.17,22,10,0,tau,0,1.7),m);for(let j=0;j<7;j++){const a=j/7*tau;mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3([V(cos(a)*.1,0,sin(a)*.1),V(cos(a)*.12,-.2,sin(a)*.1),V(cos(a)*.07,-.44,sin(a)*.09)]),8,.006,4),m)}}else{oval(g,m,0,0,0,.03,.05,.11);const f=mesh(g,new T.ConeGeometry(.045,.07,4),m,0,0,-.12);f.rotation.x=q;f.scale.x=.3;bake(g)}list.push(g)}
 return {update(s){list.forEach((g,k)=>{const t=s.t*(bells?.12:.4)+k*(bells?1.9:.42)+i,h=bells?.7:.5;g.position.set(1.02*sin(t*(bells?1:.8)+k*.2),1.9+h*sin(t*.7+k*1.7),.42*cos(t*1.1+k));if(bells){const b=1+.16*sin(s.t*2.2+k*2);g.scale.set(b,1/b,b)}else{g.rotation.y=Math.atan2(cos(t*.8+k*.2)*.82,-sin(t*1.1+k)*.46)}})}}
}
// The heart of the ship: a standing column of plasma eighteen metres tall inside its field coils.
function reactorCore(p){
 lathe(p,pearl,[[3.5,0],[3.5,.7],[3.1,1.1],[2.7,1.3],[2.5,2.2],[1.9,2.6]],0,0,0,80);lathe(p,pearl,[[1.9,16.6],[2.6,17.2],[2.8,18.2],[3.6,18.8],[3.6,20]],0,0,0,80);for(const y of [.72,1.32,17.2])ring(p,glowLine,0,y,0,y<1?3.52:2.74,.03)
 const m=new T.ShaderMaterial({uniforms:{t:{value:0},glow:{value:1},c:{value:new T.Color(0x4fb4ff)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`varying vec2 u;varying vec3 n,e;uniform float t,glow;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 q=vec2(u.x*8.,u.y*9.);float a=ns(q+vec2(0.,-t*2.2))*.6+ns(q*2.3+vec2(t*.3,-t*4.))*.4;a=pow(a,2.2)*2.6;float r=pow(abs(dot(normalize(n),normalize(e))),1.4);float band=.75+.25*sin(u.y*70.-t*9.);gl_FragColor=vec4(c*(a*r*1.7+.18*r)*band*glow+vec3(.8,.95,1.)*pow(a*.42,4.)*r*glow,1.);\n#include <colorspace_fragment>\n}`})
 const tube=new T.CylinderGeometry(1.12,1.12,14.2,48,1,true),inner=mesh(p,tube,m,0,9.6,0),core=lit(0xd8f2ff);inner.userData.keep=true;cyl(p,core,0,9.6,0,.2,.2,14.2,24).userData.keep=true
 mesh(p,new T.CylinderGeometry(1.5,1.5,14,56,1,true),glass,0,9.6,0)
 const coils=[];for(let i=0;i<7;i++){const g=group(p,0,3.7+i*1.95,0);ring(g,i%2?silver:pearl,0,0,0,1.86,.2);ring(g,rim,0,.24,0,1.72,.07);ring(g,rim,0,-.24,0,1.72,.07);for(let k=0;k<10;k++){const a=k/10*tau+i*.2;box(g,k%2?rim:steel,sin(a)*2.08,0,cos(a)*2.08,.34,.42,.24,0,a)}ring(g,glowLine,0,0,0,2.07,.02);bake(g);g.userData.keep=true;coils.push(g)}
 for(let k=0;k<5;k++){const a=k/5*tau+.3;pipe(p,rim,[sin(a)*2.5,2,cos(a)*2.5],[sin(a)*2.5,17.4,cos(a)*2.5],.13);for(let i=0;i<8;i++)box(p,steel,sin(a)*2.5,3+i*1.9,cos(a)*2.5,.34,.16,.34,0,a)}
 const light=halo(p,0,8.4,0,9,18,0x4fa8ff,.24)
 return {light:[0,6,0],update(s){const hot=s.heat>84||s.core,k=s.ejected?0:(.55+s.speedNow*.006+(s.pulseNow||0))*(1+.07*sin(s.t*6)*sin(s.t*2.3));m.uniforms.t.value=s.t;m.uniforms.glow.value=k*1.5;m.uniforms.c.value.set(s.core?0xff4a28:hot?0xffa04a:0x4fb4ff);core.color.set(s.core?0xffc2a8:0xd8f2ff).multiplyScalar(k*1.6);inner.visible=!s.ejected;light.material.opacity=.3*k;light.material.color.set(s.core?0xff5a30:0x4fa8ff);coils.forEach((g,i)=>g.rotation.y+=(i%2?-1:1)*.0009*(2+s.speedNow*.08))}}
}
// Fittings that belong to a room as a whole rather than to a spot on its floor.
const trims={...civicTrims,
 operations(p,r,c){for(const [x,w,b] of [[0,9.6,'hull'],[-8.6,5.6,'status'],[8.6,5.6,'reactor']]){const h=w*(b==='hull'?520/1024:b==='status'?540/1024:420/860)*(b==='hull'?.92:1);screenOn(p,c.boards[b].material,x,4.35,3.42+abs(x)*.02,w,h,-Math.sign(x)*.16)}for(let i=0;i<5;i++){const w=22-i*1.1;void w}for(const r of [3.4,4.6]){ring(p,rim,0,6.55+(r-3.4)*.35,14.5,r,.12);ring(p,lightStrip,0,6.44+(r-3.4)*.35,14.5,r,.05)}},
 // The harbour's shops stand under its gallery.
 concourse(p,r,c){[['CHANDLER',6],['TEA & SPICE',7],['BOOKS & MAPS',1],['MUSIC',4],['CERAMICS',5]].forEach((shop,i)=>{const g=group(p,13,0,-9.3+i*7.4);g.rotation.y=-q;shopfront(g,7.4,...shop)});civicTrims.concourse(p,r,c)},
 *promenade(p,r,c){
  const shops=[['BAKERY',0],['BOOKS & MAPS',1],['GARDEN',2],['TAILOR',3],['MUSIC',4],['CERAMICS',5],['REPAIRS',6],['TEA & SPICE',7]]
  const front=(x,z,w,s,[name,k])=>{const g=group(p,x,0,z);g.rotation.y=s*q;shopfront(g,w,name,k)}
  for(let i=0;i<4;i++){front(-9.6,-1.3+i*7.4,7.4,1,shops[i]);yield;front(9.6,7.1+i*7.4,7.4,-1,shops[i+4]);yield}
  // Banners between the ribs, and a sculpture of rings over the fountain.
  for(const z of [4,10,17,23])for(const s of [-1,1]){const g=group(p,s*9.45,6.4,z);g.rotation.y=-s*q;pipe(g,silver,[-.5,1.3,.25],[.5,1.3,.25],.02);panel(g,banner,0,.1,.25,.86,2.4)}
  const g=group(p,0,8,13.6);g.userData.keep=true;for(let i=0;i<5;i++){const o=mesh(g,new T.TorusGeometry(1.5-.22*i,.035,10,90),i%2?brass:silver);o.rotation.set(i*.7,i*.5,0);o.userData.i=i}for(const s of [-1,1])pipe(p,silver,[s*.6,9.4,13.6],[s*1.6,12.6,13.6],.01)
  c.keep.push({update(s){g.children.forEach((o,i)=>{o.rotation.x=i*.7+s.t*.11*(i%2?1:-1);o.rotation.y=i*.5+s.t*.07})}})
 },
 garden(p,r,c){
  // A gravel walk that forks round the pond, with lawn on both sides.
  const path=(pts,w)=>{const k=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z))),n=60,pos=[],uv=[],idx=[];for(let i=0;i<=n;i++){const a=k.getPoint(i/n),d=k.getTangent(i/n);for(const s of [-1,1]){pos.push(a.x-d.z*w*s,.012,a.z+d.x*w*s);uv.push(s*w/2.4,i/n*k.getLength()/2.4)}if(i<n)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(p,g,gravel);return k}
  const ways=[path([[0,31],[0,26],[.6,20],[-.4,12],[.4,5],[0,-1]],1.25),path([[.2,21],[6,18.4],[12.6,16],[14.4,9],[12,2.6],[5.6,1],[.4,3.6]],.8),path([[-.2,16],[-5,14],[-10.6,12],[-11.6,6],[-9.8,0],[-4,.6],[0,2.6]],.8)],line=ways.flatMap(k=>k.getPoints(70)),off=clearance(line)
  meadow(p,{x:[-16.6,16.6],z:[-8.6,30.6],n:15000,tall:.13,seed:3,keep:(x,z)=>off(x,z)>1.35&&Math.hypot((x-8.2)/4.7,(z-9.5)/4.4)>1&&!(abs(x)<6.2&&z<-.8)})
  for(let i=0;i<26;i++){const k=line[(i*37)%line.length],s=i%2?1:-1,x=k.x+s*2.2,z=k.z+(i%3-1);if(off(x,z)>1.5&&Math.hypot((x-8.2)/5,(z-9.5)/4.7)>1&&z>0&&z<30)bed(p,[x,0,z],{seed:i,tall:.55,n:18,spread:.75})}
  for(let i=0;i<14;i++){const k=ways[i%3].getPoint((i*.37)%1);lathe(p,pearl,[[.06,0],[.05,.02],[.045,.7],[.09,.74],[.09,.8],[0,.82]],k.x+1.4*(i%2?1:-1),0,k.z,20);ring(p,lightStrip,k.x+1.4*(i%2?1:-1),.72,k.z,.07,.012)}
 },
 cargo(p,r,c){c.keep.push(crane(p));doorway(p,c);for(const z of [-12,2,16,28])for(const s of [-1,1]){const g=group(p,s*13,13.6,z);cyl(g,rim,0,0,0,.6,.9,.5,32);cyl(g,lightStrip,0,-.27,0,.8,.8,.02,32)}for(const s of [-1,1])box(p,stripe,s*3.4,.012,6,.24,.012,48)},
 reactor(p,r,c){for(let i=0;i<4;i++)for(const s of [-1,1]){const z=1+i*6.4;box(p,rim,s*15.7,9,z,.6,16,1.2);box(p,glowLine,s*15.38,9,z,.02,14,.06);pipe(p,steel,[s*15.2,5.4+i*.9,-4],[s*15.2,5.4+i*.9,28],.2);pipe(p,rim,[s*9.4,8.4,z<3?4:15],[s*2.6,8.4+i*.4,11],.16)}for(const y of [7,12.4,17]){ring(p,rim,0,y,11,5.6,.11);for(let k=0;k<8;k++){const a=k/8*tau;pipe(p,rim,[sin(a)*5.6,y,11+cos(a)*5.6],[sin(a)*2.6,y,11+cos(a)*2.6],.06)}ring(p,lightStrip,0,y-.12,11,5.6,.03)}screenOn(p,c.boards.reactor.material,0,5.2,-4.6,6,2.93)},
 control(p,r,c){screenOn(p,c.boards.reactor.material,10.6,2.5,29.3,3.7,1.8);screenOn(p,c.screens.engine,10.6,2.5,38.7,3.6,1.8,PI);screenOn(p,c.boards.status.material,13.7,2.3,34,3,1.58,-q)},
 library(p,r){dress(p,r,[[-1,.52,'slats',5.6],[-1,.36,0,1],[-1,.52,1,1],[-1,.68,3,1]])},
 shop(p,r){dress(p,r,[[-1,.5,'slats',7],[-1,.36,1,1],[-1,.62,2,1]])},
 tea(p,r){dress(p,r,[[-1,.45,'slats',6.4],[1,.45,'slats',6.4],[-1,.45,0,1],[1,.3,1,1],[1,.6,0,1]])},
 cabin,
 briefing(p,r,c){dress(p,r,[[1,.5,'slats',6],[1,.36,3,1],[1,.62,0,1]]);screenOn(p,c.boards.status.material,-8.6,2.35,29.32,3.8,2)},
 computer(p,r,c){screenOn(p,c.boards.status.material,13.75,2.3,34,3.4,1.8,-q)},
 sickbay(p,r,c){screenOn(p,c.boards.medical.material,-3.1,2.4,35.2,3.3,1.6,-q)},surgery(p,r,c){screenOn(p,c.boards.medical.material,-3.1,2.4,11.8,3.3,1.6,-q)},
 botany(p,r,c){screenOn(p,c.boards.seeds.material,3.05,2.2,37.4,1.8,1.28,q)},stores(p,r,c){screenOn(p,c.boards.cargo.material,-12.7,2.3,37,2.2,1.38,q)},
 lightroom(p,r,c){c.keep.push(lightroom(p,r))},
 pool(p,r,c){for(let i=0;i<4;i++){const z=-11+i*7.4;curve(p,ivory,[[-13.6,0,z],[-13,4.6,z],[-8,7.7,z],[0,8.5,z],[8,7.7,z],[13,4.6,z],[13.6,0,z]],.17,50);curve(p,lightStrip,[[-13.3,.2,z],[-12.75,4.5,z],[-7.9,7.5,z],[0,8.3,z],[7.9,7.5,z],[12.75,4.5,z],[13.3,.2,z]],.02,50)}},
 theatre(p,r,c){for(const s of [-1,1])for(let i=0;i<5;i++){const z=-7.4-i*2.8;rounded(p,walnut,s*9.7,3.2,z,.16,5.6,1.9,.05);for(let k=0;k<5;k++)box(p,walnut,s*9.58,3.2,z-.72+k*.36,.12,5.4,.1);box(p,warm,s*9.6,.5,z,.04,.02,1.7)}},
 gym(p,r,c){for(let i=0;i<4;i++)rounded(p,mirrorM,-3.0,1.9,31.5+i*1.55,.03,2.6,1.5,.01)}
}
const shopLight=lit(0xffc98a,{transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending}),stripe=lit(0x9b7a2a),banner=cloth(0x37608f,1)
function shopfront(g,w,name,k){
 const goods=[tan,garments[0],garments[3],garments[2],jade,garments[4],paints[1],liquids[1]]
 box(g,stone,0,.16,.02,w,.32,.3);for(const s of [-1,1]){rounded(g,ivory,s*(w/2-.16),1.86,.05,.34,3.7,.5,.08);box(g,glowLine,s*(w/2-.38),1.86,.31,.014,3.3,.01)}
 rounded(g,walnut,0,3.14,.06,w-.6,.5,.34,.05);sign(g,name,0,3.14,.245,min(3.2,w-1.6),.3);box(g,warm,0,2.86,.02,w-.8,.02,.2)
 // Shallow interior: back wall, floor, shelves and goods under warm light, and more of it behind them.
 box(g,walnut,0,1.6,-2.3,w-.72,2.6,.08);box(g,walnut,0,.33,-1.1,w-.72,.04,2.4);box(g,pearl,0,2.92,-1.1,w-.7,.06,2.4);for(const s of [-1,1])box(g,pearl,s*(w/2-.38),1.6,-1.1,.06,2.6,2.4)
 for(const x of [-w*.27,0,w*.27])box(g,warm,x,2.88,-1.2,1.1,.02,.3)
 const r=rng(91+k*17);for(let j=0;j<4;j++){box(g,ash,0,.72+j*.52,-2.08,w-1,.03,.36);let x=-w/2+.7;while(x<w/2-.8){const s=.09+r()*.13,m=goods[Math.floor(r()*goods.length)],y=.735+j*.52;const t=(k+Math.floor(r()*2))%3;if(t===0)rounded(g,m,x+s,y+s*.8,-2.05,s*1.5,s*1.6,s*1.4,.02);else if(t===1)lathe(g,m,[[0,0],[s*.6,0],[s,s*.9],[s*.7,s*1.7],[s*.4,s*2.2],[s*.5,s*2.3]],x+s,y,-2.05,18);else{for(let q=0;q<4;q++)box(g,m,x+q*.05,y+.13,-2.05,.04,.26,.2)}x+=s*2+.12+r()*.16}}
 rounded(g,walnut,-w*.18,.6,-.9,1.7,.56,.7,.04);for(let i=0;i<5;i++)lathe(g,goods[(i+k)%goods.length],[[0,0],[.1,0],[.13,.09],[.09,.17],[0,.18]],-w*.18-.6+i*.3,.88,-.9+.1*(i%2),16);if(k===2)potted(g,w*.25,-.9,1);else if(k===3){rounded(g,garments[0],w*.24,1.2,-.9,.34,.9,.2,.08);cyl(g,silver,w*.24,.5,-.9,.02,.02,.5,10)}else furnish(g,k%2?'cabinet':'armchair',w*.24,-1.1,PI,.8,.35)
 const glow=panel(g,shopLight,0,1.55,-2.25,w-.8,2.5);glow.renderOrder=-1;panel(g,shopLight,0,.4,-1.1,w-.8,2.2,-q)
 for(let i=0;i<=3;i++)box(g,rim,-w/2+.36+i*(w-.72)/3,1.6,.02,.05,2.6,.08);panel(g,glassPane,0,1.6,.03,w-.7,2.6)
 for(let i=0;i<3;i++){const o=rounded(g,banner,-w/2+.36+(i+.5)*(w-.72)/3,2.78,.62,(w-.9)/3,.03,1.1,.01);o.rotation.x=.32}
}
function crane(p){
 for(const s of [-1,1]){box(p,rim,s*13.4,12.2,7,.5,.7,50);for(let z=-16;z<32;z+=6)box(p,rim,s*13.4,14.2,z,.3,3.4,.3)}
 const g=group(p,0,12.4,0);g.userData.keep=true;for(const z of [-.7,.7]){box(g,paintY,0,.7,z,27.4,.9,.3);for(let i=0;i<18;i++)box(g,rim,-12.8+i*1.5,.7,z,.1,.92,.34)}for(const s of [-1,1])rounded(g,rim,s*13.4,.3,0,.8,.8,2.6,.1)
 const cart=group(g);rounded(cart,rim,0,1.2,0,2,.8,2,.1);const drop=group(cart);for(const x of [-.6,.6])for(const z of [-.5,.5])pipe(drop,steel,[x,0,z],[x,1.2,z],.02);const hook=group(drop);rounded(hook,paintY,0,-.1,0,1.8,.3,1.4,.06)
 const load=group(hook);container(load,-2.7,paints[2]);load.visible=false
 // Each part of it moves by itself, the ropes too.
 for(const o of [cart,drop,hook,load])o.userData.keep=true;for(const o of [load,hook,cart,g])bake(o)
 let x=0,z=0,h=5;return {crane:true,update(s,p,dt){const job=s.hab?.crane,t=job?s.t-job.t:99,at=job&&t<26,to=at?t<7?[-11.6,-8.4]:t<16?[3,16]:[3,16]:[2,-2],low=at&&(t>5&&t<9||t>15&&t<19);x+=clampStep(to[0]-x,dt*2.4);z+=clampStep(to[1]-z,dt*2.6);h+=clampStep((low?8.2:3)-h,dt*2.6);g.position.z=z;cart.position.x=x;hook.position.y=-h;drop.children.forEach(o=>{if(o!==hook&&o.isMesh)o.scale.y=(h+1.2)/1.2,o.position.y=(1.2-h)/2});load.visible=!!at&&t>8&&t<17.6}}
}
const clampStep=(d,m)=>max(-m,min(m,d))
// The cargo doors: two leaves in the fore wall that slide apart on open space behind a field.
function doorway(p){for(const s of [-1,1]){rounded(p,rim,s*7.4,4.4,-18.6,1.2,8.8,1.2,.1);box(p,stripe,s*6.72,4.4,-18.1,.08,8.4,.04)}rounded(p,rim,0,9,-18.6,16,1.2,1.2,.1);for(const s of [-1,1]){rounded(p,ash,s*3.3,4.3,-18.7,6.5,8.6,.4,.06);for(let i=0;i<5;i++)box(p,rim,s*3.3,1+i*1.7,-18.46,6.2,.22,.12);box(p,red,s*.5,4.3,-18.45,.1,8,.03)}sign(p,'CARGO DOOR 01',0,9,-17.96,3.4,.5)}

// A deck goes up in many short steps, so that it can be done while the lift is on its way.
export function* outfit(deck,level,{gate,screens}){
 const list=boards(),plan=deckOf(deck),shell=yield*build(deck,level,gate),p=shell.p,live=[],used=['flight','engine','tactical','habitat']
 // Everything in a room hangs together, so that it can be left out while no door to it is open.
 const mine=rooms.filter(r=>r.deck===deck),goods=new Map(mine.map(r=>{const g=group(level);g.userData.whole=true;return [r.id,g]})),moving=[],waters=[];let n=0,here
 const c={screens,boards:list,keep:{push:k=>moving.push([here,k])},live,pick:()=>screens[used[n++%4]],water:w=>waters.push([here,w])};yield
 for(const [i,[kind,x,z,yaw=0,o={}]] of plan.fit.entries()){here=roomAt(x,z,deck);if(here<0)here=mine[0].id;const g=group(goods.get(here),x,rise(x,z,deck),z);g.rotation.y=yaw;const before=footprint([kind,x,z,yaw,o]);if(before&&!/tree|plant|pond|water|fountain|stage|stack|cafe|bed|biobed|loader|optable/.test(kind)){const f=footprint([kind,x,z,0,o]);if(f[0]<5&&f[1]<5)shadow(g,0,0,f[0]*1.35,f[1]*1.5,shadowMat)}fit[kind](g,{...o,i},c);yield}
 for(const r of mine){here=r.id;const more=trims[r.use]?.(goods.get(here),r,c);if(more?.next)yield*more;yield}
 if(ashore(deck))whitewash(level)
 tint(level,deck)
 yield*baking(p);for(const g of goods.values())yield*baking(g);level.updateMatrixWorld(true);for(const [,w] of waters)w.place()
 let last=-1
 return {boards:list,update(s,at,dt,seen){
   for(const [id,g] of goods)g.visible=seen.has(id)
   air(s.t);for(const [id,k] of moving)if(seen.has(id))k.update(s,at,dt);for(const [,w] of waters)w.uniforms.glow.value=(1-s.blackout*.8)*(1-.9*(at.dark||0))
   // Boards are redrawn six times a second, one after another, and only those the plan uses.
   if(s.t-last>.17||s.t<last){last=s.t;const seen=Object.values(list);for(const b of seen)if(b.used??=uses(level,b.material))b.update(s,at)}
 }}
}
function uses(root,m){let hit=false;root.traverse(o=>{if(o.material===m)hit=true});return hit}
export {springing,FIRST}
