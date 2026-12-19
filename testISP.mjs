import assert from 'node:assert/strict'
import {createSlot} from './scenarios.js'
import {makeDevice,session,cli,httpRequest,pcCmd,diagnostics,hasWAN,running} from './sim.js'
import {patch,wire} from './physical.js'
import {enableLive,advance,due} from './live.js'
import {probe} from './traffic.js'
import {sites} from './provider.js'
for(const [id,wan,lan,via] of [['R1','Gi0/0','Gi0/1','198.51.100.1'],['R2','Gi0/2','Gi0/0','dhcp'],['R7','Gi0/1','Gi0/2','Gi0/1']]){
 const s=createSlot('empty')
 const d=s.devices[id]??=makeDevice(id)
 const t={...session(id),laptop:'LT1'}
 function issue(...commands){
  let out
  for(const cmd of commands){
   out=cli(s,t,cmd)
   assert(!out.startsWith('%'),cmd+' → '+out)
  }
  return out
 }
 for(const [a,b,type] of [['LT1:COM',id+':CON','con'],['ISP:LAN',id+':'+wan,'lan'],['PP:01',id+':'+lan,'cross']])assert.equal(patch(s,a,b,type),'')
 s.walls[0]=true
 Object.assign(s.pc,{ip:'192.168.10.2',mask:'255.255.255.0',gw:'192.168.10.1',dns:'1.1.1.1'})
 enableLive(s)
 issue('enable','conf t','int '+lan,'ip address 192.168.10.1 255.255.255.0','no shutdown','int '+wan,'ip address dhcp','no shut','end')
 const now=Date.now(),p=d.ports[wan]
 assert(!p.ip)
 advance(s,now+2300)
 assert(!p.ip)
 assert(due(s,now+4200))
 advance(s,now+4200)
 assert.equal(p.ip,'198.51.100.2')
 assert.match(issue('show ip int brief'),/198\.51\.100\.2\s+YES DHCP/)
 assert.match(issue('show dhcp lease'),/198\.51\.100\.1/)
 assert(!hasWAN(s))
 assert(!httpRequest(s,'PC','facebook.com').ok)
 assert(probe(s,id,'198.51.100.1').ok)
 issue('conf t','ip route 0.0.0.0 0.0.0.0 '+via,'end')
 assert(hasWAN(s))
 assert(diagnostics(s,'PC').internet)
 assert.match(issue('ping cisco.com'),/100 percent/)
 assert.match(issue('show ip route'),/S\*/)
 for(const page of sites){
  const res=httpRequest(s,'PC','https://www.'+page.host+'/')
  assert.equal(res.ip,page.ip,JSON.stringify(res))
  assert(res.ok&&res.router===id&&res.port===wan)
  assert(probe(s,'PC',page.ip).ok)
 }
 assert.match(pcCmd(s,'PC','nslookup facebook.com'),/203\.0\.113\.43/)
 assert.match(pcCmd(s,'PC','ping cisco.com'),/Received = 4/)
 assert.match(pcCmd(s,'PC','curl https://facebook.com'),/200 OK/)
 s.pc.dns=''
 assert.equal(httpRequest(s,'PC','google.com').code,'DNS_TIMEOUT')
 s.pc.dns='8.8.8.8'
 assert.equal(httpRequest(s,'PC','unlisted.invalid').code,'NXDOMAIN')
 issue('write memory')
 assert.match(running(d),/ip address dhcp/)
 assert(!d.startup.ports[wan].ip)
 const cable=wire(s,'ISP:LAN')
 s.cables.splice(s.cables.indexOf(cable),1)
 advance(s,now+5000)
 assert(!p.ip&&!hasWAN(s)&&!httpRequest(s,'PC','www.facebook.com').ok)
 s.cables.push(cable)
 for(const delay of [5100,7400,9200])advance(s,now+delay)
 assert(hasWAN(s))
 issue('conf t','int '+wan,'ip nat outside','exit','int '+lan,'ip nat inside','exit','access-list 1 permit any','ip nat inside source list 1 interface '+wan+' overload','end')
 assert(httpRequest(s,'PC','https://cisco.com').ok)
 assert.match(issue('show ip nat translations'),/203\.0\.113\.44:443/)
 issue('conf t','int '+wan,'no ip address dhcp','end')
 assert(!p.ip&&!hasWAN(s))
 console.log('PASS ISP DHCP, default via '+via+', public DNS, browser, NAT and reconnect on '+id+' '+wan)
}
