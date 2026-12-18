import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {plugged,supplied,present,names} from './physical.js'

// All receptacles, plugs and leads share a few instanced draws, including on low settings.
export function outletScene(scene){
 const V=T.Vector3,M=T.Matrix4,half=Math.PI/2,units=[],batches=[]
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.48})
 const dark=0x172433,white=0xf5f6f7
 function batch(geometry,material=shell){
  const mesh=new T.InstancedMesh(geometry,material,40)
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
  disc(0,0,.041,.035,.01,0x364252)
  for(const x of [-.022,.022])disc(x,0,-.016,.005,.033,0xdeb05b)
  box(0,-.019,.044,.032,.059,.028,dark)
  for(let i=0;i<4;i++)box(0,-.04-i*.006,.044,.024,.004,.024,0x475465)
 })
 const leads=new Map()
 function add(id,base,x,y,z,from,tilt=-.5,side=1,scale=1){
  const local=new M().makeRotationX(tilt).scale(new V(scale,scale,scale)).setPosition(x,y,z)
  const poses=[new M().makeRotationZ(side*1.08).multiply(new M().makeRotationY(-side*1.65)).setPosition(side*.13,-.018,.042),new M().makeTranslation(0,-.01,.041)]
  const cords=poses.map((pose,i)=>{
   const key=JSON.stringify([from,x,y,z,tilt,side,scale,i])
   if(!leads.has(key)){
    const end=local.clone().multiply(pose)
    const p=new V(0,-.056,.044).applyMatrix4(end)
    const q=new V(0,-.085,.044).applyMatrix4(end)
    const path=new T.CatmullRomCurve3([...from.map(pt=>new V(...pt)),q,p])
    leads.set(key,shape((box,disc,part)=>part(new T.TubeGeometry(path,24,.008,6,false),0,0,0,0x18202d)))
   }
   return leads.get(key)
  })
  units.push({id,base,local,poses,cords,pos:new V(),shown:false})
 }
 const push=(mesh,m)=>mesh.setMatrixAt(mesh.count++,m)
 function sync(s,stations){
  for(const mesh of batches)mesh.count=0
  for(const u of units){
   u.shown=!!s.power?.sockets&&u.base.visible&&present(s,u.id)
   if(!u.shown)continue
   u.room=stations.find(st=>st.id===u.id)?.room
   u.base.updateWorldMatrix(true,false)
   const mat=u.base.matrixWorld.clone().multiply(u.local)
   const on=+plugged(s,u.id)
   push(socket,mat);push(plug,mat.clone().multiply(u.poses[on]))
   push(u.cords[on],u.base.matrixWorld)
   led.setColorAt(led.count,new T.Color(!on?0x2d3c4d:!supplied(s,u.id)?0xff2e16:s.live?.boot[u.id]?0xff9a18:0x26ff87))
   push(led,mat.clone().multiply(new M().makeTranslation(0,.054,.036)))
   u.pos.set(0,0,.042).applyMatrix4(mat)
  }
  for(const mesh of batches)if(mesh.count)mesh.instanceMatrix.needsUpdate=true
  if(led.instanceColor)led.instanceColor.needsUpdate=true
 }
 function hit(eye,dir,room){
  let best=null,dist=Infinity
  for(const u of units){
   if(!u.shown||u.room!==room)continue
   const x=u.pos.x-eye.x,y=u.pos.y-eye.y,z=u.pos.z-eye.z
   if(x*x+z*z>1.35**2)continue
   const d=x*dir.x+y*dir.y+z*dir.z
   if(d<0||d>dist||x*x+y*y+z*z-d*d>.104**2)continue
   dist=d;best={id:u.id,name:names[u.id],x:u.pos.x,y:u.pos.y,z:u.pos.z,power:true}
  }
  return best
 }
 return {add,sync,hit}
}
