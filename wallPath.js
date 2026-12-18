import {Vector3 as V} from 'three'
import {backwards,tracing,isRiser} from './wall.js'
const S=Math.PI,N=0,W=S/2,E=-W
export const riserDefs=[
 {id:'RISER_FSZ',name:'GERINC G1/G2 · FALBAN (FSZ ↔ EM)',room:0,x:3.55,y:.94,z:-.52,ry:0,ports:['RISER:DN1','RISER:DN2'],pipeY:2.44,pipeH:3.0,pipeOff:[0,-.03]},
 {id:'RISER_EM',name:'GERINC G1/G2 · FALBAN (EM ↔ FSZ)',room:3,x:11.82,y:4.1+.94,z:.65,ry:E,ports:['RISER:UP1','RISER:UP2'],pipeY:4.1+.47,pipeH:.94,pipeOff:[-.03,0]}
]
export const riserOffset=i=>i===0?-.085:.085
export function riserRoute(key,startDown=false){
 const [lower,upper]=riserDefs,offset=riserOffset(+key[1]-1)
 return route({...upper,id:key,z:upper.z+offset},{...lower,x:lower.x+offset},startDown)
}
export const roomNames=['Szerverterem','Gépterem 1','Gépterem 2','Emelet','Lépcsőház']
export const normal=yaw=>new V(Math.sin(yaw),0,Math.cos(yaw))
const vec=(x,y,z)=>new V(x,y,z)
// Plane, inward normal and solid intervals in the current room. Openings,
// glazing and the stair void are excluded from the available mounting area.
const walls=[
 [[N,-.52,-5.7,-.56],[N,-.52,1.9,5.75],[E,5.82,-.4,5.65],[S,5.82,-.36,1.56],[S,5.82,4.03,5.63]],
 [[S,-.82,-5.57,-.62],[S,-.82,1.93,5.64],[W,-5.69,-2.98,-1.82],[E,5.82,-5.65,-3.86],[E,5.82,-1.39,-1.04]],
 [[S,-.82,6.32,17.57],[W,6.1,-5.63,-3.86],[W,6.1,-1.39,-1.06]],
 [[E,11.82,-5.6,5.65],[S,5.82,-.19,11.64],[W,-5.69,-2.79,-1.63]]
]
export function placement(eye,dir,room){
 let best=null,reach=2.32
 for(const [ry,plane,lo,hi] of walls[room]||[]){
  const vertical=Math.abs(ry)===W,axis=vertical?'x':'z'
  if(dir.dot(normal(ry))>-.22)continue
  const d=(plane-eye[axis])/dir[axis]
  if(d<.20||d>reach)continue
  const hit=eye.clone().addScaledVector(dir,d),along=vertical?hit.z:hit.x
  const h=hit.y-(room===3?4.1:0)
  if(along<lo||along>hi||h<.4||h>2.42)continue
  if(room===0&&ry===N&&along>3.18&&h<1.88)continue
  if(room===0&&ry===N&&along>-4.74&&along<-1.16)continue
  if(room===0&&ry===E&&along>4.01&&along<5.29&&h<2.1)continue
  if(room===0&&ry===S&&along<0&&h<.68)continue
  const snap=a=>Math.round(a*100)/100
  best={x:snap(hit.x),y:snap(hit.y),z:snap(hit.z),room,ry}
  reach=d
 }
 return best
}
// One ordered centreline for all four passes. Piercings have real wall
// thickness. They are worked from the entry face, in the direction of travel.
export function route(wo,admin,startDown=false){
 const {x,y,z,ry,room,id}=wo
 const i=+id[1]-1,riser=isRiser(id),ax=riser?admin.x:admin.x+(i%4-1.5)*.2
 let jack=vec(x,y+.02,z).addScaledVector(normal(ry),.084)
 let socket=vec(ax,riser?admin.y+.02:1.38-Math.floor(i/4)*.185,admin.z+(riser?.09:.078))
 const segments=[]
 let from=jack.clone(),length=0
 const to=(room,yaw,x,y,z,bore=false)=>{
  const end=vec(x,y,z),len=from.distanceTo(end)
  if(len<.00001)return
  const tangent=end.clone().sub(from).divideScalar(len)
  segments.push({room,yaw,from,end,len,start:length,tangent,bore})
  length+=len;from=end
 }
 // G1 rises above G2 at both plates so the two bends never intersect.
 const H=riser?3.15-i*.39:2.91+(i%4)*.026
 const top=riser?6.58-i*.20:room===3?6.78:H
 // Raise the channel above the door lintels before crossing an opening.
 to(room,ry,jack.x,top,jack.z)
 if(room===3){
  if(ry!==S)to(3,ry,jack.x,top,5.68)
  to(3,S,-4.9,top,5.68)
  to(4,S,-.60,H,5.68)
  to(0,S,5.70,H,5.68)
  to(0,E,5.70,H,-.43)
 }else if(room===0){
  if(ry===S)to(0,S,5.70,H,jack.z)
  if(ry!==N)to(0,E,from.x,H,-.43)
 }else{
  if(room===2){
   if(ry===W)to(2,W,jack.x,H,-1.28)
   else{
    to(2,S,6.19,H,jack.z)
    to(2,W,6.19,H,-1.28)
   }
   to(2,W,5.72,H,-1.28,true)
   to(1,E,5.72,H,-.91)
  }else if(ry!==S)to(1,ry,jack.x,H,-.91)
  const crossing=from.x<4.2?3.05:4.97
  to(1,S,crossing,H,from.z)
  to(1,S,crossing,H,-.43,true)
 }
 to(0,N,ax,H,from.z)
 // The masonry stops at the frame. The final tail is punched inside the panel.
 to(0,N,ax,riser?socket.y:1.60,from.z)
 if(riser&&startDown){
  const upper=jack;jack=socket;socket=upper
  segments.reverse()
  for(const seg of segments){
   const end=seg.from;seg.from=seg.end;seg.end=end
   seg.start=length-seg.start-seg.len
   seg.tangent.negate()
  }
 }
 const segment=(d,rev=false)=>segments.find(s=>d<s.start+s.len+(rev?1e-8:-1e-8))||segments.at(-1)
 function point(d){
  const seg=segment(d)
  return seg.from.clone().addScaledVector(seg.tangent,Math.max(0,Math.min(seg.len,d-seg.start)))
 }
 function goal(r){
  const reverse=backwards(r.step)
  if(!tracing(r.step)){
   const first=r.step<6,{room,yaw}=first?segments[0]:segments.at(-1)
   return {point:first?jack:socket,room,yaw}
  }
  const d=(reverse?1-r.progress:r.progress)*length
  const seg=segment(d,reverse)
  if(seg.bore&&reverse)return {...seg,point:seg.end,room:seg.room-1,yaw:seg.yaw+Math.PI}
  return {...seg,point:seg.bore?seg.from:point(d)}
 }
 return {riser,length,segments,segment,point,goal,jack,socket}
}
export function rayHit(goal,eye,dir,room){
 if(goal.room!==room&&!(goal.room===4&&eye.z>4.1&&eye.x<.55))return null
 const n=normal(goal.yaw),depth=eye.clone().sub(goal.point).dot(n),dot=-dir.dot(n)
 if(depth<.02||dot<.05)return null
 const d=depth/dot
 if(d>3.10)return null
 return eye.clone().addScaledVector(dir,d)
}
