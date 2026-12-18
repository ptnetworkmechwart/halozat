import * as T from 'three'
import {CableTube} from './cablepath.js'
import {cordLength} from './physical.js'
const V=T.Vector3,M=T.Matrix4,Q=T.Quaternion
const clamp=T.MathUtils.clamp
const gripEnd=m=>new V(0,-.056,.044).applyMatrix4(m)
const location=m=>new V().setFromMatrixPosition(m)
const rotation=m=>new Q().setFromRotationMatrix(new M().extractRotation(m))
const cable=new T.MeshStandardMaterial({color:0x202938,roughness:.62})
const flex=new T.MeshStandardMaterial({color:0xff9b1e,roughness:.55})

// Leads have a fixed strain relief. The flexible part hangs between the
// relief and the plug, touching the floor when there is enough slack.
function curve(u,pose,swing=new V(),stretch=1){
 const points=u.stem.slice(),b=gripEnd(pose)
 const end=new V(0,-.105,.044).applyMatrix4(pose)
 // Feed a lead travelling towards the aisle over the front edge of the desk.
 if(u.desk){
  const local=end.clone().applyMatrix4(u.base.matrixWorld.clone().invert())
  const z=clamp(local.z-.04,-.17,.54)
  if(z>-.15){
   const onDesk=(x,y,z)=>new V(x,y,z).applyMatrix4(u.base.matrixWorld)
   points.push(onDesk(-.565,.856,z))
   if(z>.52)points.push(onDesk(-.571,.836,.565))
  }
 }
 const a=points.at(-1)
 const d=a.distanceTo(end),floor=u.floor+.018
 const sag=Math.min(1.85,d*.37+.07,Math.sqrt(Math.max(0,cordLength(u.id)**2-d*d))*.45)*stretch
 const count=16
 for(let j=1;j<count;j++){
  const t=j/count,k=4*t*(1-t),p=a.clone().lerp(end,t)
  p.addScaledVector(swing,k)
  p.y=Math.max(floor,p.y-k*sag)
  points.push(p)
 }
 points.push(end,b)
 return points
}
export function reachError(source,target){
 if(!source||!target)return 'Az eszköz vagy a konnektor már nincs itt.'
 if(source.room!==target.room||source.zone!==target.zone)return 'Keress konnektort ugyanebben a helyiségben!'
 if(source.id===target.id)return ''
 const d=source.stem.at(-1).distanceTo(gripEnd(target.seat))
 return d>cordLength(source.id)?'Túl rövid a kábel · '+d.toFixed(1)+' m · Használj közelebbi aljzatot vagy elosztót!':''
}
export function cordMotion(scene,plug,refresh){
 const head=new T.Mesh(plug.geometry,plug.material)
 const live=new T.Mesh(new CableTube(200),cable)
 head.matrixAutoUpdate=false;head.frustumCulled=live.frustumCulled=false
 head.visible=live.visible=false;scene.add(head,live)
 const seated=new Map()
 let held=null,anim=null,length=0,previous=null
 const offset=new V(),velocity=new V()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function begin(u,take){
  if(!u)return
  const from=head.visible&&anim?.id===u.id?head.matrix.clone():u.current.clone()
  held=take?u.id:null
  anim={id:u.id,from,age:0}
  previous=null;offset.set(0,0,0);velocity.set(0,0,0)
  live.material=u.ext?flex:cable
  length=0
 }
 function finish(){
  held=anim=previous=null;length=0;head.visible=live.visible=false
 }
 function grip(id,sources){
  if(id===held)return
  if(id)begin(sources.get(id),true)
  else if(held)begin(sources.get(held),false)
  refresh()
 }
 function settled(sources){
  for(const [id,m] of seated){
   const u=sources.get(id)
   if(!u?.external||id===anim?.id){scene.remove(m);m.geometry.dispose();seated.delete(id)}
  }
  for(const u of sources.values()){
   if(!u.external||u.id===anim?.id)continue
   let mesh=seated.get(u.id)
   if(!mesh){
    mesh=new T.Mesh(new CableTube(200),u.ext?flex:cable)
    seated.set(u.id,mesh);scene.add(mesh)
   }
   const key=u.current.elements.join(',')+u.stem[0].toArray().join(',')
   if(mesh.userData.key!==key){
    mesh.userData.key=key
    mesh.geometry.shape(curve(u,u.current),.009,null)
    mesh.geometry.computeBoundingSphere()
   }
  }
 }
 function tick(dt,time,camera,sources,walk,bob){
  if(!anim)return
  const u=sources.get(anim.id)
  if(!u){finish();refresh();return}
  const motion=!reduced.matches
  anim.age+=dt
  const t=motion?Math.min(1,anim.age/(held ? .30 : .38)):1
  const ease=t*t*(3-2*t)
  const sway=motion?bob:0
  const goal=held?camera.matrixWorld.clone().multiply(new M().makeRotationFromEuler(new T.Euler(.22,1.58,-.26+Math.sin(walk)*sway*.08))
   .setPosition(Math.min(.27,camera.aspect*.185),-.112+Math.sin(walk*2)*sway*.011,-.485)):u.current
  const pos=location(anim.from).lerp(location(goal),ease)
  pos.y+=.105*Math.sin(Math.PI*t)
  const rot=rotation(anim.from).slerp(rotation(goal),ease)
  const size=new V().setFromMatrixScale(anim.from).lerp(new V().setFromMatrixScale(goal),ease)
  head.matrix.compose(pos,rot,size);head.matrixWorldNeedsUpdate=true
  head.visible=live.visible=true
  // Critically damped lateral lag. Substeps keep slow school PCs stable.
  if(previous&&motion){
   const lag=previous.clone().sub(pos).clampLength(0,.15)
   velocity.addScaledVector(lag,6)
   for(let left=dt;left>0;left-=1/90){
    const h=Math.min(left,1/90)
    velocity.addScaledVector(offset,-55*h).multiplyScalar(Math.exp(-9*h))
    offset.addScaledVector(velocity,h).clampLength(0,.26)
   }
  }
  previous=pos
  const points=curve(u,head.matrix,offset,held?1:1+.16*Math.sin(t*7)*(1-t))
  live.geometry.shape(points,.009,null)
  length=u.stem.at(-1).distanceTo(gripEnd(head.matrix))
  if(t===1&&!held){finish();refresh()}
 }
 return {grip,tick,settled,finish,get moving(){return anim?.id},get held(){return held},get length(){return length}}
}
