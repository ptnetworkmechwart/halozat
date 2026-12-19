import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One mesh per manufactured part, shared between all cabinets. Only instance
// transforms are owned by a particular rack, which can be rebuilt at any time.
const library=new Map()
const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.36})
export function component(build){
 if(library.has(build))return library.get(build)
 const parts=[]
 function add(g,x,y,z,c,rx,ry,rz){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const rgb=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)rgb.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  parts.push(g)
 }
 const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz)
 const disc=(x,y,z,r,d,c,n=16,rf=r)=>add(new T.CylinderGeometry(rf,r,d,n),x,y,z,c,Math.PI/2,0,0)
 build(box,disc)
 const model=mergeGeometries(parts)
 for(const p of parts)p.dispose()
 library.set(build,model)
 return model
}
export function assembly(parent){
 const sets=new Map()
 function place(build,x,y,z,scale=1,angle=0,roll=0){
  if(!sets.has(build))sets.set(build,[])
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,angle,roll))
  m.scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z)
  sets.get(build).push(m)
 }
 function commit(){
  for(const [build,list] of sets){
   const o=new T.InstancedMesh(component(build),finish,list.length)
   list.forEach((m,i)=>o.setMatrixAt(i,m))
   o.userData.machined=true
   parent.add(o)
  }
  sets.clear()
 }
 return {place,commit}
}
const black=0x070b10,polymer=0x192029,alloy=0xc4cdd4,steel=0x798795,gold=0xf5bd61
export function bolt(box,disc){
 disc(0,0,1,16,2,black)
 disc(0,0,3,14,2,steel,20)
 disc(0,0,6.6,11.8,5.4,alloy,20,9.3)
 disc(0,0,9.4,8.8,.4,steel,20)
 for(const a of [0,Math.PI/2])box(0,0,9.9,14,3.8,.7,black,0,0,a)
}
function bezel(box){
 for(const x of [-23,23]){
  box(x,23,22,18,8.6,4,0x0b1216)
  box(x,26.8,24,17,1,1,steel)
 }
}
// Open-front housing, recessed dielectric, spring fingers and keyed latch.
function ethernet(box,plastic){
 const metal=plastic||alloy
 box(0,0,5.8,71,57,4,polymer)
 box(0,0,8.6,62,46,3,black)
 box(0,19,16,66,5,14,metal)
 box(0,15.1,13,57,3,9,polymer)
 for(const s of [-1,1]){
  box(32*s,0,15.7,4.7,52,15,metal)
  box(28.1*s,-1,15,3.4,37,14,polymer)
  box(26.4*s,0,18,1.3,17,11,steel,0,s*.14)
  box(21.3*s,-19,16,22,8,14,metal)
  box(20*s,-15.6,17,17.4,5,11,polymer)
  box(13*s,-20.4,17,3.2,6,12,polymer)
  box(s*19,23.8,17,28,5,11,metal)
  box(31.8*s,6,23.4,2.1,10,1,steel)
 }
 box(0,-25,16,65,3,14,metal)
 box(0,-22.3,12,21,2.6,4,polymer)
 box(0,23,20,19,5,6,metal)
 for(let i=0;i<8;i++){
  const x=-19.25+i*5.5
  box(x,10.6,14,3.2,9,6,0x303036)
  box(x,6.7,15.3,2.15,15,1.5,gold,.46)
  box(x,13.4,18.7,2.15,1.8,2,0xffdc91)
 }
 bezel(box)
}
export const jack=box=>ethernet(box)
export const consoleJack=box=>ethernet(box,0x37ceda)
export const wanJack=box=>ethernet(box,0xeeb452)
export function serialJack(box,disc){
 box(0,0,7,103,54,6,0x171f29)
 box(0,0,11,98,42,6,steel)
 box(0,0,16,65,30,7,black)
 for(const s of [-1,1]){
  disc(42*s,0,20,8.1,14,alloy,6)
  disc(42*s,0,27.5,4.6,1.2,black,12)
  box(32*s,0,19,3.4,31,9,alloy,0,0,-s*.14)
  box(0,15*s,19,64+4*s,3,9,alloy)
 }
 for(let i=0;i<13;i++)for(const s of [-1,1])box((i-6)*4+s,5*s,20.2,1.9,2.9,2.8,gold)
 bezel(box)
}
export function ear(box){
 box(0,0,6,44,225,5,0x394550)
 for(const s of [-1,1]){
  box(20*s,0,10,2,223,4,steel)
  box(0,56*s,9,23,11,2,black)
  box(0,56*s-4,10,19,1,1,steel)
 }
 box(0,0,10,28,53,4,0x222d37)
 box(0,0,13,15,42,4,0x131920)
}
export function cartridge(box){
 for(const s of [-1,1]){
  box(s*135,0,8,4,202,9,steel)
  box(0,s*101,7,268,3,7,steel)
  box(s*116,0,9,4,74,7,polymer)
 }
}
export function channel(box){
 box(0,0,4.5,313,126,1.6,black)
 for(const s of [-1,1]){
  box(0,s*63,8,315,3,11,steel)
  box(s*156,0,8,3,126,11,steel)
 }
}
export function grip(box,disc){
 for(const s of [-1,1]){
  disc(0,55*s,15,8,20,steel)
  box(0,s*53,43,11,12,53,0x455462)
  box(0,s*50,70,12,15,11,steel)
 }
 box(0,0,71,14,91,15,0x212933)
 box(-5,0,79,2,88,1,0x65707a)
}
export function socketModel(p){
 return p.wanSerial?serialJack:p.consolePort?consoleJack:p.id.endsWith(':WAN')?wanJack:jack
}
