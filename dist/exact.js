// Two things a shader leaves to the graphics chip, settled here once for all, because every shader
// passes. A desktop computer forgives both, and a phone may not.
// How exactly it reads a picture: this version of three.js asks for the lowest precision for most
// kinds of pictures. Whoever takes that at its word computes depth in steps: dark bands lie across
// the deck, and shadows fall where nothing casts them. Later versions of three.js ask for all of it.
// And what a power of a number below zero is. Many chips answer that it is no number at all, and the
// lens makes a black block of every such pixel. One hair below zero is enough, and that happens
// wherever a value runs out at the edge of a shape. So the sign is dropped first, which costs nothing.
const full=['sampler2D','samplerCube','sampler3D','sampler2DArray','sampler2DShadow'].map(kind=>'precision highp '+kind+';').join('')+'\n#define pow(a,b) pow(abs(a),b)'
export function exact(renderer){
 const gl=renderer.getContext(),send=gl.shaderSource
 gl.shaderSource=(shader,text)=>send.call(gl,shader,text.replace('precision mediump sampler2DArray;',full))
 return renderer
}
