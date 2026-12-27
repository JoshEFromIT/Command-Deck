// How smoothly the game runs, for the player to read off: frames a second, the longest wait between
// two of them, which is what the eye notices, and how much of each frame the game itself needs. If
// that is little and the rate is low all the same, it is the graphics chip that cannot keep up.
// Says something new once a second.
export function meter(){
 let from=0,last=0,count=0,worst=0,busy=0
 return {
   // The game was at work for `ms` of the frame that has just been drawn.
   worked(ms){busy+=ms},
   read(ms){
     if(last){count++;worst=Math.max(worst,ms-last)}else from=ms
     last=ms;const span=ms-from;if(span<1000)return null
     const said={rate:Math.round(count*1000/span),worst:Math.round(worst),work:Math.round(busy/Math.max(1,count)*10)/10};from=ms;count=worst=busy=0;return said
   }
 }
}
