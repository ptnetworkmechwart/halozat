import assert from 'node:assert/strict'
import {startShift,evaluate,message,inject,jobs,scenarios} from './shift.js'
import {applyCommands} from './scenarios.js'
import {patch,validPower} from './physical.js'
import {printJob,dhcp} from './sim.js'
import {advance} from './live.js'

const now=Date.now()
const cfg=(s,id,lines)=>applyCommands(s,id,'enable\nconf t\n'+lines+'\nend')
for(const key of [...Object.keys(jobs),...Object.keys(scenarios)]){
 const s=startShift({},key,30,now),m=s.exercise
 assert(!m.end&&m.checks.includes(false),key)
 const has=k=>m.jobs.includes(k)
 if(has('power'))s.power.sockets.PC='EXT3.1'
 if(has('wire')){
  assert.equal(patch(s,'PP:03','SW2:Fa0/4','lan'),'')
  s.walls[2]=true
 }
 if(has('trunk'))cfg(s,'SW1','int gi0/2\nswitchport trunk allowed vlan 30,40,50,90')
 if(has('vlan'))cfg(s,'SW2','int fa0/5\nswitchport access vlan 30')
 if(has('wan'))cfg(s,'R1','ip route 0.0.0.0 0.0.0.0 198.51.100.1')
 if(has('dhcp'))cfg(s,'R1','ip dhcp pool iroda\nnetwork 172.16.8.0 255.255.255.128')
 for(let sec=1;sec<=46;sec++)advance(s,now+sec*1000)
 assert(validPower(s),key)
 if(has('dhcp')||has('dns'))assert(dhcp(s,'PC2'))
 if(has('power'))dhcp(s,'PC')
 if(has('paper')){
  s.clients.PRT1.paper=250
  evaluate(s,now+47000);assert(!m.end)
  assert(printJob(s,'PC','172.16.8.119').ok)
 }
 evaluate(s,now+48000)
 assert(m.success&&m.points>900,key+': '+m.checks)
 assert(!inject(s,'wan',now+49000))
}
console.log('PASS all eight faults and four combined rounds, real repairs, test page and scoring')
for(const variant of ['lab','school','site2']){
 const s=startShift({variant},'dns',10,now),m=s.exercise
 assert(validPower(s))
 assert(message(m,'hint','dns','Teszt',now))
 assert(!message(m,'hint','dns','Teszt',now))
 assert(!inject(s,'dhcp',now))
 assert(inject(s,'wan',now))
 evaluate(s,now+10)
 assert.equal(m.points,120)
 evaluate(s,m.deadline)
 assert(!m.success&&m.end===m.deadline)
 assert(!message(m,'note','Késő','Teszt',m.deadline+1))
}
console.log('PASS all maps, live injection, duplicate hint, deadline and frozen scores')
