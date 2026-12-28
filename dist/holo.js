// Drawing kit shared by every live display: one palette, two typefaces, and the marks that make
// up an instrument. Displays draw on a clear ground, so one canvas serves as a hologram on the
// page and, over black, as a console screen in the room.
import {T,paint,reading,lit,handheld} from './art.js'
export const tone={pale:'#f4f7fa',ice:'#83d8f5',blue:'#519de0',dim:'#a2b9cf',amber:'#f2ba65',red:'#f0606a',faint:'rgba(81,157,224,.24)',edge:'rgba(81,157,224,.65)'}
export const type={title:'Michroma,sans-serif',body:'"Inter Tight",sans-serif'}
export const pad=(v,n=3)=>String(Math.round(v)).padStart(n,'0')
const tau=2*Math.PI

export function kit(a){
 const k={a,
  text(str,x,y,size=28,color=tone.pale,align='left',{face=type.body,weight=550}={}){
    a.fillStyle=color;a.textAlign=align;a.textBaseline='middle';a.font=(face===type.title?400:weight)+' '+size+'px '+face;a.fillText(str,x,y)
  },
  title(str,x,y,size=22,color=tone.pale,align='left'){k.text(str,x,y,size,color,align,{face:type.title})},
  line(points,color=tone.ice,width=2){
    a.strokeStyle=color;a.lineWidth=width;a.beginPath();points.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.stroke()
  },
  arc(x,y,r,color=tone.ice,width=2,from=0,to=tau){a.strokeStyle=color;a.lineWidth=width;a.beginPath();a.arc(x,y,r,from,to);a.stroke()},
  rect(x,y,w,h,color){a.fillStyle=color;a.fillRect(x,y,w,h)},
  dot(x,y,r,color){a.fillStyle=color;a.beginPath();a.arc(x,y,r,0,tau);a.fill()},
  // Segmented bar. `f` is 0..1.
  bar(x,y,w,f,color=tone.ice,{h=8,n=Math.round(w/11)}={}){
    const step=w/n,on=Math.round(Math.min(1,Math.max(0,f))*n)
    for(let i=0;i<n;i++)k.rect(x+i*step,y,step-3,h,i<on?color:tone.faint)
  },
  // Ring gauge, filled clockwise from the top.
  dial(x,y,r,f,color=tone.ice,width=6){k.arc(x,y,r,tone.faint,width);if(f>.004)k.arc(x,y,r,color,width,-Math.PI/2,-Math.PI/2+tau*Math.min(1,f))},
  // Panel outline with two cut corners and a bright run along the header.
  frame(x,y,w,h,{cut=26,fill='rgba(7,24,44,.36)'}={}){
    a.beginPath();a.moveTo(x+cut,y);a.lineTo(x+w,y);a.lineTo(x+w,y+h-cut);a.lineTo(x+w-cut,y+h);a.lineTo(x,y+h);a.lineTo(x,y+cut);a.closePath()
    a.fillStyle=fill;a.fill();a.strokeStyle=tone.edge;a.lineWidth=2;a.stroke()
    k.line([[x+cut,y],[x+w*.42,y]],tone.ice,5);k.line([[x+w,y+h-cut-h*.18],[x+w,y+h-cut]],tone.ice,5)
  },
  // Trace of recent samples with a soft fill below. `value` picks 0..1 from a row.
  spark(rows,value,x,y,w,h,color,span=120){
    if(rows.length<2)return
    const at=i=>[x+w*(1-(rows.length-1-i)/(span-1)),y+h*(1-Math.min(1,Math.max(0,value(rows[i]))))]
    a.beginPath();a.moveTo(at(0)[0],y+h);rows.forEach((_,i)=>a.lineTo(...at(i)));a.lineTo(x+w,y+h);a.closePath()
    a.globalAlpha=.16;a.fillStyle=color;a.fill();a.globalAlpha=1
    k.line(rows.map((_,i)=>at(i)),color,3);k.dot(...at(rows.length-1),5,color)
  }
 }
 return k
}
// A canvas, its kit and a material that shows it. Colour is premultiplied so faint marks stay
// faint on an opaque console screen as well as on glass. On a phone the screens in the room are
// half as fine: they are small there, and each new picture has to be sent to the graphics chip.
// The canvas itself may also be on the page, and stays as it is.
export function display(w,h,{glass=false}={}){
 const small=handheld?.5:1,map=paint(w*(glass?small:1),h*(glass?small:1),()=>{}),canvas=map.image,a=canvas.getContext('2d')
 if(glass)a.scale(small,small)
 const copy=handheld&&!glass?map.image=Object.assign(document.createElement('canvas'),{width:w/2,height:h/2}):null,b=copy?.getContext('2d',reading)
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.anisotropy=2;map.premultiplyAlpha=true
 const material=glass?lit(0xffffff,{map,transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide,fog:false}):lit(0xffffff,{map})
 return {canvas,material,kit:kit(a),draw(render,...args){
   a.clearRect(0,0,w,h);render(this.kit,...args)
   if(b){b.clearRect(0,0,w/2,h/2);b.drawImage(canvas,0,0,w/2,h/2)}map.needsUpdate=true
 }}
}
