// Standalone lab service. All web destinations are simulated on TEST-NET-3.
export const ispIP='198.51.100.2',ispMask='255.255.255.252',ispGateway='198.51.100.1'
export const sites=[
 ['netshift.test',42,'NetShift','Külső hálózati tesztoldal'],
 ['facebook.com',43,'Facebook','Közösségi hálózat'],
 ['cisco.com',44,'Cisco','Hálózati eszközök és képzések'],
 ['google.com',45,'Google','Keresőszolgáltatás'],
 ['wikipedia.org',46,'Wikipedia','Szabad enciklopédia'],
 ['youtube.com',47,'YouTube','Videómegosztó'],
 ['microsoft.com',48,'Microsoft','Szoftverek és felhőszolgáltatások'],
 ['github.com',49,'GitHub','Fejlesztői platform']
].map(([host,n,title,description])=>({host,ip:'203.0.113.'+n,title,description}))
export const publicSite=host=>sites.find(q=>q.host===host||'www.'+q.host===host)
export const publicServer=ip=>sites.find(q=>q.ip===ip)

// Only a single negotiated ISP link can have a lease. Its deadline lives
// in the live simulation, never in the router's startup configuration.
export function updateISP(s,now,peer,report){
 const live=s.live
 let active=''
 for(const d of Object.values(s.devices)){
  if(!d.id.startsWith('R'))continue
  for(const [name,p] of Object.entries(d.ports)){
   if(!p.ispDhcp)continue
   const key=d.id+':'+name
   if(key!==peer||!p.up){
    if(p.ip)report(d.id,name+' · DHCP · WAN-cím felszabadítva')
    p.ip=p.mask=''
    continue
   }
   active=key
   const block=Object.values(d.ports).some(q=>q!==p&&q.ip&&q.ip.split('.').every((v,i)=>
    (+v & +q.mask.split('.')[i])===(+ispIP.split('.')[i] & +q.mask.split('.')[i])))
   if(block){p.ip=p.mask='';active='';continue}
   if(live&&live.isp?.key!==key){
    live.isp={key,next:now+1400}
    p.ip=p.mask=''
    report(d.id,name+' · DHCPDISCOVER → ISP')
   }
   if(live&&now<live.isp.next)continue
   p.ip=ispIP;p.mask=ispMask
   if(live){
    live.isp.next=now+1800000
    report(d.id,name+' · DHCPACK · '+ispIP+'/30 · átjáró '+ispGateway)
   }
  }
 }
 if(live&&!active)delete live.isp
}
