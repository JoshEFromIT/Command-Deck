// What a finger means. A page is told about presses, moves and lifts; the game wants taps. The
// browser's own clicks will not do for fingers: Safari sends one only to what it takes to be
// clickable, which a slice of the wheel or a star on the chart is not, and none at all when
// something on the page appears or goes while the finger is down. So a tap is read from the finger
// itself, and the click that may follow is recognised as its echo. Nothing here touches the page.
export const slop=14                  // how far, in points, a finger may wander and still be tapping
export const linger=.22               // seconds on the Orders button before the wheel opens under the finger
export function taps(now=()=>performance.now()){
 const held=new Map(),due=[]
 const expect=(x,y)=>{due.push({x,y,t:now()});if(due.length>4)due.shift()}
 return {
  press(id,x,y,what){held.set(id,{x,y,what})},
  move(id,x,y){const h=held.get(id);if(h&&Math.hypot(x-h.x,y-h.y)>slop)held.delete(id)},
  // What was tapped, if this was a tap.
  lift(id,x,y){const h=held.get(id);held.delete(id);if(!h||Math.hypot(x-h.x,y-h.y)>slop)return null;expect(x,y);return h.what},
  drop(id){held.delete(id)},
  clear(){held.clear()},
  // A gesture ended here that was dealt with elsewhere.
  note:expect,
  // Is this click only what the browser makes of a tap that has been dealt with? Each tap has one.
  // While the page is busy it can take seconds to come, and by then something else lies there.
  echo(x,y){const i=due.findIndex(q=>now()-q.t<6000&&Math.hypot(x-q.x,y-q.y)<slop*2);due.splice(0,i+1);return i>=0},
  // From here on the clicks are a mouse's own.
  mouse(){due.length=0}
 }
}
// The stick stands wherever the thumb comes down near it, so landing beside its middle is not a
// jerk, and it trails a thumb that runs past its rim, but never far from home. Offsets are from home.
const within=(x,y,far)=>{const r=Math.hypot(x,y),k=r>far?far/r:1;return [x*k,y*k]}
export function under([bx,by],x,y,reach,roam=38){
 const dx=x-bx,dy=y-by,r=Math.hypot(dx,dy),over=r>reach?(r-reach)/r:0
 return within(bx+dx*over,by+dy*over,roam)
}
// How far the stick is pushed: nothing right at the middle, gentle at first, everything at the rim.
export function deflect(x,y,reach){
 const r=Math.hypot(x,y),n=Math.min(1,Math.max(0,r/reach-.07)/.93);if(!n)return [0,0]
 const k=(.45*n+.55*n*n)/r;return [x*k,y*k]
}
// Choosing on the wheel with one finger, or with the mouse button down: touch lights an order up,
// sliding goes on to the next, lifting gives it. In the middle nothing is chosen. `where` says what
// lies under a point: 'order', 'hub' or 'outside'. The answer is what is to be done, if anything.
export function chooser(where){
 let own=null
 return {
  get busy(){return own!==null},
  begin(id,x,y,from){own={id,from:from||where(x,y),at:[x,y]}},
  move(id,x,y){if(own?.id===id)where(x,y)},
  end(id,x,y){
   if(own?.id!==id)return ''
   const {from}=own,to=where(x,y);own=null
   // Held on the button and let go without going anywhere: the wheel stays open for a second look.
   return to==='order'?'accept':from!=='button'&&from!=='order'&&to===from?'close':''
  },
  drop(id){if(id===undefined||own?.id===id)own=null}
 }
}
