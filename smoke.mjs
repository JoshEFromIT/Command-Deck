// Opens the game in a real browser and uses it for a moment. The other suites run without a
// page, so only this one notices a mistake in the drawing loop, a missing file or a bad shader.
//   npm install --no-save playwright && npx playwright install chromium && node smoke.mjs
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const root=new URL('./dist/',import.meta.url),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain'}
// Served from a folder, not the root of a site, which is how GitHub Pages will do it.
const base='/Command-Deck/',server=createServer(async(q,r)=>{
 const path=decodeURIComponent(new URL(q.url,'http://x').pathname)
 try{
   assert.ok(path.startsWith(base)&&!path.includes('..'))
   const name=path.slice(base.length)||'index.html',body=await readFile(new URL(name,root))
   r.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'}).end(body)
 }catch{r.writeHead(404).end()}
}).listen(0,'127.0.0.1');await new Promise(done=>server.on('listening',done))
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),faults=[]
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',e=>faults.push(e.message));page.on('console',m=>{if(m.type()==='error')faults.push(m.text())})
 page.on('response',r=>{if(r.status()>399&&!r.url().endsWith('favicon.ico'))faults.push(r.status()+' '+r.url())})
 await page.goto('http://127.0.0.1:'+server.address().port+base)
 await page.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:120000})
 // Exterior, bridge, on foot, map, back to the chair, help, settings.
 for(const key of ['v','b','m','m','Escape','Escape','v']){await page.keyboard.press(key);await page.waitForTimeout(1500);assert.deepEqual(faults,[],'after pressing '+key)}
 assert.equal(await page.evaluate(()=>document.body.classList.contains('pilot')||document.body.classList.contains('aboard')||!!document.querySelector('#hud')),true)
 console.log('The game starts, draws and answers in a browser')
}finally{await browser.close();server.close()}
