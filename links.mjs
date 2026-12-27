// Lists every code file of the game in the page, so that the browser sends for all of them at once.
// Otherwise it finds them one after the other, five deep, and waits for an answer each time.
//   node links.mjs        after a file has been added or an import has changed; tests.mjs says when
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const dist=new URL('./dist/',import.meta.url),read=f=>readFileSync(new URL(f,dist),'utf8')
// What a file needs before it can start. What it fetches later, with import(), is not among it.
const needs=f=>[...read(f).matchAll(/^\s*(?:import|export)\b[^'"()]*?from\s*'(\.[^']+)'|^\s*import\s*'(\.[^']+)'/gm)].map(m=>new URL(m[1]||m[2],new URL(f,dist)).href.slice(dist.href.length))
export function files(...first){const all=new Set(first);for(const f of all)for(const n of needs(f.split('?')[0]))all.add(n);return [...all]}
// The entries as the page itself names them, version and all.
const page=read('index.html'),entries=[...page.matchAll(/<script type="module"[^>]*src="([^"]+)"/g)].map(m=>m[1]).reverse()
const block=/(<!-- Code: [^\n]*-->\n)[^]*?(<!-- End of code -->)/
export const listed=()=>[...page.match(block)[0].matchAll(/modulepreload" href="([^"]+)"/g)].map(m=>m[1]),wanted=()=>files(...entries)
if(process.argv[1]===fileURLToPath(import.meta.url)){
 writeFileSync(new URL('index.html',dist),page.replace(block,(_,a,b)=>a+wanted().map(f=>`<link rel="modulepreload" href="${f}">\n`).join('')+b));console.log(wanted().length,'files')
}
