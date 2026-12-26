// Which HUD panels are put away. State lives in one Set, the page reflects it as classes on
// the body, and the choice is remembered between visits.
export const holograms=['engine','flight','tactical']
export const panels=['readings','rack','thrust',...holograms]
const name='meridian.hud.v2'
// `single` answers whether there is room for only one hologram at a time, as on a phone.
export function folding(root,storage,single=()=>false){
 let folded=new Set()
 try{folded=new Set(JSON.parse(storage?.getItem(name)||'[]').filter(k=>panels.includes(k)))}catch{}
 const all=()=>panels.every(k=>folded.has(k)||single()&&holograms.includes(k)&&holograms.every(h=>folded.has(h)))
 const only=k=>{for(const h of holograms)h===k?folded.delete(h):folded.add(h)}
 function show(){
   if(single()&&holograms.filter(k=>!folded.has(k)).length>1)only('flight')
   const clear=all()
   for(const k of panels)root.classList.toggle('fold-'+k,folded.has(k))
   root.classList.toggle('fold-all',clear)
   for(const b of root.querySelectorAll?.('[data-fold]')||[]){
     const k=b.dataset.fold,shut=k==='all'?clear:folded.has(k)
     b.setAttribute('aria-expanded',String(!shut));b.setAttribute('aria-label',(shut?'Show ':'Dismiss ')+b.dataset.title)
   }
 }
 const keep=()=>{try{storage?.setItem(name,JSON.stringify([...folded]))}catch{};show();return folded.size}
 show()
 return {
   refresh:show,has:k=>folded.has(k),get size(){return folded.size},
   // One panel, or with no name all of them: anything still open closes, otherwise all return.
   toggle(k){
     if(!k)folded=all()?new Set():new Set(panels)
     else if(!folded.has(k))folded.add(k)
     else if(single()&&holograms.includes(k))only(k)
     else folded.delete(k)
     return keep()
   },
   // Brings a hologram forward where only one fits, unless the captain has cleared them all.
   focus(k){if(single()&&holograms.some(h=>!folded.has(h))){only(k);keep()}}
 }
}
