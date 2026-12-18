import {finishedRun} from './wall.js'
import assert from 'node:assert/strict'
import {createSlot} from './scenarios.js'
import {patch,wire,laptopFor} from './physical.js'
import {cli,session,linkReady,pcCmd,reach,diagnostics,dhcpDetail,running,completion} from './sim.js'
import {CableTube,floorRoute,surface} from './cablepath.js'
import {overlaps,footprint,placementRoom} from './placement.js'

function terminal(s,id,lt){
 if(lt)assert.equal(patch(s,lt+':COM',id+':CON','con'),'')
 let t={...session(id),laptop:laptopFor(s,id)}
 const run=cmd=>cli(s,t,cmd)
 function issue(...lines){
  let out
  for(let cmd of lines){
   out=run(cmd)
   assert(!out.startsWith('%'),id+' '+cmd+' → '+out)
  }
  return out
 }
 issue('en','conf t')
 return {run,issue,t}
}
{
 const s=createSlot('empty'),{run,issue,t}=terminal(s,'SW1','LT1'),sw=s.devices.SW1
 issue('vlan 10,20-22, 30','int range FastEthernet 0/1 - 4, Fa0/8, Gi0/1-2','sw m tr','sw tr al vl 10,20-22','sw tr al vl add 23-25,30','sw tr al vl remove 21-23','desc Trunk Room 2','sh')
 for(let n of ['Fa0/1','Fa0/2','Fa0/3','Fa0/4','Fa0/8','Gi0/1','Gi0/2']){
  let p=sw.ports[n]
  assert.equal(p.up,false);assert.equal(p.mode,'trunk');assert.equal(p.allow,'10,20,24-25,30');assert.equal(p.desc,'Trunk Room 2')
 }
 assert.equal(sw.ports['Fa0/5'].up,true)
 const prev=running(sw)
 for(let bad of ['int range fa0/2 - gi0/2','int range fa0/0-1','int range gi0/1-3','sw tr al vl 50-40','sw tr al vl add 0','sw tr al vl remove 4095','vlan 10 20']){
  assert.match(run(bad),/^%/,bad);assert.equal(running(sw),prev)
 }
 issue('no sh','no desc','sw tr al vl except 10-19,25')
 assert.equal(sw.ports['Gi0/2'].allow,'1-9,20-24,26-4094')
 assert.match(issue('do sh int'),/FastEthernet0\/24/)
 assert.match(issue('do sh ip int'),/GigabitEthernet0\/2/)
 assert.match(issue('do sh run int fa 0/2'),/allowed vlan 1-9/)
 assert.match(issue('do show interfaces description'),/Gi0\/2/)
 issue('exit','default interface range fa0/1-4,fa0/8,gi0/1-2')
 assert.equal(sw.ports['Fa0/2'].mode,'dynamic auto')
 issue('int range fa0/1-4','sw m a','sw a v 10','exit','int fa0/1','no sw access vlan','end')
 assert.equal(sw.ports['Fa0/1'].access,1)
 assert.equal(sw.ports['Fa0/4'].access,10)
 assert.match(issue('sh vlan id 10'),/Fa0\/4/)
 assert.doesNotMatch(issue('sh run | include access vlan'),/interface/)
 assert.match(issue('sh run | section interface FastEthernet0/2'),/access vlan 10/)
 assert.equal(completion(t,'sh ip int b'),'show ip interface brief ')
 issue('copy run start','');assert.equal(sw.saved,running(sw))
 console.log('PASS mixed interface ranges, VLAN lists, rollback, defaults, filters, Tab and copy')
}
{
 const s=createSlot('empty'),a=terminal(s,'R1','LT1'),b=terminal(s,'R1' /* same console */)
 a.issue('ip dhcp pool LAB')
 b.issue('ip dhcp pool GUEST')
 a.issue('network 10.1.1.0 255.255.255.0','default-router 10.1.1.1','domain-name lab.lan')
 assert.equal(s.devices.R1.pools4.lab.domainName,'lab.lan')
 assert.equal(s.devices.R1.pool.net,undefined)
 assert.match(a.run('network 10.1.1.1 255.255.255.0'),/^%/)
 a.issue('no domain-name','exit','int gi 0/0','ipv6 address 2001:db8:20::1/64','ipv6 address fe80::1 link-local')
 assert.match(a.run('ipv6 address bad'),/^%/)
 assert.match(a.run('ipv6 dhcp server'),/^%/)
 a.issue('no ipv6 address 2001:db8:30::1/64')
 assert.match(a.issue('do sh ipv6 int gigabitethernet 0/0'),/2001:db8:20::1/)
 assert.match(a.issue('do ping ipv6 ::1 repeat 2'),/2\/2/)
 assert.match(a.run('do ping ipv6 ::1 repeat 0'),/^%/)
 assert.match(a.run('do ping ipv6 broken'),/^%/)
 a.issue('no ipv6 address fe80::1 link-local')
 assert(!s.devices.R1.ports['Gi0/0'].lla)
 a.issue('ipv6 dhcp server LAN','no ipv6 dhcp server GUEST','ipv6 route ::/0 2001:db8:20::2','no ipv6 route ::/0 2001:db8:20::3')
 assert.equal(s.devices.R1.ports['Gi0/0'].pool6,'lan')
 assert.equal(s.devices.R1.route6,'2001:db8:20::2')
 assert.match(a.run('ipv6 dhcp pool bad extra'),/^%/)
 assert.match(a.run('ip route 10.0.0.0 255.0.0.0 gi0/0 junk'),/^%/)
 console.log('PASS DHCP pool isolation, IPv6 validation and specific removals')
}
{
 const s=createSlot('site2'),a=terminal(s,'R1','LT1'),b=terminal(s,'R2','LT2')
 for(const [x,y] of [['R1:Gi0/0','PP:01'],['R2:Gi0/0','SRV:LAN'],['R1:Gi0/1','R2:Gi0/1']])assert.equal(patch(s,x,y,'cross'),'')
 assert.equal(patch(s,'R1:Se0/0/0','R2:Se0/0/0','ser'),'')
 s.walls[0]=true
 Object.assign(s.server,{ip:'10.0.2.10',mask:'255.255.255.0',gw:'10.0.2.1'})
 for(const [i,t] of [[1,a],[2,b]]){
  t.issue('int g0/0','ip add 10.0.'+i+'.1 255.255.255.0','no shut','int gi0/1','ip address 10.0.12.'+i+' 255.255.255.252','no shut','int s0/0/0','ip add 10.0.13.'+i+' 255.255.255.252','no shut')
  if(i===1)t.issue('clock rate 64000')
  else assert.match(t.run('clock rate 64000'),/DCE/)
  t.issue('exit','ip route 10.0.'+(3-i)+'.0 255.255.255.0 Gi 0/1 10.0.12.'+(3-i),'ip route 10.0.'+(3-i)+'.0 255.255.255.0 Serial 0/0/0 120')
 }
 a.issue('int gi0/0','ip helper-address 10.0.2.1','end')
 b.issue('ip dhcp excluded-address 10.0.1.1 10.0.1.19','ip dhcp pool LAN','network 10.0.1.0 255.255.255.0','default-router 10.0.1.1','dns-server 10.0.2.10','end')
 assert.equal(dhcpDetail(s,'PC').ip,'10.0.1.20')
 assert.equal(s.pc.viaRelay,'10.0.1.1')
 assert.match(b.issue('sh ip dhcp binding'),/10.0.1.20/)
 assert.equal(reach(s,s.server.ip),'SRV')
 assert.match(a.issue('sh ip route 10.0.2.10'),/via 10.0.12.2/)
 assert.match(a.issue('ping 10.0.2.10 source gi0/0 repeat 3'),/3\/3/)
 assert.match(a.issue('traceroute 10.0.2.10'),/10.0.12.2/)
 a.issue('conf t','int gi0/1','shut','end')
 assert.match(a.issue('sh ip route static'),/120\/0.*Serial0\/0\/0/)
 assert.equal(reach(s,s.server.ip),'SRV')
 assert.match(pcCmd(s,'PC','ping -4 -n 2 -l 40 10.0.2.10'),/bytes=40[\s\S]*Received = 2/)
 assert.match(pcCmd(s,'PC','tracert -d 10.0.2.10'),/10.0.13.2/)
 b.issue('conf t','no ip route 10.0.1.0 255.255.255.0 Serial0/0/0 120','end')
 assert.equal(reach(s,s.server.ip),'')
 assert.equal(dhcpDetail(s,'PC').ok,false)
 console.log('PASS remote router relay, floating routes, source ping, return path and failover')
}
{
 let s=createSlot('wired'),r=terminal(s,'R1')
 assert(diagnostics(s,'PC').internet)
 r.issue('no ip route 0.0.0.0 0.0.0.0')
 assert(!diagnostics(s,'PC').internet)
 r.issue('ip route 0.0.0.0 0.0.0.0 gi0/1 198.51.100.1 90')
 assert(diagnostics(s,'PC').internet)
 assert.match(r.run('ip nat inside source list 0 interface gi0/1 overload'),/^%/)
 r.issue('access-list 20 deny host '+s.pc.ip,'access-list 20 permit any','ip nat inside source list 20 interface gi0/1 overload')
 assert(!diagnostics(s,'PC').internet)
 assert(diagnostics(s,'PC2').internet)
 assert.match(r.issue('do show ip access-lists 20'),/10 deny[\s\S]*20 permit/)
 r.issue('no access-list 20 deny host '+s.pc.ip,'end')
 assert(diagnostics(s,'PC').internet)
 pcCmd(s,'PC','ping 1.1.1.1')
 assert.match(r.issue('sh ip nat trans'),/icmp/)
 r.issue('clear ip nat translation *')
 assert.doesNotMatch(r.issue('sh ip nat trans'),/icmp/)
 console.log('PASS ordered NAT ACL, host, any, per-rule removal, translation clear')
}
{
 const s=createSlot('empty')
 s.wallRuns.F1=finishedRun()
 patch(s,'SW1:Fa0/4','WA:A1','lan')
 assert(!linkReady(s,'WA:A1')&&!linkReady(s,'SW1:Fa0/4'))
 patch(s,'WO:F1','PP:01','lan')
 s.walls[0]=true
 for(let p of ['WA:A1','SW1:Fa0/4','WO:F1','PP:01'])assert(linkReady(s,p),p)
 s.devices.SW1.ports['Fa0/4'].up=false
 assert(!linkReady(s,'WO:F1')&&!linkReady(s,'WA:A1'))
 console.log('PASS passive jack lights for half links, complete links and shutdown')
}
{
 const s=createSlot('empty')
 s.cabinet={WR1:'placed'}
 for(let n=1;n<=4;n++){
  let id=n===1?'PC':'PC'+n
  assert.equal(patch(s,'WR1:LAN'+n,'PP:0'+n,'lan'),'')
  s.walls[n-1]=true
  assert.equal(dhcpDetail(s,id).ip,'192.168.50.'+(n+9))
 }
 assert.equal(reach(s,'192.168.50.13','PC'),'PC4')
 console.log('PASS all four WR1 LAN ports, wired DHCP and local reachability')
}
{
 const s=createSlot('site2')
 const a='R1:Se0/0/0',b='R2:Se0/0/0'
 patch(s,a,b,'ser');wire(s,b).tag='WAN'
 let old=s.cables.pop()
 patch(s,b,'R3:Se0/0/0','ser',old)
 assert.equal(wire(s,b).dce,'R3:Se0/0/0');assert.equal(wire(s,b).tag,'WAN')
 const path=new CableTube(),buffer=path.attributes.position
 const pairs=[[[2,0,1],[9,4.1,-1]],[[2,0,1],[20,.034,1]],[[26,.034,1],[11,4.1,-3]],[[3.5,0,0],[4,0,-1]],[[26,.034,3],[-2.2,1.52,5.1]],[[.1,0,1.1],[1.45,0,-.55]],[[1.5,0,-1.7],[5.91,0,-1.64]],[[2,0,0],[15,0,1.1]],[[21,0,4],[16,0,5.5]],[[13,0,1],[18,0,5.1]]]
 for(let [a,b] of pairs)for(let [x,y] of [[a,b],[b,a]])for(let lane of [-7,0,7]){
  path.shape(floorRoute(x,y,true,false,lane),.014,true)
  assert.equal(path.attributes.position,buffer)
  for(let i=0;i<5000;i++){
   let p=path.getPointAt(i/4999)
   assert(p.y-surface(p.x,p.z,p.y,true)>.014,JSON.stringify(p))
  }
 }
 const desk=footprint('pc',0,0)
 assert(desk.some(p=>overlaps(p,footprint('srv',1.45,0)[0])))
 assert(desk.some(p=>overlaps(p,footprint('router',0,1.45)[0])))
 assert(!desk.some(p=>overlaps(p,footprint('router',2,1.45)[0])))
 assert.equal(placementRoom(footprint('pc',5,1),0,false,false),-1)
 assert.equal(placementRoom(footprint('pc',5,1,Math.PI),0,false,false),-1)
 assert.equal(placementRoom(footprint('pc',4.9,1,Math.PI/2),0,false,false),-1)
 assert.equal(placementRoom(footprint('pc',4.9,1,-Math.PI/2),0,false,false),0)
 console.log('PASS DCE and tag retention, 300000 floor samples, buffer reuse and rotated footprints')
}
