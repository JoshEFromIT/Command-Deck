// Works beside the game. It fetches pictures and unpacks them, turns them the right way up, halves
// the ones that are too large for a phone, and notes their mean colour for the light indoors. The
// game gets finished pixels and never has to stand still for a picture. Safari in particular
// unpacks a file at the moment it goes to the graphics chip, whatever was prepared before.
//
// The pixels travel as plain bytes. A bitmap, the browser's own kind of parcel, looks like the
// obvious choice, but Safari's engine uses the memory of one again while it is still under way,
// and then a ceiling wears what was meant for a crate. Bytes belong to whoever holds them.
const desk=new OffscreenCanvas(8,8),pen=desk.getContext('2d',{willReadFrequently:true})
const light=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4})
const plain={premultiplyAlpha:'none',colorSpaceConversion:'none'}

// Lays a picture on the desk, upside down if asked to, and takes its pixels from there.
function pixels(image,w,h,flip){
 if(desk.width<w||desk.height<h){desk.width=Math.max(desk.width,w);desk.height=Math.max(desk.height,h)}
 pen.setTransform(1,0,0,flip?-1:1,0,flip?h:0);pen.clearRect(0,0,w,h);pen.imageSmoothingQuality='high';pen.drawImage(image,0,0,w,h)
 return pen.getImageData(0,0,w,h).data
}
// The mean in linear light, which is all that light sees of a picture. A few thousand pixels tell it.
function mean(data){
 const sum=[0,0,0],step=(data.length>>14|1)*4;let n=0
 for(let i=0;i<data.length;i+=step,n++)for(let k=0;k<3;k++)sum[k]+=light[data[i+k]]*data[i+3]/255
 return sum.map(v=>v/n)
}
// Some browsers disturb what a page reads from a canvas, so that nobody is recognised by it. Better seen than believed: 64
// colours go in, as a bitmap file made by hand, and have to come out upside down. Safari would leave plain fields alone.
const tried=(async()=>{
 const file=new DataView(new ArrayBuffer(246)),colour=(i,k)=>i*37+k*85+i*i*k&255;file.setUint16(0,0x424d)
 for(const [at,v] of [[2,246],[10,54],[14,40],[18,8],[22,8],[26,24<<16|1],[34,192]])file.setUint32(at,v,true)
 for(let i=0;i<192;i++)file.setUint8(54+i,colour(i/3|0,i%3))       // the bottom row first, and blue before green and red
 const b=await createImageBitmap(new Blob([file],{type:'image/bmp'}),plain),got=pixels(b,8,8,true);b.close()
 let off=0;for(let i=0;i<64;i++)for(let k=0;k<3;k++)off=Math.max(off,Math.abs(got[i*4+2-k]-colour(i,k)))
 postMessage({able:off<6})
})().catch(()=>postMessage({able:false}))

let busy=0
onmessage=async({data:{id,url,blob,wire,flip,most,urgent}})=>{
 busy++;await tried
 try{
   if(url){
     const r=await fetch(url,{priority:urgent?'high':'low'});if(!r.ok)throw Error(r.status+' '+url);blob=await r.blob()
     wire=performance.getEntriesByName(url).at(-1)?.transferSize
   }
   const image=await createImageBitmap(blob,plain);let w=image.width,h=image.height
   if(most)while(Math.max(w,h)>most){w=Math.ceil(w/2);h=Math.ceil(h/2)}
   const data=pixels(image,w,h,flip);image.close()
   postMessage({id,bytes:data.buffer,w,h,mean:mean(data),size:blob.size,wire},[data.buffer])
 }catch(e){postMessage({id,error:String(e?.message||e),lost:!blob})}
 if(!--busy)desk.width=desk.height=8       // nothing left to do: the desk is cleared
}
