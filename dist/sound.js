// A small on-site Foley bank is blended with procedural cues. The simulation
// remains responsive while samples decode, even if audio is suspended.
// The general alarm comes in several voices, each with the seconds from one call to the next.
export const alarms={'Deep horn':['alarm-horn',6],'Rising sweep':['alarm-sweep',6],'Two-tone':['alarm-tones',5.4],'Gong':['alarm-gong',5.6],'Klaxon':['klaxon',7.2]}
const disasters=['blast','crash','groan','glass','powerdown','firefront']
export function shipAudio(p){
 let ac,bus,buffer,bed=[],nextAlarm=0,nextStep=0,nextPing=0,nextDoor=0,low=false,muted=false
 let lastDoor='',nextArc=0,nextGroan=0,nextChirp=0,heel=1,rumble=null,echo=null,reactor=null
 const samples={},voices=Object.values(alarms).map(a=>a[0])
 let stepIndex=0,doorPan=0,lastCrowd=0,volley=0

 function sample(key,gain=1,rate=1,pan=0,loop=false,start=0,end=0){
   if(!ac||!samples[key])return
   const src=ac.createBufferSource(),level=ac.createGain()
   src.buffer=samples[key];src.playbackRate.value=rate;src.loop=loop
   level.gain.value=gain
   const filter=ac.createBiquadFilter()
   filter.type='lowpass';filter.Q.value=.45
   const distant=['discharge','detonation'].includes(key)&&!p.out
   filter.frequency.value=distant?(p.walk?1090:2480):p.out&&voices.includes(key)?1580:15500
   src.connect(filter);filter.connect(level)
   if(ac.createStereoPanner){
     const lr=ac.createStereoPanner()
     lr.pan.value=pan;level.connect(lr);lr.connect(bus)
   }else level.connect(bus)
   if(!loop)level.connect(echo)
   if(end){
      const t=ac.currentTime+end/rate
      level.gain.setValueAtTime(gain,t-.063)
      level.gain.linearRampToValueAtTime(.00001,t)
      src.start(ac.currentTime,start,end)
   }else src.start()
   return {src,level}
 }
 function loadBank(){
   for(let key of ['door','reactor','engine',...voices,'hull','discharge','lock','slide','steps-carpet','steps-deck','steps-ground','entry','detonation','arc',...disasters]){
     fetch(key==='reactor'?'./assets/engine.mp3':key==='door'?'./assets/door.mp3':'./sound/'+key+'.mp3').then(r=>{if(!r.ok)throw Error('Sample unavailable');return r.arrayBuffer()})
       .then(b=>ac.decodeAudioData(b)).then(b=>{
         if(key==='engine'||key==='reactor'){
           // Crossfade the tail into the head and start cycling past the overlap.
           const n=Math.floor(.58*b.sampleRate)
           for(let j=0;j<b.numberOfChannels;j++){
             const a=b.getChannelData(j)
             for(let i=0;i<n;i++){
               const k=a.length-n+i,w=i/n*Math.PI*.5
               a[k]=a[k]*Math.cos(w)+a[i]*Math.sin(w)
             }
           }
         }
         samples[key]=b
         if(key==='reactor'){reactor=sample(key,0,1,0,true);reactor.src.loopStart=.58;reactor.src.loopEnd=b.duration}
         if(key==='engine'){rumble=sample('engine',0,1,0,true);rumble.src.loopStart=.58;rumble.src.loopEnd=b.duration}
       }).catch(()=>{})
   }
 }
 function slide(param,v,sec=.085){param.setTargetAtTime(v,ac.currentTime,sec)}
 const voice=()=>alarms[p.alarm]||alarms['Deep horn'],call=(gain,rate)=>sample(voice()[0],gain,rate)
 // Hear the chosen alarm once from the settings menu, where everything else is paused.
 let trying=null
 function audition(){
   if(!ac)return
   trying?.src.stop();clearTimeout(trying?.timer);bus.gain.cancelScheduledValues(ac.currentTime);slide(bus.gain,p.sound?p.volume:0,.02)
   const heard=trying=call(.56);if(heard)heard.timer=setTimeout(volume,heard.src.buffer.duration*1000)
 }
 function volume(){
   if(!bus)return
   slide(bus.gain,p.sound&&!muted?p.volume:0,.037)
 }
 function create(context){
   ac=context
   bus=ac.createGain()
   const comp=ac.createDynamicsCompressor()
   comp.threshold.value=-16;comp.ratio.value=5
   // Everything passes through the captain's ears: a blast close by dulls them for a while.
   ears=ac.createBiquadFilter();ears.type='lowpass';ears.frequency.value=19000;ears.Q.value=.3
   bus.connect(comp);comp.connect(ears);ears.connect(ac.destination);bus.gain.value=p.sound?p.volume:0
   echo=ac.createGain();echo.gain.value=.085
   const tail=ac.createConvolver()
   const ir=ac.createBuffer(2,Math.floor(.95*ac.sampleRate),ac.sampleRate)
   for(let j=0;j<2;j++){
     let arr=ir.getChannelData(j)
     for(let i=0;i<arr.length;i++)arr[i]=(Math.random()*2-1)*Math.pow(1-i/arr.length,3.65)
   }
   tail.buffer=ir;echo.connect(tail);tail.connect(bus)
   loadBank()
   buffer=ac.createBuffer(1,Math.floor(ac.sampleRate*3),ac.sampleRate)
   const data=buffer.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*2
   for(let f of [47,94.3,141.7,232]){
     let osc=ac.createOscillator(),g=ac.createGain();osc.frequency.value=f
     g.gain.value=0;osc.connect(g);g.connect(bus);osc.start()
     bed.push({osc,g,f})
   }
   let a=ac.createBufferSource(),lowpass=ac.createBiquadFilter(),ga=ac.createGain()
   a.buffer=buffer;a.loop=true;lowpass.type='lowpass';lowpass.frequency.value=550;ga.gain.value=.031
   a.connect(lowpass);lowpass.connect(ga);ga.connect(bus);a.start()
   windowAir={lowpass,ga}
 }
 let windowAir,ears
 function unlock(){
   if(!p.sound)return
   try{
     if(!ac)create(new (window.AudioContext||window.webkitAudioContext)())
     if(ac.state!=='running')ac.resume().catch(()=>{})
     p.unlocked=true
     volume()
   }catch{p.unlocked=false}
 }
 function tone(f,end,d,v,type='sine',offset=0,rise=.016){
   let start=ac.currentTime+offset,osc=ac.createOscillator(),g=ac.createGain()
   osc.type=type;osc.frequency.setValueAtTime(f,start);osc.frequency.exponentialRampToValueAtTime(end,start+d)
   g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(v,start+rise);g.gain.exponentialRampToValueAtTime(.00001,start+d)
   osc.connect(g);g.connect(bus);g.connect(echo);osc.start(start);osc.stop(start+d+.025)
 }
 function noise(f,end,d,v,offset=0,filter='lowpass'){
   let t=ac.currentTime+offset,src=ac.createBufferSource(),g=ac.createGain(),eq=ac.createBiquadFilter()
   src.buffer=buffer;src.loop=true;eq.type=filter
   eq.frequency.setValueAtTime(f,t);eq.frequency.exponentialRampToValueAtTime(end,t+d)
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.031);g.gain.exponentialRampToValueAtTime(.0001,t+d)
   src.connect(eq);eq.connect(g);g.connect(bus);g.connect(echo);src.start(t,Math.random()*.8);src.stop(t+d+.03)
 }
 // Recorded footsteps, one take per half second of the strip and never the same twice running.
 // How each deck sounds: engine rumble through the plates, and echo off the walls.
const acoustics=[[.24,.116],[.106,.067],[.42,.19],[.134,.21],[.32,.32],[.23,.114],[.13,.12],[.07,.26],[.05,.14],[.05,.05],[.09,.1],[.07,.24],[.26,.36],[.46,.38],
 [.03,.34],[.03,.2],[.09,.4],[.02,.27],[.02,.36],[.01,.04]]
const soft=new Set([1,8,9])
const underfoot=p=>soft.has(p.deck)?'carpet':p.deck>5||[2,4,5].includes(p.deck)||Math.abs(p.x)>1.5?'deck':'carpet'
const takes={carpet:5,deck:6,ground:5}
 function footfall(floor,gain,pan){
   stepIndex=(stepIndex+1+Math.floor(Math.random()*(takes[floor]-1)))%takes[floor]
   sample('steps-'+floor,gain*(.82+Math.random()*.3),.93+Math.random()*.12,pan,false,stepIndex*.5,.46)
 }
 function sound(name,pan=0){
   if(!p.sound||!ac||muted)return
   if(!p.alarms&&['alarm','hull','oxygen','warn'].includes(name))return
   const now=ac.currentTime
   switch(name){
    case 'entry':
      sample('entry',.83,p.out?.91:1.04);break
    case 'jumpIn':
      sample('entry',.68,1.66);tone(39,114,2.4,.088,'sine',.04,.83);break
    case 'jumpOut':
      sample('hull',.31,.64);noise(2630,101,1.74,.33,.11);tone(167,38,1.6,.173,'triangle');break
    case 'radio':
      noise(2800,1700,.61,.061,0,'bandpass')
      tone(522,553,.17,.086);tone(684,736,.18,.078,'sine',.15);tone(920,892,.24,.052,'sine',.32);break
    case 'welder':
      sample('arc',.73,1.31,p.faultSound?.pan||0)
      for(let i=0;i<4;i++){noise(5030,750,.22,.087,i*.42,'bandpass');tone(62,95,.29,.041,'sawtooth',i*.42)}
      break
    case 'couple':
      sample('lock',.88,.86)
      for(let j=0;j<2;j++){noise(641,86,.52,.4,j*.26);tone(146,40,.44,.24,'triangle',j*.26)}
      noise(4300,850,1.15,.095,.38,'bandpass');tone(673,729,.3,.068,'sine',.92);break
    case 'wind':
      noise(720,2560,2.7,.25,0,'bandpass');noise(281,76,3.15,.4,.02);tone(60,93,2.54,.106,'triangle',.05,.72);break
    case 'pour':
      noise(850,3200,2.56,.099,.02,'bandpass');tone(149,228,.71,.051,'sine')
      for(let i=0;i<13;i++)tone(370+i*13,633+i*25,.073,.022,'sine',.14*i)
      break
    case 'scan':
      for(let i=0;i<4;i++)tone(420+i*154,511+i*113,.224,.055,'sine',i*.24)
      break
    case 'alarm':
      // A few calls, then a gap so orders can be heard.
      if(call(p.out?.4:.56)){nextAlarm=now+voice()[1];break}
      for(let j=0;j<2;j++){tone(68,73,1.2,.16,'sawtooth',j*1.8,.12);tone(102,110,1.2,.1,'sawtooth',j*1.8,.12)}
      nextAlarm=now+6;break
    case 'oxygen':
      for(let i=0;i<3;i++)tone(900,862,.173,.107,'sine',.23*i,.022)
      noise(1200,2850,1.15,.054,.04,'bandpass')
      nextAlarm=now+3.3;break
    case 'hull':
      // The hull is going: the same alarm, lower and with less rest between.
      if(call(p.out?.42:.6,.86)){nextAlarm=now+voice()[1]*.86;break}
      tone(230,127,.64,.18,'triangle',0,.065);tone(210,109,.77,.125,'triangle',.46,.061)
      nextAlarm=now+3.4;break
    case 'warn':
      tone(566,782,.23,.065);tone(566,790,.23,.065,'sine',.225);break
    case 'hit':
      sample('hull',.84,.87+Math.random()*.17,pan)
      for(let i=0;i<5;i++)noise(2570+Math.random()*4600,427,.15+i*.029,.081,.17+i*.123,'bandpass')
      noise(2500,90,1.41,.58);tone(146,35,1.14,.45,'triangle');noise(6260,870,.54,.14,.07)
      tone(236,59,.62,.12,'sawtooth',.1);break
    case 'boom':
      if(sample('detonation',p.out?.83:.51,.92+Math.random()*.1,pan))break
      noise(1042,66,2.05,.77);tone(90,27,1.32,.47,'triangle');noise(960,160,1.21,.26,.34);break
    case 'fire':
      if(sample('discharge',p.out?.49:.29,.934+Math.random()*.18,(volley++%2?1:-1)*.31)){
        noise(298,74,.36,.21);break
      }
      tone(1442,201,.226,.105,'triangle');tone(836,116,.26,.091,'sine',.032)
      noise(1700,123,.58,.22,.085);tone(133,53,.46,.13,'triangle',.09);break
    case 'ok':tone(462,480,.18,.067);tone(704,722,.25,.055,'sine',.096);break
    case 'warp':
      tone(52,325,2.52,.177,'triangle',0,1.55);tone(84,406,2.6,.101,'sine',0,1.81)
      noise(340,3000,2.47,.24);noise(3200,165,1.96,.42,2.04);tone(215,32,2.15,.25,'triangle',2.19);break
    case 'lift':
      sample('door',.37,1.2,0);
      tone(72,136,1.69,.152,'sine',0,.42);tone(138,69,.77,.126,'sine',1.39);noise(680,96,1.44,.1);break
    case 'door':
      if(p.lift&&sample('door',.45,1.17,doorPan))break
      if(sample('slide',.46,1.08+Math.random()*.11,doorPan, false,0,1.44))break
      noise(920,3090,.45,.12,0,'bandpass');noise(2800,242,.54,.128,.18,'bandpass')
      tone(174,70,.26,.11,'sine',.29);break
    case 'step':
      footfall(p.ground?'ground':underfoot(p),p.ground?.3:.2,(heel*=-1)*.1);break
    case 'shift':
      noise(2400,340,.079,.13);tone(175,61,.088,.12,'triangle',.01,.002);break
    case 'torpedo':
      noise(1940,130,.42,.29,0,'bandpass');tone(146,33,.71,.33,'triangle',.07)
      noise(940,104,1.36,.58,.105);tone(59,186,1.18,.105,'sine',.28,.23);break
    case 'detonate':
      sample('detonation',.55,.83,pan);
      noise(3560,84,1.87,.55);tone(137,27,1.84,.37,'triangle')
      noise(660,84,1.08,.41,.32);tone(69,35,1.21,.14,'sine',.56);break
    case 'rupture':
      sample('arc',.45,.75,pan);
      for(let i=0;i<5;i++)noise(7900,520,.14,.15,.28+i*.088,'bandpass')
      tone(241,67,1.29,.085,'sawtooth',.26);noise(2200,870,2.4,.23,.41,'bandpass');break
    case 'launch':
      noise(350,4200,.66,.27,.02,'bandpass');tone(158,38,.4,.21);break
    case 'pulse':
      tone(374,55,.33,.18,'triangle');noise(4300,175,.27,.17);break
    case 'impact':
      noise(1750,121,.38,.21);tone(153,67,.37,.14);break
    case 'tick':tone(824,600,.087,.045);break
    case 'thrust':tone(90,160,.49,.07,'triangle');noise(131,920,.47,.08);break
   }
 }
 function update(s,walking,opened){
   if(!ac||!p.sound||muted)return
   let t=ac.currentTime
   let emergency=s.hp.air<50||s.o2<48
   if(p.alarms&&((emergency&&!low)||(s.alert&&t>=nextAlarm))){
     sound(emergency?'oxygen':s.hp.hull<40?'hull':'alarm')
   }
   low=emergency
   doorPan=p.doorPan||0
   if(p.nearSteps?.gain&&t>=lastCrowd&&p.ambience){
     footfall(underfoot(p),p.nearSteps.gain*.5,p.nearSteps.pan)
     lastCrowd=t+(s.alert?.29:.48)
   }
   if(opened!==lastDoor&&t>=nextDoor){sound('door');nextDoor=t+.64}
   lastDoor=opened
   if(walking&&!p.out&&nextStep<t){sound('step');nextStep=t+(p.brisk?.31:.46)}
   if(nextPing<t&&p.ambience&&!p.out&&!p.walk&&!s.alert){tone(1080,740,.44,.013);nextPing=t+6.2}
   slide(ears.frequency,19000*(320/19000)**Math.min(1,(p.deaf||0)*1.5),p.deaf>.9?.02:.2)
   const rate=s.speedNow/100,inside=!p.out&&!p.ground
   const severity=p.faultSound?.level||0
   if(severity>.04&&p.ambience&&nextArc<t){
     sample('arc',.67*severity,.72+Math.random()*.56,p.faultSound.pan)
     nextArc=t+2.6+Math.random()*2
   }
   if(s.leak&&nextGroan<t&&p.ambience){
     tone(92,52,2.65,.052,'triangle',0,.62)
     tone(170,139,1.92,.038,'sine',.25,.41)
     noise(730,238,3,.13,.37,'bandpass')
     nextGroan=t+6.4+Math.random()*4
   }
   if(inside&&p.ambience&&nextChirp<t&&!s.alert){
     if(p.deck===1&&p.x< -3&&p.z>23)tone(813,805,.22,.036)
     if(p.deck===3){tone(1136,886,.54,.019);tone(1197,882,.42,.014,'sine',.17)}
     if(p.deck===4)noise(484,220,1.34,.11)
     if(p.deck===5)tone(156,82,.84,.042,'triangle')
     if(p.deck===6)tone(1310,1290,.12,.012)
     if(p.deck===12)noise(300,120,1.8,.1)
     if(p.deck===13)noise(150,90,2.2,.14)
     nextChirp=t+(p.deck===1?1.38:3.7)
   }
   if(reactor){
     const nearCore=inside&&p.deck===2?Math.max(0,1-Math.hypot(p.x,p.z-19.58)/20):0
     slide(reactor.level.gain,p.ambience?nearCore*(.26+.16*rate):0,.24)
     slide(reactor.src.playbackRate,.83+rate*.28,.24)
   }
   if(rumble){
     const level=(p.docked||p.landed?.051:inside?acoustics[p.deck][0]:.3)+rate*.39+(p.airborne?.29:0)
     const jump=p.trip?.type==='jump'?Math.sin(p.trip.fraction*Math.PI)**2:0
     slide(rumble.level.gain,p.ambience?level+.38*jump:0,.34)
     slide(rumble.src.playbackRate,.92+rate*.26+jump*.81+(p.trip?.17:0)+.018*Math.sin(t*.71),.35)
   }
   slide(echo.gain,inside?acoustics[p.deck][1]:.02,.17)
   for(let [i,o] of bed.entries()){
     slide(o.osc.frequency,o.f*(1+rate*.33+(p.trip?.61:0))+.67*Math.sin(t*.64+i),.28)
     slide(o.g.gain,p.ambience?[.048,.029,.014,.005][i]*(.7+rate*1.4+(p.deck===2&&!p.out?.74:0))*(p.landed?.47:1):0,.24)
   }
   slide(windowAir.lowpass.frequency,380+(p.airborne?900:0)+rate*1200+(emergency?1750:0),.3)
   slide(windowAir.ga.gain,p.ambience?.033+(p.airborne?.12:0)+rate*.036+(p.ground?.123:0)+(p.deck===4&&p.openBay&&inside?.07:0)+severity*.113+(p.gale||0)*.3:0,.3)
 }
 // A sound from a disaster: recorded, at its own strength, with a little variety.
 function cue(name,gain=1,pan=0){if(!disasters.includes(name)){sound(name,pan);return}if(p.sound&&!muted)sample(name,.8*gain,.94+Math.random()*.12,pan)}
 return {sound,cue,audition,create,unlock,update,volume,pause(on){muted=on;volume()}}
}
