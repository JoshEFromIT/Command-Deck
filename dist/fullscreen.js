// The whole screen for the picture. Browsers differ in what they let a page do, so the game asks
// instead of guessing from the name of the device. Where a page may take the screen there is a
// switch for it. An iPhone keeps that to itself: there the game shows the steps that put Safari's
// bars away. Started from the Home Screen it has the screen already, and nothing needs doing.
export function wayOf({able,alone,fingers,apple}){
 return able?'switch':alone?'whole':fingers?apple?'steps':'':'keys'
}
// On an iPad a quick pull downward leaves full screen, whatever the page may want, and pulling the
// stick or the lever back is exactly that. Nobody asked to leave, so the next tap takes the screen
// back. Leaving twice in a row is meant. `torn` is when the browser last took a grip away.
export const slipped=(torn,left,before)=>left-torn<4000&&left-before>9000
// Are bars standing in the picture's way? A phone may tell the size of its glass lying down or
// standing up, whichever way it is held, so the longer side is compared with the longer.
export function cramped(wide,high,glass){
 const [short,long]=[Math.min(...glass),Math.max(...glass)]
 return short>0&&high<(wide>high?short:long)*.86
}

export const wayHere=()=>{
 const d=document,e=d.documentElement
 return wayOf({able:!!(e.requestFullscreen||e.webkitRequestFullscreen)&&!!(d.fullscreenEnabled||d.webkitFullscreenEnabled),alone:navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,
   fingers:matchMedia('(pointer:coarse)').matches,apple:/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent)})
}

// What to do where the page has no say. ui.js turns this into the page behind Full screen.
export const steps={
 steps:[
  ['In Safari',['Tap Page Menu in the address bar.','Tap Hide Toolbar.'],'Tap the small address that stays behind to bring the toolbar back.'],
  ['From the Home Screen',['Page Menu, Share, Add to Home Screen.','Leave Open as Web App on, and tap Add.','Start the game from the new icon.'],'If the icon opens another page, use the first way.']
 ],
 keys:[['On this computer',['Press F11, or Control, Command and F on a Mac.'],'The same keys bring the window back.']],
 whole:[['Nothing to do',['The game has the whole screen already.'],'']]
}

// `store` keeps the wish for the next visit, `told` hears how the picture came and went:
// 'whole', 'left' when the captain left on purpose, 'slipped' when a thumb did it.
export function fullscreen({wish,store,told}){
 const root=document.documentElement,ask=root.requestFullscreen||root.webkitRequestFullscreen,leave=document.exitFullscreen||document.webkitExitFullscreen,way=wayHere()
 const whole=()=>!!(document.fullscreenElement||document.webkitFullscreenElement),clock=()=>performance.now()
 // Browsers grant it only in answer to a hand, and not all of them count the same moment of a tap.
 // While it is owed, every sign of a hand asks once more, a few times at most.
 let want=way==='switch'&&wish,owed=want?4:0,was=false,torn=-1e9,slip=-1e9,asked=-1e9
 function claim(){
   if(!want||!owed||whole())return
   owed--;asked=clock()
   try{ask.call(root,{navigationUI:'hide'})?.catch?.(()=>{})}catch{}
 }
 function changed(){
   const on=whole();if(on===was)return
   was=on;asked=clock();document.body.classList.toggle('whole',on)
   // With this Esc opens the settings as it always does, and only holding it leaves. Few browsers can.
   if(on){owed=0;navigator.keyboard?.lock?.(['Escape'])?.catch?.(()=>{});told('whole');return}
   navigator.keyboard?.unlock?.()
   if(!want){told('');return}
   if(slipped(torn,asked,slip)){slip=asked;owed=4;told('slipped')}
   else{want=false;store(false);told('left')}
 }
 if(way==='switch'){
   for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,changed)
   for(const e of ['click','pointerup','keydown'])addEventListener(e,claim)
   addEventListener('pointercancel',e=>{if(e.target.closest?.('#stick,#gate'))torn=clock()},true)
 }
 return {
   way,whole,
   // Going in and out, some browsers take the page for left for a moment.
   get moving(){return clock()-asked<1600},
   toggle(){
     if(whole()){want=false;store(false);owed=0;leave.call(document);return}
     want=true;store(true);owed=4;claim()
   }
 }
}
