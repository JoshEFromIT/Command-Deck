// Pictures for the graphics chip. A file is fetched, unpacked and sent to the chip once, however
// many materials wear it, and nobody sends for it before it is foreseen (see rehearsal.js) or, at
// the latest, before the renderer looks at it. Until it is there a dot of its mean colour stands
// in, so a place has its tone from the start and only the detail follows. A leaf has no shape yet
// without its picture, so there the dot is clear.
import {supply,soon,edition} from './supply.js'
import {tones} from './pocket.js'
const T=window.THREE
const linear=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4,shown=v=>Math.round(255*(v<.0031308?v*12.92:1.055*v**(1/2.4)-.055))
const dot=(mean,clear)=>{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.fillStyle='rgb('+mean.map(shown)+')';if(!clear)g.fillRect(0,0,1,1);return c}
// What the clerk has unpacked comes as plain pixels. Anything else the browser has unpacked in its own way.
const bare=image=>!!image?.data
export const lay=(pen,image)=>bare(image)?pen.putImageData(image,0,0):pen.drawImage(image,0,0)
// Unpacked, a picture takes twenty times the room of its file. Once the chip has its own copy it is given up, and the dot is
// left. Without a mean colour to leave behind (cut-outs, which the browser unpacks in its own way) it stays.
export const release=source=>{if(bare(source.data)&&source.mean)source.data=dot(source.mean)}

// A file on its way from the stores, or not even ordered yet, and the textures that wait for it.
class Parcel{
 constructor(file,cut){
   const tone=tones[file.slice(file.lastIndexOf('/')+1,file.lastIndexOf('.'))]||'808080',mean=[0,2,4].map(i=>linear(parseInt(tone.slice(i,i+2),16)/255))
   Object.assign(this,{file,cut,here:false,wearers:new Set(),source:Object.assign(new T.Source(null),{mean}),upside:true})
 }
 get stand(){return this.dot??=new T.Source(dot(this.source.mean,this.cut))}
 send(rank){
   const file=edition(this.file),way=supply.order(file,rank,{flip:true,cut:this.cut})
   this.way??=way.then(({image})=>{supply.drop(file);this.arrive(image)},e=>{console.warn('Picture unavailable',this.file,e.message);this.arrive(this.stand.data)})
 }
 arrive(image){
   this.here=true;this.source.data=image;this.source.version++;this.upside=!bare(image)       // the clerk has turned it already
   for(const map of this.wearers){map.dispose();map.change(this)}
   this.wearers.clear()
 }
}
class Picture extends T.Texture{
 // The renderer first asks a texture for its version. If the file is not there, somebody needs it now.
 get version(){if(awaited(this))this.parcel.send(soon.now);return this.turn}
 set version(n){this.turn=n}
 change({source,upside}){this.source=source;this.flipY=upside;this.turn=1}
 wear(parcel){
   this.parcel=parcel;this.onUpdate=()=>{if(parcel.here)release(this.source)}
   if(parcel.here)this.change(parcel);else{this.source=parcel.stand;this.turn=1;parcel.wearers.add(this)}
   return this
 }
 // three takes a copy for a new picture, and would send the same one again.
 copy(from){const {source}=from,v=source.version;super.copy(from);source.version=v;return this.wear(from.parcel)}
}
export const awaited=map=>!!map.parcel&&!map.parcel.here
// Says how soon it will be seen.
export const foretell=(map,rank)=>{if(awaited(map))map.parcel.send(rank)}

const shelf=new Map()
// `cut` is for cut-outs like leaves, whose clear parts have to keep their colour.
export function picture(file,{color=false,cut=false,anisotropy=1}={}){
 if(!shelf.has(file))shelf.set(file,new Parcel(file,cut))
 const map=new Picture().wear(shelf.get(file));map.anisotropy=anisotropy;if(color)map.colorSpace=T.SRGBColorSpace;return map
}
export function tile(name,color=false,repeat=1){
 const map=picture('assets/'+name+'.jpg',{color,anisotropy:8});map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat);return map
}
