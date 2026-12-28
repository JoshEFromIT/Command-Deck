// Which way may a picture take to the graphics chip in this browser, and what does the chip make of sums
// that have no answer? Used by safari.mjs with WAYS=1. Every way is walked with pictures whose pixels are
// known, and the result is read back from the chip.
import {deflateSync,crc32} from 'node:zlib'

// Number `n` of the known pictures: a soft landscape with grain, or for n=0 four plain fields.
export function known(n,size){
 const out=new Uint8Array(size*size*4)
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i+=4){
   if(n){const grain=(Math.imul(x+1,73856093)^Math.imul(y+1,19349663)^Math.imul(n,83492791))>>>8&31
     for(let k=0;k<3;k++)out[i+k]=Math.round(128+52*Math.sin(x/19+n*(k+1))+44*Math.cos(y/27+n*2+k))+grain-16}
   else out.set(y<size/2?x<size/2?[200,100,50]:[40,160,90]:x<size/2?[50,100,200]:[220,220,60],i)
   out[i+3]=255
 }
 return out
}
export function png(raw,w,h=w){
 const rows=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)rows.set(raw.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1)
 const part=(name,data)=>{const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);b.write(name,4);b.set(data,8);b.writeUInt32BE(crc32(b.subarray(4,data.length+8)),data.length+8);return b}
 const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head.set([8,6,0,0,0],8)
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),part('IHDR',head),part('IDAT',deflateSync(rows,{level:1})),part('IEND',Buffer.alloc(0))])
}
// Runs in a worker of the page.
function bench(){
 const plain={premultiplyAlpha:'none',colorSpaceConversion:'none'},drawn=(b,how)=>{const c=new OffscreenCanvas(b.width,b.height),a=c.getContext('2d',how);a.drawImage(b,0,0);return [c,a]}
 const copy=async(f,format)=>{const o=format?{format}:{},out=new Uint8Array(f.allocationSize(o)),lay=await f.copyTo(out,o);const own=f.format,note=own+(format?' as '+format:'')+' stride '+lay[0].stride;f.close();return {bytes:out.buffer,note,order:format||own||''}}
 const ways={
   canvas:b=>({bytes:drawn(b,{willReadFrequently:true})[1].getImageData(0,0,b.width,b.height).data.buffer}),
   canvas2:b=>({bytes:drawn(b)[1].getImageData(0,0,b.width,b.height).data.buffer}),
   chip(b){
     const gl=(bench.gl??=new OffscreenCanvas(4,4).getContext('webgl2')),out=new Uint8Array(b.width*b.height*4);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.bindFramebuffer(gl.FRAMEBUFFER,gl.createFramebuffer());gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0)
     gl.readPixels(0,0,b.width,b.height,gl.RGBA,gl.UNSIGNED_BYTE,out);return {bytes:out.buffer,note:'error '+gl.getError()}
   },
   frame:b=>copy(new VideoFrame(b,{timestamp:0}),'RGBA'),
   frame2:b=>copy(new VideoFrame(b,{timestamp:0})),
   frame3:b=>copy(new VideoFrame(drawn(b)[0],{timestamp:0}),'RGBA'),
   bitmap:b=>({image:b}),
   bitmap2:b=>({image:drawn(b)[0].transferToImageBitmap()}),
 }
 onmessage=async({data:{id,way,url,turned}})=>{
   try{
     const blob=await(await fetch(url)).blob(),t=performance.now();let got
     if(way==='decoder'){const {image}=await new ImageDecoder({data:await blob.arrayBuffer(),type:'image/png',premultiplyAlpha:'none',colorSpaceConversion:'none'}).decode();got=await copy(image,'RGBA')}
     else{const b=await createImageBitmap(blob,turned?{...plain,imageOrientation:'flipY'}:plain);got=await ways[way](b)}
     postMessage({id,...got,took:performance.now()-t},[got.image||got.bytes])
   }catch(e){postMessage({id,error:String(e?.message||e)})}
 }
}
async function walk(known,bench,at){
 const size=512,gl=document.createElement('canvas').getContext('webgl2'),out=window.walked=[],fbo=gl.createFramebuffer(),what=v=>v==null?String(v):v.constructor.name+' '+v.width+'×'+v.height
 known=(0,eval)('('+known+')');at=new URL(at,location).href
 const worker=new Worker(URL.createObjectURL(new Blob(['('+bench+')()'],{type:'text/javascript'}))),asked=new Map();let id=0
 worker.onmessage=({data})=>{asked.get(data.id)?.(data);asked.delete(data.id)};worker.onerror=e=>out.push('worker: '+e.message)
 const ask=job=>Promise.race([new Promise(ok=>{asked.set(++id,ok);worker.postMessage({...job,id})}),new Promise(ok=>setTimeout(()=>ok({error:'no answer'}),4000))])
 const chip=(image,w=size,h=size)=>{
   const map=gl.createTexture(),got=new Uint8Array(w*h*4),t=performance.now();gl.bindTexture(gl.TEXTURE_2D,map);while(gl.getError());
   if(image instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,image);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   chip.took=performance.now()-t;chip.error=gl.getError();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,got);gl.deleteTexture(map);return got
 }
 const judge=(got,n)=>{
   const want=known(n,size),one=(turned,swap)=>{
     let sum=0,most=0,off=0
     for(let y=0;y<size;y++)for(let x=0,i=y*size*4,j=(turned?size-1-y:y)*size*4;x<size;x++,i+=4,j+=4){let d=0;for(let k=0;k<4;k++){const e=Math.abs(got[i+(swap&&k<3?2-k:k)]-want[j+k]);d=Math.max(d,e);sum+=e}most=Math.max(most,d);if(d)off++}
     return {mean:+(sum/size/size/4).toFixed(2),most,off:Math.round(100*off/size/size)+' %',turned,swap}
   },best=[one(false,false),one(true,false),one(false,true),one(true,true)].reduce((a,b)=>b.mean<a.mean?b:a)
   return (best.mean>25?'WRONG PICTURE ':best.most?'changed ':'exact')+(best.most?'by '+best.mean+' on average, '+best.most+' at most, in '+best.off+' of the pixels':'')+(best.turned?' (turned)':'')+(best.swap?' (blue first)':'')
 }
 const say=(name,text)=>out.push(name.padEnd(44)+text)
 const tryOut=async(name,work)=>{try{say(name,await work())}catch(e){say(name,'FAILS: '+e.message)}}
 const picture=async n=>{const i=new Image();i.src=at+n;await i.decode();return i}
 say('chip',(e=>e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?')(gl.getExtension('WEBGL_debug_renderer_info')));say('features',['VideoFrame','ImageDecoder','OffscreenCanvas','createImageBitmap','SharedArrayBuffer'].map(k=>k+':'+(k in window)).join(' '))
 for(const n of [1,0]){
   const tag=n?'grain':'plain'
   await tryOut(tag+': bytes, chip',async()=>judge(chip(known(n,size)),n))
   await tryOut(tag+': ImageData, chip',async()=>judge(chip(new ImageData(new Uint8ClampedArray(known(n,size)),size,size)),n))
   await tryOut(tag+': Image, chip',async()=>judge(chip(await picture(n)),n)+', '+chip.took.toFixed(1)+' ms')
   await tryOut(tag+': page bitmap, chip',async()=>{const b=await createImageBitmap(await(await fetch(at+n)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});return judge(chip(b),n)+', '+chip.took.toFixed(1)+' ms'})
   for(const [name,how] of [['page canvas',undefined],['page canvas for reading',{willReadFrequently:true}]]){
     const sheet=async()=>{const c=document.createElement('canvas');c.width=c.height=size;const a=c.getContext('2d',how);a.drawImage(await picture(n),0,0);return [c,a]}
     await tryOut(tag+': Image, '+name,async()=>judge((await sheet())[1].getImageData(0,0,size,size).data,n))
     await tryOut(tag+': Image, '+name+', chip',async()=>judge(chip((await sheet())[0]),n)+', '+chip.took.toFixed(1)+' ms')
   }
   for(const way of ['canvas','canvas2','chip','frame','frame2','frame3','decoder'])await tryOut(tag+': worker '+way,async()=>{const d=await ask({way,url:at+n});if(d.error)throw Error(d.error);return judge(new Uint8Array(d.bytes),n)+', '+d.took.toFixed(1)+' ms there'+(d.note?', '+d.note:'')})
   for(const [way,turned] of [['bitmap',false],['bitmap',true],['bitmap2',false]])await tryOut(tag+': worker '+way+(turned?' flipY':'')+', chip',async()=>{const d=await ask({way,turned,url:at+n});if(d.error)throw Error(d.error);const kind=what(d.image)+' '+Object.prototype.toString.call(d.image);try{return kind+', '+judge(chip(d.image),n)+', '+chip.took.toFixed(1)+' ms, GL error '+chip.error}catch(e){throw Error(kind+': '+e.message)}})
 }
 // Many at once: does each one arrive as itself?
 for(const way of ['bitmap','bitmap2','canvas','chip','frame'])await tryOut('many at once: worker '+way,async()=>{
   const queue=Array.from({length:72},(_,i)=>1+i%24),results={};let took=0
   await Promise.all(Array.from({length:10},async()=>{for(let n;n=queue.shift();){
     const d=await ask({way,url:at+n});let v;if(d.error)v=d.error;else try{v=judge(chip(d.image||new Uint8Array(d.bytes)),n).split(' by')[0].split(' (')[0].trim();took+=chip.took}catch(e){v=e.message};d.image?.close?.();results[v]=(results[v]||0)+1
   }}));return JSON.stringify(results)+', '+took.toFixed(0)+' ms on the page'})
 worker.terminate();return out
}
// Every chip has answers of its own for sums the shader language leaves open. The game may rely on none.
async function sums(){
 const gl=document.createElement('canvas').getContext('webgl2'),out=[];gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,1,1,0,gl.RGBA,gl.HALF_FLOAT,null);gl.bindFramebuffer(gl.FRAMEBUFFER,gl.createFramebuffer())
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0);gl.viewport(0,0,1,1)
 for(const sum of ['pow(-half,1.75)','pow(-half,2.)','pow(-half,two)','pow(none,two)','sqrt(-half)','log2(none)','none/none','two/none','normalize(vec3(none)).x','acos(two)','sqrt(-half)>=0.?1.:0.','isnan(sqrt(-half))?1.:0.','max(sqrt(-half),0.)','smoothstep(1.,0.,half)']){
   const program=gl.createProgram();for(const [kind,text] of [[gl.VERTEX_SHADER,'void main(){gl_PointSize=1.;gl_Position=vec4(0.,0.,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision highp float;uniform float half_,two,none;out vec4 o;void main(){o=vec4('+sum.replaceAll('half','half_')+',0.,0.,1.);}']]){const shader=gl.createShader(kind);gl.shaderSource(shader,'#version 300 es\n'+text);gl.compileShader(shader);gl.attachShader(program,shader)}
   gl.linkProgram(program);gl.useProgram(program);for(const [name,value] of [['half_',.5],['two',2],['none',0]])gl.uniform1f(gl.getUniformLocation(program,name),value)
   const got=new Float32Array(4);gl.drawArrays(gl.POINTS,0,1);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,got);out.push(sum.padEnd(44)+(got[3]===1?+got[0].toFixed(4):'cannot be asked'))
 }
 return out
}
export const ways=async run=>[...await run(sums).catch(e=>[e.message]),...await walked(run)]
const walked=run=>run(walk,known.toString(),bench.toString(),'/known/').catch(async e=>[...await run(async()=>window.walked),e.message])
