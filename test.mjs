import {fresh,plan,checks,cli,session,reach,running,diagnostics,dhcp,pcCmd} from './sim.js'
import {guides,wanGuide,dhcpGuide} from './guides.js'
import {clients,laptops,targets,patch,wire,defaultPatch,client,laptopFor} from './physical.js'
import assert from 'node:assert/strict'
for(let i=0;i<3;i++){
 let s=fresh(i),{rows:[a,b,c]}=plan(i)
 defaultPatch(s)
 s.answers=plan(i).rows.map(r=>r.cidr)
 let go=(id,lines)=>{
 let t={...session(id),laptop:laptopFor(s,id)}
 for(let line of lines.split('\n')){
 let out=cli(s,t,line)
 assert(!out.startsWith('%'),id+' '+line+' '+out)
 }}
 let g=guides(i)
 for(let [,examples] of g.slice(2,6))for(let [id,lines] of examples)go(id,lines)
 go('R1',wanGuide(i));go('R1',dhcpGuide(i))
 for(let id of clients){
 assert(dhcp(s,id));assert(diagnostics(s,id).online,id+' '+JSON.stringify(diagnostics(s,id)))
 s.verified[id]=true
 }
 for(let [,examples] of g.slice(6,9))for(let [id,lines] of examples)go(id==='PC-01'?'PC':id,lines)
 console.log(i,checks(s).filter(q=>!q[1]));assert(checks(s).every(q=>q[1]))
 s.walls[0]=false
 assert(!diagnostics(s,'PC').online);assert(diagnostics(s,'PC2').online)
 s.walls[0]=true
 s.pc.dns='10.1.1.1';assert(!diagnostics(s,'PC').dns);assert(diagnostics(s,'PC').internet)
 s.devices.R1.ports['Gi0/1'].up=false
 assert(!diagnostics(s,'PC').internet);assert.equal(reach(s,b.host),'SRV')
 s.devices.R1.ports['Gi0/1'].up=true
 s.devices.SW1.ports['Gi0/1'].native=1
 assert.equal(reach(s,c.host),'')
 assert.equal(reach(s,b.host),'SRV')
 s.devices.SW1.ports['Gi0/1'].allow='1'
 assert.equal(reach(s,b.host),'')
}
{
 let s=fresh(2)
 wire(s,'PP:02').b='SW2:Fa0/3'
 s.devices.SW2.ports['Fa0/2'].access=24
 s.devices.SW2.ports['Gi0/1'].native=88
 s.devices.R1.ports['Gi0/0'].up=true
 assert(diagnostics(s,'PC4').internet)
 assert(!diagnostics(s,'PC4').dns)
 assert(pcCmd(s,'PC4','ping 1.1.1.1').includes('Received = 4'))
 assert(pcCmd(s,'PC4','ping www.netshift.test').includes('resolve'))
 let r={...session('R1'),laptop:'LT3'}
 cli(s,r,'en')
 assert(cli(s,r,'show ip nat translations').includes('1.1.1.1'))
 assert(!diagnostics({...s,pc:{...s.pc,ip:s.clients.PC2.ip}},'PC').online)
 s.cables=s.cables.filter(w=>w.a!=='LT3:COM')
 assert(cli(s,r,'conf t').includes('Nincs konzol'))
 console.log('PASS DNS, NAT, duplicate address, console disconnect')
}
