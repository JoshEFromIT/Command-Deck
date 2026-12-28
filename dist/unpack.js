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
// Some browsers blur or blank what a page reads back, so that nobody is recognised by it. Better seen than believed.
const tried=(async()=>{
 for(const [colour,y] of [['#c86432',0],['#3264c8',4]]){pen.fillStyle=colour;pen.fillRect(0,y,8,4)}
 const b=await createImageBitmap(await desk.convertToBlob(),plain),got=pixels(b,8,8,true),is=(i,...colour)=>colour.every((v,k)=>Math.abs(got[i*4+k]-v)<9)
 b.close();postMessage({able:is(9,50,100,200)&&is(49,200,100,50)})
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
