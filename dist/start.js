// The first thing to arrive, long before the game. It sends for the pictures of the first view, shows
// how far everything has come, and on a phone whose browser keeps its bars up it says how to put
// them away.
import {wayHere,cramped} from './fullscreen.js'
import {supply,soon,open} from './supply.js'
open()
const load=document.getElementById('load'),line=load.querySelector('i'),note=load.querySelector('small')
const files=document.querySelectorAll('link[rel=modulepreload]').length||1
// `made` is how much of the first picture is ready, from none to one. The game says so (game.js).
export const start={made:0}
const clock=setInterval(()=>{
 if(load.hidden)return clearInterval(clock)
 const code=Math.min(1,performance.getEntriesByType('resource').filter(e=>/\.js(\?|$)/.test(e.name)).length/files),{here,all}=supply.tally(soon.first)
 const share=.4*code+.3*here/Math.max(1,all)+.3*start.made
 line.style.transform='scaleX('+share.toFixed(3)+')';if(!load.dataset.said)note.textContent=(start.made?'Preparing the ship':'Starting bridge systems')+' · '+Math.round(share*100)+' %'
},120)

const key='meridian.advice',told=()=>{try{return +localStorage.getItem(key)||0}catch{return 9}}
if(wayHere()==='steps'&&cramped(innerWidth,innerHeight,[screen.width,screen.height])&&told()<4){
 document.querySelector('#load p').textContent='For a larger picture in Safari: Page Menu, then Hide Toolbar'
 try{localStorage.setItem(key,told()+1)}catch{}
}
