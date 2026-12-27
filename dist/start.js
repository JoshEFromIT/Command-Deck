// The first thing to arrive, long before the game: it has the title screen to itself while the rest
// is fetched. On a phone whose browser keeps its bars up it says how to put them away.
import {wayHere,cramped} from './fullscreen.js'
const key='meridian.advice',told=()=>{try{return +localStorage.getItem(key)||0}catch{return 9}}
if(wayHere()==='steps'&&cramped(innerWidth,innerHeight,[screen.width,screen.height])&&told()<4){
 document.querySelector('#load p').textContent='For a larger picture in Safari: Page Menu, then Hide Toolbar'
 try{localStorage.setItem(key,told()+1)}catch{}
}
