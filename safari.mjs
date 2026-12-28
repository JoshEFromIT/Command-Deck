// Opens the game in Safari's engine and looks where that engine has tripped it before: pictures that
// get lost or change places on their way to the walls, shaders that read depth too coarsely, and sums
// without an answer, which turn into black specks. The other browser test runs in Chromium, which
// forgives all three. Nothing to install from npm.
//   Mac:     sudo safaridriver --enable && node safari.mjs          Safari itself
//   iPhone:  DEVICE='iPhone Duo' node safari.mjs                    a simulated one, on a Mac with Xcode 27
//   Linux:   sudo apt-get install webkit2gtk-driver xvfb && xvfb-run -a node safari.mjs
// DIST=folder looks at another build. DECKS=2,7 are the decks to visit. SHOTS=folder keeps a picture of
// every stop on the way, and LOG=1 also prints them, for whoever can read nothing but the log.
// WAYS=1 measures which ways to the graphics chip leave a picture as it is, and WAYS=only does no more.
import {createServer} from 'node:http'
import {readFile,readdir,writeFile,mkdir,stat} from 'node:fs/promises'
import {homedir} from 'node:os'
import {spawn,execFile,execFileSync} from 'node:child_process'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ways,png,known} from './ways.mjs'

const {DIST='dist',DECKS='2,8',DEVICE,SHOTS,LOG,WAYS}=process.env,root=pathToFileURL(resolve(import.meta.dirname,DIST)+'/'),mac=process.platform==='darwin'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.txt':'text/plain','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'}
const pause=ms=>new Promise(done=>setTimeout(done,ms)),wrong=[],born=Date.now()
for(const end of ['SIGINT','SIGTERM'])process.on(end,()=>process.exit(1))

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
 // Once asked to, it goes through the next finished picture of the scene, before the lens has it. A sum without
 // an answer leaves no number there. One that runs away leaves infinity or, on some chips, the largest number they
 // hold. A quarter of that is the limit, because each pixel is the mean of four samples. The sun is about 70.
 const {blitFramebuffer}=WebGL2RenderingContext.prototype
 WebGL2RenderingContext.prototype.blitFramebuffer=function(...a){
   blitFramebuffer.apply(this,a);const tell=window.judge,[,,w,h]=a;if(!tell||w<200||!(a[8]&this.COLOR_BUFFER_BIT))return
   const all=new Float32Array(w*h*4),from=this.getParameter(this.READ_FRAMEBUFFER_BINDING);window.judge=null
   this.bindFramebuffer(this.READ_FRAMEBUFFER,this.getParameter(this.DRAW_FRAMEBUFFER_BINDING));this.readPixels(0,0,w,h,this.RGBA,this.FLOAT,all);this.bindFramebuffer(this.READ_FRAMEBUFFER,from)
   let n=0;for(let i=0;i<all.length;i+=4)if(!(Math.abs(all[i])+Math.abs(all[i+1])+Math.abs(all[i+2])<16e3))n++;tell(n)
 }
 // Of each picture it keeps when it was begun and how long the page worked on it.
 const beats=window.beats=[],frame=requestAnimationFrame;window.requestAnimationFrame=f=>frame(t=>{const at=performance.now();f(t);beats.push([at,performance.now()-at]);window.wanted?.()})
 if(app){
   Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'})
   const ask=matchMedia.bind(window);window.matchMedia=q=>/pointer:\s*coarse/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:ask(q)
 }
 // It says when it begins and ends, and when the browser takes its graphics chip away. The game then starts again.
 if(asks){const tell=what=>void fetch('/diary',{method:'POST',body:what,keepalive:true}).catch(()=>{});tell('begins as '+performance.getEntriesByType('navigation')[0]?.type);addEventListener('pagehide',()=>tell('ends'));addEventListener('webglcontextlost',()=>tell('loses its chip'),true)}
 // A phone without a driver asks for its orders by itself, until a newer page has taken over.
 if(asks)(async()=>{for(;;)try{
   const r=await fetch('/orders?'+asks,{cache:'no-store'});if(r.status===410)return;if(r.status!==200)continue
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

const judged=()=>new Promise(ok=>window.judge=ok)
// How the pictures came since the list was last emptied. When the page hardly worked on a late one, the chip was busy.
const paced=async()=>{const b=[...beats],most=list=>Math.round(Math.max(0,...list));return {many:b.length,gap:most(b.slice(1).map(([at],i)=>at-b[i][0])),work:most(b.map(k=>k[1])),all:Math.round(b.reduce((n,k)=>n+k[1],0))}}

// ---- The server. It also passes on orders and answers.
// An order stays on the list until it is answered. Whoever asks for the next one before that has been loaded anew.
const orders=new Map();let waiting=null,number=0,page=0
// What became of the page since it was opened. When it had to be loaded again, this tells who wanted that.
let diary=[],since=0;const begin=()=>{diary=[];since=Date.now()},note=what=>diary.push(((Date.now()-since)/1000).toFixed(1)+' s '+what),loads=()=>diary.filter(line=>/asked for/.test(line)).length
const hand=()=>{const [order]=orders.values();if(waiting&&order){waiting.writeHead(200,{'content-type':'application/json'}).end(order.text);waiting=null}}
async function serve(q,r){
 const {pathname,search}=new URL(q.url,'http://x'),path=decodeURIComponent(pathname),app=path.startsWith('/app/'),name=path.replace(/^\/(app\/)?/,'')||'index.html'
 if(path==='/orders'){if(+search.slice(1)<page)return r.writeHead(410).end();waiting?.writeHead(204).end();waiting=r;r.on('close',()=>{if(waiting===r)waiting=null});return hand()}
 if(path==='/answers'){let text='';for await(const part of q)text+=part;const {id,...told}=JSON.parse(text);orders.get(id)?.tell(told);orders.delete(id);return r.end()}
 const listener='<script>('+listen+')('+app+','+page+')</script>'
 if(path==='/diary'){let text='';for await(const part of q)text+=part;note(text);return r.end()}
 if(path==='/bare'||name==='index.html')note('asked for')
 if(path==='/bare')return r.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Bare</title>'+listener)
 if(path.startsWith('/known/'))return r.writeHead(200,{'content-type':'image/png'}).end(png(known(+path.slice(7),512),512))
 try{
   let body=await readFile(new URL(name,root));if(name==='index.html')body=String(body).replace(/<head[^>]*>/,m=>m+listener)
   r.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream','cache-control':'no-store'}).end(body)
 }catch{r.writeHead(404).end()}
}
// A page may break off in the middle of a word. That is no reason to stop listening.
const server=createServer((q,r)=>void serve(q,r).catch(()=>r.destroy())).listen(0,'127.0.0.1');await new Promise(done=>server.on('listening',done));const site='http://127.0.0.1:'+server.address().port

// ---- Two ways to drive a browser. Both can open a page, run something in it, take a picture and leave.
const fromChip=async(run,file)=>{const {W,H,data}=await run(drawn);await writeFile(file,png(Buffer.from(data,'base64'),W,H))}
async function byDriver(){
 const port=20000+Math.floor(Math.random()*20000),driver=mac?spawn('safaridriver',['-p',port],{stdio:'inherit'})
  :spawn('dbus-run-session',['--','WebKitWebDriver','--port='+port],{stdio:'ignore',detached:true,env:{...process.env,WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS:'1',NO_AT_BRIDGE:'1'}})
 driver.on('error',e=>{console.error(e.message);process.exit(1)});process.on('exit',()=>{if(mac)driver.kill();else try{process.kill(-driver.pid)}catch{}})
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
  async shot(file){if(mac)await fromChip(run,file);else await writeFile(file,Buffer.from(await call('GET',at+'/screenshot'),'base64'))},
  close:()=>call('DELETE',at).catch(()=>{})}
}
async function byPhone(){
 const simctl=(...args)=>execFileSync('xcrun',['simctl',...args],{stdio:['ignore','pipe','pipe'],timeout:400000,maxBuffer:1e8})
 const phone=Object.entries(JSON.parse(simctl('list','devices','available','-j')).devices).flatMap(([system,all])=>all.map(d=>({...d,system:system.split('.').at(-1)})))
  .filter(d=>d.name===DEVICE&&/iOS/.test(d.system)).sort((a,b)=>b.system.localeCompare(a.system,'en',{numeric:true}))[0]
 if(!phone)throw Error('There is no '+DEVICE+' here');simctl('bootstatus',phone.udid,'-b')
 const run=(work,...args)=>new Promise((ok,no)=>{
   const id=++number,late=setTimeout(()=>no(Error('The page has stopped answering')),300000)
   orders.set(id,{text:JSON.stringify({id,script:'('+work+')(...'+JSON.stringify(args)+')'}),tell({v,e}){clearTimeout(late);if(e)no(Error(e));else ok(v)}});hand()
 })
 return {run,name:phone.name+', '+phone.system.replace('iOS-','iOS ').replace('-','.'),pages:[['phone','/']],
  // The page before goes on living in a tab of its own. It gets no more orders. A phone on its first day takes
  // minutes over its first page, so the clock starts when that page asks for something to do. The server has to be
  // able to answer all the while, so nobody waits for simctl here.
  async open(path){
    page++;waiting?.writeHead(410).end();waiting=null;begin();await new Promise((ok,no)=>execFile('xcrun',['simctl','openurl',phone.udid,site+path],{timeout:400000},e=>e?no(e):ok()))
    for(const end=Date.now()+400000;!waiting;await pause(300))if(Date.now()>end)throw Error('Safari does not open the page')
  },
  // A phone that folds has two screens, and simctl wants to know which. It is the one as wide as the page believes.
  // Nothing but the buttons of Apple's Device Hub can unfold it, so here it always plays on the outer one.
  async shot(file){
    const wide=await run(async()=>Math.round(Math.min(screen.width,screen.height)*devicePixelRatio)),
      screens=[...String(simctl('io',phone.udid,'enumerate')).matchAll(/Screen ID: (\d+)[^]*?Screen Type: (\w+)\s+Pixel Size: \{(\d+), (\d+)\}/g)].filter(s=>s[2]==='Integrated'),
      lit=screens.find(s=>Math.min(s[3],s[4])===wide)||screens[0]
    try{simctl('io',phone.udid,'screenshot',...lit?['--display='+lit[1]]:[],file)}
    catch(e){console.log('No picture of the screen: '+String(e.stderr).trim());await fromChip(run,file)}
  },
  close:async()=>void simctl('shutdown',phone.udid)}
}
const browser=await(DEVICE?byPhone():byDriver()),{run}=browser
// Not every driver can press a key, so the page is told that one was.
const key=async code=>{await run(async code=>{const tell=type=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));tell('keydown');await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,60)));tell('keyup')},code);await pause(700)}
// A simulated phone also simulates its graphics chip, and takes its time.
const until=async(what,test,seconds,...args)=>{for(const end=Date.now()+seconds*(DEVICE?3000:1000);Date.now()<end;await pause(300))if(await run(test,...args))return true;wrong.push(what);return false}
// A stop on the way: every pixel of the scene has to be a number, and whoever wants a picture gets one.
const look=async name=>{
 const flaws=await run(judged);if(flaws)wrong.push(name+': '+flaws+' pixels hold no number, or one beyond all bounds')
 if(!SHOTS)return;const file=SHOTS+'/'+name+'.png';await mkdir(SHOTS,{recursive:true});await browser.shot(file)
 if(LOG&&mac){execFileSync('sips',['-Z','1000','-s','format','jpeg','-s','formatOptions','60',file,'--out',file+'.jpg'],{stdio:'ignore'});console.log(['@@'+name,...(await readFile(file+'.jpg')).toString('base64').match(/.{1,4000}/g),'@@'].join('\n'))}
}

// ---- What only a Mac can tell: how much memory the engine holds, and which of its parts have crashed and where.
const held=()=>mac?', '+execFileSync('ps',['-axo','rss=,comm=']).toString().split('\n').flatMap(line=>{const [,kb,part]=line.match(/(\d+) .*WebKit\.(WebContent|GPU)/)||[];return kb>1e5?[part+' '+Math.round(kb/1024)+' MB']:[]}).join(' and '):''
async function crashes(){
 const place=homedir()+'/Library/Logs/DiagnosticReports/',told=[]
 for(const f of mac?(await readdir(place).catch(()=>[])).filter(f=>f.endsWith('.ips')):[])try{
   if((await stat(place+f)).mtimeMs<born)continue
   const text=await readFile(place+f,'utf8'),{procName,exception,termination,faultingThread=0,threads=[]}=JSON.parse(text.slice(text.indexOf('\n')))
   told.push([procName,exception?.type,exception?.signal,exception?.subtype,termination?.indicator,'in',threads[faultingThread]?.frames.slice(0,14).map(k=>k.symbol||'?').join(' < ')].filter(Boolean).join(' ').slice(0,900))
 }catch(e){told.push(f+' '+e.message)}
 return told
}

// ---- The tour. What it returns is the last word when nothing is wrong.
async function tour(){
 if(WAYS){await browser.open('/bare');console.log((await ways(run)).join('\n'));if(WAYS==='only')return 'Only the ways were asked for'}
 // A phone that has just been switched on is busy with itself. An empty page tells whether it keeps what it opens.
 if(DEVICE){await browser.open('/bare');await pause(20000);console.log('An empty page: '+diary.join(', '))}
 const files=(await readdir(new URL('assets/',root))).filter(f=>f.endsWith('.jpg')).map(f=>'assets/'+f)
 for(const [name,path] of browser.pages){
   begin();await browser.open(path);const t=Date.now()
   if(!await until(name+': the game does not start',async()=>document.getElementById('load')?.hidden===true,120))console.log(await run(async()=>document.body.innerText.slice(0,400)))
   const took=((Date.now()-t)/1000).toFixed(1);await pause(3000);await look(name+'-space')
   const {bad,kinds,longest,all,off}=await run(pictures,files,2),room=await run(async()=>innerWidth+'×'+innerHeight+' at '+devicePixelRatio+', on a screen of '+screen.width+'×'+screen.height)
   console.log(browser.name+', '+name+' '+room+': started in '+took+' s, '+files.length*2+' pictures unpacked as '+kinds+', '+bad.length+' of them wrong, '+off+' off at most. The page stood still for '+all+' ms, '+longest+' at most'+held())
   if(bad.length)wrong.push(name+': '+bad.length+' pictures come out wrong. '+bad.slice(0,8).join(', '))
   if(name!==browser.pages.at(-1)[0])wrong.push(...(await run(async()=>said)).slice(0,6).map(line=>name+': '+line))
 }
 // Under way as seen from outside, in to the bridge and up from the chair, to the wheel, and down to another deck.
 for(let i=0;i<6;i++)await key('KeyR');await pause(3000);await look('under-way');await key('KeyV')
 await key('KeyB');await until('nobody gets up from the chair',async()=>document.body.dataset.now==='foot',20);await pause(4000);await look('bridge')
 for(const n of DECKS.split(',')){
   await key('Tab');await key('Digit3');const act='[data-act=room-first-'+(n-1)+']',deck='Deck '+n.padStart(2,'0')
   if(!await until('the list of decks does not open',async act=>!!document.querySelector(act),20,act))break
   await run(async act=>{beats.length=0;document.querySelector(act).click()},act);const left=Date.now()
   if(!await until('nobody arrives on deck '+n,async deck=>document.getElementById('figure').textContent===deck&&document.body.dataset.now==='foot',120,deck))break
   const s=(Date.now()-left)/1000,{many,gap,work,all}=await run(paced)
   console.log('Deck '+n+' after '+s.toFixed(1)+' s and '+many+' pictures. The longest wait for one was '+gap+' ms, of which the page worked '+work+' ms at most, and '+all+' ms in total'+held());await pause(6000);await look('deck-'+n)
 }
 const {said,coarse,shaders,place}=await run(async()=>({said,coarse,shaders,place:document.getElementById('place').textContent}))
 console.log('On the way to '+place+': '+shaders+' shaders with pictures, '+coarse.length+' of them read coarsely, '+said.length+' errors')
 if(coarse.length)wrong.push(coarse.length+' shaders read their pictures at the lowest precision: '+[...new Set(coarse)].slice(0,8).join(', '));wrong.push(...said.slice(0,6))
 return 'The game is whole in Safari\'s engine'
}
const word=await tour().catch(e=>void wrong.push(e.stack));for(const c of await crashes())console.log('Crashed: '+c)
if(loads()>1)console.log('The page was loaded '+loads()+' times: '+diary.join(', '))
await browser.close();server.close()
console.log(wrong.length?'In Safari\'s engine:\n- '+wrong.join('\n- '):word)
// On a Mac a pipe takes what it is given later, so the process waits for that before it ends.
process.stdout.write('',()=>process.exit(wrong.length?1:0))
