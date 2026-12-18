import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Vector3 as V} from 'three'

// Dimensions match the slabs, stairs, guards and paving in world.js, in metres.
export const upper=4.10
const run=4.30,steps=18,rise=upper/steps
// Raised door plates and courtyard kerbs, padded by the tube radius.
const plates=[[1.14,1.58,-.89,-.47,.024],[5.74,6.16,-2.05,-1.61,.024]]
const sitePlates=plates.concat([[12,18.46,2.32,2.56,.085],[12,18.46,4.44,4.68,.085]])
export function surface(x,z,y,site){
 if(z>4.39&&x<-.53&&x>-4.96){
  const count=Math.max(0,Math.min(steps,Math.ceil((-.55-x)*steps/run)))
  return count*rise+.036
 }
 if(y>=upper-.01)return upper
 for(const [x0,x1,z0,z1,h] of site?sitePlates:plates)if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return h
 if(site&&z>-.6&&x>12){
  if(x>18.46)return .034
  return .045
 }
 return 0
}
// Split long straight runs before rounding. Merely clamping control points
// would miss a narrow obstacle between two widely spaced points.
function clearPlates(pts,site){
 let out=[pts[0]]
 for(let i=1;i<pts.length;i++){
  const [x,y,z]=pts[i-1],[u,v,w]=pts[i],dx=u-x,dz=w-z,len=Math.hypot(dx,dz)
  let bends=[]
  if(len>.001&&Math.min(y,v)<.09)for(let [x0,x1,z0,z1,h] of site?sitePlates:plates){
   if(Math.min(x,u)>x1||Math.max(x,u)<x0||Math.min(z,w)>z1||Math.max(z,w)<z0)continue
   let lo=0,hi=1
   for(let [a,b,p,d] of [[x0,x1,x,dx],[z0,z1,z,dz]])if(d){
    const t=(a-p)/d,r=(b-p)/d
    lo=Math.max(lo,Math.min(t,r));hi=Math.min(hi,Math.max(t,r))
   }
   if(lo>hi)continue
   const pad=.048/len
   for(let t of [lo-pad,hi+pad]){
    const f=Math.max(0,Math.min(1,t))
    if(f===0)out.at(-1)[1]=Math.max(out.at(-1)[1],h)
    else if(f===1)pts[i][1]=Math.max(pts[i][1],h)
    else bends.push([f,[x+dx*f,Math.max(h,y+(v-y)*f),z+dz*f]])
   }
  }
  for(const [,p] of bends.sort((a,b)=>a[0]-b[0]))out.push(p)
  out.push(pts[i])
 }
 return out
}
function zone([x,y,z],site,school){
 if(z>4.4&&x<-.52&&x>-4.99)return 'steps'
 if(y>=upper-.01)return school&&x>7.05?'teachers':'upper'
 if(z<-.68)return x>5.95?'lab2':'lab'
 if(site&&z>=6)return 'passage'
 if(x<=5.95)return 'admin'
 if(!site)return 'office'
 return x<11.95?'hall':x<18.4?'yard':x<22.6?'branch':'desks'
}
// Each doorway has an approach point on both sides, so even oblique runs
// clear the frame. The common ancestor also handles trips in reverse.
export function floorRoute(a,b,site=false,school=false,lane=0){
 const l=lane*.031
 const portals={
  lab2:['lab',[6.33,0,-2.36+l],[5.58,0,-2.36+l]],
  lab:['admin',[.91+l,0,-1.08],[.91+l,0,-.28]],
  office:['admin',[6.36,0,3.54+l],[5.55,0,3.54+l]],
  passage:['admin',[2.8+l,0,7.45+l],[2.8+l,0,6.34],[2.8+l,0,5.23]],
  hall:['passage',[9+l,0,5.36],[9+l,0,6.4],[9+l,0,7.45+l]],
  yard:['hall',[12.38,.045,3.54+l],[11.87,.045,3.54+l],[11.56,0,3.54+l]],
  branch:['yard',[18.82,.034,3.54+l],[18.52,.045,3.54+l],[18.07,.045,3.54+l]],
  desks:['branch',[22.96,.034,3.54+l],[22.24,.034,3.54+l]],
  teachers:['upper',[7.46,upper,.26+l],[6.68,upper,.26+l]],
  upper:['steps',[-5.23,upper,3.93],[-5.23,upper,5.08+l],[-4.92,upper+.04,5.08+l]],
  steps:['admin',[-.36,0,5.08+l],[-.2,0,5.08+l],[.12,0,4.14]]
 }
 function chain(p){
  let list=[zone(p,site,school)]
  while(portals[list.at(-1)])list.push(portals[list.at(-1)][0])
  return list
 }
 let left=chain(a),right=chain(b),common=left.find(k=>right.includes(k))
 function route(list){return list.slice(0,list.indexOf(common)).flatMap(k=>portals[k].slice(1))}
 let pts=[[...a],...route(left),...route(right).reverse(),[...b]]
 // Follow individual treads with a short rounded transition over each nose.
 for(let i=pts.length-1;i>0;i--){
  let [x,,z]=pts[i-1],[u,,v]=pts[i]
  if(z<4.4||v<4.4||Math.max(x,u)>-.34||Math.min(x,u)<-5)continue
  let flight=[]
  for(let n=0;n<steps;n++){
   const edge=-.60-n*run/steps
   for(let delta of [.15,.095]){
    let t=(edge+delta-x)/(u-x)
    if(t>0&&t<1)flight.push([edge+delta,(n+(delta===.15?0:1))*rise+.04,z+(v-z)*t])
   }
  }
  pts.splice(i,0,...(x<u?flight.reverse():flight))
 }
 return clearPlates(pts,site).map(([x,y,z])=>[x,Math.max(y,surface(x,z,y,site))+.022,z])
}

// Round corners inside their adjacent segments. No overshoot on flat spans.
// The same indexed buffer is reused when the free end follows the camera.
const sides=8,cos=[],sin=[]
for(let j=0;j<sides;j++){cos.push(Math.cos(j*Math.PI/4));sin.push(Math.sin(j*Math.PI/4))}
export class CableTube extends BufferGeometry{
 constructor(capacity=512){
  super()
  this.rings=Array.from({length:capacity},()=>new V())
  this.lengths=new Float32Array(capacity)
  let idx=[]
  for(let i=0;i<capacity-1;i++)for(let j=0;j<sides;j++){
   let a=i*sides+j,b=i*sides+(j+1)%sides
   idx.push(a,b,a+sides,b,b+sides,a+sides)
  }
  this.setIndex(idx)
  for(let name of ['position','normal'])this.setAttribute(name,new BufferAttribute(new Float32Array(capacity*sides*3),3).setUsage(DynamicDrawUsage))
 }
 shape(points,radius,site=false){
  const rings=this.rings,dist=this.lengths
  let count=0
  const add=p=>{
   let q=rings[count].copy(p)
   if(site!==null)q.y=Math.max(q.y,surface(q.x,q.z,q.y,site)+radius+.004)
   if(count&&q.distanceToSquared(rings[count-1])<1e-10)return
   dist[count]=count?dist[count-1]+q.distanceTo(rings[count-1]):0
   count++
  }
  let pts=points.map(p=>p.isVector3?p:new V(...p)),start=new V(),end=new V(),tmp=new V()
  add(pts[0])
  for(let i=1;i<pts.length-1;i++){
   let a=pts[i-1],p=pts[i],b=pts[i+1],d=a.distanceTo(p),e=b.distanceTo(p)
   if(Math.min(d,e)<.0001){add(p);continue}
   let r=Math.min(site===null?58:.18,d*.28,e*.28)
   start.copy(p).lerp(a,r/d);end.copy(p).lerp(b,r/e)
   for(let j=0;j<=5;j++){
    let t=j/5
    add(tmp.copy(start).multiplyScalar((1-t)**2).addScaledVector(p,2*t*(1-t)).addScaledVector(end,t*t))
   }
  }
  add(pts.at(-1))
  const {position,normal}=this.attributes
  let tangent=new V(),side=new V(),other=new V(),n=new V()
  for(let i=0;i<count;i++){
   let p=rings[i]
   tangent.subVectors(rings[Math.min(count-1,i+1)],rings[Math.max(0,i-1)]).normalize()
   if(!tangent.lengthSq())tangent.set(0,1,0)
   if(!i||Math.abs(side.dot(tangent))>.999)side.set(1,0,0)
   if(Math.abs(side.dot(tangent))>.999)side.set(0,0,1)
   side.addScaledVector(tangent,-side.dot(tangent)).normalize()
   other.crossVectors(tangent,side)
   for(let j=0;j<sides;j++){
    n.copy(side).multiplyScalar(cos[j]).addScaledVector(other,sin[j])
    normal.setXYZ(i*sides+j,n.x,n.y,n.z)
    position.setXYZ(i*sides+j,p.x+radius*n.x,p.y+radius*n.y,p.z+radius*n.z)
   }
  }
  for(let attr of [normal,position]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count*sides*3);attr.needsUpdate=true
  }
  this.count=count
  this.total=Math.max(0,count-1)*sides*6
  this.setDrawRange(0,this.total)
  return this
 }
 getPointAt(f,target=new V()){
  const d=this.lengths,r=this.rings
  let lo=0,hi=this.count-1,at=f*d[hi]
  while(hi-lo>1){let i=(lo+hi)>>1;if(d[i]<at)lo=i;else hi=i}
  return target.lerpVectors(r[lo],r[hi],(at-d[lo])/(d[hi]-d[lo]||1))
 }
}
