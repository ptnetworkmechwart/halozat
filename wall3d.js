import {wallPower} from './mains.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {punching,installed,betaWall,isRiser,aimRadius} from './wall.js'
import {route,riserRoute,placement,normal,rayHit} from './wallPath.js'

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
export function wallScene({scene,camera,wallOutletDefs,adminWallDefs,mounts,mat,texture,noise,reduceMotion}){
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
  const g=group(root),slides=[]
  const dash=new T.LineDashedMaterial({color:0xf1a01b,dashSize:.089,gapSize:.047})
  dash.userData.own=true
  const guide=group(g)
  const guidePoints=[path.jack,...path.segments.map(seg=>seg.end)]
  const line=new T.Line(new T.BufferGeometry().setFromPoints(guidePoints),dash)
  line.computeLineDistances();guide.add(line)
  for(const seg of path.segments){
   const b=group(g),{len,tangent,yaw,start}=seg
   b.position.copy(seg.from)
   const z=seg.bore?new V(0,1,0):normal(yaw)
   const x=tangent.clone().cross(z).normalize()
   b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,tangent,x.clone().cross(tangent)))
   // Only the part actually reached by the tool is uncovered or filled.
   const channel=group(b)
   if(seg.bore){
    rod(channel,0,.5,0,.063,1,rubber)
   }else{
    box(channel,0,.5,-.043,.108,1,.022,masonry)
    for(const dir of [-1,1]){
     box(channel,.053*dir,.5,-.024,.012,1,.038,0x92745f)
     box(channel,.066*dir,.5,-.028,.015,1,.049,plaster)
    }
   }
   const pipe=rod(b,0,0,-.015,.034,1,steel)
   const cable=rod(b,0,0,.012,.015,1,'!0082ff')
   const section=(o,a,end)=>{
    const y0=clamp(a-start,0,len),y1=clamp(end-start,0,len)
    o.visible=y1-y0>.0001
    if(o.visible){o.position.y=(y1+y0)/2-(o===channel?(y1-y0)/2:0);o.scale.y=y1-y0}
   }
   slides.push((a,b,c,d)=>{
    section(channel,0,Math.min(a,d))
    section(pipe,b,d)
    section(cable,b,Math.min(c,d))
   })
  }
  const last=path.segments.at(-1).end
  const exit=group(g,last.x,last.y,last.z)
  const tip=rod(exit,0,0,0,.048,.048,navy);tip.rotation.x=pi/2
  const tail=path.riser?null:mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3([last,last.clone().add(new V(.042,-.08,.12)),path.socket]),16,.012,8,false),mat('!0082ff'))
  const base=group(g),socket=group(g)
  base.position.copy(path.jack)
  base.rotation.y=path.segments[0].yaw
  const bore=group(base)
  for(const [z,radius,color] of [[0,.072,0xa07d60],[.008,.062,0x4d3e35],[.016,.052,rubber]]){
   rod(bore,0,0,z,radius,.012,color).rotation.x=pi/2
  }
  const otherBore=path.riser?bore.clone():null
  if(otherBore){
   otherBore.position.copy(path.socket)
   otherBore.rotation.y=path.segments.at(-1).yaw
   g.add(otherBore)
  }
  box(socket,0,0,.009,.149,.092,.026,navy,.008)
  const pins=[]
  for(let j=0;j<8;j++){
   const pin=group(socket,(j-3.5)*.016,0,.023)
   box(pin,0,.02,0,.012,.02,.004,0xfec95f)
   const ins=box(pin,0,-.009,.004,.012,.044,.009,steel)
   const band=box(pin,0,-.011,.010,.012,.012,.003,0xffffff)
   pins.push({ins,band})
  }
  function show(r,selected){
   const n=r.step,pass=n===6?1.5:n,value=k=>pass<k?0:pass===k?r.progress:1
   const len=path.length
   for(const resize of slides)resize(value(1)*len,(1-value(2))*len,value(3)*len,(1-value(4))*len)
   guide.visible=selected&&n<=1
   exit.visible=!path.riser&&n>=2
   if(tail)tail.visible=n>=4&&n<=9
   bore.visible=pass<5
   if(otherBore){
    otherBore.visible=pass>1&&pass<9
    otherBore.scale.setScalar(n===6?Math.max(.001,r.progress):1)
   }
   bore.scale.setScalar(n===0?Math.max(.001,r.progress):1)
   const end=r.ends[+(n===9)]
   socket.visible=punching(n)
   if(socket.visible){
    socket.position.copy(n===5?path.jack:path.socket)
    socket.rotation.y=n===5?base.rotation.y:path.segments.at(-1).yaw
    for(let j=0;j<8;j++){
     const pin=pins[j],color=+end[j]
     pin.ins.material=mat(j<end.length?wireColors[color]:j===end.length?amber:0x435369)
     pin.band.visible=stripe.includes(color)
    }
   }
   g.visible=selected||n>0
  }
  return {g,path,show}
 }
 let state,active='',tool
 function sync(s){
  state=s
  for(const [id,p] of parts){
   if(!betaWall(s)||installed(s,id)||!s.wallRuns?.[id]){
    destroy(p.g);parts.delete(id)
   }
  }
  if(!betaWall(s))return
  for(const [key,r] of Object.entries(s.wallRuns)){
   if((defs.has(key)||isRiser(key))&&!installed(s,key)&&r.step>0)obtain(key,r).show(r,active===key)
  }
 }
 function obtain(key,r){
  const signature=isRiser(key)?!!r.startDown:JSON.stringify(r.outlet||null)
  let part=parts.get(key)
  if(!part||part.signature!==signature){
   if(part)destroy(part.g)
   const path=isRiser(key)?riserRoute(key,r.startDown):route({...defs.get(key),...r.outlet},adminWallDefs[+(key[0]==='E')])
   part={...track(path),signature,key};parts.set(key,part)
  }
  return part
 }
 const preview=group(root)
 preview.visible=false
 const plate=box(preview,0,0,.04,.28,.23,.074,'!44edbf',.012)
 box(preview,0,.025,.08,.102,.069,.015,navy)
 box(preview,0,-.057,.08,.20,.026,.008,navy)
 function place(key,room){
  const eye=camera.position,dir=camera.getWorldDirection(new V())
  const o=placement(eye,dir,room)
  tool?.hide()
  if(active)parts.get(active)?.show(state.wallRuns[active],false)
  active=''
  preview.visible=!!o
  if(!o)return null
  preview.position.set(o.x,o.y,o.z);preview.rotation.y=o.ry
  const taken=wallOutletDefs.some(p=>{
   const other=state.wallRuns?.[p.id]?.outlet||p
   return p.id!==key&&Math.hypot(o.x-other.x,o.z-other.z)<.35&&Math.abs(o.y-other.y)<.29
  })||mounts.concat(wallPower(state)).some(p=>Math.hypot(o.x-p.x,o.z-p.z)<.36&&Math.abs(o.y-p.y)<.34)
  plate.material=mat(taken?'!ff604c':'!44edbf')
  return taken?null:o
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
  ring.material.depthTest=false;ring.material.depthWrite=false;ring.renderOrder=10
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
   const dest=point
   ring.position.copy(dest);ring.quaternion.setFromAxisAngle(yAxis,path.yaw)
   ring.material.color.setHex(valid?0x3be4b1:amber)
   const hammer=[0,1,6].includes(n),reel=[2,3,7,8].includes(n),wire=[3,8].includes(n)
   if(n===10)lamps.forEach((lamp,i)=>{
    const bad=r.ends[0][i]!==String(i)||r.ends[1][i]!==String(i)
    lamp.material=mat(r.fault?(bad?'!ff543f':'!65ffca'):r.progress*8>i?'!65ffca':0x455973)
   })
   cutter.visible=working&&(n===0||n===6)
   blade.visible=working&&n===1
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
  active=key;preview.visible=false
  const part=obtain(key,r),path=part.path
  part.show(r,true)
  const n=r.step,goal=path.goal(r),target=goal.point,eye=camera.position
  const hit=rayHit(goal,eye,camera.getWorldDirection(new V()),room)
  const local=camera.worldToLocal(target.clone()),distance=eye.distanceTo(target)
  const near=distance<3.12&&(goal.room===room||goal.room===4&&eye.z>4.1&&eye.x<.55)
  const valid=near&&!!hit&&hit.distanceTo(target)<=aimRadius(n,path)
  tool??=gear()
  return {path,hit,valid,distance,local,near,goal,draw:(working,t)=>tool.draw(n,goal,target,valid&&!r.fault,working,t,near,r)}
 }
 function stop(){
  preview.visible=false;tool?.hide()
  for(const p of parts.values())if(p.key===active)p.show(state.wallRuns?.[active]||{step:12,ends:['','']},false)
  active=''
 }
 return {sync,aim,stop,place}
}
