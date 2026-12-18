import assert from 'node:assert/strict'
import {createSlot,applyCommands} from './scenarios.js'
import {cli,session,network,makeDevice,reach,linkReady,pcCmd,wifiNetworks,resolveDNS,wirelessConf,wirelessPos} from './sim.js'
import {patch,client,laptopFor} from './physical.js'
import {advance,enableLive,listen,phase,restart,due,bootText} from './live.js'
import {probe,arpTable,macTable,parseProbe} from './traffic.js'
import {ask} from './leases.js'
import {learnedRoutes} from './routing.js'
const start=Date.now()
function lab(ids=['SW1']){
 const s=createSlot('empty')
 s.cables=[];s.devices=Object.fromEntries(ids.map(id=>[id,makeDevice(id)]));s.autoMDIX=true
 ids.slice(0,3).forEach((id,i)=>assert.equal(patch(s,'LT'+(i+1)+':COM',id+':CON','con'),''))
 return s
}
const cfg=(s,id,cmd)=>applyCommands(s,id,'enable\nconf t\n'+cmd+'\nend')
const run=(s,id,cmd)=>cli(s,{...session(id),mode:'priv',laptop:laptopFor(s,id)},cmd)
const step=(s,t)=>advance(s,start+t)
function clients(s){
 for(let i=1;i<=2;i++){
  const id=i===1?'PC':'PC2'
  assert.equal(patch(s,'PP:0'+i,'SW1:Fa0/'+i,'lan'),'')
  s.walls[i-1]=true
  Object.assign(client(s,id),{ip:'10.0.0.'+i,mask:'255.255.255.0'})
 }
}
{
 const s=lab(),k='SW1:Fa0/1',events=[]
 enableLive(s,start);listen(s,(id,line)=>events.push(line))
 clients(s)
 step(s,0)
 assert.equal(phase(s,k),'NEG')
 assert(!reach(s,'10.0.0.2'))
 step(s,1000);assert.equal(phase(s,k),'LIS')
 assert(!linkReady(s,k));assert(!reach(s,'10.0.0.2'))
 step(s,16000);assert.equal(phase(s,k),'LRN')
 assert(!reach(s,'10.0.0.2'))
 step(s,31000);assert.equal(phase(s,k),'FWD')
 assert(linkReady(s,k))
 assert.equal(reach(s,'10.0.0.2'),'PC2')
 assert(events.some(e=>e.includes('LINEPROTO')))
 const ping=t=>probe(s,'PC','10.0.0.2',32,'',start+t,()=>.7)
 assert(ping(32000).cold&&!ping(33000).cold)
 assert.match(arpTable(s,'PC',start+34000),/10.0.0.2/)
 assert.match(macTable(s,'SW1',start+34000),/Fa0\/1/)
 assert.doesNotMatch(arpTable(s,'PC',start+160000),/10.0.0.2/)
 assert.doesNotMatch(macTable(s,'SW1',start+350000),/Fa0/)
 cfg(s,'SW1','int fa0/1\nspanning-tree portfast\nshut\nno shut')
 step(s,3000)
 assert.equal(phase(s,k),'FWD')
 cfg(s,'SW1','int fa0/1\nspeed 10\nduplex full')
 step(s,5000)
 assert.equal(s.live.ports[k].speed,10)
 assert(s.live.ports[k].mismatch)
 assert.match(run(s,'SW1','show interfaces fa0/1'),/CRC/)
 assert.equal(parseProbe(s,{id:'PC'},'ping -t 10.0.0.2').count,Infinity)
 console.log('PASS negotiation, classic STP phases, PortFast, ARP, MAC learning and ageing, speed and duplex')
}
{
 const s=lab(['SW1','SW2'])
 clients(s)
 for(const i of [1,2])assert.equal(patch(s,'SW1:Gi0/'+i,'SW2:Gi0/'+i,'cross'),'')
 enableLive(s,start)
 assert.equal(s.live.storm.length,0)
 for(const id of ['SW1','SW2'])cfg(s,id,'no spanning-tree vlan 1')
 step(s,1);assert(s.live.storm.includes('PC'))
 assert(!probe(s,'PC','10.0.0.2',32,'',start+2,()=>.12).ok)
 for(const id of ['SW1','SW2'])cfg(s,id,'spanning-tree vlan 1')
 step(s,4);assert(!s.live.storm.length)
 cfg(s,'SW1','int gi0/1\nspanning-tree portfast\nspanning-tree bpduguard enable')
 step(s,10);assert(s.live.err['SW1:Gi0/1'])
 cfg(s,'SW1','int gi0/1\nshutdown\nno spanning-tree bpduguard enable\nno shutdown')
 step(s,12);assert(!s.live.err['SW1:Gi0/1'])
 console.log('PASS loop isolation, broadcast storm, BPDU guard and recovery')
}
{
 const s=createSlot('wired')
 enableLive(s,start)
 assert(probe(s,'PC',s.server.ip).ok)
 s.pc.dns=s.server.ip;s.server.services.dns.enabled=true;const old=resolveDNS(s,'PC','mechwart.hu')
 assert(old.ok)
 s.server.services.dns.enabled=false
 assert(resolveDNS(s,'PC','mechwart.hu').cached)
 pcCmd(s,'PC','ipconfig /flushdns')
 assert(!resolveDNS(s,'PC','mechwart.hu').ok)
 ask(s,'PC',start)
 for(const [t,msg] of [[600,'OFFER'],[1250,'REQUEST'],[1900,'ACK']]){
  step(s,t);assert.match(s.pc.leaseMsg,new RegExp(msg))
 }
 const expires=s.pc.expires
 assert(expires>start+2000)
 s.cables=[]
 advance(s,expires)
 for(const t of [600,2600,5600])advance(s,expires+t)
 assert.match(s.pc.ip,/^169\.254/)
 pcCmd(s,'PC','ipconfig /release')
 assert(!s.pc.retry&&!s.pc.ip)
 console.log('PASS routed traffic, DNS cache, DORA, expiration, retries, APIPA and release')
}
{
 const s=lab()
 enableLive(s,start)
 cfg(s,'SW1','hostname SCHOOL')
 run(s,'SW1','wr')
 cfg(s,'SW1','hostname LOST')
 const t={...session('SW1'),mode:'priv',laptop:'LT1'}
 cli(s,t,'reload');assert(!s.live.boot.SW1)
 cli(s,t,'')
 assert.equal(s.devices.SW1.hostname,'SCHOOL')
 assert.match(bootText(s,'SW1'),/POST/)
 assert.match(cli(s,t,'en'),/POST/)
 step(s,45000);assert(!s.live.boot.SW1)
 cli(s,t,'en');cli(s,t,'write erase');cli(s,t,'')
 restart(s,'SW1',start+45000)
 assert.equal(s.devices.SW1.hostname,'SW1')
 console.log('PASS boot console, confirmed reload, save and erase')
}
{
 const s=lab(['R1','R2'])
 assert.equal(patch(s,'R1:Gi0/1','R2:Gi0/1','cross'),'')
 for(const i of [1,2]){
  const id='R'+i
  cfg(s,id,'int gi0/1\nip address 10.1.1.'+i+' 255.255.255.0\nno shut\nint gi0/0\nip address 10.0.'+i+'.1 255.255.255.0\nno shut\nexit\nrouter ospf 1\nnetwork 10.0.0.0 0.255.255.255 area 0')
  assert.equal(patch(s,id+':Gi0/0','PP:0'+i,'cross'),'')
  s.walls[i-1]=true
  Object.assign(client(s,i===1?'PC':'PC2'),{ip:'10.0.'+i+'.2',mask:'255.255.255.0',gw:'10.0.'+i+'.1'})
 }
 enableLive(s,start)
 assert.match(run(s,'R1','show ip ospf neighbor'),/FULL/)
 assert.match(run(s,'R1','show ip route ospf'),/10.0.2.0/)
 assert.equal(reach(s,'10.0.2.2'),'PC2')
 s.devices.R2.ports['Gi0/1'].hello=2
 step(s,100);assert(Object.values(s.live.neighbors).some(n=>n.lost))
 step(s,41000);assert(!Object.keys(s.live.neighbors).length)
 assert(!reach(s,'10.0.2.2'))
 delete s.devices.R2.ports['Gi0/1'].hello
 step(s,42000);assert.match(run(s,'R1','show ip ospf neighbor'),/INIT/)
 step(s,45000);assert.equal(reach(s,'10.0.2.2'),'PC2')
 console.log('PASS OSPF adjacency, route propagation, dead timer and recovery')
}

{
 const s=lab(['R1','R2','SW1'])
 for(const i of [1,2]){
  patch(s,'R'+i+':Gi0/0','SW1:Gi0/'+i,'lan')
  cfg(s,'R'+i,'int gi0/0\nno shut\nip address 10.1.1.'+i+' 255.255.255.0\nstandby 5 ip 10.1.1.254\nstandby 5 priority '+(i===1?120:90))
 }
 patch(s,'PP:01','SW1:Fa0/1','lan');s.walls[0]=true
 Object.assign(s.pc,{ip:'10.1.1.3',mask:'255.255.255.0',gw:'10.1.1.254'})
 enableLive(s,start)
 assert.equal(reach(s,s.pc.gw),'R1')
 const ping=t=>probe(s,'PC',s.pc.gw,32,'',start+t)
 assert(ping(0).ok)
 assert.equal(s.live.arp.PC[s.pc.gw].mac,'0000.0c07.ac05')
 s.devices.R1.ports['Gi0/0'].up=false
 step(s,100)
 assert(!reach(s,s.pc.gw))
 step(s,10099);assert(!reach(s,s.pc.gw));assert(!ping(10099).ok)
 step(s,10100);assert.equal(reach(s,s.pc.gw),'R2')
 const recovered=ping(10100)
 assert(recovered.ok&&!recovered.cold)
 assert.equal(s.live.mac.SW1['1/0000.0c07.ac05'].port,'Gi0/2')
 console.log('PASS HSRP wait, virtual MAC takeover and ping recovery with warm ARP')
}
{
 const s=lab(['SW1','SW2'])
 enableLive(s,start)
 for(const i of [1,2]){
  cfg(s,'SW'+i,'spanning-tree mode rapid-pvst\nint range fa0/1-2\nchannel-group 1 mode active')
  assert.equal(patch(s,'SW1:Fa0/'+i,'SW2:Fa0/'+i,'cross'),'')
 }
 step(s,0)
 const k='SW1:Fa0/1'
 step(s,1200);assert.equal(phase(s,k),'LACP')
 step(s,3100);assert.equal(phase(s,k),'DISC')
 step(s,4100);assert.equal(phase(s,k),'LRN')
 step(s,5100);assert.equal(phase(s,k),'FWD')
 assert.equal(network(s).status[k],'P')
 assert(!s.live.storm.length)
 console.log('PASS LACP negotiation and rapid spanning tree')
}
{
 const s=lab(),w=wirelessConf(s),pos=wirelessPos(s)
 for(const i of [1,2]){
  Object.assign(w['AP'+i],{ssid:'test',pass:'test',channel:1})
  Object.assign(pos['AP'+i],{room:1,y:2.2,x:i===1?-3.2:-1,z:-4.7})
  patch(s,'SW1:Fa0/'+i,'AP'+i+':LAN','lan')
 }
 Object.assign(s.pc,{wifi:{target:'AP1',ssid:'test',pass:'test'},ip:'10.0.0.1'})
 enableLive(s,start)
 const scan=()=>wifiNetworks(s,'PC').find(n=>n.id==='AP1')
 assert(scan().busy>0)
 const low=scan().rate
 w.AP2.band=5;w.AP2.channel=36
 assert(scan().rate>low)
 s.clients.PC2.wifi={...s.pc.wifi}
 assert(scan().peers>0)
 pos.AP1.x=8;step(s,500)
 assert.equal(s.pc.wifi.target,'AP2')
 assert(s.pc.wifi.ready)
 step(s,1500);assert(!s.pc.wifi.ready)
 console.log('PASS channel overlap, client load, 5 GHz and roaming')
}
