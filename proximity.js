// Distances are measured on the floor, from the player to the face of the device.
export const reach=1.35
const cosLimit=Math.cos(17*Math.PI/180)
export function selectTarget(stations,eye,dir,room,enabled){
 let best=null,score=Infinity
 for(let st of stations){
  if(st.room!==room)continue
  let dx=st.x-eye.x,dz=st.z-eye.z,dy=st.y-eye.y,d2=dx*dx+dz*dz
  if(d2>reach*reach||Math.abs(dy)>1.65||!enabled(st))continue
  let length=Math.hypot(dx,dy,dz)
  if(length<.1)continue
  let facing=(dir.x*dx+dir.y*dy+dir.z*dz)/length
  if(facing<cosLimit)continue
  let cost=1-facing+.005*d2
  if(cost<score){score=cost;best=st}
 }
 return best
}
