// Turning vectors between the frame of the stars and the ship's own frame (bow is -Z).
// The ship turns by `bearing` about Y, then by `angle` about X.
export function sight([x,y,z],bearing,angle){
  const c=Math.cos(bearing),s=Math.sin(bearing),u=x*c+z*s,w=z*c-x*s,a=Math.cos(angle),b=Math.sin(angle)
  return [u,y*a-w*b,y*b+w*a]
}
export function unsight([u,q,r],bearing,angle){
  const c=Math.cos(bearing),s=Math.sin(bearing),a=Math.cos(angle),b=Math.sin(angle),y=q*a+r*b,w=r*a-q*b
  return [u*c-w*s,y,u*s+w*c]
}
