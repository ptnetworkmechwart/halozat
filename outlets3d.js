import {wallPower,powerZone} from './mains.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {destination,plugged,supplied,present,occupant,isSite2,isSchool,powerName,localCircuit} from './physical.js'
import {cordMotion,reachError} from './cordMotion.js'

// All receptacles, plugs and leads share a few instanced draws, including on low settings.
export function outletScene(scene,sign){
 const V=T.Vector3,M=T.Matrix4,half=Math.PI/2,units=[],batches=[]
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.48})
 const dark=0x172433,white=0xf5f6f7
 function batch(geometry,material=shell){
  const mesh=new T.InstancedMesh(geometry,material,192)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);batches.push(mesh)
  return mesh
 }
 function shape(draw){
  const geos=[]
  function part(geo,x,y,z,color){
   if(geo.index)geo=geo.toNonIndexed()
   geo.translate(x,y,z)
   const colors=new Float32Array(geo.attributes.position.count*3),c=new T.Color(color)
   for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
   geo.setAttribute('color',new T.BufferAttribute(colors,3));geos.push(geo)
  }
  draw((x,y,z,w,h,d,c)=>part(new RoundedBoxGeometry(w,h,d,1,.003),x,y,z,c),
       (x,y,z,r,d,c)=>part(new T.CylinderGeometry(r,r,d,20).rotateX(half),x,y,z,c),part)
  return batch(mergeGeometries(geos))
 }
 const socket=shape((box,disc)=>{
  box(0,0,0,.151,.152,.048,dark)
  box(0,0,.023,.143,.143,.016,white)
  box(0,.054,.032,.126,.019,.004,0xffac20)
  disc(0,-.01,.033,.052,.007,0x8997a9)
  disc(0,-.01,.037,.046,.006,0xd7dfe6)
  for(const x of [-.022,.022])disc(x,-.01,.041,.008,.003,0x0a1018)
  for(const y of [-.05,.03])box(0,y,.041,.017,.007,.006,0x67778a)
 })
 const led=batch(new T.BoxGeometry(.035,.01,.004),new T.MeshBasicMaterial())
 const plug=shape((box,disc)=>{
  disc(0,0,.022,.042,.044,dark)
  disc(0,0,.032,.043,.005,0xf9aa2a)
  disc(0,0,.041,.035,.01,0x364252)
  for(const x of [-.022,.022])disc(x,0,-.016,.005,.033,0xdeb05b)
  box(0,-.019,.044,.032,.059,.028,dark)
  for(let i=0;i<4;i++)box(0,-.04-i*.006,.044,.024,.004,.024,0x475465)
 })
 const voltage=batch(new T.PlaneGeometry(.193,.058),new T.MeshBasicMaterial({map:sign}))
 const leads=new Map()
 function add(id,base,x,y,z,from,tilt=-.5,side=1,scale=1,extra={}){
  const local=new M().makeRotationX(tilt).scale(new V(scale,scale,scale)).setPosition(x,y,z)
  const rest=extra.slot!=null
   ?new M().makeRotationZ(-.35).multiply(new M().makeRotationY(.85)).setPosition(0,.27,.078)
   :new M().makeRotationZ(side*1.08).multiply(new M().makeRotationY(-side*1.65)).setPosition(side*.13,-.018,.042)
  const loosePose=local.multiply(rest)
  const key=JSON.stringify([from,x,y,z,tilt,side,scale])
  if(!leads.has(key)){
   const p=new V(0,-.056,.044).applyMatrix4(loosePose)
   const q=new V(0,-.085,.044).applyMatrix4(loosePose)
   const path=new T.CatmullRomCurve3([...from.map(pt=>new V(...pt)),q,p])
   leads.set(key,shape((box,disc,part)=>part(new T.TubeGeometry(path,24,.008,6,false),0,0,0,0x18202d)))
  }
  units.push({id,base,loosePose,cord:leads.get(key),from,pos:new V(),shown:false,...extra})
 }
 function rack(base,n){
  for(let i=0;i<5;i++){
   const x=(i-2)*.132
   add('',base,x,.824,.621,[[x,1.235,.60],[x+.024,1.115,.653],[x-.03,.995,.675]],-.1,1,.80,{rack:n,slot:i})
  }
 }
 const stripBody=shape((box,disc)=>{
  box(0,.053,0,.976,.093,.198,0x222e43)
  box(0,.094,0,.962,.02,.183,0xe7ecf2)
  box(-.33,.102,0,.14,.026,.148,0x1d2639)
  box(-.48,.055,0,.094,.032,.036,0xe78b19)
  for(const z of [-.064,.064])disc(.45,.061,z,.009,.018,0x929eab)
 })
 const rocker=batch(new RoundedBoxGeometry(.10,.033,.105,2,.009),new T.MeshBasicMaterial())
 const sources=new Map(),targets=new Map(),bodies=[],push=(mesh,m)=>mesh.setMatrixAt(mesh.count++,m)
 let state,stations
 const motion=cordMotion(scene,plug,()=>{if(state)sync(state,stations)})
 function addWall(s,q){
  const face=new M().makeRotationY(q.ry).scale(new V(1.30,1.30,1.30)).setPosition(q.x,q.y,q.z)
  const pos=new V(0,0,.042).applyMatrix4(face)
  const seat=face.clone().multiply(new M().makeTranslation(0,-.01,.041))
  targets.set(q.id,{id:q.id,room:q.room,pos,face,seat,zone:powerZone(s,q),ry:q.ry})
  push(voltage,face.clone().multiply(new M().makeTranslation(0,.117,.022)))
 }
 function stripLayout(s,id,q){
  const matrix=new M().makeRotationY(q.ry).setPosition(q.x,q.y,q.z)
  const at=(x,y,z)=>new V(x,y,z).applyMatrix4(matrix)
  const pos=at(-.33,.135,0)
  const u={id,ext:true,room:q.room,pos,floor:q.y,stem:[at(-.5,.055,0),at(-.568,.032,.036)]}
  u.zone=powerZone(s,{room:u.room,x:u.pos.x})
  u.loose=matrix.clone().multiply(new M().makeRotationY(half).setPosition(-.66,.067,.08))
  const ports=[]
  for(let i=0;i<4;i++){
   const key=id+'.'+(i+1),x=-.155+i*.17
   const face=matrix.clone().multiply(new M().makeRotationX(-half).setPosition(x,.12,0))
   ports.push({id:key,strip:id,pos:at(x,.16,0),room:q.room,zone:u.zone,face,seat:face.clone().multiply(new M().makeTranslation(0,-.01,.041))})
  }
  return {matrix,u,ports}
 }
 function addStrip(s,id,q){
  const {matrix,u,ports}=stripLayout(s,id,q)
  sources.set(id,u);bodies.push(u)
  push(stripBody,matrix)
  rocker.setColorAt(rocker.count,new T.Color(!q.on?0x5e2834:supplied(s,id)?0x21cd83:0xff4a29))
  push(rocker,matrix.clone().multiply(new M().makeRotationZ(q.on ? .15 : -.15).setPosition(-.33,.127,0)))
  for(const port of ports)targets.set(port.id,port)
 }
 // Use the proposed plug positions, including rotation, for every attached lead.
 function stripError(id,q){
  if(!state.power.strips?.[id])return 'Az elosztó már nincs itt.'
  const {u,ports}=stripLayout(state,id,q)
  const dest=destination(state,id)
  if(dest){
   const error=reachError(u,targets.get(dest))
   if(error)return powerName(id)+' · '+error
  }
  for(const port of ports){
   const owner=occupant(state,port.id)
   if(!owner)continue
   const error=reachError(sources.get(owner),port)
   if(error)return powerName(owner)+' · '+error
  }
  return ''
 }
 function sync(s,list){
  state=s;stations=list
  sources.clear();targets.clear();bodies.length=0
  for(const mesh of batches)mesh.count=0
  for(const u of units){
   if(u.rack){
    const n=u.rack==='upper'?(isSite2(s)?5:2):u.rack
    u.id=s.rackSlots?.[n]?.[u.slot]
    u.room=u.rack==='upper'?3:n===2?5:0
   }else u.room=u.phone?0:stations.find(st=>st.id===u.id)?.room
   u.shown=!!(s.power?.sockets&&u.id&&u.base.visible&&(u.phone||present(s,u.id))&&(u.rack!==2||isSite2(s)))
   if(!u.shown)continue
   u.base.updateWorldMatrix(true,false)
   u.loose=u.base.matrixWorld.clone().multiply(u.loosePose)
   u.pos.setFromMatrixPosition(u.loose)
   u.floor=u.room===3?4.1:u.room===5 ? .034 : 0
   u.zone=powerZone(s,{room:u.room,x:u.pos.x})
   u.stem=u.from.map(p=>new V(...p).applyMatrix4(u.base.matrixWorld))
   sources.set(u.id,u)
  }
  if(s.power?.sockets)for(const q of wallPower(s))addWall(s,q)
  for(const [id,q] of Object.entries(s.power?.strips||{}))addStrip(s,id,q)
  for(const u of targets.values()){
   const owner=occupant(s,u.id)
   const live=u.strip?supplied(s,u.strip)&&s.power.strips[u.strip].on:!s.power.breaker[localCircuit(s,u.id)]
   push(socket,u.face)
   led.setColorAt(led.count,new T.Color(!live?0xff361b:!owner?0x285684:s.live?.boot[owner]?0xff9a18:0x26ff87))
   push(led,u.face.clone().multiply(new M().makeTranslation(0,.054,.036)))
  }
  for(const u of sources.values()){
   const seated=targets.get(destination(s,u.id))
   u.current=seated?.seat||u.loose
   u.external=!!u.ext||!!seated
   if(motion.moving===u.id)continue
   push(plug,u.current)
   if(!u.external)push(u.cord,u.base.matrixWorld)
  }
  motion.settled(sources)
  for(const mesh of batches)if(mesh.count){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 function hit(eye,dir,room){
  let best=null,score=Infinity
  function aim(u,p,r,kind){
   if(u.room!==room)return
   const x=p.x-eye.x,y=p.y-eye.y,z=p.z-eye.z
   if(x*x+z*z>1.45**2)return
   if(u.ry!=null&&x*Math.sin(u.ry)+z*Math.cos(u.ry)>=0)return
   const d=x*dir.x+y*dir.y+z*dir.z
   const miss=x*x+y*y+z*z-d*d
   if(d<0||miss>r*r||miss>=score)return
   score=miss
   best={id:u.id,name:powerName(u.id),x:p.x,y:p.y,z:p.z,power:kind,strip:u.strip||u.ext&&u.id}
  }
  for(const u of targets.values())aim(u,u.pos,u.strip ? .088 : .144,'socket')
  for(const u of bodies)aim(u,u.pos,.14,'strip')
  if(!motion.held)for(const u of sources.values())if(u.room===room&&!plugged(state,u.id)&&motion.moving!==u.id)
   aim(u,new V(0,0,.025).applyMatrix4(u.loose),.066,'lead')
  return best
 }
 return {add,rack,sync,hit,stripError,cancelMotion(s){
   if(motion.moving){motion.finish();sync(s,stations)}
  },grip:id=>motion.grip(id,sources),tick:(dt,time,camera,walk,bob)=>motion.tick(dt,time,camera,sources,walk,bob),
  canReach:(id,key)=>reachError(sources.get(id),targets.get(key)),has:id=>sources.has(id),
  get length(){return motion.length},get moving(){return motion.moving}}
}
