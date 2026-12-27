// Where the picture ends and the helm begins. In the full view the picture has the whole page, and the
// controls lie over it. Held like a clamshell the page has two halves: the picture stands above the fold
// and the helm lies below. Sizes are in the page's own points. Nothing here touches the page.
import {clamp} from './ship.js'
import {hurt,fighting} from './hud.js'
const {round,abs}=Math

export const layouts={full:'Full view',clam:'Clamshell',fold:'When folded'}
// Two halves need a page that stands up. Lying down there is no height to share.
export const upright=(wide,high)=>high>=500&&wide<=high*1.12
const least={helm:262,picture:170}
// `glass` is the height of the screen itself. The page may be lower, for a browser keeps its bars at the
// top, but both end at the same edge below, so the fold lies half the glass up from there. `fold` is its
// place from the top of the page, where the browser knows it. `own` is how high the captain has set the helm.
// The answer: what kind of helm there is room for, how large the picture is, and how high helm and hinge are.
export function divide({wide,high,glass=high,wish='full',folded=false,fold=null,own=null}){
 const can=upright(wide,high),home=fold?high-fold:clamp(glass/2,high*.46,high*(wide<560?.56:.58))
 if(!can||wish==='full'||wish==='fold'&&!folded)return {kind:'',can,view:{wide,high},low:0,bar:0,home}
 const bar=wide<560?12:16,low=round(clamp(own??home,least.helm,high-least.picture)-bar/2)
 return {kind:wide>=560&&low>=400?'console':'slim',can,view:{wide,high:high-low-bar},low,bar,home}
}
// The hinge falls into the real fold when it comes near it.
export const snapped=(line,home)=>abs(line-home)<9?home:line

// ---- The second display: the ship's instruments, one at a time.
export const pages={flight:'Flight',tactical:'Tactical',engine:'Drive',damage:'Ship',map:'Map'}
// The page the moment calls for. In the air the pilot keeps the flight panel, whatever else is wrong.
const danger=s=>hurt(s)||Object.keys(s.hazards).length>0
export const calls=(s,p)=>p.walk&&!p.ground?'map':p.airborne?'flight':fighting(s)?'tactical':danger(s)?'damage':'flight'
// A page the captain has picked stays until the moment calls for another.
export const pageOf=(auto,pin)=>pin?.during===auto?pin.page:auto
