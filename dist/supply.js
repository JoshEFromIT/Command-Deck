// The page's side of the stores: which file a device gets, who unpacks it, and what the first
// picture needs, so that it can be sent for before the game itself has arrived.
import {stores,soon} from './stores.js'
import {pocket} from './pocket.js'
export {soon}
// A phone has a fraction of the memory of a desktop, and fewer pixels to show a picture on.
export const handheld=matchMedia('(pointer:coarse)').matches
const smaller=new Map(Object.entries(pocket).flatMap(([kind,names])=>names.split(' ').map(name=>[name,kind])))
// Phones have an edition of their own of most pictures.
export function edition(file){
 const name=file.slice(file.lastIndexOf('/')+1,file.lastIndexOf('.')),kind=handheld&&smaller.get(name)
 return kind?'assets/pocket/'+name+'.'+kind:file
}
// What has come over the network so far, and how much of it the browser had kept from last time.
export const freight={files:0,bytes:0,kept:0,known:true}
function weigh(size,wire){freight.files++;freight.bytes+=size;if(wire===undefined)freight.known=false;else if(wire<size/2)freight.kept+=size}

// ---- The clerk who unpacks: a worker if the browser has what it takes, otherwise the page.
let clerk;const asked=new Map();let number=0
const hire=()=>clerk??=new Promise(ok=>{
 let w;const no=()=>{ok(null);for(const [,q] of asked)q.no(Error('The worker left'));asked.clear()}
 try{w=new Worker(new URL('./unpack.js',import.meta.url))}catch{return ok(null)}
 w.onerror=e=>{e.preventDefault?.();clerk=Promise.resolve(null);no()}
 w.onmessage=({data})=>{
   if('able' in data)return ok(data.able?w:null)
   const q=asked.get(data.id);asked.delete(data.id);if(data.error)return q?.no(Object.assign(Error(data.error),{lost:data.lost}))
   const {bytes,w:wide,h:high,...rest}=data;q?.ok({...rest,image:new ImageData(new Uint8ClampedArray(bytes),wide,high)})
 }
 setTimeout(()=>ok(null),5000)
})
const ask=(w,job)=>new Promise((ok,no)=>{const id=number++;asked.set(id,{ok,no});w.postMessage({...job,id,url:job.url&&new URL(job.url,document.baseURI).href})})
// The browser's own way, for cut-outs, whose clear edges keep their colour like this, and where there is no worker.
const plain=({url,blob,most})=>new Promise((ok,no)=>{
 const i=new Image(),src=url||URL.createObjectURL(blob),done=()=>{if(blob)URL.revokeObjectURL(src)}
 i.onload=()=>{
   done();let k=1;const w=i.width,h=i.height;if(most&&w)while(Math.max(w,h)*k>most)k/=2
   if(k===1)return ok({image:i})
   const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const a=c.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(i,0,0,c.width,c.height);ok({image:c,rest:i})
 }
 i.onerror=()=>{done();no(Error('No picture '+(url||'')))};i.src=src
})
// `flip` turns it upside down, as graphics chips like it, and `most` is the largest side a phone keeps.
// Some hosts answer the page and not its worker. Then the page fetches, and the worker only unpacks.
// If that fails as well, the browser gets the picture in its own way.
let errands=true
async function bring(job){
 const r=await fetch(job.url,{priority:job.urgent?'high':'low'});if(!r.ok)throw Error(r.status+' '+job.url)
 return {...job,url:'',blob:await r.blob(),wire:performance.getEntriesByName(r.url).at(-1)?.transferSize}
}
export async function unpack(job){
 const w=job.cut?null:await hire();if(!w)return plain(job)
 try{return await ask(w,job.url&&!errands?await bring(job):job)}
 catch(e){
   if(e.lost)try{const parcel=await bring(job);errands=false;return await ask(w,parcel)}catch{}
   return plain(job)
 }
}
export const supply=stores(async(file,how,rank)=>{
 if(!how.raw){const got=await unpack({...how,url:file,urgent:rank<=soon.first});if(got.size)weigh(got.size,got.wire);return got}
 const r=await fetch(file,{priority:rank<=soon.first?'high':'low'});if(!r.ok)throw Error(r.status+' '+file)
 const b=await r.arrayBuffer();weigh(b.byteLength,globalThis.performance?.getEntriesByName?.(r.url).at(-1)?.transferSize);return b
})

// Space, the planet and the hull. The smoke test checks that this is all the first picture wears.
export const opening=['starmap','globe','clouds','moon','brushed-color','brushed-arm','brushed-nor','satin-arm'].map(n=>'assets/'+n+'.jpg').concat('vapor.jpg')
export const open=()=>{for(const file of opening)supply.order(edition(file),soon.first,{flip:true})}
