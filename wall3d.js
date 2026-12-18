import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {tracing,backwards,punching,installed,betaWall} from './wall.js'


const V=T.Vector3,pi=Math.PI,clamp=T.MathUtils.clamp
const amber=0xffb335,navy=0x1a304a,steel=0x92a6ba,rubber=0x223040,blue=0x168afa
const wireColors=[0xf68824,0xf68824,0x32b669,0x2684ed,0x2684ed,0x32b669,0x9c5e40,0x9c5e40]
const stripe=[0,2,4,6]
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function destroy(g){
 g.removeFromParent()
 g.traverse(o=>{o.geometry?.dispose();if(o.material?.userData.own)o.material.dispose()})
}
function mesh(g,geo,material,x=0,y=0,z=0){
 const o=new T.Mesh(geo,material)
 o.position.set(x,y,z);g.add(o);return o
}
// The cutter works in wall-local metres. Each end has its own wall normal and
// reach check. The admin drops have separate lanes above the patch panel.
export function route(wo,admin,r){
 const side=!!admin,i=Number(wo.id[1])-1
 const level=clamp(Number(r.level)||1.82,1.52,1.94)
 const high=side?.81:level-(wo.room===3?wo.y-4.1:wo.y)-.12
 const dx=side?0:Math.sign(r.offset||1)*Math.min(.6,wo.id==='F7'&&r.offset<0?.35:.6)
 const length=high+Math.abs(dx),sign=Math.sign(dx)
 const point=d=>new V(sign*Math.max(0,d-high),Math.min(high,d),0)
 const jack=side?new V((i%4-1.5)*.2-(i-3.5)*.108,-.245-Math.floor(i/4)*.185,0):new V(0,-.10,0)
 const yaw=side?0:wo.ry
 const base=side?new V(admin.x+(i-3.5)*.108,1.625,admin.z+.065):new V(wo.x,wo.y+.12,wo.z)
 const normal=new V(Math.sin(yaw),0,Math.cos(yaw))
 const right=new V(normal.z,0,-normal.x)
 const toWorld=v=>base.clone().addScaledVector(right,v.x).addScaledVector(normal,v.z).addScaledVector(new V(0,1,0),v.y)
 function hit(eye,dir,room){
  if(room!==(side?0:wo.room))return null
  const depth=eye.clone().sub(base).dot(normal),facing=-dir.dot(normal)
  if(depth<.05||facing<.12||(depth-.097)/facing>2.55)return null
  const local=eye.clone().addScaledVector(dir,(depth-.097)/facing).sub(base)
  return new V(local.dot(right),local.y,0)
 }
 return {length,point,base,yaw,high,dx,jack,side,hit,toWorld}
}
export function wallScene({scene,camera,wallOutletDefs,adminWallDefs,mat,texture,noise,reduceMotion}){
 const parts=new Map(),defs=new Map(wallOutletDefs.map(w=>[w.id,w]))
 const root=group(scene)
 const box=(g,x,y,z,w,h,d,c,r=0)=>mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat(c),x,y,z)
 const rod=(g,x,y,z,r,h,c)=>mesh(g,new T.CylinderGeometry(r,r,h,12),mat(c),x,y,z)
 const basic=c=>new T.MeshBasicMaterial({color:c})
 const plaster=new T.MeshLambertMaterial({map:texture(128,128,(g,w,h)=>{g.fillStyle='#d9e0e9';g.fillRect(0,0,w,h);noise(g,w,h,13)})})
 const masonry=mat(texture(128,256,(g,w,h)=>{
  g.fillStyle='#78594a';g.fillRect(0,0,w,h)
  for(let i=0;i<4;i++){g.fillStyle='#b79882';g.fillRect(0,i*64,w,6)}
  noise(g,w,h,70)
 }))
 function track(path){
  const g=group(root);g.position.copy(path.base);g.rotation.y=path.yaw
  const {dx,high,length,jack,side}=path
  const width=side?.078:.108
  const slides=[]
  // Solid gypsum is progressively removed, exposing the back and the two
  // cut faces. Each pass fills the same recess, including around the corner.
  function strip(x,y,angle,len,start){
   const b=group(g,x,y);b.rotation.z=angle
   box(b,0,len/2,.006,width,len,.012,masonry)
   for(const sign of [-1,1]){
    box(b,sign*(width/2-.004),len/2,.034,.008,len,.048,0x866d5a)
    box(b,sign*(width/2+.006),len/2,.037,.015,len,.051,plaster)
   }
   const fill=box(b,0,0,.037,width,1,.052,plaster)
   slides.push((a,z)=>{
    const from=clamp(a-start,0,len),to=clamp(z-start,0,len)
    fill.visible=from<to;fill.scale.y=Math.max(.0001,to-from);fill.position.y=(to+from)/2
   })
  }
  strip(0,0,0,high,0)
  let corner
  if(dx){
   strip(0,high,-Math.sign(dx)*pi/2,Math.abs(dx),high)
   corner=box(g,-Math.sign(dx)*.028,high+.028,.006,.058,.058,.012,masonry)
  }
  const tip=path.point(length)
  // The sleeve above each pull box leads into the existing ceiling duct.
  const rise=(side?3.07:3.10)-(path.base.y%4.1)-tip.y
  if(rise>.10){
   rod(g,tip.x,tip.y+.03+rise/2,.029,.024,rise,0x899eb2)
   for(const at of [.25,.8])box(g,tip.x,tip.y+.03+rise*at,.034,.077,.034,.053,navy)
  }
  box(g,tip.x,tip.y+.03,.038,side?.098:.17,.15,.075,navy,.009)
  box(g,tip.x,tip.y+.03,.079,side?.076:.142,.124,.012,0xc0cfdd)
  box(g,tip.x,tip.y+.035,.087,side?.046:.086,.072,.008,rubber)
  const bore=group(g,jack.x,jack.y,.068)
  for(const [z,radius,color] of [[0,.072,0xa07d60],[.008,.062,0x4d3e35],[.016,.052,rubber]]){
   rod(bore,0,0,z,radius,.012,color).rotation.x=pi/2
  }
  const socket=group(g,jack.x,jack.y,.067)
  box(socket,0,0,.009,.149,.092,.026,navy,.008)
  const pins=[]
  for(let j=0;j<8;j++){
   const pin=group(socket,(j-3.5)*.016,0,.023)
   box(pin,0,.02,0,.012,.02,.004,0xfec95f)
   const ins=box(pin,0,-.009,.004,.012,.044,.009,steel)
   const band=box(pin,0,-.011,.010,.012,.012,.003,0xffffff)
   pins.push({ins,band})
  }
  const routePts=[new V(0,0,0)]
  if(dx)routePts.push(new V(0,high-.09,0),new V(.02*Math.sign(dx),high-.02,0),new V(.09*Math.sign(dx),high,0))
  routePts.push(tip)
  const curve=new T.CatmullRomCurve3(routePts)
  const detail=72,sides=10
  function tube(z,r,c){
   const m=mesh(g,new T.TubeGeometry(curve,detail,r,sides,false),mat(c),0,0,z)
   return (from,to)=>{
    const a=Math.floor(detail*from),n=Math.ceil(detail*to)-a
    m.visible=n>0;m.geometry.setDrawRange(a*sides*6,Math.max(0,n)*sides*6)
   }
  }
  const pipe=tube(.033,width*.31,steel),cable=tube(.061,.014,'!007de0')
  const dashed=new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(48)),new T.LineDashedMaterial({color:0xe69616,dashSize:.043,gapSize:.026}))
  dashed.material.userData.own=true;dashed.position.z=.087;dashed.computeLineDistances();g.add(dashed)
  function show(r,selected){
   const n=r.step,p=r.progress
   const cut=side?6:1,seal=side?11:4
   const value=k=>n<k?0:n===k?p:1
   const a=value(cut),b=value(cut+1),c=value(cut+2),d=value(seal)
   // Cutting opens the strip from bottom to top. Patching closes it in reverse.
   for(const resize of slides)resize(Math.min(a,1-d)*length,length)
   pipe(1-b,1-d)
   cable(side?1-c:0,Math.min(side?1:c,1-d))
   dashed.visible=selected&&n<=cut
   if(corner)corner.visible=a*length>=high&&(1-d)*length>=high
   bore.visible=!side&&n<5
   bore.scale.setScalar(n===0?Math.max(.001,p):1)
   const end=r.ends[+side]
   socket.visible=(side?n>=9:n>=5)&&end.length<8
   for(let j=0;j<8;j++){
    const pin=pins[j],color=+end[j]
    pin.ins.material=mat(j<end.length?wireColors[color]:j===end.length?amber:0x435369)
    pin.band.visible=stripe.includes(color)
   }
   g.visible=selected||n>=cut&&n<=seal
  }
  return {g,path,show}
 }
 let state,active='',tool
 function sync(s){
  state=s
  for(const [id,p] of parts){
   if(!betaWall(s)||installed(s,p.key)||!s.wallRuns?.[p.key]){
    destroy(p.g);parts.delete(id)
   }
  }
  if(!betaWall(s))return
  for(const [key,r] of Object.entries(s.wallRuns)){
   if(defs.has(key)&&!installed(s,key)&&r.step>0)obtain(key,r).show(r,active===key)
  }
 }
 function obtain(key,r){
  const side=r.step>=6,id=key+Number(side),signature=[r.level,r.offset].join()
  let part=parts.get(id)
  if(!part||part.signature!==signature){
   if(part)destroy(part.g)
   const path=route(defs.get(key),side?adminWallDefs[+(key[0]==='E')]:null,r)
   part={...track(path),signature,key};parts.set(id,part)
  }
  const other=parts.get(key+Number(!side))
  if(other)other.g.visible=false
  return part
 }
 function gear(){
  const rig=group(camera),drill=group(rig),spool=group(rig),trowel=group(rig),tester=group(rig),punch=group(rig)
  const axial=(g,z,r,h,c)=>{const a=rod(g,0,0,z,r,h,c);a.rotation.x=pi/2;return a}
  // Hammer drill with a flat chisel, chuck, vents, trigger and battery.
  box(drill,0,0,.028,.141,.15,.284,0xe68c1d,.021)
  box(drill,0,0,.115,.149,.158,.066,rubber,.014)
  box(drill,0,-.104,.088,.083,.167,.089,rubber,.015).rotation.x=.17
  box(drill,0,-.19,.088,.122,.075,.169,navy,.011)
  for(let i=0;i<5;i++)box(drill,0,.076,.061-i*.018,.091,.005,.009,navy)
  axial(drill,-.128,.074,.115,rubber)
  for(let i=0;i<4;i++)axial(drill,-.182-i*.014,.052,.012,i===1?amber:steel)
  axial(drill,-.303,.015,.19,steel)
  box(drill,0,0,-.395,.048,.009,.046,steel)
  const coil=rod(spool,0,0,0,.103,.119,blue);coil.rotation.z=pi/2
  for(const x of [-.069,.069]){
   rod(spool,x,0,0,.123,.014,navy).rotation.z=pi/2
   rod(spool,x,0,0,.053,.019,amber).rotation.z=pi/2
  }
  for(let i=0;i<7;i++)rod(spool,(i-3)*.016,0,0,.106,.005,rubber).rotation.z=pi/2
  box(trowel,0,.037,-.07,.167,.011,.258,steel,.004)
  box(trowel,0,0,0,.051,.056,.17,rubber,.009)
  box(tester,0,0,0,.166,.208,.071,amber,.016)
  box(tester,0,.024,.038,.131,.118,.008,navy)
  const lamps=[]
  for(let i=0;i<8;i++)lamps.push(box(tester,(i-3.5)*.014,.045,.045,.008,.046,.005,'!65ffca'))
  axial(punch,0,.036,.16,amber);axial(punch,-.102,.028,.082,rubber)
  box(punch,0,0,-.207,.016,.014,.154,steel)
  const lead=mesh(rig,new T.CylinderGeometry(.011,.011,1,10),mat(steel))
  const ring=mesh(scene,new T.TorusGeometry(.088,.009,6,40),basic(amber))
  const cutter=mesh(scene,new T.CylinderGeometry(.056,.05,.058,20),mat(steel))
  cutter.rotation.x=pi/2
  const blade=box(scene,0,0,0,.055,.022,.097,0x64748b)
  const flakes=Array.from({length:13},(_,i)=>box(scene,0,0,0,.012+i%3*.009,.019,.016,i%2?0xb09272:0xd9d3c7))
  const glove=group(rig)
  // Palm, thumb and the four padded fingers around the tool grip.
  box(glove,.031,-.018,.032,.103,.119,.105,0x263850,.024)
  box(glove,.006,-.013,.079,.09,.11,.056,0x344960,.017)
  for(let i=0;i<4;i++){
   const finger=box(glove,-.031,.028-i*.027,.001,.056,.025,.091,0x192a3c,.01)
   finger.rotation.x=.15
  }
  box(glove,-.023,.031,.067,.088,.037,.044,0x405674,.016).rotation.z=-.42
  box(glove,.041,-.097,.056,.102,.049,.112,0x101f31,.012)
  box(glove,.041,-.114,.056,.106,.011,.115,amber)
  box(glove,.064,-.237,.133,.146,.292,.146,0x274876,.023).rotation.x=-.56
  const all=[drill,spool,trowel,tester,punch]
  const zAxis=new V(0,0,1),yAxis=new V(0,1,0)
  return {hide(){
   rig.visible=ring.visible=cutter.visible=blade.visible=false
   flakes.forEach(o=>o.visible=false)
  },draw(n,path,point,valid,working,t,near,r){
   const dest=path.toWorld(point)
   ring.position.copy(dest);ring.quaternion.setFromAxisAngle(yAxis,path.yaw)
   ring.material.color.setHex(valid?0x3be4b1:amber)
   const hammer=[0,1,6].includes(n),reel=[2,3,7,8].includes(n),wire=[3,8].includes(n)
   if(n===10)lamps.forEach((lamp,i)=>{
    const bad=r.ends[0][i]!==String(i)||r.ends[1][i]!==String(i)
    lamp.material=mat(r.fault?(bad?'!ff543f':'!65ffca'):r.progress*8>i?'!65ffca':0x455973)
   })
   cutter.visible=working&&n===0
   blade.visible=working&&hammer&&n!==0
   const head=cutter.visible?cutter:blade
   if(head.visible){
    head.position.copy(dest)
    head.rotation.set(cutter.visible?pi/2:0,path.yaw,cutter.visible?t*12:0,'YXZ')
   }
   const model=hammer?drill:reel?spool:n===10?tester:punching(n)?punch:trowel
   for(const m of all)m.visible=m===model
   coil.material=mat(wire?blue:steel)
   const local=camera.worldToLocal(dest.clone())
   const shake=working&&hammer&&!reduceMotion.matches?.006*Math.sin(t*143):0
   ring.visible=near;rig.visible=near&&local.z<-.12
   rig.position.set(Math.min(.27,camera.aspect*.17),-.17+shake,-.46)
   rig.scale.setScalar(.78)
   glove.position.set(0,hammer?-.104:reel?-.139:model===tester?-.134:model===trowel?-.029:-.019,hammer?.08:reel?.01:model===tester?.008:.029)
   const delta=local.clone().sub(rig.position)
   rig.quaternion.setFromUnitVectors(zAxis,delta.clone().normalize().negate())
   if(model===tester||reel)rig.rotation.set(-.35,-.42,-.19)
   lead.visible=(reel&&valid)||(working&&(hammer||punching(n)))
   if(lead.visible){
    delta.applyQuaternion(rig.quaternion.clone().invert()).divideScalar(.78)
    lead.position.copy(delta).multiplyScalar(.5)
    lead.quaternion.setFromUnitVectors(yAxis,delta.clone().normalize())
    lead.scale.y=delta.length();lead.material=mat(wire?blue:steel)
   }
   for(let i=0;i<flakes.length;i++){
    const chip=flakes[i];chip.visible=working&&hammer&&!reduceMotion.matches
    if(!chip.visible)continue
    const age=(t*2.7+i*.618)%1
    chip.position.copy(dest).add(new V(Math.sin(i*37)*.19*age,-.73*age*age+.06*age,Math.cos(i*37)*.19*age)).addScaledVector(new V(Math.sin(path.yaw),0,Math.cos(path.yaw)),age*.24)
    chip.rotation.set(i,age*11,age*7)
   }
  }}
 }
 function aim(key,r,room){
  active=key
  const part=obtain(key,r),path=part.path
  part.show(r,true)
  const n=r.step,f=backwards(n)?1-r.progress:r.progress
  const point=tracing(n)?path.point(path.length*f):path.jack.clone()
  point.z=.097
  const target=path.toWorld(point),eye=camera.position
  const hit=path.hit(eye,camera.getWorldDirection(new V()),room)
  const local=camera.worldToLocal(target.clone()),distance=eye.distanceTo(target)
  const near=distance<2.8&&room===(path.side?0:defs.get(key).room)
  const valid=!!hit&&Math.hypot(hit.x-point.x,hit.y-point.y)<=(tracing(n)?.265:.155)
  tool??=gear()
  return {path,hit,valid,distance,local,near,draw:(working,t)=>tool.draw(n,path,point,valid&&!r.fault,working,t,near,r)}
 }
 function stop(){
  tool?.hide()
  for(const p of parts.values())if(p.key===active)p.show(state.wallRuns?.[active]||{step:12,ends:['','']},false)
  active=''
 }
 return {sync,aim,stop}
}
