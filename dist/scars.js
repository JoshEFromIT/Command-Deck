// Where the ground has been blown open. Everything that covers the ground (earth, paving, woods)
// asks the same question of the same short list, so a crater is a real hole in all of them.
import {T} from './art.js'
export const scars={scars:{value:Array.from({length:24},()=>new T.Vector4())},pits:{value:0},     // x, z, radius
 blaze:{value:Array.from({length:8},()=>new T.Vector4())}}                                        // fire in the woods: x, z, radius, how hot
export const scarred=`uniform vec4 scars[24];uniform int pits;
// x: inside a crater, where the ground is left out. y: how scorched. z: cracks in what was paved.
vec3 scarred(vec2 g){vec3 o=vec3(0.);
  for(int i=0;i<24;i++){if(i>=pits)break;vec4 s=scars[i];vec2 d=g-s.xy;float q=dot(d,d)/(s.z*s.z);if(q>12.)continue;q=sqrt(q);
    float a=atan(d.y,d.x);o.x=max(o.x,step(q,.95));o.y=max(o.y,smoothstep(3.3,.9,q+.5*sin(a*5.+s.x)*sin(a*11.+s.y)));
    o.z=max(o.z,smoothstep(.93,1.,abs(sin(a*4.5+s.x+.5*sin(q*6.+s.y))))*smoothstep(2.7,1.1,q));}
  return o;}
// Where the woods burn (wildfire.js). x: burnt out. y: alight.
uniform vec4 blaze[8];
vec2 singed(vec2 g){vec2 o=vec2(0.);
  for(int i=0;i<8;i++){vec4 f=blaze[i];if(f.z<=0.)continue;vec2 d=g-f.xy;float l=length(d);if(l>f.z*1.3+6.)continue;
    float a=atan(d.y,d.x),r=f.z*(1.+.16*sin(a*3.+f.x)+.1*sin(a*7.+f.y*1.7));o.x=max(o.x,1.-smoothstep(max(0.,r-3.),r,l));o.y=max(o.y,f.w*(exp(-(l-r)*(l-r)*.4)+.3*exp((l-r)*.3)*step(l,r)));}
  return o;}
`
