// How smoothly the game runs, for the player to read off: frames a second, and the longest wait
// between two of them, which is what the eye notices. Says something new once a second.
export function meter(){
 let from=0,last=0,count=0,worst=0
 return ms=>{
   if(last){count++;worst=Math.max(worst,ms-last)}else from=ms
   last=ms;const span=ms-from;if(span<1000)return null
   const said={rate:Math.round(count*1000/span),worst:Math.round(worst)};from=ms;count=0;worst=0;return said
 }
}
