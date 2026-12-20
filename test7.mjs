import assert from 'node:assert/strict'
import {makeDevice,network,cli,session,running,reach,dhcpDetail} from './sim.js'
import {createSlot,applyCommands} from './scenarios.js'
import {patch,state,loads,consoleDevice} from './physical.js'
import {makeServer} from './coop.mjs'
import {measure,nearest,occupancy,recalc} from './trays.js'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
function lab(ids){
 let s=createSlot('empty')
 s.cables=[];s.devices=Object.fromEntries(ids.map(id=>[id,makeDevice(id)]));s.autoMDIX=true
 ids.slice(0,3).forEach((id,i)=>assert.equal(patch(s,'LT'+(i+1)+':COM',id+':CON','con'),''))
 return s
}
function cfg(s,id,c){applyCommands(s,id,'en\nconf t\n'+c+'\nend')}
for(let [active,passive] of [['active','passive'],['desirable','auto']]){
 let s=lab(['SW1','SW2','SW3'])
 for(let i=1;i<=3;i++)patch(s,'SW1:Fa0/'+i,'SW2:Fa0/'+i,'cross')
 patch(s,'SW1:Gi0/1','SW3:Gi0/1','cross')
 patch(s,'SW2:Gi0/1','SW3:Gi0/2','cross')
 cfg(s,'SW1','int range fa0/1 - 2\nchannel-group 1 mode '+active)
 cfg(s,'SW2','int range fa0/1 - 2\nchannel-group 9 mode '+passive)
 cfg(s,'SW3','spanning-tree vlan 1 root primary')
 let n=network(s)
 assert.equal(n.trees[0].root,'SW3')
 assert.equal(n.trees[0].ports.filter(p=>p[2]==='BLK').length,2)
 assert.equal(n.status['SW2:Fa0/2'],'P')
 assert.equal(n.partners['SW1:Po1'],'SW2:Po9')
 cfg(s,'SW1','int po1\nswitchport mode trunk')
 assert.equal(s.devices.SW1.ports['Fa0/2'].mode,'trunk')
 cfg(s,'SW1','int range fa0/1-2\nchannel-group 1 mode '+passive)
 assert.equal(network(s).status['SW1:Fa0/1'],'s')
 cfg(s,'SW1','int range fa0/1-2\nchannel-group 1 mode '+active+'\nint fa0/1\nshut')
 assert.equal(network(s).status['SW1:Fa0/2'],'P')
 s.power={off:{SW3:true}}
 assert.equal(network(s).trees[0].root,'SW1')
 assert.equal(consoleDevice(s,'LT3'),'')
 assert.match(running(s.devices.SW1),/channel-group/)
 console.log('PASS STP, '+active+', failover and power')
}
for(let sub of [false,true]){
 let s=lab(['R1','R2','SW1'])
 let mask='255.255.255.0'
 for(let i of [1,2]){
  patch(s,'R'+i+':Gi0/0','SW1:Gi0/'+i,'lan')
  if(sub)cfg(s,'SW1','vlan 10\nint gi0/'+i+'\nswitchport mode trunk')
  cfg(s,'R'+i,'int gi0/0\nno shut\n'+(sub?'int gi0/0.10\nencapsulation dot1q 10\n':'')+'ip address 10.1.1.'+i+' '+mask+'\nstandby 5 ip 10.1.1.254\nstandby 5 priority '+(i===1?120:90))
 }
 patch(s,'PP:01','SW1:Fa0/1','lan');s.walls[0]=true
 if(sub)cfg(s,'SW1','int fa0/1\nswitchport access vlan 10')
 Object.assign(s.pc,{ip:'10.1.1.3',mask,gw:'10.1.1.254'})
 let vip=()=>reach(s,s.pc.gw,'PC')
 assert.equal(vip(),'R1')
 s.power={off:{R1:true}}
 assert.equal(vip(),'R2')
 s.power.off.R1=false
 assert.equal(vip(),'R2')
 cfg(s,'R1','int gi0/0'+(sub?'.10':'')+'\nstandby 5 preempt')
 assert.equal(vip(),'R1')
 assert.match(cli(s,{...session('R1'),mode:'priv',laptop:'LT1'},'show standby brief'),/Active/)
 patch(s,'SRV:LAN','R2:Gi0/1','cross')
 cfg(s,'R2','int gi0/1\nip address 10.2.1.1 '+mask+'\nno shutdown\nint gi0/0'+(sub?'.10':'')+'\nip helper-address 10.2.1.2')
 Object.assign(s.server,{ip:'10.2.1.2',mask,gw:'10.2.1.1'})
 s.server.services.dhcp={enabled:true,pools:[{net:'10.1.1.0',mask,gw:s.pc.gw}]}
 assert.equal(dhcpDetail(s,'PC').relay,'10.1.1.2')
 assert.equal(reach(s,'10.2.1.2','PC'),'')
 s.power.off.R1=true
 assert.equal(reach(s,'10.2.1.2','PC'),'SRV')
 console.log('PASS HSRP and second relay, subinterface =',sub)
}
{
 let s=lab(['SW1','SW2']),a=[1.8,1,1.3],b=[1.8,1,-1.2],via=[nearest(a),nearest(b)]
 for(let i of [1,2]){
  patch(s,'SW1:Fa0/'+i,'SW2:Fa0/'+i,'cross')
  Object.assign(s.cables.at(-1),{via,metres:1})
 }
 recalc(s,k=>k.startsWith('SW1')?a:b)
 let w=s.cables.at(-1)
 assert.equal(w.required,measure(via,a,b).required)
 assert.equal(state(s,w),'SHORT')
 w.metres=15;assert.equal(state(s,w),'UP')
 assert.equal(Object.values(occupancy(s))[0].length,2)
 s.power={plug:{PC9:1,PC10:1,PC11:1,PC12:1}}
 loads(s);assert.equal(s.power.breaker[1],'trip')
 assert.equal(state(s,w),'POWER')
 console.log('PASS trays, patch length and circuit overload')
}
{
 let s=lab(['SW1','SW2'])
 for(let id of ['SW1','SW2'])cfg(s,id,'vlan 10\nvlan 20\nint range gi0/1 - 2\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20')
 for(let i of [1,2])patch(s,'SW1:Gi0/'+i,'SW2:Gi0/'+i,'cross')
 cfg(s,'SW2','spanning-tree vlan 20 root primary')
 let roots=network(s).trees
 assert.equal(roots.find(r=>r.vlan==10).root,'SW1')
 assert.equal(roots.find(r=>r.vlan==20).root,'SW2')
 for(let id of ['SW1','SW2'])cfg(s,id,'int range gi0/1 - 2\nchannel-group 1 mode '+(id==='SW1'?'desirable':'active'))
 assert.notEqual(network(s).domain('SW1@20'),network(s).domain('SW2@20'))
 cfg(s,'SW1','int range gi0/1 - 2\nchannel-group 1 mode passive')
 assert.equal(network(s).domain('SW1@20'),network(s).domain('SW2@20'))
 console.log('PASS VLAN-specific roots and protocol mismatch isolation')
}
if(!process.env.SKIP_COOP){
 let dir=mkdtempSync(join(tmpdir(),'netshift-'))
 let {server,teacher}=makeServer(dir)
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 try{
  let post=async(path,data,status=200)=>{
   let r=await fetch('http://127.0.0.1:'+server.address().port+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
   let out=await r.json();assert.equal(r.status,status,out.error);return out
  }
  let enter=(name,status)=>post('join',{code:'PROBA',name},status)
  await enter('A',404)
  await post('teacher/lobby/create',{secret:teacher,code:'PROBA',label:'Teszt lobbi'})
  let a=await enter('A'),b=await enter('B')
  await enter('D');await enter('E');await enter('C',409)
  for(const force of [false,true]){
   const changed=await post('sync',{...a,force,state:createSlot('school')})
   assert(changed.conflict)
   assert.equal(changed.state.variant,'lab')
  }
  await post('teacher',{secret:'0'},403)
  a.state.pc.ip='10.1.1.1';b.state.server.ip='10.1.1.5'
  await post('sync',a)
  let c=await post('sync',{...b,events:['SW1 › show spanning-tree']})
  assert.equal(c.state.pc.ip,a.state.pc.ip)
  assert.equal(c.state.server.ip,b.state.server.ip)
  let view=await post('teacher',{secret:teacher})
  assert.equal(view[0].players.length,4)
  assert.match(view[0].events[0].msg,/spanning-tree/)
  b.state.pc.ip='10.1.1.99'
  assert((await post('sync',b)).conflict)
  await post('leave',a)
  assert.equal((await enter('C')).state.pc.ip,a.state.pc.ip)
  console.log('PASS co-op join cap, teacher, concurrent merge, conflict, rejoin')
 }finally{server.close();rmSync(dir,{recursive:true})}
}
