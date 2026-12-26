// The charted systems. Everything that differs between them is here as data: the sky, the
// world and its ground, what is dangerous, and which jumps the drive can make. The renderer,
// the flight code, the missions and the star chart all read this one table.
//
// `sun`, `world` and `moon` are directions in the frame of the stars (bow at -Z on arrival).
const dir=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return [Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)]}
export const home='Vesper',reach=11            // light years the drive can cross in one jump
export const stars={
 Vesper:{at:[0,0],port:true,class:'F7',star:'Yellow-white star',note:'Home system. Concord keeps the harbour.',
  planet:'Caldera',type:'Rust desert · Shallow seas',survey:'Arden Bay on the coast · Pad 07 clear',
  sky:{turn:0,tint:0xb4c2dc,gas:0x35598c,sun:[.9447,-.2237,.2398],hue:0xf6faff,size:1,companion:true,moon:{dir:dir(43,17),far:930,size:.8,tint:[1,.98,.95]}},
  globe:{dir:[.531,-.1168,.8393],light:'studio',landA:[.171,.182,.213],landB:[.763,.742,.73],seaA:[.0098,.0478,.0994],air:[.113,.312,.542],town:1},
  ground:{cold:0,haze:[0xc6d7e4,0x9fc0df,0x0b2140],soil:[[.21,.165,.115],[.085,.115,.062]],rock:[[.055,.057,.064],[.19,.165,.145]],city:{name:'Arden Bay',life:1},frost:142,sea:[[.12,.42,.46],[.008,.055,.105]],zenith:[.055,.19,.46],moon:[-228,115,41,0xffdaab],woods:[.62,.72,.42]}},
 Lyra:{at:[6,-3],port:true,class:'A5',star:'Blue-white star',note:'Mining and ice stations. Haven keeps a relay here.',
  planet:'Selene',type:'Ice world · Buried ocean',survey:'Kell Harbour under snow · Pad 07 clear',
  sky:{turn:2.2,tint:0xaec4e8,gas:0x2a6c9c,sun:dir(-64,20),hue:0xd4e6ff,size:.8,companion:true,moon:{dir:dir(-24,8),far:1150,size:1,tint:[.86,.95,1.05]}},
  globe:{dir:dir(33,9),landA:[.3,.38,.48],landB:[.86,.93,1],seaA:[.05,.14,.24],air:[.2,.42,.66],town:.5},
  ground:{cold:1,haze:[0xc6d7e4,0x9fc0df,0x0b2140],soil:[[.21,.165,.115],[.085,.115,.062]],rock:[[.055,.057,.064],[.19,.165,.145]],city:{name:'Kell Harbour',life:.55},frost:8,sea:[[.21,.49,.54],[.008,.055,.105]],zenith:[.1,.27,.5],moon:[195,141,73,0xe4f5ff],cover:.6}},
 Cinder:{at:[-7,4],class:'M4',star:'Red dwarf · Flares',note:'The star flares without much warning. Shields up, or behind the planet.',hazard:'flare',
  planet:'Brannoc',type:'Volcanic · Night side glows',survey:'Ashgate burned out · Lava to the east · Pad 07 clear',
  sky:{turn:4.1,tint:0xc9a08c,gas:0x7a2c1c,sun:dir(-41,13),hue:0xff7a48,size:2.1,moon:{dir:dir(79,-6),far:1350,size:.6,tint:[1,.66,.5]}},
  globe:{dir:dir(29,-7),kind:'molten',landA:[.045,.04,.042],landB:[.25,.17,.14],seaA:[.02,.012,.012],air:[.46,.2,.1],town:0,cloud:.55},
  ground:{cold:0,haze:[0xc9a48c,0x8f5b45,0x24100c],soil:[[.085,.066,.058],[.045,.04,.04]],rock:[[.03,.028,.03],[.13,.085,.07]],frost:900,sea:[[.24,.1,.05],[.035,.012,.01]],zenith:[.2,.09,.06],moon:[-260,190,30,0xff9d70],city:{name:'Ashgate',life:0,wreck:.62},glow:1,cover:.52}},
 Halcyon:{at:[9,5],port:true,class:'G1',star:'Golden star',note:'Quiet, warm and well settled. The best water in the sector.',
  planet:'Thalassa',type:'Ocean world · Island chains',survey:'Maris on the reef · Pad 07 clear',
  sky:{turn:1.1,tint:0xbfc6d0,gas:0x2f7f86,sun:dir(-56,31),hue:0xffe2ac,size:1.25,moon:{dir:dir(-14,20),far:1300,size:.7,tint:[1,.93,.8]}},
  globe:{dir:dir(34,-10),landA:[.08,.16,.06],landB:[.62,.6,.42],seaA:[.006,.1,.16],air:[.1,.42,.62],town:1.2,cloud:.9},
  ground:{cold:0,haze:[0xcfe6ea,0x86cbe2,0x07304a],soil:[[.13,.15,.05],[.04,.12,.03]],rock:[[.05,.06,.05],[.17,.18,.13]],frost:420,sea:[[.14,.62,.6],[.006,.12,.2]],zenith:[.04,.26,.52],moon:[-170,150,58,0xfff0d0],city:{name:'Maris',life:1},cover:.62,woods:[.8,.06,0]}},
 Orison:{at:[-4,-9],class:'K2',star:'Orange star',note:'A ringed giant and no ground at all. Skim the cloud tops to fill the cells.',giant:true,
  planet:'Goliath',type:'Gas giant · Rings',survey:'Hydrogen decks to 900 km · No surface',
  sky:{turn:5.3,tint:0xc2b8b0,gas:0x6d4a7c,sun:dir(-52,-9),hue:0xffc58a,size:1.3,moon:{dir:dir(-9,16),far:1500,size:.55,tint:[.95,.92,1]}},
  globe:{dir:dir(31,6),kind:'giant',size:1.16,rings:true,landA:[.42,.27,.17],landB:[.93,.83,.66],seaA:[.62,.24,.13],air:[.5,.4,.3],town:0,cloud:0}},
 Morrow:{at:[-15,-2],class:'DA',star:'White dwarf in a veil',note:'Nebula gas drinks the shields and blinds the lock beyond close range.',hazard:'veil',
  planet:'Umbral',type:'Violet waste · Thin air',survey:'Nocturne dark, no answer · Pad 07 clear',
  sky:{turn:3.2,tint:0xd2a6e6,gas:0xb04ad0,veil:1,sun:dir(-30,24),hue:0xe9dcff,size:.5,moon:{dir:dir(-80,4),far:1100,size:.9,tint:[.86,.72,1]}},
  globe:{dir:dir(27,-4),landA:[.1,.06,.16],landB:[.5,.4,.62],seaA:[.05,.02,.12],air:[.42,.22,.66],town:.15,cloud:.45},
  ground:{cold:0,haze:[0xbfaed4,0x8571b4,0x1a0f33],soil:[[.13,.1,.16],[.08,.06,.12]],rock:[[.05,.045,.07],[.19,.15,.25]],frost:300,sea:[[.3,.2,.5],[.04,.02,.1]],zenith:[.17,.11,.34],moon:[-200,170,86,0xd8b8ff],city:{name:'Nocturne',life:0,wreck:.1},cover:.44}},
 Harrow:{at:[16,-2],class:'M2 III',star:'Red giant',note:'Raider country. Nobody comes here without being seen.',hazard:'raiders',
  planet:'Teth',type:'Dune sea · Old wrecks',survey:'Old Teth in ruins under sand · Pad 07 clear',
  sky:{turn:.6,tint:0xc8b09a,gas:0x8c5a24,sun:dir(-58,6),hue:0xff9a56,size:5.5,moon:{dir:dir(8,22),far:1250,size:.6,tint:[1,.82,.62]}},
  globe:{dir:dir(37,-3),landA:[.32,.16,.07],landB:[.86,.56,.3],seaA:[.09,.06,.05],air:[.6,.36,.18],town:.2,cloud:.4},
  ground:{cold:0,haze:[0xe2c39c,0xc79a6a,0x2c1a10],soil:[[.42,.24,.11],[.3,.17,.08]],rock:[[.1,.06,.04],[.34,.2,.11]],frost:900,sea:[[.36,.3,.16],[.06,.04,.03]],zenith:[.34,.22,.16],moon:[-240,120,50,0xffd29a],city:{name:'Old Teth',life:0,wreck:.36},cover:.36}}
}
export const charted=Object.keys(stars)
export const planetOf=name=>stars[name].planet
export const lightYears=(a,b)=>Math.hypot(stars[a].at[0]-stars[b].at[0],stars[a].at[1]-stars[b].at[1])
export const linked=(a,b)=>a!==b&&lightYears(a,b)<=reach
// The jumps from one system to another, fewest first: a breadth-first search over the links.
export function plot(from,to){
 const back={[from]:null},queue=[from]
 while(queue.length){
   const at=queue.shift()
   if(at===to){const path=[];for(let k=to;k!==from;k=back[k])path.unshift(k);return path}
   for(const next of charted.filter(k=>linked(at,k)&&!(k in back)).sort((a,b)=>lightYears(at,a)-lightYears(at,b))){back[next]=at;queue.push(next)}
 }
 return []
}
export const nextHop=(from,to)=>plot(from,to)[0]
// ---- What a system does to a ship in it. `w` is the weather: its clock and what is happening.
export const weatherState=()=>({t:0,flare:0,warned:false,due:38,lurk:26})
// One step. Returns what to tell the crew: {say, cue, attack}.
export function weather(w,name,s,{open,dt,roll=Math.random}){
 const kind=stars[name].hazard,news={};w.t+=dt
 if(kind==='flare'){
   // Eight seconds of warning, then eleven of flare. The shields take it if they are up.
   w.due-=dt;if(w.due<8&&!w.warned&&open){w.warned=true;news.say='Flare rising · Shields to full';news.cue='warn'}
   if(w.due<=0){w.flare=Math.max(0,Math.min(1,Math.min(-w.due/1.6,(11+w.due)/2.5)));if(w.due<-11){w.due=46+roll()*40;w.warned=false;w.flare=0}}
   if(open&&w.flare>0){const held=Math.min(1,s.shield/25);s.shield=Math.max(0,s.shield-dt*4.2*w.flare*(s.boost?.45:1));s.heat=Math.min(112,s.heat+dt*2.6*w.flare*(1.3-held))}
 }else w.flare=0
 w.veil=kind==='veil'
 if(kind==='raiders'&&open){w.lurk-=dt;if(w.lurk<=0){w.lurk=150+roll()*120;news.attack=true}}
 return news
}
