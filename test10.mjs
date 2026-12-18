import assert from 'node:assert/strict'
import {createSlot} from './scenarios.js'
import {client,patch,present,rackNumbers,migrate,extraUpstairs} from './physical.js'
import {newRun,work,installed,standard,wireMap} from './wall.js'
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
const repair={step:10,ends:['10234567',standard],fault:true}
assert(work(repair,'redo0')&&work(repair,'0')&&work(repair,'undo'))
assert.deepEqual(repair.ends,['',standard])
for(const pin of standard)assert(work(repair,pin))
assert(work(repair,'test')&&work(repair,'finish'))
const s=createSlot('empty')
assert.match(patch(s,'WO:F2','PP:01','lan'),/fali/)
const run=s.wallRuns.F2=newRun()
assert(!work(run,'pull'))
for(const op of ['mark','drill0','drill1','chase0','chase1','chase2','tube','pull'])assert(work(run,op))
for(const pin of '0123456701234576')assert(work(run,pin))
assert(work(run,'test')&&run.fault)
assert.deepEqual(wireMap(run),[1,2,3,4,5,6,8,7])
assert(!work(run,'finish')&&!installed(s,'F2'))
assert(work(run,'redo1'))
for(const pin of standard)assert(work(run,pin))
assert(work(run,'test')&&work(run,'finish')&&installed(s,'F2'))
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
