import {labNow} from './labClock.js'
// Classroom IPv4 OSPF: one process per router, matched areas, unit link costs.
const num=ip=>ip.split('.').reduce((a,b)=>a*256+Number(b),0)
const addr=(ip,mask)=>ip.split('.').map((x,i)=>x&mask.split('.')[i]).join('.')
const area=(d,r)=>d?.ospf?.nets.find(n=>!((num(n.ip)^num(r.ip))&~num(n.wild)))?.area
export function ospfCommand(d,t,line,ipok){
 let m
 if((m=line.match(/^(no )?router ospf (\d+)$/))){
  if(!+m[2]||+m[2]>65535)return '% Invalid process ID'
  if(m[1]){delete d.ospf;t.mode='config';return ''}
  if(d.ospf&&d.ospf.pid!==+m[2])return '% A labor egy OSPF-folyamatot támogat.'
  d.ospf??={pid:+m[2],nets:[]};t.mode='config-router';return ''
 }
 if(t.mode==='config-router'&&d.ospf){
  if((m=line.match(/^router-id (\S+)$/))&&ipok(m[1])){d.ospf.rid=m[1];return ''}
  if((m=line.match(/^(no )?network (\S+) (\S+) area (\d+)$/))&&ipok(m[2])&&ipok(m[3])){
   const [,no,ip,wild,a]=m
   d.ospf.nets=d.ospf.nets.filter(n=>n.ip!==ip||n.wild!==wild)
   if(!no)d.ospf.nets.push({ip,wild,area:+a})
   return ''
  }
 }
 if(t.mode==='config-if'&&(m=line.match(/^(no )?ip ospf (hello|dead)-interval(?: (\d+))?$/))){
  const p=d.ports[t.iface]
  if(!p||!m[1]&&(!+m[3]||+m[3]>65535))return '% Invalid interval'
  if(m[1])delete p[m[2]];else p[m[2]]=+m[3]
  return ''
 }
}
export function advanceRouting(s,net,now,settled){
 const l=s.live,ds=s.devices
 const rs=net.rs.filter(r=>!r.virtual&&area(ds[r.id],r)!=null)
 const neighbors={}
 for(const a of rs)for(const b of rs){
  if(a.id===b.id||a.domain!==b.domain||a.mask!==b.mask||addr(a.ip,a.mask)!==addr(b.ip,b.mask)||area(ds[a.id],a)!==area(ds[b.id],b))continue
  const hello=a.hello||10,dead=a.dead||40
  if(hello!==(b.hello||10)||dead!==(b.dead||40))continue
  const rid=ds[b.id].ospf.rid||b.ip
  const k=[a.id,a.n,b.id,b.n,a.ip,b.ip,hello,dead,rid].join('|')
  const old=l.neighbors[k],start=old&&!old.lost?old.start:now-(settled?hello*1000:0)
  const elapsed=now-start
  const state=elapsed<500?'INIT':elapsed<1000?'2WAY':elapsed<2000?'EXCHANGE':'FULL'
  const next=state==='FULL'?start+(Math.floor(elapsed/(hello*1000))+1)*hello*1000:start+(elapsed<500?500:elapsed<1000?1000:2000)
  neighbors[k]={id:a.id,n:a.n,peer:b.id,via:b.ip,rid,hello,dead,start,next,state}
 }
 for(const [k,v] of Object.entries(l.neighbors))if(!neighbors[k]&&v.state==='FULL'&&rs.some(a=>a.id===v.id&&a.n===v.n)){
  const next=v.lost?v.next:v.next+(v.dead-v.hello)*1000
  if(next>now)neighbors[k]={...v,lost:true,next}
 }
 l.neighbors=neighbors
 const gateways={}
 for(const h of net.hsrp.filter(h=>h.elected)){
  const k=h.g+'@'+h.ip,old=l.gateways[k]
  const until=old&&old.name!==h.name?now+10000:old?.until>now?old.until:0
  gateways[k]={name:h.name,until}
 }
 l.gateways=gateways
}
export function learnedRoutes(s,rs,id){
 if(!s.live||!s.devices[id]?.ospf)return []
 const routes=[],seen=new Set([id]),queue=[{id,hops:0}]
 for(const at of queue){
  if(at.hops)for(const p of rs)if(!p.virtual&&p.id===at.id&&area(s.devices[p.id],p)!=null){
   routes.push({addr:addr(p.ip,p.mask),mask:p.mask,via:at.via,exit:at.exit,distance:110,cost:at.hops+1,ospf:true})
  }
  for(const n of Object.values(s.live.neighbors))if(n.id===at.id&&n.state==='FULL'&&!seen.has(n.peer)){
   seen.add(n.peer)
   queue.push({id:n.peer,hops:at.hops+1,via:at.via||n.via,exit:at.exit||n.n})
  }
 }
 return routes.filter(q=>!rs.some(p=>p.id===id&&p.mask===q.mask&&addr(p.ip,p.mask)===q.addr))
}
export function neighbors(s,id,now=labNow()){
 return ['Neighbor ID      State       Dead (s)    Address          Interface',...Object.values(s.live?.neighbors||{}).filter(n=>n.id===id).map(n=>{
  const dead=Math.ceil((n.next-now)/1000)+(n.lost?0:n.dead-n.hello)
  return [n.rid.padEnd(16),n.state.padEnd(11),String(Math.max(0,dead)).padEnd(11),n.via.padEnd(16),n.n].join(' ')
 })].join('\n')
}
