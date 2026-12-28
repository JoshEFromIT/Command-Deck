import {clamp} from './ship.js'
import {taps,chooser,linger,under,deflect} from './touch.js'
import {housing,push} from './lever.js'
export const bindings=['accept','back','lock','systems','minus','plus','aim','fire','view','pause','torpedo','jump','boost','auto','deck','orders']
export const padName=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','D▲','D▼','D◀','D▶']
export const keys={KeyN:'missions',KeyO:'dock',KeyH:'nav',KeyC:'cruise',KeyU:'land',ShiftLeft:'brisk',Digit4:'floor-3',Digit5:'floor-4',Digit6:'floor-5',Digit1:'floor-0',Digit2:'floor-1',Digit3:'floor-2',Digit7:'floor-6',Digit8:'floor-7',Digit9:'floor-8',KeyZ:'torpedo',KeyE:'accept',KeyB:'back',KeyX:'lock',KeyY:'systems',KeyQ:'minus',KeyR:'plus',KeyL:'aim',Space:'fire',KeyV:'view',Escape:'pause',KeyJ:'jump',KeyP:'boost',KeyF:'auto',KeyM:'deck',KeyT:'drill',KeyG:'gear',KeyK:'heatshield',Comma:'yawl',Period:'yawr',Semicolon:'rise',Slash:'sink',Enter:'accept',ArrowUp:'up',ArrowDown:'down',KeyI:'display',Backslash:'layout',Digit0:'goto',Equal:'nearer',Minus:'farther',NumpadAdd:'nearer',NumpadSubtract:'farther',Tab:'orders',Backspace:'idle'}
// What is printed on a key, for the help page and the hints on buttons.
const caps={Comma:',',Period:'.',Semicolon:';',Slash:'/',Equal:'=',Minus:'−',NumpadAdd:'=',NumpadSubtract:'−',ShiftLeft:'Shift',Escape:'Esc',ArrowUp:'Arrows',ArrowDown:'Arrows',Backspace:'⌫',Backslash:'\\'}
export const keyName=code=>caps[code]||code.replace(/^(Key|Digit)/,'')
// Xbox controllers on a Mac can arrive in a raw, non-standard order when the browser does not
// recognise the pad. The HID layer puts the sticks and triggers on different axes and the D-pad
// on a hat; recent pads also use the sparse face/shoulder/stick button layout. Put those back
// into the standard layout before reading buttons, so the same bindings work everywhere.
const xboxPad=g=>/xbox|microsoft|xinput|vendor:\s*045e\b|045e[-:]0?b4[ef]\b/i.test(g?.id||'')
const nanoPad=g=>/0b4[ef]\b/i.test(g?.id||'')
const macDesktop=typeof navigator!=='undefined'&&/Macintosh|Mac OS X/.test(navigator.userAgent||'')&&!(navigator.maxTouchPoints>1)
const button=(pressed=false,value=pressed?1:0)=>({pressed,value})
const axis=(g,i,fallback=0)=>{const v=g?.axes?.[i];return Number.isFinite(v)?v:fallback}
const raw=(g,i)=>g?.buttons?.[i]||button()
const any=(...list)=>{const value=Math.max(0,...list.map(b=>Math.max(0,b?.value||0,b?.pressed?1:0)));return button(list.some(b=>b?.pressed)||value>.5,value)}
const trigger=v=>{const x=clamp((v+1)/2,0,1);return button(x>.5,x)}
const triggerAt=(g,i)=>trigger(axis(g,i,-1))
function hat(dir){
 const up=dir!==0&&((dir>=-1&&dir<-.7)||(dir>=.95&&dir<=1)),right=dir!==0&&dir>=-.75&&dir<-.1
 const down=dir!==0&&dir>=-.2&&dir<.45,left=dir!==0&&dir>=.4&&dir<=1
 return [button(up),button(down),button(left),button(right)]
}
function dpadAxes(g,xa,ya){
 const x=axis(g,xa),y=axis(g,ya),on=v=>v>=-1&&v<=1
 return [button(on(y)&&y<-.5),button(on(y)&&y>.5),button(on(x)&&x<-.5),button(on(x)&&x>.5)]
}
const sparse=(g,lt,rt,pad)=>[
 raw(g,0),raw(g,1),raw(g,3),raw(g,4),raw(g,6),raw(g,7),triggerAt(g,lt),triggerAt(g,rt),
 any(raw(g,10),raw(g,16)),raw(g,11),raw(g,13),raw(g,14),...pad,raw(g,12)
]
export function naturalPad(g,mac=macDesktop){
 if(!g||g.mapping==='standard'||!xboxPad(g))return g
 const n=g.buttons?.length||0,a=g.axes?.length||0
 if(a<=4&&n>=16)return g
 // Recent Xbox pads use sparse buttons: A/B on 0/1, X/Y on 3/4, shoulders on 6/7, View/Menu
 // on 10/11, Xbox on 12 and the stick clicks on 13/14.
 if(n>=14&&a>=9){
   const nano=nanoPad(g)
   // Xbox One / Series Bluetooth: right stick is on 2 and 5, triggers on 3 and 4.
   // Xbox Nano / raw HID on a Mac: sticks are on 0..3, triggers on 4 and 5.
   const axes=nano?[axis(g,0),axis(g,1),axis(g,2),axis(g,3)]:[axis(g,0),axis(g,1),axis(g,2),axis(g,5)]
   return {axes,buttons:sparse(g,nano?4:3,nano?5:4,hat(axis(g,9)))}
 }
 // Compact raw HID (Nano on Linux / ChromeOS): sticks on 0..3, triggers on 5 and 4, and the
 // D-pad as two axes on 6 and 7. On a Mac HID the trigger axes stay in Brake/Accelerator order.
 if(n>=14&&a===8){
   const lt=mac?4:5,rt=mac?5:4
   return {axes:[axis(g,0),axis(g,1),axis(g,2),axis(g,3)],buttons:sparse(g,lt,rt,dpadAxes(g,6,7))}
 }
 // Older Xbox One S: face and shoulders are already standard; triggers are on 2 and 5,
 // right stick on 3 and 4, View/Menu/stick clicks on 6..9 and the D-pad is a hat on 9.
 if(a>=9&&n>=10)return {axes:[axis(g,0),axis(g,1),axis(g,3),axis(g,4)],buttons:[
   raw(g,0),raw(g,1),raw(g,2),raw(g,3),raw(g,4),raw(g,5),triggerAt(g,2),triggerAt(g,5),
   raw(g,6),raw(g,7),raw(g,8),raw(g,9),...hat(axis(g,9)),raw(g,10)
 ]}
 // Xbox 360 and older raw HID: triggers are axes 2 and 5, right stick is on 3 and 4, and the
 // D-pad, Start and Back are buttons.
 if(a>=5&&n>=14)return {axes:[axis(g,0),axis(g,1),axis(g,3),axis(g,4)],buttons:[
   raw(g,0),raw(g,1),raw(g,2),raw(g,3),raw(g,4),raw(g,5),triggerAt(g,2),triggerAt(g,5),
   raw(g,9),raw(g,8),raw(g,6),raw(g,7),raw(g,11),raw(g,12),raw(g,13),raw(g,14),raw(g,10)
 ]}
 return g
}
export function readPad(g,prev,dz){
 g=naturalPad(g)
 const axes=Array.from(g?.axes||[],v=>Math.abs(v)<=dz?0:Math.sign(v)*(Math.abs(v)-dz)/(1-dz))
 const held=Array.from(g?.buttons||[],b=>b.pressed||b.value>.35)
 const presses=[]
 held.forEach((v,i)=>{if(v&&!prev[i]&&bindings[i])presses.push(i)})
 const pull=i=>{const b=g?.buttons?.[i];return b?clamp(b.value||(b.pressed?1:0),0,1):0}
 return {axes,held,presses,left:pull(6),right:pull(7),active:axes.some(Boolean)||held.some(Boolean)}
}
export const gateSetting=(pos,top,height)=>10*Math.round(clamp((1-(pos-top)/height)*10,0,10))
// Where a drag looks around: the picture itself, and the pad and the display below the fold. There the thumb has less room, so the view goes further.
const looks=e=>e.target.id==='world'?'world':e.target.closest('[data-look]')?.id,rate=on=>on==='world'?.006:.0095
// Buttons that act for as long as they are held.
const holds=['fire','missile','torpedo','minus','plus','burn','yawl','yawr','rise','sink'],triggers=['fire','missile','torpedo']
export function controls(ui){
 let down={},prior=[],mouse=null,start=null,seat='',joy=[0,0],lastStep=0,mode=false,prevAxis=0,waiting=false
 const gate=document.getElementById('gate'),travel=document.getElementById('travel'),number=document.getElementById('power')
 const drive=document.getElementById('hyper')
 let dragged=null,gated=false
 const touches=new Map();let spread=0
 // Fingers: what each one is tapping, and the one that is choosing on the wheel.
 const tapping=taps(),choice=chooser((x,y)=>ui.reach(x,y)),aiming=new Map();let brewing=null,rolled=-1e9
 const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 function shift(e,fresh=false){
   const b=travel.getBoundingClientRect();if(!b.height)return
   // Over the ridge above full thrust the lever enters the hyperdrive gate; easing it back out stands the drive down.
   const up=(b.top-e.clientY)*housing.wide/gate.offsetWidth
   if(fresh)gated=up>0&&ui.gated()
   const {past,at}=push(up,!drive.disabled,gated)
   if(past!==gated){gated=past;ui.hyper(past)}
   ui.lever(clamp(1-(e.clientY-b.top)/b.height,0,1),gateSetting(e.clientY,b.top,b.height),{fresh,beyond:up>0?at:null})
 }
 gate.onpointerdown=e=>{
   // The number at the foot of the housing is there to be read.
   if(dragged!==null||ui.inMenu()||e.clientY>number.getBoundingClientRect().top)return
   ui.unlock();dragged=e.pointerId;gate.setPointerCapture(dragged);shift(e,true)
   e.preventDefault()
 }
 gate.onpointermove=e=>{if(e.pointerId===dragged)shift(e)}
 gate.onlostpointercapture=()=>{dragged=null;gated=false;ui.lever(null)}
 gate.onkeydown=e=>{
   const current=Number(gate.getAttribute('aria-valuenow'))
   const options={Home:0,End:100,ArrowUp:current+10,ArrowRight:current+10,ArrowDown:current-10,ArrowLeft:current-10,PageUp:current+20,PageDown:current-20}
   if(e.code in options){e.preventDefault();e.stopPropagation();ui.unlock();ui.thrust(clamp(options[e.code]))}
 }
 const stick=document.getElementById('stick'),nub=stick.firstElementChild;let hand=null
 function switchTo(pad){
   if(pad===mode)return
   mode=pad;document.body.classList.toggle('pad',pad);ui.pad(pad)
 }
 function reset(){down={};touches.clear();tapping.clear();choice.drop();aiming.clear();brewing=null;mouse=start=dragged=null;lastStep=0;letGo()}
 function press(action){
   down[action]=true;ui.action(action)
 }
 addEventListener('keydown',e=>{
   if(e.altKey&&e.code==='Enter'){e.preventDefault();if(!e.repeat)ui.action('fullscreen');return}
   if(e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab'&&ui.reading())return     // Tab moves the focus in a menu
   const act=keys[e.code]||e.code
   if(keys[e.code]||e.code.startsWith('Arrow'))e.preventDefault()
   if(e.repeat)return
   switchTo(false);ui.unlock();press(act)
 })
 addEventListener('keyup',e=>delete down[keys[e.code]||e.code])
 addEventListener('blur',()=>{reset();ui.pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();ui.pause()}})
 addEventListener('pointerdown',e=>{
   switchTo(false);ui.unlock();ui.stir()
   if(e.pointerType==='mouse')tapping.mouse()
   const btn=e.target.closest('button,[data-act]'),act=btn?.dataset.act,pane=!btn&&looks(e)
   if(ui.onWheel()&&!btn){if(!choice.busy)choice.begin(e.pointerId,e.clientX,e.clientY);return}
   if(btn&&holds.includes(act)){
     btn.setPointerCapture(e.pointerId);press(act)
     btn.onlostpointercapture=()=>{delete down[act]}
     if(e.pointerType!=='mouse'&&triggers.includes(act))aiming.set(e.pointerId,e)
   }else if(e.pointerType!=='mouse'&&(!pane||ui.inMenu())&&performance.now()-rolled>90){     // a touch that stops a rolling list is not a tap
     tapping.press(e.pointerId,e.clientX,e.clientY,e.target)
     if(act==='orders')brewing={id:e.pointerId,t:performance.now()}
   }
   if(pane&&!ui.inMenu()){
     touches.set(e.pointerId,e);e.target.setPointerCapture(e.pointerId);seat=pane
     // A second finger turns the drag into a pinch until both are lifted.
     if(touches.size===2){spread=gap();mouse=start=null}
     else if(touches.size===1)start=mouse=e
   }
 })
 // What a tap, a click or the Enter key on a control does.
 function pressed(target,held){
   const channel=target.closest('[data-zone]')?.dataset.zone
   if(channel){ui.action('select-'+channel);return}
   const act=target.closest('button,[data-act]')?.dataset.act
   if(act){if(!holds.includes(act)||!held)ui.action(act)}
   else if(ui.reading()&&['overlay','world'].includes(target.id))ui.action('close')     // beside the menu, or in the picture above it
 }
 addEventListener('click',e=>{if(!e.detail||!tapping.echo(e.clientX,e.clientY))pressed(e.target,!!e.detail)})
 addEventListener('pointermove',e=>{
   ui.stir()
   if(e.pointerType==='mouse'&&!e.buttons)ui.hover?.(...e.target.id==='world'?[e.clientX,e.clientY]:[null])
   tapping.move(e.pointerId,e.clientX,e.clientY);choice.move(e.pointerId,e.clientX,e.clientY)
   if(touches.has(e.pointerId))touches.set(e.pointerId,e)
   // The thumb that holds a trigger aims it as well.
   const a=aiming.get(e.pointerId);if(a){ui.sweep(e.clientX-a.clientX,e.clientY-a.clientY);aiming.set(e.pointerId,e)}
   if(touches.size===2){const now=gap();if(spread>8&&now>8)ui.zoom(spread/now);spread=now;return}
   if(mouse?.pointerId===e.pointerId){if(start&&Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>8)start=null;const k=rate(seat);ui.look((e.clientX-mouse.clientX)*k,(e.clientY-mouse.clientY)*k);mouse=e}
 })
 // Wheels report lines or pixels, and a trackpad pinch arrives as a wheel with ctrl held.
 addEventListener('wheel',e=>{
   if(ui.inMenu()||!looks(e))return
   e.preventDefault();ui.zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-120,120)*(e.ctrlKey?.011:.0016)))
 },{passive:false})
 for(let type of ['pointerup','pointercancel'])addEventListener(type,e=>{
   touches.delete(e.pointerId);aiming.delete(e.pointerId);if(brewing?.id===e.pointerId)brewing=null
   const lifted=type==='pointerup'
   if(lifted&&e.pointerType!=='mouse')ui.unlock()       // Safari lets sound begin when a finger leaves the glass, not when it lands
   if(choice.busy){if(lifted){const order=choice.end(e.pointerId,e.clientX,e.clientY);if(e.pointerType!=='mouse')tapping.note(e.clientX,e.clientY);if(order)ui.action(order)}else choice.drop(e.pointerId)}
   if(lifted){const on=tapping.lift(e.pointerId,e.clientX,e.clientY);if(on?.isConnected)pressed(on,true)}else tapping.drop(e.pointerId)
   if(e.pointerId===mouse?.pointerId){
   if(start&&type==='pointerup')ui.tap(e.clientX,e.clientY,seat)
   mouse=start=null
 }})
 for(const type of ['gesturestart','gesturechange'])addEventListener(type,e=>e.preventDefault(),{passive:false})
 // A long press belongs to the game, not to a menu of the browser's.
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('scroll',()=>{rolled=performance.now()},{capture:true,passive:true})
 // Safari takes a drag from the edge of the glass for a page turn, and shows nothing as pressed
 // until someone listens for touches.
 for(const e of ['world','stick','gate','pad','screen'].map(id=>document.getElementById(id)))e.addEventListener('touchstart',t=>{if([...t.changedTouches].some(o=>o.clientX<34||o.clientX>innerWidth-34))t.preventDefault()},{passive:false})
 document.addEventListener('touchstart',()=>{},{passive:true})
 stick.onpointerdown=e=>{
   if(hand)return
   const b=stick.getBoundingClientRect();hand={id:e.pointerId,x:b.x+b.width/2,y:b.y+b.height/2,reach:b.width*.38,at:[0,0]}
   hand.at=under(hand.at,e.clientX-hand.x,e.clientY-hand.y,0)
   stick.setPointerCapture(e.pointerId);stick.classList.add('held');steer(e)
 }
 stick.onpointermove=e=>{if(e.pointerId===hand?.id)steer(e)}
 stick.onlostpointercapture=e=>{if(e.pointerId===hand?.id)letGo()}
 function steer(e){
   const {reach}=hand,x=e.clientX-hand.x,y=e.clientY-hand.y,at=hand.at=under(hand.at,x,y,reach),dx=x-at[0],dy=y-at[1],k=Math.min(1,reach/(Math.hypot(dx,dy)||1))
   joy=deflect(dx,dy,reach);stick.style.translate=at.map(v=>v.toFixed(1)+'px').join(' ');nub.style.transform='translate(calc('+(dx*k).toFixed(1)+'px*var(--throw,1)),calc('+(dy*k).toFixed(1)+'px*var(--throw,1)))'
 }
 function letGo(){hand=null;joy=[0,0];stick.classList.remove('held');stick.style.translate='none';nub.style.transform='none'}
 return {reset,read(dt,dz){
   // A finger that stays on the Orders button opens the wheel under itself, and can slide on to an order.
   if(brewing&&performance.now()-brewing.t>linger*1000){const {id}=brewing;brewing=null;tapping.drop(id);if(!ui.inMenu()){ui.action('orders');choice.begin(id,0,0,'button')}}
   let g
   try{g=Array.from(navigator.getGamepads()).find(v=>v?.connected)}catch{}
   if(!g&&mode){switchTo(false);reset();ui.pause()}
   const {axes:a,held:b,presses,active,left,right}=readPad(g,prior,dz)
   if(active)switchTo(true)
   for(let i of presses)ui.action(ui.inMenu()&&i>=12?['up','down','left','right'][i-12]:bindings[i])
   let axis=Math.abs(a[1])>.65?Math.sign(a[1]):0
   if(axis&&!prevAxis&&ui.inMenu())ui.action(axis<0?'up':'down')
   prevAxis=axis;prior=b
   const key=n=>Number(!!down[n]),lean=(i,j)=>Number(!!b[i])-Number(!!b[j])
   if(ui.inMenu()){
     // The orders wheel is pointed at: by a stick, the D-pad, the arrows or WASD.
     ui.point((a[0]||a[2]||0)+lean(15,14)+key('KeyD')-key('KeyA')+key('ArrowRight')-key('ArrowLeft'),(a[1]||a[3]||0)+lean(13,12)+key('KeyS')-key('KeyW')+key('down')-key('up'))
     waiting=true;return {}
   }
   if(waiting){if(!b[7]&&!b[4]&&!b[5])waiting=false;else return {}}
   const more=down.plus||b[5],less=down.minus||b[4]
   if(more||less){
     if(!lastStep)lastStep=.4
     lastStep-=dt
     if(lastStep<=0){ui.action(more?'plus':'minus');lastStep=.135}
   }else lastStep=0
   ui.look(((a[2]||0)+key('ArrowRight')-key('ArrowLeft'))*dt*1.9,((a[3]||0)+key('down')-key('up'))*dt*1.9)
   return {step:Number(!!more)-Number(!!less),left:mode?left:0,right:mode?right:0,yaw:key('yawr')-key('yawl'),rise:key('rise')-key('sink'),x:clamp((a[0]||joy[0])+key('KeyD')-key('KeyA'),-1,1),y:clamp((a[1]||joy[1])+key('KeyS')-key('KeyW'),-1,1),fire:!!(b[7]||down.fire),missile:!!(down.missile||down.cruise||mode&&b[2]),torpedo:!!(down.torpedo||b[10]),aim:b[6]||down.aim,burn:!!(down.brisk||down.burn)}
 }}
}
