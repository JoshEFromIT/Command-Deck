// How large the picture is drawn, so that the game keeps up with the screen. The size is the one
// thing that changes on the way: everything else that costs time is built into the shaders, and
// making those anew is itself a stop that the player sees. Pure arithmetic, so that the tests can
// play it on a slow phone.
const goal=1/60,{min,max,sqrt,round}=Math
export function pacer({size:start=1,floor=.55}={}){
 let size,lean,hold,span,frames,late,stops,good,patience,grown,low
 const fresh=()=>{span=frames=late=stops=0}
 const pace={
   get size(){return size},
   // Even the smallest picture is too much: the last resort is to do without the lens and the shadows.
   get lean(){return lean},
   reset(from=start){size=from;lean=false;hold=2;good=low=0;patience=6;grown=1e3;fresh();return pace},
   // After loading or a cut, the first moments say nothing about the ones that follow.
   settle(sec=1){hold=max(hold,sec);fresh()},
   // One frame took `dt` seconds. True when the picture has to be set up for another size.
   step(dt){
     grown+=dt;if(hold>0){hold-=dt;return false}
     // One long stop is something being fetched or built. Only when most frames are like that is
     // the machine itself too slow, and then there is no point in going down step by step.
     if(dt>.12){if(++stops<6||stops<frames)return false;size=floor;lean=true;hold=2;fresh();return true}
     span+=dt;frames++;if(dt>goal*1.3)late++
     if(span<1.2)return false
     const share=late/frames,mean=span/frames,took=span;fresh()
     if(share>.22){
       // A larger picture that could not be kept up is not tried again for a good while.
       good=0;if(grown<12)patience=min(240,patience*3)
       if(size>floor){size=max(floor,round(size*min(.93,max(.8,sqrt(goal/mean)))*50)/50);hold=.4;return true}
       if(lean||++low<3)return false
       lean=true;hold=2;return true
     }
     low=0;good=share<.03?good+took:0
     if(good<patience||size>=1)return false
     size=min(1,round(size*50+4)/50);good=grown=0;hold=.4;return true
   }
 }
 return pace.reset()
}
// Thousandths of a second for the deck ahead in a frame that took `dt` seconds. Long frames give
// more, so that a slow machine has it ready after about the same time as a quick one.
export const share=dt=>min(40,max(5,dt*300))
// Which of the screen's calls for a picture to answer. A phone may ask for 120 a second: sixty even
// ones look better than ninety uneven ones, and they keep it cool.
export function beat(){
 let last=-1e9
 return (ms,capped)=>{if(capped&&ms-last<10.5&&ms>=last)return false;last=ms;return true}
}
