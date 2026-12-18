import {labNow} from './labClock.js'
import {supplied,client,allEndpoints,present,allClients} from './physical.js'

export function clearLease(p){
 for(const key of ['expires','renew','retry','discover','apipa','leaseMsg'])delete p[key]
}
export function ask(s,id,now=labNow()){
 const p=client(s,id)
 delete p.retry;delete p.renew
 p.dhcp=true
 p.discover={step:0,attempt:1,next:now+600}
 p.leaseMsg='DHCP DISCOVER · 1/3'
 if(s.live){
  const events=s.live.events??=[]
  events.unshift({id,time:now,text:p.leaseMsg})
  if(events.length>80)events.length=80
 }
}
function clearAddress(p){
 Object.assign(p,{ip:'',mask:'',gw:'',dns:'',dhcpServer:'',dhcpPool:'',viaRelay:'',domainName:''})
}
export function advanceLeases(s,now,allocate){
 for(const id of allEndpoints){
  const p=client(s,id)
  if(!p?.dhcp||!present(s,id)||!supplied(s,id,now)){if(p?.discover||p?.retry||p?.expires)clearLease(p);continue}
  if(p.expires<=now){
   clearAddress(p);clearLease(p);p.retry=now
  }
  if(s.live.boot[id])continue
  if(p.retry<=now||p.renew<=now)ask(s,id,now)
  const job=p.discover
  if(!job||job.next>now)continue
  // Re-evaluate the path at every exchange, including ACK. An offer is not an address.
  const offer=allocate(s,id,true)
  if(!offer.ok||job.step&& (offer.ip!==job.ip||offer.source!==job.source)){
   if(job.attempt<3){
    delete job.ip;delete job.source
    job.attempt++;job.step=0;job.next=now+job.attempt*1000
    p.leaseMsg='DHCP DISCOVER · '+job.attempt+'/3 · '+(offer.reason||'Az ajánlat megváltozott.')
   }else{
    delete p.discover
    if(!p.expires){
     clearAddress(p)
     if(allClients.includes(id)){
      const taken=new Set(allEndpoints.map(k=>client(s,k).ip))
      let suffix=10+allClients.indexOf(id)
      while(taken.has('169.254.73.'+suffix))suffix++
      p.ip='169.254.73.'+suffix;p.mask='255.255.0.0';p.apipa=true
     }
    }
    p.retry=now+15000
    p.leaseMsg='DHCP timeout · '+(p.apipa?'APIPA '+p.ip:p.ip?'A bérlet még érvényes.':'Nincs cím.')+' Újrapróbálkozás 15 s múlva.'
   }
  }else if(job.step<2){
   job.step++;job.ip=offer.ip;job.source=offer.source;job.next=now+650
   p.leaseMsg=(job.step===1?'DHCP OFFER · ':'DHCP REQUEST · ')+job.ip+' · '+job.source
  }else{
   const ack=allocate(s,id)
   clearLease(p)
   const ttl=ack.seconds*1000
   p.expires=now+ttl;p.renew=now+ttl/2
   p.leaseMsg='DHCP ACK · '+p.ip+' · '+ack.source+' · '+ack.seconds+' s'
   s.verified[id]=false
  }
 }
}
