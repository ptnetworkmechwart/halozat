import {wallPower,supplyArea,sameArea} from './mains.js'
import assert from 'node:assert/strict'
import {createSlot} from './scenarios.js'
import {rackSlots,cabinetState,addRackDevice,removeRackDevice,cli,session,wifiNetworks,pcCmd,serverCmd} from './sim.js'
import {validPower,destination,occupant,initPower,appliances,plugged,powered,supplied,state,patch,wire,loads,chargePhone,battery,circuit,migrate} from './physical.js'
import {advance,enableLive,bootSeconds} from './live.js'
import {changePlug} from './powerUI.js'
import {probe} from './traffic.js'
const start=Date.now()
function lab(slot='empty',connected=false){
 const s=createSlot(slot)
 rackSlots(s);cabinetState(s);initPower(s,connected);enableLive(s,start)
 return s
}
const step=(s,t)=>advance(s,start+t)
function toggle(s,id,t,reset=false){
 let key
 if(!reset&&!plugged(s,id)){
  const area=supplyArea(s,id)
  const wall=wallPower(s).find(q=>sameArea(s,area,q)&&!occupant(s,q.id))
  const strips=s.power.strips??={}
  for(const [name,q] of Object.entries(strips)){
   if(!sameArea(s,area,q)||!plugged(s,name))continue
   const slot=[1,2,3,4].find(i=>!occupant(s,name+'.'+i))
   if(slot){key=name+'.'+slot;break}
  }
  if(!key){
   const name='EXT'+(Object.keys(strips).length+1)
   strips[name]={x:wall.sx,y:wall.floor,z:wall.sz,ry:0,room:wall.room,on:true}
   assert(!changePlug(s,name,false,()=>{},wall.id))
   key=name+'.1'
  }
 }
 assert(!changePlug(s,id,reset,()=>{},key))
 step(s,t)
}
for(const map of ['empty','school','site2']){
 const s=lab(map)
 for(const id of appliances(s)){
  assert(!supplied(s,id),id)
  assert(!powered(s,id))
 }
 assert.equal(wifiNetworks(s).length,0)
 assert.match(pcCmd(s,'PC','ipconfig'),/nem üzemel/)
 assert.match(serverCmd(s,'services'),/nem üzemel/)
 assert(!probe(s,'PC','127.0.0.1').ok)
 for(const id of ['PC','PC17','LT1','PRT1','SRV','R1','SW1','AP1']){
  toggle(s,id,0)
  assert(supplied(s,id)&&!powered(s,id))
  assert.equal(s.live.boot[id],start+1000*bootSeconds(id))
 }
 step(s,46000)
 assert(powered(s,'SRV')&&powered(s,'PC')&&powered(s,'R1'))
 assert(wifiNetworks(s).some(n=>n.id==='AP1'))
 toggle(s,'AP1',46100)
 assert(!wifiNetworks(s).some(n=>n.id==='AP1'))
 const copy=JSON.parse(JSON.stringify(s))
 migrate(copy);initPower(copy);assert.deepEqual(copy.power,s.power)
 assert.equal(circuit(s,'PC17'),2)
 if(map==='site2'){
  for(const id of ['PC13','PRT2','R2','LT4'])assert.equal(circuit(s,id),3)
 }
}
console.log('PASS unplugged startup, per-device timers, Wi-Fi and saved sockets on all maps')
{
 const s=lab()
 patch(s,'PP:01','SW1:Fa0/1','lan');s.walls[0]=true
 patch(s,'LT1:COM','SW1:CON','con')
 const cable=wire(s,'PP:01'),con=wire(s,'LT1:COM')
 assert.equal(state(s,cable),'POWER')
 toggle(s,'SW1',0);assert.equal(state(s,con),'POWER')
 toggle(s,'PC',1);toggle(s,'LT1',2)
 step(s,41000)
 assert.equal(state(s,con),'COM')
 step(s,74000)
 assert.equal(s.live.ports['SW1:Fa0/1'].phase,'FWD')
 const t={...session('SW1'),laptop:'LT1'}
 for(const cmd of ['enable','conf t','hostname Saved','end','write memory','conf t','hostname Temporary','end'])cli(s,t,cmd)
 assert.equal(s.devices.SW1.hostname,'Temporary')
 toggle(s,'SW1',75000)
 assert.equal(state(s,cable),'POWER');assert.equal(state(s,con),'POWER')
 assert.equal(s.live.ports['SW1:Fa0/1'],undefined)
 assert.equal(s.devices.SW1.hostname,'Saved')
 toggle(s,'SW1',76000);toggle(s,'SW1',77000);step(s,125000)
 assert(!powered(s,'SW1')&&!s.live.boot.SW1&&powered(s,'PC'))
 const {id}=addRackDevice(s,3,'router')
 step(s,126000)
 assert(!supplied(s,id)&&!s.live.boot[id])
 toggle(s,id,127000)
 assert(!removeRackDevice(s,3,id).ok)
 toggle(s,id,128000);assert(removeRackDevice(s,3,id).ok)
 assert(!plugged(s,id))
}
console.log('PASS power cut cancels POST, drops network and console, preserves only startup config')
{
 const s=lab('empty',true)
 const ids=[]
 for(let i=0;i<5;i++)ids.push(addRackDevice(s,3,'switch').id)
 for(const id of ids)toggle(s,id,100)
 assert.equal(s.power.breaker[1],'trip')
 assert(!powered(s,'PC')&&powered(s,'PC17'))
 toggle(s,'PC',110,true)
 assert.equal(s.power.breaker[1],'trip')
 for(const id of ids)if(plugged(s,id))toggle(s,id,120)
 assert(loads(s,false).load[1]<=2300)
 toggle(s,'PC',130,true)
 assert(!s.power.breaker[1]&&s.live.boot.PC)
 step(s,46100);assert(powered(s,'PC'))
}
console.log('PASS breaker isolates overloaded circuit, refuses premature reset and restarts loads')
{
 const s=lab()
 assert(!powered(s,'PH1'))
 chargePhone(s,'PH1',true,start);step(s,0)
 assert.equal(battery(s,'PH1',start+5000),.5)
 chargePhone(s,'PH1',false,start+10000)
 s.cabinet.PH1='hand';step(s,10000)
 assert.equal(battery(s,'PH1',start+10000),1)
 assert(supplied(s,'PH1',start+11000))
 assert(!supplied(s,'PH1',start+1810001))
}
console.log('PASS phone charging dock and timed battery discharge')

{
 const s=lab(),p=s.power
 p.strips={EXT1:{x:1,y:0,z:-2,ry:0,room:1,on:true},EXT2:{x:-2,y:0,z:-2,ry:0,room:1,on:true}}
 const connect=(id,key)=>changePlug(s,id,false,()=>{},key)
 assert(connect('PC'))
 assert(!plugged(s,'PC'))
 assert(!supplied(s,'EXT1'))
 assert(!connect('PC','EXT1.2'))
 assert(connect('PC2','EXT1.2'))
 assert(connect('EXT2','EXT1.1'))
 assert(!connect('PC2','EXT1.1'))
 assert.equal(occupant(s,'EXT1.2'),'PC')
 assert.equal(loads(s).load[1],0)
 assert(connect('EXT1','PC'))
 assert(connect('EXT1','AC21'))
 assert(!connect('EXT1','AC11'))
 step(s,5)
 assert(s.live.boot.PC&&s.live.boot.PC2)
 assert.equal(loads(s).load[1],330)
 assert.equal(destination(s,'EXT1'),'AC11')
 assert(validPower(s))
 p.strips.EXT1.on=false
 step(s,50)
 assert(!s.live.boot.PC&&!supplied(s,'PC2'))
 assert.equal(loads(s).load[1],0)
 p.strips.EXT1.on=true
 step(s,510)
 assert(s.live.boot.PC&&s.live.boot.PC2)
 toggle(s,'EXT1',550)
 assert(!supplied(s,'EXT1')&&!supplied(s,'PC')&&plugged(s,'PC'))
 p.sockets.PC2='EXT1.2'
 assert(!validPower(s))
 p.sockets.PC2='EXT1.1'
 delete p.strips.EXT1
 assert(!validPower(s))
}
console.log('PASS explicit destination, exclusive sockets, strip supply, no chaining and saved wiring validation')

for(const map of ['empty','school','site2']){
 const s=lab(map,true),points=wallPower(s)
 assert(validPower(s))
 assert(appliances(s).every(id=>supplied(s,id)))
 assert.equal(points.filter(p=>p.room===1).length,2)
 assert.equal(points.filter(p=>p.room===2).length,2)
 assert(Object.values(s.power.sockets).every(v=>/^(AC\d\d|EXT\d+\.[1-4])$/.test(v)))
 const copy=structuredClone(s)
 initPower(copy)
 assert.deepEqual(copy.power,s.power)
}
console.log('PASS per-room outlet limits and legacy device socket migration on all maps')
