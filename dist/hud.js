// Which HUD panels are tucked away. State lives in one Set, the page reflects it as classes
// on the body, and the choice is remembered between visits.
export const panels=['readings','rack','thrust']
const name='meridian.hud.v1'
export function folding(root,storage){
 let folded=new Set()
 try{folded=new Set(JSON.parse(storage?.getItem(name)||'[]').filter(k=>panels.includes(k)))}catch{}
 function show(){
   for(const k of panels)root.classList.toggle('fold-'+k,folded.has(k))
   root.classList.toggle('fold-all',folded.size===panels.length)
   for(const b of root.querySelectorAll?.('[data-fold]')||[]){
     const k=b.dataset.fold,shut=k==='all'?folded.size===panels.length:folded.has(k)
     b.setAttribute('aria-expanded',String(!shut));b.setAttribute('aria-label',(shut?'Show ':'Minimize ')+b.dataset.title)
   }
 }
 show()
 return {
   get size(){return folded.size},has:k=>folded.has(k),
   // One panel, or with no name all of them: anything still open closes, otherwise all return.
   toggle(k){
     if(k)folded.has(k)?folded.delete(k):folded.add(k)
     else folded=folded.size===panels.length?new Set():new Set(panels)
     try{storage?.setItem(name,JSON.stringify([...folded]))}catch{}
     show();return folded.size
   }
 }
}
