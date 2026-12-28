// Opens the game in a real browser and uses it for a moment. The other suites run without a
// page, so only this one notices a mistake in the drawing loop, a missing file or a bad shader.
//   npm install --no-save playwright && npx playwright install chromium && node smoke.mjs
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const root=new URL('./dist/',import.meta.url),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain','.webmanifest':'application/manifest+json'}
// Served from a folder, not the root of a site, which is how GitHub Pages will do it.
// Under the other address the same files come from a stricter host, whose workers may not fetch anything.
const base='/Command-Deck/',strict='/strict/',server=createServer(async(q,r)=>{
 const path=decodeURIComponent(new URL(q.url,'http://x').pathname)
 try{
   const from=[base,strict].find(b=>path.startsWith(b));assert.ok(from&&!path.includes('..'))
   const name=path.slice(from.length)||'index.html',body=await readFile(new URL(name,root))
   r.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream',...from===strict&&name==='unpack.js'&&{'content-security-policy':"connect-src 'none'"}}).end(body)
 }catch{r.writeHead(404).end()}
}).listen(0,'127.0.0.1');await new Promise(done=>server.on('listening',done))
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),faults=[]
try{
 const page=await browser.newPage({viewport:{width:640,height:360},hasTouch:true})
 // Safari sends a click only to what it takes to be clickable, so nothing here may depend on others.
 await page.addInitScript(()=>addEventListener('click',e=>{if(e.isTrusted&&!e.target.closest('button,a,input'))e.stopImmediatePropagation()},true))
 page.on('pageerror',e=>faults.push(e.message));page.on('console',m=>{if(m.type()==='error')faults.push(m.text())})
 page.on('response',r=>{if(r.status()>399&&!r.url().endsWith('favicon.ico'))faults.push(r.status()+' '+r.url())})
 await page.goto('http://127.0.0.1:'+server.address().port+base)
 await page.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:120000})
 // The title stays until the first picture is complete, and that needs no more than the page sends for at once.
 // While its picture is on the way a wall shows the mean colour, and a leaf nothing at all.
 assert.deepEqual(await page.evaluate(async()=>{const {picture}=await import(new URL('pictures.js',document.baseURI));return [true,false].map(cut=>picture('assets/on-its-way-'+cut+'.webp',{cut}).source.data.getContext('2d').getImageData(0,0,1,1).data[3])}),[0,255])
 const {all,here,wanted}=await page.evaluate(async()=>{const {supply,opening,soon}=await import(new URL('supply.js',document.baseURI));return {...supply.tally(soon.first),wanted:opening.length}})
 assert.ok(here>=wanted&&all===wanted,'the first picture waits for '+all+' files, the page sends for '+wanted);assert.equal(page.workers().length,1,'pictures are unpacked beside the game')
 // A machine without a graphics card may need seconds for one picture, so wait for pictures and not for the clock.
 const drawn=n=>page.evaluate(n=>new Promise(done=>{const next=()=>n--?requestAnimationFrame(next):done();next()}),n)
 const press=async key=>{await page.keyboard.press(key);await drawn(2);await page.waitForTimeout(250);assert.deepEqual(faults,[],'after pressing '+key)}
 const becomes=async(name,now)=>{await page.waitForFunction(([name,now])=>document.body.dataset[name]===now,[name,now],{timeout:60000}).catch(()=>{});assert.equal(await page.evaluate(name=>document.body.dataset[name],name),now)}
 const wheel=state=>page.waitForSelector('#wheel',{state,timeout:60000})
 // With fingers: the wheel opens, an order on it opens the ship's systems, and they close again.
 const tap=async (what,which=0)=>{const b=await page.locator(what).nth(which).boundingBox();assert.ok(b,what+' is not there to tap');await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await drawn(2);assert.deepEqual(faults,[],'after tapping '+what)}
 await tap('#bar [data-act=orders]');await wheel('visible');await tap('#wheel .pages button',2);await tap('.wedge',4);await wheel('hidden');await page.waitForSelector('article[data-menu=systems]',{timeout:60000});// The page is busy for a second just as the finger leaves, so the browser's own click comes late, over whatever lay under the menu.
 await page.evaluate(()=>addEventListener('pointerup',()=>{const t=performance.now();while(performance.now()-t<1000);},{once:true}))
 await tap('#close');await drawn(2);await page.waitForTimeout(400);await page.waitForSelector('#overlay',{state:'hidden',timeout:60000})
 // Bridge, every display setting, the orders wheel, on foot, map, back to the chair, settings, exterior.
 await press('v');for(const now of ['clear','full','quiet']){await press('i');await becomes('display',now)}
 await press('Tab');await wheel('visible');await press('r');await press('Tab');await wheel('hidden')
 // The lever goes where the hand takes it: into a notch, over the stop into the hyperdrive gate, and out again.
 // In the gate the drive jumps after 2.4 seconds, and here that can be four pictures. So the game's clock all but stands still while the hand is on the lever.
 const slowly=on=>page.evaluate(on=>{const real=window.unhurried||=requestAnimationFrame.bind(window);let shown=performance.now(),seen=shown;window.requestAnimationFrame=on?f=>real(ms=>{if(ms>seen){shown+=Math.min(10,ms-seen);seen=ms}f(shown)}):real},on)
 const scale=await page.locator('#travel').boundingBox(),centimetre=(await page.locator('#gate').boundingBox()).width/5.8
 const push=async(y,thrust,live)=>{await page.mouse.move(scale.x+scale.width/2,y,{steps:3});await page.waitForFunction(([thrust,live])=>+document.getElementById('gate').getAttribute('aria-valuenow')===thrust&&document.getElementById('hyper').classList.contains('live')===live,[thrust,live],{timeout:60000}).catch(()=>assert.fail('the lever does not reach '+thrust+(live?' and the gate':'')))}
 const at=v=>scale.y+scale.height*(1-v);await slowly(true);await page.mouse.move(scale.x+scale.width/2,at(.02));await page.mouse.down()
 await push(at(.62),60,false);await push(scale.y-2.1*centimetre,100,true);await push(at(.48),50,false);await page.mouse.up();await push(at(.9),50,false);await slowly(false);assert.deepEqual(faults,[])
 await press('b');await becomes('now','foot');for(const key of ['m','m','Escape','Escape','v'])await press(key)
 // A page that stands up can be shared: the picture above, the helm below. Every control goes down there and comes back to its place.
 const homes=()=>page.evaluate(()=>[...document.querySelectorAll('#hud [id]')].filter(e=>!e.closest('#deck')).map(e=>e.id).join(' ')),settled=async on=>{await page.waitForFunction(on=>document.body.classList.contains('clam')===on,on,{timeout:60000});await drawn(2);assert.deepEqual(faults,[],'while the layout changes')}
 const edge=(what,side)=>page.evaluate(([what,side])=>document.querySelector(what).getBoundingClientRect()[side],[what,side]),near=(a,b,why)=>assert.ok(Math.abs(a-b)<1.5,why+': '+a+' and '+b)
 await page.setViewportSize({width:600,height:900});await drawn(2);const before=await homes();await tap('#layout');await settled(true)
 near(await edge('#world','bottom'),await edge('#hinge','top'),'the picture ends at the hinge');near(await edge('#hinge','bottom'),await edge('#deck','top'),'the helm begins below it');near(await edge('#deck','bottom'),900,'and fills the rest')
 for(const id of ['stick','tools','gauges','bar'])assert.ok(await page.evaluate(id=>document.getElementById(id).getBoundingClientRect().top>=document.getElementById('deck').getBoundingClientRect().top,id),id+' lies below the fold')
 for(let i=0;i<5;i++){await tap('#tabs button',i);assert.equal(await page.locator('#tabs button').nth(i).getAttribute('aria-pressed'),'true');assert.ok(await page.evaluate(()=>{const c=document.querySelector('#screen canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=64)n+=d[i]>40;return n})>300,'page '+i+' of the display is drawn')}
 await tap('#tabs button',3);await tap('#screen');await page.waitForSelector('article[data-menu=structure]',{timeout:60000});assert.ok(await edge('article','top')>=await edge('#hinge','bottom'),'a menu leaves the picture free');await tap('#world');await page.waitForSelector('#overlay',{state:'hidden',timeout:60000})
 await page.setViewportSize({width:900,height:600});await settled(false);assert.equal(await homes(),before,'on its side the page is in one piece');await page.setViewportSize({width:600,height:900});await settled(true)
 await tap('#layout');await settled(false);assert.equal(await homes(),before,'every control is back in its place');near(await edge('#world','bottom'),900,'the picture has the whole page again')
 console.log('The game starts, draws and answers in a browser, in one piece and folded')
 // Pictures arrive all the same: unpacked by the worker if it is allowed to help at all, or by the browser.
 const ways=[];for(const alone of [false,true]){
   const other=await browser.newPage();if(alone)await other.addInitScript(()=>{delete window.Worker});await other.goto('http://127.0.0.1:'+server.address().port+strict+'credits.txt')
   const got=await other.evaluate(async()=>{const {unpack}=await import(new URL('supply.js',location)),{image,mean}=await unpack({url:'assets/moon.jpg',flip:true}),c=document.createElement('canvas'),a=c.getContext('2d');c.width=image.width;c.height=image.height
     // Laid out as the chip gets it, a turned picture is the plain one upside down.
     if(image instanceof ImageData){a.putImageData(image,0,0);const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const b=t.getContext('2d');b.scale(1,-1);b.drawImage(c,0,-c.height);a.drawImage(t,0,0)}else a.drawImage(image,0,0)
     const seen=[[.2,.2],[.7,.3],[.4,.8]].map(([x,y])=>a.getImageData(c.width*x,c.height*y,1,1).data[0])
     return {size:image.width,kind:image.constructor.name,mean:!!mean,seen,none:await unpack({url:'assets/none.jpg'}).then(()=>false,()=>true)}})
   const {seen,...rest}=got;assert.deepEqual(rest,alone?{size:1280,kind:'HTMLImageElement',mean:false,none:true}:{size:1280,kind:'ImageData',mean:true,none:true});await other.close()
   ways.push(seen)
 }
 assert.ok(ways[0].every((v,i)=>Math.abs(v-ways[1][i])<4)&&new Set(ways[0]).size>1,'both ways show the same picture: '+ways.join(' and '))
 console.log('Pictures arrive on a host that keeps its workers from fetching')
}finally{await browser.close();server.close()}
