import assert from 'node:assert/strict'
import {createSlot,applyCommands,sixGoals,steps6,tickets,solved,vlsm} from './scenarios.js'
import {status6,ping6,server6,web6,dns6,canon,linklocal,global6} from './ipv6.js'
import {dhcp,cli,pcCmd,reach,session,diagnostics,running} from './sim.js'
import {clients,client,patch} from './physical.js'
for(let [n,t] of tickets.entries()){
 let s=createSlot('t'+n)
 assert(!solved(s))
 if(t.fix)applyCommands(s,t.device,t.fix)
 if(n===0||n===8)assert(dhcp(s,t.id))
 if(n===1)s.walls[2]=true
 assert(solved(s),'ticket '+n)
}
console.log('PASS 9 tickets')
assert(!dhcp(createSlot('t8'),'PC2'))
assert.deepEqual(vlsm('10.0.0.0/21','12,50,128,500').map(r=>r.net),['10.0.0.0/23','10.0.2.0/24','10.0.3.0/26','10.0.3.64/28'])
assert.throws(()=>vlsm('10.0.0.0/25','128'))
assert.throws(()=>vlsm('10.1.1.1/24','20'))
assert.equal(canon('2001:0DB8:0:0:0:0007:0:0'),'2001:db8::7:0:0')
assert.equal(canon('::'),'::')
assert(global6('2001:db8::1')&&linklocal('fe80::100'))
for(let ip of ['ffr::1','::1::1',':::','1:2:3:4:5:6:7::8','1:2'])assert.equal(canon(ip),'')
let s=createSlot('six')
let r={...session('R1'),laptop:'LT3'}
assert(!status6(s,'PC').gua)
assert(ping6(s,'PC','fe80::102'))
assert(!ping6(s,'PC','fe80::40'))
for(let [i,step] of steps6.slice(0,3).entries()){
 applyCommands(s,'R1',step[2]);assert(sixGoals(s)[i])
 for(let id of clients){
 let a=status6(s,id)
 assert(ping6(s,id,'fe80::1'));assert(ping6(s,id,server6));assert(ping6(s,id,web6))
 assert.equal(!!a.resolve,i>0)
 assert.equal(!!a.lease,i===2)
 assert.equal(!!a.slaac,i!==2)
 }
}
assert.match(cli(s,r,'show ipv6 interface brief'),/2001:db8:30::1/)
assert.match(cli(s,r,'show ipv6 dhcp binding'),/PC-04/)
assert.match(cli(s,r,'show ipv6 interface gi0/0.30'),/A=0 M=1 O=0/)
assert.match(pcCmd(s,'PC','ping -6 v6.netshift.test'),/Received = 4/)
assert.match(pcCmd(s,'PC','nslookup v6.netshift.test'),/AAAA/)
s.clients.PC4.ipv6={mode:'manual',ll:'fe80::44',ip:'2001:db8:30::44',bits:64,gw:'fe80::1',dns:dns6}
assert(sixGoals(s)[3])
s.clients.PC4.ipv6.ll='fe80::101';assert(status6(s,'PC').duplicate&&!sixGoals(s)[3])
s.clients.PC4.ipv6.ll='fe80::44';s.clients.PC4.ipv6.ip=status6(s,'PC2').gua
assert(status6(s,'PC2').duplicate&&!sixGoals(s)[3])
console.log('PASS IPv6 modes, DAD, address validation, VLSM, link-local scope')
s=createSlot('wired')
let iface=(name,body)=>'enable\nconfigure terminal\ninterface '+name+'\n'+body+'\nend'
applyCommands(s,'R1',iface('gi0/0.30','ipv6 nd ra suppress all'))
assert(!status6(s,'PC2').gua&&diagnostics(s,'PC2').online)
applyCommands(s,'R1',iface('gi0/0.30','no ipv6 nd ra suppress all'))
assert(status6(s,'PC2').resolve)
applyCommands(s,'SW1',iface('gi0/2','switchport trunk allowed vlan remove 30'))
assert(!status6(s,'PC2').gua&&!diagnostics(s,'PC2').online)
assert(status6(s,'PC').resolve)
applyCommands(s,'SW1',iface('gi0/2','switchport trunk allowed vlan add 30'))
assert(status6(s,'PC2').resolve&&diagnostics(s,'PC2').online)
applyCommands(s,'SW2',iface('fa0/3','switchport access vlan 40'))
assert(!dhcp(s,'PC2'))
applyCommands(s,'R1','enable\nconf t\nip dhcp excluded-address 172.16.8.129 172.16.8.137\nip dhcp pool SRV\nnetwork 172.16.8.128 255.255.255.192\ndefault-router 172.16.8.129\nend')
assert(dhcp(s,'PC2'));assert.equal(s.clients.PC2.ip,'172.16.8.139')
assert(dhcp(s,'PC'));assert.equal(s.pc.ip,'172.16.8.10')
assert.equal(reach(s,'172.16.8.138','PC2'),'SRV')
assert.match(cli(s,r,'show ip dhcp pool'),/srv/)
assert(running(s.devices.R1).includes('ipv6 nd other-config-flag'))
console.log('PASS multiple pools, trunk and RA changes')
s=createSlot('empty')
assert.equal(patch(s,'PP:01','PP:02','cross'),'')
s.walls=[true,true,true,true]
for(let [idx,id] of clients.entries())Object.assign(client(s,id),{ip:'10.0.0.'+(idx+1),mask:'255.255.255.0'})
assert.equal(reach(s,'10.0.0.2'),'PC2')
assert(ping6(s,'PC','fe80::102'))
assert(!reach(s,'10.0.0.3'))
assert(!ping6(s,'PC','fe80::103'))
assert.equal(patch(s,'R1:Gi0/0','PP:03','cross'),'')
assert.equal(patch(s,'R1:CON','LT1:COM','con'),'')
applyCommands(s,'R1','enable\nconf t\nipv6 unicast-routing\ninterface gi0/0\nno shut\nip address 10.0.0.254 255.255.255.0\nipv6 address 2001:db8:123::1/64\nend')
assert.equal(reach(s,'10.0.0.254','PC3'),'R1')
assert(status6(s,'PC3').slaac)
console.log('PASS direct PC to PC and routed physical ports')

