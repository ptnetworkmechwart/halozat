import {finishedRun} from './wall.js'
import assert from 'node:assert/strict'
import {createSlot,applyCommands} from './scenarios.js'
import {patch,client,socket,wire,consoleDevice} from './physical.js'
import {network,reach,tracePath,cli,session,dhcpDetail,applySandboxConfig,diagnostics,rackSlots,wirelessConf,wifiConnected,serverConf,serverDiag,serverCmd,httpRequest,pcCmd,effectivePeer} from './sim.js'
import {status6,ping6} from './ipv6.js'
import {lineReport} from './tester.js'
const cable=(s,a,b,k='lan')=>assert.equal(patch(s,a,b,k),'')
const cfg=(s,id,cmd)=>applyCommands(s,id,'enable\nconf t\n'+cmd+'\nend')
const mask='255.255.255.0'
const config={routers:2,switches:2,hasWr:true,hasSrv:true,aps:2,pcs:12}
{
 let s=createSlot('empty')
 applySandboxConfig(s,config)
 cable(s,'LT1:COM','R1:CON','con');cable(s,'LT2:COM','R2:CON','con')
 cable(s,'R1:Gi0/0','PP:01','cross');cable(s,'R2:Gi0/0','SRV:LAN','cross')
 cable(s,'R1:Gi0/1','R2:Gi0/1','cross')
 s.walls[0]=true
 Object.assign(s.pc,{ip:'10.0.1.40',mask,gw:'10.0.1.1',dns:'10.0.2.10'})
 let srv=serverConf(s)
 Object.assign(srv,{ip:'10.0.2.10',mask,gw:'10.0.2.1'})
 srv.services.dhcp={enabled:true,pools:[{name:'PC',net:'10.0.1.0',mask,start:'10.0.1.50',end:'10.0.1.60',gw:'10.0.1.1',dns:srv.ip}]}
 srv.services.http.enabled=true
 cfg(s,'R1','int gi0/0\nip address 10.0.1.1 255.255.255.0\nip helper-address 10.0.2.10\nno shutdown\nexit\nint gi0/1\nip address 10.0.12.1 255.255.255.252\nno shut')
 cfg(s,'R2','ipv6 unicast-routing\nint gi0/0\nip address 10.0.2.1 255.255.255.0\nno shutdown\nexit\nint gi0/1\nip address 10.0.12.2 255.255.255.252\nno shut')
 assert.equal(reach(s,srv.ip),'')
 assert(!dhcpDetail(s,'PC').ok)
 cfg(s,'R1','ip route 10.0.2.0 255.255.255.0 10.0.12.2')
 assert(!httpRequest(s,'PC',srv.ip).ok&&!dhcpDetail(s,'PC').ok)
 cfg(s,'R2','ip route 10.0.1.0 255.255.255.0 10.0.12.1')
 assert(dhcpDetail(s,'PC').ok)
 assert.equal(s.pc.ip,'10.0.1.50')
 assert.deepEqual(tracePath(s,srv.ip).hops,['10.0.1.1','10.0.12.2','10.0.2.10'])
 assert.match(pcCmd(s,'PC','tracert 10.0.2.10'),/10\.0\.12\.2/)
 assert(httpRequest(s,'PC',srv.ip).ok)
 let term={...session('R1'),laptop:'LT1'}
 assert.match(cli(s,term,'show ip route'),/10\.0\.2\.0\/24/)
 assert(!cli(s,term,'show ip dhcp binding').includes(s.pc.ip))
 assert(serverCmd(s,'leases').includes(s.pc.ip))
 cfg(s,'R2','no ip route 10.0.1.0 255.255.255.0 10.0.12.1')
 assert(!reach(s,srv.ip))
 console.log('PASS static IPv4 routes, reverse path, relay, HTTP, lease attribution and tracert')
}
{
 let s=createSlot('wired')
 let p=client(s,'PC2'),v=wirelessConf(s)
 let net=network(s)
 assert.notEqual(net.domain('PC'),net.domain('SRV'))
 s.cables=s.cables.filter(w=>w!==wire(s,'AP1:LAN')); cable(s,'AP1:LAN','SW2:Fa0/22')
 cfg(s,'SW2','int fa0/22\nswitchport mode access\nswitchport access vlan 40')
 p.wifi={target:'AP1',ssid:v.AP1.ssid,pass:v.AP1.pass}
 assert(wifiConnected(s,'PC2').ok)
 net=network(s)
 assert.equal(net.domain('PC2'),net.domain('SRV'))
 assert.notEqual(net.domain('PC'),net.domain('SRV'))
 v.AP1.ssid='Új hálózat';assert(!wifiConnected(s,'PC2').ok)
 assert.equal(network(s).domain('PC2'),network(s).domain('PC'))
 applySandboxConfig(s,{...config,pcs:1,hasSrv:false,aps:0})
 assert(!wire(s,socket('PC2'))&&!wire(s,'SRV:LAN')&&!serverDiag(s).link&&!diagnostics(s,'PC2').online)
 assert(!status6(s,'PC2').link)
 assert.throws(()=>applySandboxConfig(s,{...config,routers:6,switches:8}))
 applySandboxConfig(s,{...config,routers:6,switches:4})
 assert.deepEqual(Object.values(rackSlots(s)).map(a=>a.length),[5,5])
 console.log('PASS Wi-Fi isolation and hidden devices, rack capacity')
}
{
 let s=createSlot('empty')
 applySandboxConfig(s,config)
 cable(s,'LT1:COM','R2:CON','con')
 cable(s,'LT2:COM','SRV:CON','con')
 assert.equal(consoleDevice(s,'LT2'),'SRV')
 s.wallRuns.E5=finishedRun()
 cable(s,'PP:01','WO:E5');s.walls[0]=true
 assert(!diagnostics(s,'PC').link)
 assert.match(lineReport(s,s.cables.at(-1)).failure,/A13/)
 cable(s,'WA:A13','R2:Gi0/0')
 assert(!diagnostics(s,'PC').link)
 cfg(s,'R2','ipv6 unicast-routing\nint gi0/0\nipv6 address 2001:db8:2::1/64\nipv6 address fe80::2 link-local\nno shut')
 assert(diagnostics(s,'PC').link)
 assert.equal(effectivePeer(s,'PP:01'),'R2:Gi0/0')
 assert.equal(lineReport(s,s.cables.at(-1)).status,'UP')
 assert(status6(s,'PC').gua.startsWith('2001:db8:2:'))
 assert(ping6(s,'PC','fe80::2'))
 console.log('PASS structured wall path, incomplete link, server COM, R2 SLAAC')
}
