import {route,riserRoute,placement,normal,rayHit} from './wallPath.js'
import {Vector3 as V} from 'three'
import assert from 'node:assert/strict'
import {createSlot} from './scenarios.js'
import {client,patch,present,rackNumbers,migrate,extraUpstairs} from './physical.js'
import {newRun,stroke,repair as retry,punch,installed,standard,wireMap} from './wall.js'
import {addRackDevice,removeRackDevice,rackSlots,linkReady,effectivePeer,wifiNetworks,wifiSignal,wifiConnected,wirelessPos,wirelessConf,cabinetState,printJob} from './sim.js'
import {sheetsAt,inHand,pickSheet,putSheet} from './paper.js'
import {floorRoute} from './cablepath.js'

for(const slot of ['empty','school','site2']){
 const s=createSlot(slot)
 for(const id of extraUpstairs)assert(present(s,id))
 const used=new Set(Object.keys(s.devices))
 for(const n of rackNumbers(s)){
  for(const kind of ['router','switch']){
   const {ok,id}=addRackDevice(s,n,kind)
   assert(ok&&!used.has(id));used.add(id)
   assert(rackSlots(s)[n].includes(id))
  }
 }
 assert(!addRackDevice(s,1,'router').ok)
 const sw=rackSlots(s)[11].at(-1)
 assert.equal(patch(s,'PP:20',sw+':Fa0/8','lan'),'')
 s.walls[19]=true
 assert.equal(effectivePeer(s,'PP:20'),sw+':Fa0/8')
 assert(removeRackDevice(s,11,sw).ok)
 assert(!effectivePeer(s,'PP:20'))
 if(slot!=='empty')assert.equal(patch(s,'WO:F2','PP:01','lan'),'')
}
const panel={x:4.36,z:-.52}
const room=route({id:'F2',x:-5.69,y:.68,z:-2.4,ry:Math.PI/2,room:1},panel)
const admin=room
function finish(r,path){
 const step=r.step
 for(let i=0;i<2400&&r.step===step&&!r.fault;i++){
  const goal=path.goal(r)
  const eye=goal.point.clone().addScaledVector(normal(goal.yaw),1)
  const dir=normal(goal.yaw).negate()
  assert(!rayHit(goal,eye,dir,99)||goal.room===4)
  assert(stroke(r,.05,path,rayHit(goal,eye,dir,goal.room)),JSON.stringify([step,r.progress,goal]))
 }
 assert(r.step!==step||r.fault)
}
const eye=new V(-2.44,1.57,-1.96)
assert.equal(placement(eye,new V(0,0,1),1).x,-2.44)
assert.equal(placement(new V(.64,1,-1.8),new V(0,0,1),1),null)
assert.equal(placement(eye,new V(0,0,-1),1),null)
for(const [wo,rooms] of [
 [{id:'F3',room:2,x:12,z:-.82,y:.87,ry:Math.PI},[2,1,0]],
 [{id:'E3',room:3,x:11.82,z:-3.2,y:5,ry:-Math.PI/2},[3,4,0]],
 [{id:'F6',room:1,x:-2.44,z:-.82,y:.7,ry:Math.PI},[1,0]]
]){
 const path=route(wo,panel),r=newRun()
 assert.deepEqual([...new Set(path.segments.map(seg=>seg.room))],rooms)
 assert(path.length>5)
 assert.equal(path.segments.filter(seg=>seg.bore).length,wo.room===3?0:wo.room)
 for(let n=0;n<5;n++)finish(r,path)
 assert.equal(r.step,5)
}
const repair={step:10,ends:['10234567',standard],fault:true,progress:0}
assert(retry(repair)&&punch(repair,0)&&retry(repair))
assert.deepEqual(repair.ends,['',standard])
for(const pin of standard)assert(punch(repair,+pin))
finish(repair,admin)
finish(repair,admin)
const s=createSlot('empty')
assert.match(patch(s,'WO:F2','PP:01','lan'),/fali/)
const run=s.wallRuns.F2=newRun()
assert(!stroke(run,.1,room,null))
finish(run,room)
assert(!stroke(run,.1,room,room.point(room.length)))
for(let i=0;i<100;i++)stroke(run,.1,room,room.point(0))
assert(run.step===1&&run.progress<.1)
finish(run,room)
finish(run,room)
finish(run,room)
finish(run,room)
for(const pin of standard)assert(punch(run,+pin))
assert.equal(run.step,9)
for(const pin of '01234576')assert(punch(run,+pin))
finish(run,admin)
assert(run.fault)
assert.deepEqual(wireMap(run),[1,2,3,4,5,6,8,7])
assert(!stroke(run,.1,admin,admin.jack)&&!installed(s,'F2'))
assert(retry(run))
for(const pin of standard)assert(punch(run,+pin))
finish(run,admin)
finish(run,admin)
assert(installed(s,'F2'))
const legacy=structuredClone(s)
legacy.wallRuns.F2={step:8,ends:['012','']}
migrate(legacy)
assert.equal(legacy.wallRuns.F2.step,1)
assert.equal(legacy.wallRuns.F2.ends[0],'012')
for(const [a,b] of [['WO:F2','PP:01'],['WA:A2','SW1:Fa0/1'],['PRT1:LAN','SW1:Fa0/2']])assert.equal(patch(s,a,b,'lan'),'')
s.walls[0]=true
assert(linkReady(s,'PP:01'))
assert.equal(effectivePeer(s,'PP:01'),'SW1:Fa0/1')
const old=structuredClone(s);delete old.wallRuns;migrate(old)
assert(installed(old,'F2')&&!installed(old,'E5'))
for(const [id,n] of [['PC',1],['PRT1',2]])Object.assign(client(s,id),{ip:'10.0.0.'+n,mask:'255.255.255.0'})
assert(printJob(s,'PC','10.0.0.2','Gyakorlat','Hálózati teszt').ok)
const id=sheetsAt(s,'PRT1')[0].id
s.clients.PRT1.jobs=[]
assert(pickSheet(s,id,'A')&&!pickSheet(s,id,'B'))
assert.equal(inHand(s,'A').title,'Gyakorlat')
assert(putSheet(s,'A','PC17')&&pickSheet(s,id,'B')&&putSheet(s,'B','bin'))
assert.deepEqual(s.sheets,{})
console.log('PASS rack expansion, wall wiring, swapped pins, repair, live print via wall, desk and bin')
const w=createSlot('site2')
const radio=wirelessConf(w).WR1
w.pc.wifi={target:'WR1',ssid:radio.ssid,pass:radio.pass}
const tx=wirelessPos(w).WR1
Object.assign(tx,{x:-2,y:0,z:-3,room:1})
assert(wifiConnected(w,'PC').ok)
assert(!wifiSignal(w,'PC7','WR1')&&!wifiSignal(w,'PC13','WR1'))
assert(!wifiNetworks(w,'PC13').some(n=>n.id==='WR1'))
Object.assign(tx,{x:23,y:0,z:2,room:5})
assert(!wifiConnected(w,'PC').ok&&wifiSignal(w,'PC13','WR1')>0)
cabinetState(w).AP3='placed'
w.sandbox.aps=3
wirelessPos(w).AP3={x:12,y:2.25,z:-.84,room:2}
const ap=wirelessConf(w).AP3
client(w,'PC7').wifi={target:'AP3',ssid:ap.ssid,pass:ap.pass}
assert(!wifiConnected(w,'PC7').ok)
assert.equal(patch(w,'AP3:LAN','SW1:Fa0/4','lan'),'')
assert(wifiConnected(w,'PC7').ok)
ap.range=3
assert(!wifiConnected(w,'PC7').ok)
const path=floorRoute([2,0,1.3],[20,0,2],true)
assert(path.some(([x,,z])=>x===2.8&&z>6))
console.log('PASS location-based Wi-Fi coverage, disconnection and new WAN path')
// Both outlets need their own channel and two separately drilled back boxes.
const lab=createSlot('empty')
for(const [i,startDown] of [[1,false],[2,true]]){
 const key='G'+i,dn='RISER:DN'+i,up='RISER:UP'+i
 const a='SW1:Gi0/'+i,b='SW3:Gi0/'+i
 assert.match(patch(lab,a,dn,'lan'),/fali/)
 assert.match(patch(lab,up,b,'lan'),/fali/)
 const path=riserRoute(key,startDown),r=lab.wallRuns[key]={...newRun(),startDown}
 assert.deepEqual([...new Set(path.segments.map(seg=>seg.room))],startDown?[0,4,3]:[3,4,0])
 assert(path.length>35)
 const adjacent=riserRoute(i===1?'G2':'G1',startDown)
 assert(!stroke(r,.05,path,adjacent.jack))
 finish(r,path)
 assert(!stroke(r,.05,path,path.socket))
 finish(r,path)
 assert.equal(r.step,6)
 assert(!stroke(r,.05,path,adjacent.socket))
 assert(!stroke(r,.05,path,path.jack))
 assert(!installed(lab,key))
 migrate(lab)
 assert.equal(lab.wallRuns[key].step,6)
 for(const step of [6,2,3,4]){
  assert.equal(r.step,step)
  finish(r,path)
 }
 for(const step of [5,9]){
  assert.equal(r.step,step)
  for(const pin of standard)assert(punch(r,+pin))
 }
 finish(r,path)
 assert.match(patch(lab,a,dn,'lan'),/fali/)
 finish(r,path)
 assert(installed(lab,key))
 assert.equal(r.metres,Math.round(path.length*10)/10)
 assert.equal(patch(lab,a,dn,'lan'),'')
 assert(!linkReady(lab,dn))
 assert.equal(patch(lab,up,b,'lan'),'')
 assert.equal(effectivePeer(lab,a),b)
 assert(linkReady(lab,up))
 if(i===1){
  assert(!installed(lab,'G2'))
  const legacy=structuredClone(lab)
  delete legacy.riserVersion
  legacy.wallRuns={}
  migrate(legacy)
  assert(installed(legacy,'G1')&&!installed(legacy,'G2'))
  assert.equal(effectivePeer(legacy,a),b)
 }
}
for(const map of ['school','site2']){
 const other=createSlot(map)
 assert(installed(other,'G1')&&installed(other,'G2'))
}
console.log('PASS independent G1 and G2 back boxes, both start floors, wiring, link state and save compatibility')
