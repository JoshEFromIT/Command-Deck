// Works beside the game. It fetches pictures and unpacks them, turns them the right way up, halves
// the ones that are too large for a phone, and notes their mean colour for the light indoors. The
// game gets finished pixels and never has to stand still for a picture. Safari in particular
// unpacks a file at the moment it goes to the graphics chip, whatever was prepared before.
const board=new OffscreenCanvas(8,8),pen=board.getContext('2d',{willReadFrequently:true})
const linear=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4
const plain={premultiplyAlpha:'none',colorSpaceConversion:'none'},turned={...plain,imageOrientation:'flipY'}
let flips=false
// Does this browser turn a picture upside down when asked to? Better seen than believed.
const tried=(async()=>{
 pen.fillStyle='#fff';pen.fillRect(0,0,8,4);const b=await createImageBitmap(await board.convertToBlob(),turned)
 pen.clearRect(0,0,8,8);pen.drawImage(b,0,0);flips=pen.getImageData(4,1,1,1).data[3]<99;b.close();postMessage({able:true})
})().catch(()=>postMessage({able:false}))

// The mean in linear light, which is all that light sees of a picture.
function mean(image){
 pen.clearRect(0,0,8,8);pen.imageSmoothingQuality='high';pen.drawImage(image,0,0,8,8);const {data}=pen.getImageData(0,0,8,8),sum=[0,0,0]
 for(let i=0;i<256;i+=4)for(let k=0;k<3;k++)sum[k]+=linear(data[i+k]/255)*data[i+3]/255/64
 return sum
}
onmessage=async({data:{id,url,blob,wire,flip,most,urgent}})=>{
 await tried
 try{
   if(url){
     const r=await fetch(url,{priority:urgent?'high':'low'});if(!r.ok)throw Error(r.status+' '+url);blob=await r.blob()
     wire=performance.getEntriesByName(url).at(-1)?.transferSize
   }
   let image=await createImageBitmap(blob,flip&&flips?turned:plain),k=1;const w=image.width,h=image.height
   if(most)while(Math.max(w,h)*k>most)k/=2
   if(k<1||flip&&!flips){
     const c=new OffscreenCanvas(w*k,h*k),a=c.getContext('2d');if(flip&&!flips){a.translate(0,h*k);a.scale(1,-1)}
     a.imageSmoothingQuality='high';a.drawImage(image,0,0,w*k,h*k);image.close();image=c.transferToImageBitmap()
   }
   postMessage({id,image,mean:mean(image),size:blob.size,wire},[image])
 }catch(e){postMessage({id,error:String(e?.message||e),lost:!blob})}
}
