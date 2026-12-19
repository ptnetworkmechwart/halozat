import assert from 'node:assert/strict'
import {createSlot,applyCommands} from './scenarios.js'
import {movePortable,rackSlots,network,reach,cli,session} from './sim.js'
import {validPower,initPower,patch,supplied,consoleDevice,battery} from './physical.js'
import {enableLive,advance,due} from './live.js'
import {alignClock,labNow} from './labClock.js'

const s=createSlot('school')
rackSlots(s);initPower(s)
const start=Date.now()
enableLive(s,start)
const place=(id,x)=>movePortable(s,id,{room:1,x,y:0,z:-2.7,ry:0})
assert.equal(place('SW101',-2),'')
assert.equal(place('LT5',-1),'')
assert(!Object.values(rackSlots(s)).flat().includes('SW101'))
const connect=(a,b,t='lan')=>assert.equal(patch(s,a,b,t),'')
connect('LT5:COM','SW101:CON','con')
connect('LT1:COM','SW1:CON','con')
connect('PP:01','SW101:Fa0/1')
connect('PP:02','SW101:Fa0/2')
connect('SW101:Gi0/1','WO:F2')
connect('WA:A2','SW1:Gi0/1')
connect('PP:05','SW1:Fa0/1')
assert(patch(s,'SW101:Fa0/9','PP:03','lan'))
assert(place('SW101',0))
assert(!consoleDevice(s,'LT5'))
s.walls[0]=s.walls[1]=s.walls[4]=true
s.power.strips={EXT1:{x:-2,y:0,z:-2,ry:0,room:1,on:true}}
s.power.sockets={PC:'EXT1.1',PC2:'EXT1.2',SW101:'EXT1.3',LT5:'EXT1.4',EXT1:'AC11',LT1:'AC02',SW1:'AC01',PC5:'AC21'}
assert(validPower(s))
const at=ms=>{alignClock(start+ms);advance(s,labNow())}
at(0)
assert(s.live.boot.SW101)
at(50)
assert(s.live.boot.LT5)
at(11000)
assert.equal(battery(s,'LT5'),1)
delete s.power.sockets.LT5
at(11500)
assert(supplied(s,'LT5'))
at(43000)
assert.equal(consoleDevice(s,'LT5'),'SW101')
assert.equal(consoleDevice(s,'LT1'),'SW1')
const cfg=(id,lines)=>applyCommands(s,id,'enable\nconf t\n'+lines+'\nend')
const trunk='vlan 20\nexit\nint gi0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 20\nexit'
const access='switchport mode access\nswitchport access vlan 20'
cfg('SW101',trunk+'\ninterface range fa0/1-2\n'+access)
cfg('SW1',trunk+'\ninterface fa0/1\n'+access)
const laptop={...session('SW101'),mode:'priv',laptop:'LT5'}
assert.match(cli(s,laptop,'show vlan brief'),/20/)

for(const [i,p] of [s.pc,s.clients.PC2,s.clients.PC5].entries())Object.assign(p,{ip:'10.0.20.'+(i+1),mask:'255.255.255.0'})
at(47000);at(81000)
assert.match(cli(s,laptop,'show interfaces trunk'),/Gi0\/1/)
assert.equal(reach(s,'10.0.20.2'),'PC2')
assert.equal(reach(s,'10.0.20.3'),'PC5')
cfg('SW1','int gi0/1\nswitchport trunk allowed vlan 10')
assert.equal(reach(s,'10.0.20.3'),'')
assert.equal(reach(s,'10.0.20.2'),'PC2')
assert(network(s).members('PC').includes('SW101@20'))
console.log('PASS portable console, access VLAN, wall jack, tagged uplink and allowed VLAN filtering')
cli(s,laptop,'write memory')
s.power.strips.EXT1.on=false
at(83000)
assert(!supplied(s,'SW101')&&supplied(s,'LT5'))
assert(!consoleDevice(s,'LT5'))
assert.equal(s.devices.SW101.ports['Fa0/1'].access,20)
assert(!s.devices.SW101.ports['Fa0/9'])
s.cables=s.cables.filter(w=>w.a!=='LT5:COM')
assert.equal(place('LT5',1),'')
assert(battery(s,'LT5')>0)
alignClock(start+1900000)
assert(due(s))
advance(s)
assert(!supplied(s,'LT5')&&!s.live.feed.LT5)
console.log('PASS portable laptop charge, power loss, saved mini switch config, relocation and depletion')
