// Opens the game in Safari's engine and looks where that engine has tripped it before: pictures that
// get lost or change places on their way to the walls, and shaders that read depth too coarsely. The
// other browser test runs in Chromium, which forgives both. Nothing to install from npm.
//   Mac:     sudo safaridriver --enable && node safari.mjs          Safari itself
//   iPhone:  DEVICE='iPhone Duo' node safari.mjs                    a simulated one, on a Mac with Xcode 27
//   Linux:   sudo apt-get install webkit2gtk-driver xvfb && xvfb-run -a node safari.mjs
// DIST=folder looks at another build. DECKS=2,7 are the decks to visit. SHOTS=folder keeps a picture of
// every stop on the way, and LOG=1 also prints them, for whoever can read nothing but the log.
// WAYS=1 measures which ways to the graphics chip leave a picture as it is.
import {createServer} from 'node:http'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {spawn,execFileSync} from 'node:child_process'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ways,png,known} from './ways.mjs'

const {DIST='dist',DECKS='2',DEVICE,SHOTS,LOG,WAYS}=process.env,root=pathToFileURL(resolve(import.meta.dirname,DIST)+'/'),mac=process.platform==='darwin'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.txt':'text/plain','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'}
const pause=ms=>new Promise(done=>setTimeout(done,ms)),wrong=[]

// ---- What runs in the page.
// It listens from the first moment on. Under /app/ the page also believes that it is held in a hand,
// inside an app, whose web view has Safari's engine and does not say so.
function listen(app,asks){
 const said=window.said=[],coarse=window.coarse=[],error=console.error;console.error=(...a)=>{said.push(a.join(' ').slice(0,600));error(...a)}
 addEventListener('error',e=>said.push(e.message+' '+e.filename+':'+e.lineno));addEventListener('unhandledrejection',e=>said.push('rejected: '+(e.reason?.message||e.reason)+' '+(e.reason?.stack||'').split('\n')[0]))
 const {shaderSource}=WebGL2RenderingContext.prototype;window.shaders=0
 WebGL2RenderingContext.prototype.shaderSource=function(shader,text){
   if(/\bsampler\w+/.test(text)){window.shaders++;if(!text.includes('precision highp sampler2D;'))coarse.push(text.match(/#define SHADER_NAME (\w*)/)?.[1]||'unnamed')}
   return shaderSource.call(this,shader,text)
 }
 const frame=requestAnimationFrame;window.requestAnimationFrame=f=>frame(t=>{f(t);window.wanted?.()})
 if(app){
   Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'})
   const ask=matchMedia.bind(window);window.matchMedia=q=>/pointer:\s*coarse/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:ask(q)
 }
 // A phone without a driver asks for its orders by itself.
 if(asks)(async()=>{for(;;)try{
   const r=await fetch('/orders',{cache:'no-store'});if(r.status!==200)continue
   const {id,script}=await r.json(),told=await (0,eval)(script).then(v=>({id,v}),e=>({id,e:e.message+' '+e.stack}));await fetch('/answers',{method:'POST',body:JSON.stringify(told)})
 }catch{await new Promise(ok=>setTimeout(ok,500))}})()
}
// Unpacks every picture the way the game does, ten at a time and each off to the graphics chip at once,
// and compares it with what the browser makes of the same file by itself. Both are read back from the
// chip and not from a canvas, because Safari alters what a page reads from a canvas.
async function pictures(files,rounds){
 const {unpack,edition}=await import(new URL('supply.js',document.baseURI)),gl=document.createElement('canvas').getContext('webgl2'),fbo=gl.createFramebuffer(),lines=24
 let took=0
 const rows=(image,flip)=>{
   const map=gl.createTexture(),w=image.width,h=image.height,out=new Uint8Array(w*4*lines),t=performance.now()
   gl.bindTexture(gl.TEXTURE_2D,map);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);took=performance.now()-t
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0)
   for(let i=0;i<lines;i++)gl.readPixels(0,Math.floor((i+.5)/lines*h),w,1,gl.RGBA,gl.UNSIGNED_BYTE,out,i*w*4)
   gl.deleteTexture(map);return out
 }
 const apart=(a,b)=>{if(a.length!==b.length)return 255;let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length},own={}
 for(const file of files){const i=new Image();i.src=edition(file);await i.decode();own[file]=rows(i,true)}
 const queue=Array.from({length:rounds},()=>files).flat(),bad=[],kinds=new Set();let longest=0,all=0,off=0
 await Promise.all(Array.from({length:10},async()=>{for(let file;file=queue.shift();){
   const {image}=await unpack({url:edition(file),flip:true}),kind=image?.constructor.name;kinds.add(kind)
   try{
     const got=rows(image,image instanceof HTMLImageElement),far=apart(got,own[file]);longest=Math.max(longest,took);all+=took;off=Math.max(off,far)
     if(far>2){const [nearest]=files.map(f=>[apart(got,own[f]),f]).sort((a,b)=>a[0]-b[0]);bad.push(file+(nearest[1]!==file&&nearest[0]<4?' looks like '+nearest[1]:' is '+far.toFixed(1)+' off'))}
   }catch(e){bad.push(file+' does not reach the chip as '+kind+' '+image?.width+'×'+image?.height+': '+e.message)}
   image?.close?.()
 }}))
 // A sign, as the game paints it: blue on the left, orange on the right.
 const {paint}=await import(new URL('art.js',document.baseURI)),sign=paint(512,128,(a,w,h)=>{a.fillStyle='#2060c0';a.fillRect(0,0,w/2,h);a.fillStyle='#e08020';a.fillRect(w/2,0,w/2,h)}),got=rows(sign.image,false)
 if([32,96,192,224,128,32].some((v,i)=>Math.abs(got[(i<3?100:400)*4+i%3]-v)>3))bad.push('a painted sign shows '+[...got.subarray(400,403)]+' and '+[...got.subarray(1600,1603)])
 return {bad,kinds:[...kinds].join(),longest:Math.round(longest),all:Math.round(all),off:+off.toFixed(2)}
}

// The picture as the graphics chip has just finished it, without the instruments.
function drawn(){return new Promise(ok=>window.wanted=()=>{
 window.wanted=null;const gl=document.getElementById('world').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,k=Math.ceil(w/1000),all=new Uint8Array(w*h*4),was=gl.getParameter(gl.FRAMEBUFFER_BINDING)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,all);gl.bindFramebuffer(gl.FRAMEBUFFER,was)
 const W=Math.floor(w/k),H=Math.floor(h/k);let text='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=((h-1-y*k)*w+x*k)*4;text+=String.fromCharCode(all[i],all[i+1],all[i+2],255)}
 ok({W,H,data:btoa(text)})
})}

// ---- The server. It also passes on orders and answers.
const orders=[],answers=new Map();let waiting=null,number=0
const hand=()=>{if(waiting&&orders.length){waiting.writeHead(200,{'content-type':'application/json'}).end(orders.shift());waiting=null}}
const server=createServer(async(q,r)=>{
 const path=decodeURIComponent(new URL(q.url,'http://x').pathname),app=path.startsWith('/app/'),name=path.replace(/^\/(app\/)?/,'')||'index.html'
 if(path==='/orders'){waiting?.writeHead(204).end();waiting=r;return hand()}
 if(path==='/answers'){let text='';for await(const part of q)text+=part;const {id,...told}=JSON.parse(text);answers.get(id)?.(told);answers.delete(id);return r.end()}
 if(path.startsWith('/known/'))return r.writeHead(200,{'content-type':'image/png'}).end(png(known(+path.slice(7),512),512))
 try{
   let body=await readFile(new URL(name,root));if(name==='index.html')body=String(body).replace(/<head[^>]*>/,m=>m+'<script>('+listen+')('+app+','+!!DEVICE+')</script>')
   r.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream','cache-control':'no-store'}).end(body)
 }catch{r.writeHead(404).end()}
}).listen(0,'127.0.0.1');await new Promise(done=>server.on('listening',done));const site='http://127.0.0.1:'+server.address().port

// ---- Two ways to drive a browser. Both can open a page, run something in it, take a picture and leave.
async function byDriver(){
 const port=20000+Math.floor(Math.random()*20000),driver=mac?spawn('safaridriver',['-p',port],{stdio:'inherit'})
  :spawn('dbus-run-session',['--','WebKitWebDriver','--port='+port],{stdio:'ignore',detached:true,env:{...process.env,WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS:'1',NO_AT_BRIDGE:'1'}})
 driver.on('error',e=>{console.error(e.message);process.exit(1)})
 const call=async(method,path,body)=>{
   const answer=await fetch('http://127.0.0.1:'+port+path,{method,...body&&{body:JSON.stringify(body),headers:{'content-type':'application/json'}}}),{value}=await answer.json()
   if(value?.error)throw Error(path.split('/').slice(3).join('/')+': '+value.error+', '+value.message);return value
 }
 const browser=mac?{browserName:'safari'}:{'webkitgtk:browserOptions':{binary:'/usr/lib/'+(process.arch==='arm64'?'aarch64':'x86_64')+'-linux-gnu/webkit2gtk-4.1/MiniBrowser',args:['--automation']}}
 let session;for(let tries=40;!session;await pause(500))session=await call('POST','/session',{capabilities:{alwaysMatch:browser}}).catch(e=>{if(!--tries)throw e})
 const at='/session/'+session.sessionId,{browserName,browserVersion}=session.capabilities
 await call('POST',at+'/timeouts',{script:120000,pageLoad:60000});await call('POST',at+'/window/rect',{width:951,height:700})
 const run=(work,...args)=>call('POST',at+'/execute/async',{script:'const args=[...arguments],done=args.pop();('+work+')(...args).then(v=>done({v}),e=>done({e:e.message+" "+e.stack}))',args}).then(({v,e})=>{if(e)throw Error(e);return v})
 return {name:browserName+' '+browserVersion,pages:[['desk','/'],['app','/app/']],run,
  open:path=>call('POST',at+'/url',{url:site+path}),
  // A Mac without a screen shows nothing of the game, so there the frame comes from the chip.
  async shot(file){if(mac){const {W,H,data}=await run(drawn);await writeFile(file,png(Buffer.from(data,'base64'),W,H))}else await writeFile(file,Buffer.from(await call('GET',at+'/screenshot'),'base64'))},
  async close(){await call('DELETE',at).catch(()=>{});if(mac)driver.kill();else try{process.kill(-driver.pid)}catch{}}}
}
async function byPhone(){
 const simctl=(...args)=>execFileSync('xcrun',['simctl',...args],{stdio:['ignore','pipe','ignore'],timeout:400000,maxBuffer:1e8})
 const phone=Object.entries(JSON.parse(simctl('list','devices','available','-j')).devices).flatMap(([system,all])=>all.map(d=>({...d,system:system.split('.').at(-1)})))
  .filter(d=>d.name===DEVICE&&/iOS/.test(d.system)).sort((a,b)=>b.system.localeCompare(a.system,'en',{numeric:true}))[0]
 if(!phone)throw Error('There is no '+DEVICE+' here');simctl('bootstatus',phone.udid,'-b')
 return {name:phone.name+', '+phone.system.replace('iOS-','iOS ').replace('-','.'),pages:[['phone','/']],
  open:async path=>void simctl('openurl',phone.udid,site+path),
  run:(work,...args)=>new Promise((ok,no)=>{
    const id=++number,late=setTimeout(()=>no(Error('The page has stopped answering')),120000);answers.set(id,({v,e})=>{clearTimeout(late);if(e)no(Error(e));else ok(v)})
    orders.push(JSON.stringify({id,script:'('+work+')(...'+JSON.stringify(args)+')'}));hand()
  }),
  shot:async file=>void simctl('io',phone.udid,'screenshot',file),close:async()=>void simctl('shutdown',phone.udid)}
}
const browser=await(DEVICE?byPhone():byDriver()),{run}=browser
// Not every driver can press a key, so the page is told that one was.
const key=async code=>{await run(async code=>{const tell=type=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));tell('keydown');await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,60)));tell('keyup')},code);await pause(700)}
const until=async(what,test,seconds,...args)=>{for(const end=Date.now()+seconds*1000;Date.now()<end;await pause(300))if(await run(test,...args))return true;wrong.push(what);return false}
const shot=async name=>{
 if(!SHOTS)return;const file=SHOTS+'/'+name+'.png';await mkdir(SHOTS,{recursive:true});await browser.shot(file)
 if(LOG&&mac){execFileSync('sips',['-Z','1000','-s','format','jpeg','-s','formatOptions','60',file,'--out',file+'.jpg'],{stdio:'ignore'});console.log(['@@'+name,...(await readFile(file+'.jpg')).toString('base64').match(/.{1,4000}/g),'@@'].join('\n'))}
}

// ---- The tour.
try{
 if(WAYS){await browser.open('/credits.txt');console.log((await ways(run)).join('\n'));if(WAYS==='only')throw Error('Only the ways were asked for')}
 const files=(await readdir(new URL('assets/',root))).filter(f=>f.endsWith('.jpg')).map(f=>'assets/'+f)
 for(const [name,path] of browser.pages){
   await browser.open(path);const t=Date.now()
   if(!await until(name+': the game does not start',async()=>document.getElementById('load')?.hidden===true,120))console.log(await run(async()=>document.body.innerText.slice(0,400)))
   const took=((Date.now()-t)/1000).toFixed(1);await pause(3000);await shot(name+'-space')
   const {bad,kinds,longest,all,off}=await run(pictures,files,2),room=await run(async()=>innerWidth+'×'+innerHeight+' at '+devicePixelRatio)
   console.log(browser.name+', '+name+' '+room+': started in '+took+' s, '+files.length*2+' pictures unpacked as '+kinds+', '+bad.length+' of them wrong, '+off+' off at most. The page stood still for '+all+' ms, '+longest+' at most')
   if(bad.length)wrong.push(name+': '+bad.length+' pictures come out wrong. '+bad.slice(0,8).join(', '))
   if(name!==browser.pages.at(-1)[0])wrong.push(...(await run(async()=>said)).slice(0,6).map(line=>name+': '+line))
 }
 // Up from the chair, to the wheel, and down to another deck, as anyone would.
 await key('KeyB');await until('nobody gets up from the chair',async()=>document.body.dataset.now==='foot',20);await pause(4000);await shot('bridge')
 for(const n of DECKS.split(',')){
   await key('Tab');await key('Digit3');const act='[data-act=room-first-'+(n-1)+']',deck='Deck '+n.padStart(2,'0')
   if(!await until('the list of decks does not open',async act=>!!document.querySelector(act),20,act))break
   await run(async act=>document.querySelector(act).click(),act)
   if(!await until('nobody arrives on deck '+n,async deck=>document.getElementById('figure').textContent===deck&&document.body.dataset.now==='foot',120,deck))break
   await pause(6000);await shot('deck-'+n)
 }
 const {said,coarse,shaders,place}=await run(async()=>({said,coarse,shaders,place:document.getElementById('place').textContent}))
 console.log('On the way to '+place+': '+shaders+' shaders with pictures, '+coarse.length+' of them read coarsely, '+said.length+' errors')
 if(coarse.length)wrong.push(coarse.length+' shaders read their pictures at the lowest precision: '+[...new Set(coarse)].slice(0,8).join(', '));wrong.push(...said.slice(0,6))
}finally{await browser.close();server.close()}
if(wrong.length){console.error('In Safari\'s engine:\n- '+wrong.join('\n- '));process.exit(1)}
console.log('The game is whole in Safari\'s engine')
process.exit(0)
