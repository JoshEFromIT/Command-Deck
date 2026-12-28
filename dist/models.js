// Models. They are fetched in the order they will be seen, like the pictures, and the pictures
// inside them are unpacked by the same clerk.
import {GLTFLoader} from './assets/loader.js'
import {supply,unpack,edition,handheld,soon} from './supply.js'
import {release} from './pictures.js'
const T=window.THREE,loader=new GLTFLoader(),shelf=new Map()
const cutout=(json,i)=>json.materials.some(m=>/MASK|BLEND/.test(m.alphaMode)&&m.pbrMetallicRoughness?.baseColorTexture?.index===i)
// Comes before the loader's own ways to get at a picture. It would take a bitmap wherever the browser does not call
// itself Safari, and inside an app on an iPhone it does not, although it is the same engine with the same trouble.
loader.pluginCallbacks.unshift(parser=>({name:'UNPACKED',loadTexture(i){
 const {json,sourceCache}=parser,t=json.textures[i],n=t.extensions?.EXT_texture_webp?.source??t.source,{bufferView,mimeType:type}=json.images[n]
 if(bufferView===undefined)return null
 sourceCache[n]??=parser.getDependency('bufferView',bufferView).then(bytes=>unpack({blob:new Blob([bytes],{type}),most:handheld?512:0,cut:cutout(json,i)}))
  .then(({image,mean})=>{const map=new T.Texture(image);map.source.mean=mean;return map})
 return parser.loadTextureImage(i,n)
}}))
function* worn(root){const all=[];root.traverse(o=>{for(const m of [].concat(o.material||[]))all.push(m)});for(const m of new Set(all))for(const k in m)if(m[k]?.isTexture)yield m[k]}
// The same model for everyone who asks. Asking again for sooner moves it up. `fit` prepares it once, when it arrives.
export function model(file,rank=soon.later,fit){
 const way=supply.order(edition(file),rank,{raw:true})
 if(!shelf.has(file))shelf.set(file,way.then(bytes=>{supply.drop(edition(file));return loader.parseAsync(bytes,'')}).then(g=>{
   fit?.(g.scene);for(const map of worn(g.scene))map.onUpdate=()=>release(map.source);return g
 }))
 return shelf.get(file)
}
// What has come into the scene since somebody last looked, with how soon it will be seen.
export const arrived=[]
