// How exactly a shader reads a picture. Its language has a setting for that, and this version of
// three.js leaves it at the lowest for most kinds of pictures. A desktop computes in full either
// way. A phone may take the setting at its word, and then depth comes in steps: dark bands lie
// across the deck, and shadows fall where nothing casts them. Later versions of three.js ask for
// full precision themselves. Every shader passes here, so none can forget to.
const full=['sampler2D','samplerCube','sampler3D','sampler2DArray','sampler2DShadow'].map(kind=>'precision highp '+kind+';').join('')
export function exact(renderer){
 const gl=renderer.getContext(),send=gl.shaderSource
 gl.shaderSource=(shader,text)=>send.call(gl,shader,text.replace('precision mediump sampler2DArray;',full))
 return renderer
}
