import {labNow} from './labClock.js'
import {powered,client,dev,portname,allEndpoints,present} from './physical.js'
import {publicSite} from './provider.js'
import {wifiNetworks,network,tracePath,externalIP,routerInternet,diagnostics,resolveDNS,ipok,logNat,plan} from './sim.js'
import {ping6,status6,web6} from './ipv6.js'

// Locally administered addresses are stable across save, reload and co-op.
export function mac(id){
 let hash=0
 for(const c of id)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0
 return ('0200'+hash.toString(16).padStart(8,'0')).match(/..../g).join('.')
}
function active(table,now){
 for(const key in table)if(table[key].until<=now)delete table[key]
 return Object.entries(table||{})
}
export function arpTable(s,id,now=labNow()){
 return ['Internet Address    Physical Address   Type',...active(s.live?.arp[id],now).map(([ip,e])=>ip.padEnd(19)+e.mac+'    dynamic')].join('\n')
}
export function macTable(s,id,now=labNow()){
 return ['Vlan   Mac Address      Type       Ports',...active(s.live?.mac[id],now).map(([,e])=>String(e.vlan).padEnd(7)+e.mac+'   DYNAMIC    '+e.port)].join('\n')
}
export function counters(s,key){
 const c=s.live?.stats[key]||{}
 return (c.rx||0)+' packets input, '+(c.tx||0)+' packets output, '+(c.bytes||0)+' bytes, '+(c.crc||0)+' CRC, '+(c.collisions||0)+' collisions, '+(c.flood||0)+' flooded'
}
export function radioQuality(s,id,n,list){
 const peers=allEndpoints.filter(k=>k!==id&&present(s,k)&&powered(s,k)&&client(s,k)?.wifi?.target===n.id&&!client(s,k).wifiOff&&!client(s,k).wifi.ready&&
  (!n.bandKey||n.bandKey===(client(s,k).wifi.bandKey||'24'))).length
 const busy=list.filter(o=>o!==n&&o.band===n.band&&Math.abs(n.channel-o.channel)<(n.band===5?1:5)&&o.signal>15).length
 const dbm=Math.round(-92+n.signal*.59)
 const rate=Math.max(1,Math.round((n.band===5?433:144)*Math.pow(n.signal/100,1.35)/(1+busy*.7+peers*.27)))
 return {dbm,rate,peers,busy,loss:Math.min(.6,Math.max(0,22-n.signal)/55+busy*.035)}
}
function node(ep){
 if(ep.id.startsWith('SW'))return ep.id+'@'+ep.n.slice(4)
 if(ep.id==='WR1')return 'WR1:LAN'
 return ep.n?ep.id+':'+ep.n:ep.id
}
// A standby router inherits the HSRPv1 group's virtual MAC.
function address(ep){
 return ep.virtual?'0000.0c07.ac'+Number(ep.group).toString(16).padStart(2,'0'):mac(node(ep))
}
function count(l,key){
 return l.stats[key]??={rx:0,tx:0,bytes:0,flood:0,crc:0,collisions:0}
}
// Walk each broadcast domain once. Unknown unicast and broadcast frames are
// replicated on eligible ports only. A loop never schedules more copies.
export function frame(s,net,src,dst,bytes,now=labNow(),broadcast=false){
 const l=s.live,from=node(src),to=dst?node(dst):'',source=address(src),target=dst?address(dst):''
 const queue=[from],seen=new Set(queue),ports=new Set()
 let delivered=false
 for(const here of queue){
  if(here===to&&!broadcast){delivered=true;continue}
  const [sw,vlan]=here.split('@')
  const known=vlan&&l.mac[sw]?.[vlan+'/'+target]
  const flood=broadcast||!known||known.until<=now
  for(const next of net.adj.get(here)||[]){
   if(seen.has(next))continue
   const edge=net.paths.find(e=>e.a===here&&e.b===next||e.b===here&&e.a===next)
   if(edge){
    const [tx,rx]=edge.a===here?edge.ends:[edge.ends[1],edge.ends[0]]
    if(vlan&&!flood&&known.port!==portname(tx))continue
    for(const k of [tx,rx]){
     const c=count(l,k)
     c[k===rx?'rx':'tx']++;c.bytes+=bytes
     if(flood&&vlan&&k===tx)c.flood++
     ports.add(k)
    }
    const [id,v]=next.split('@')
    if(v){
     const table=l.mac[id]??={}
     table[v+'/'+source]={mac:source,vlan:v,port:portname(rx),until:now+300000}
    }
   }
   seen.add(next);queue.push(next)
  }
 }
 return {ports,delivered}
}
function learn(s,net,legs,size,now){
 const l=s.live,ports=new Set()
 let cold=false,delivered=true
 for(const [a,b] of legs){
  if(node(a)===node(b))continue
  const table=l.arp[a.id]??={},reply=l.arp[b.id]??={}
  if(table[b.ip]?.until>now&&table[b.ip].mac!==address(b)){
   // The old hardware address remains cached after a host takes over an IP.
   delivered=false;continue
  }
  if(!(table[b.ip]?.until>now)){
   frame(s,net,a,null,64,now,true);frame(s,net,b,a,64,now)
   table[b.ip]={mac:address(b),until:now+120000}
   reply[a.ip]={mac:address(a),until:now+120000}
   cold=true
  }
  for(const [x,y] of [[a,b],[b,a]]){
   const f=frame(s,net,x,y,size+42,now)
   if(!f.delivered)delivered=false
   for(const k of f.ports)ports.add(k)
  }
 }
 return {ports,cold,delivered}
}
export function probe(s,id,ip,size=32,source='',now=labNow(),random=Math.random){
 if(!powered(s,id))return {ok:false,ms:1,ttl:0,rate:0}
 const l=s.live,net=network(s)
 const ios=!!s.devices[id],external=externalIP(ip)
 const path=tracePath(s,ip,id,source,net,true)
 const src=path?.src||net.endpoints.find(e=>e.id===id)||net.rs.find(e=>e.id===id&&(!source||e.n.toLowerCase()===source.toLowerCase()||e.ip===source))
 const local=ip==='127.0.0.1'||src?.ip===ip
 const dst=external?net.rs.find(e=>src&&e.ip===src.gw&&src.domain===e.domain):[...net.endpoints,...net.rs].find(e=>e.ip===ip&&(!path||e.id===path.id))
 const internet=external&&(ios?routerInternet(s,id,ip,net)&&!!src:id!=='SRV'&&diagnostics(s,id,net).internet)
 let ok=!!(local||path||internet)
 if(!ok||local||!src||!l)return {ok,ms:1,ttl:128,rate:1000}
 const {ports,cold,delivered}=dst?learn(s,net,path?.legs||[[src,dst]],size,now):{ports:[],delivered:true}
 const hops=external?3:Math.max(0,(path?.legs.length||1)-1)
 let ms=(external?12:1)+hops+Math.floor(random()*3)+(cold?14:0),rate=external?100:1000,loss=0
 for(const k of ports){
  const p=l.ports[k]
  if(!p)continue
  rate=Math.min(rate,p.speed*(p.duplex==='half'?.5:1))
  if(p.mismatch){
   loss=.25;ms+=9
   if(random()<.4)count(l,k)[p.duplex==='half'?'collisions':'crc']++
  }
 }
 for(const ep of [src,dst]){
  if(!ep)continue
  const radio=ep.wifi?.target
  if(radio){
   const n=wifiNetworks(s,ep.id).find(n=>n.id===radio&&(!ep.wifi.bandKey||n.bandKey===ep.wifi.bandKey))
   if(n){rate=Math.min(rate,n.rate);ms+=Math.round(250/n.rate)+n.busy*8;loss+=n.loss}
  }
  if(l.storm.includes(node(ep))){loss+=.55;ms+=160;rate=Math.min(rate,1)}
 }
 // The first IOS echo can be consumed resolving the next-hop address.
 ok=delivered&&!(ios&&cold)&&random()>=loss
 if(ok&&external&&!ios)logNat(s,id,'icmp',ip,1)
 if(ok&&id==='PC'&&(ip===plan(s.index).rows[1].host||ip===s.server.ip))s.ping=true
 const ttl=(external?64:dst?.n?255:dst?.id==='SRV'?64:128)-hops
 return {ok,ms:ms+Math.round(size*.016/rate),ttl,rate,cold,ports}
}

export function parseProbe(s,t,cmd){
 const a=cmd.trim().toLowerCase().split(/\s+/),verb=a.shift()
 if(verb==='do'&&a[0]==='ping')return parseProbe(s,{...t,mode:'priv'},a.join(' '))
 if(!['ping','copytest'].includes(verb)||t.mode?.startsWith('config'))return
 const ios=!!s.devices[t.id],id=t.id==='PC'?t.client||'PC':t.id
 let size=ios?100:32,count=ios?5:4,source='',ip='',v6=false,mb=0
 if(verb==='copytest'){
  if(a.length!==2||!ipok(a[0])||!(+a[1]>=1&&+a[1]<=500))return {error:'copytest <IPv4> <1–500 MB>'}
  mb=+a.pop()
 }
 while(a.length){
  const k=a.shift()
  if(k==='-t'&&!ios)count=Infinity
  else if(['repeat','-n','-l'].includes(k)){
   const n=Number(a.shift())
   if(!Number.isInteger(n)||n<1||n>(k==='-l'?65500:100))return
   if(k==='-l')size=n;else count=n
  }else if(k==='source'&&ios)source=a.shift()
  else if(k==='-6'||k==='ipv6')v6=true
  else if(k==='-4'||k==='ip')continue
  else if(ip||k.startsWith('-'))return
  else ip=k
 }
 if(!ip)return
 if(v6||ip.includes(':')||ip==='v6.netshift.test'){
  if(ip==='v6.netshift.test'&&status6(s,id).resolve)ip=web6
  v6=true
 }else if(!ipok(ip)){
  if(id==='SRV')return
  const res=ios?{ok:!!publicSite(ip),ip:publicSite(ip)?.ip}:resolveDNS(s,id,ip)
  if(!res.ok)return {error:'Could not resolve host '+ip}
  ip=res.ip
 }
 return {id,ip,ios,size,count,source,v6,mb}
}
// One timer per active console. Re-evaluate the path on every probe, never
// block keyboard input or depend on the 3D frame rate.
export function stream(s,job,write,done,alive){
 if(job.error){write(job.error+'\n');done();return}
 const {id,ip,size,count,source,v6,ios,mb}=job
 let sent=0,received=0,timer,closed=false,remaining=mb,failures=0
 let min=Infinity,max=0,sum=0
 function finish(cancel=false){
  if(closed)return
  closed=true;clearTimeout(timer)
  const lost=sent-received,pct=sent?Math.round(100*lost/sent):0
  write((cancel?'^C\n':'')+(mb?(remaining<=0?'Átvitel kész.':'Átvitel megszakadt.'):ios?'\nSuccess rate is '+(100-pct)+' percent ('+received+'/'+sent+')':'Packets: Sent = '+sent+', Received = '+received+', Lost = '+lost+' ('+pct+'% loss)')+'\n')
  if(!mb&&received)write((ios?'round-trip min/avg/max = ':'Minimum / átlag / maximum · ')+min+'/'+Math.round(sum/received)+'/'+max+' ms\n')
  done()
 }
 function tick(){
  if(!alive()){finish(true);return}
  const r=v6?{ok:ping6(s,id,ip,source),ms:2}:probe(s,id,ip,size,source)
  const delay=mb?Math.min(500,Math.ceil(remaining*8000/r.rate)||500):r.ok?Math.min(990,r.ms):1000
  timer=setTimeout(()=>{
   if(!alive()){finish(true);return}
   sent++
   failures=r.ok?0:failures+1
   if(r.ok){received++;min=Math.min(min,r.ms);max=Math.max(max,r.ms);sum+=r.ms}
   if(mb){
    if(r.ok){
     const delta=Math.min(remaining,r.rate*delay/8000)
     remaining-=delta
     // Aggregate the transfer instead of queueing a timer per Ethernet frame.
     const bytes=Math.round(delta*1e6),packets=Math.ceil(bytes/1460)
     for(const k of r.ports||[]){
      const c=count(s.live,k)
      c.rx+=Math.ceil(packets/2);c.tx+=Math.ceil(packets/2);c.bytes+=bytes
     }
    }
    write((r.ok?r.rate+' Mb/s':'Csomagvesztés')+' · '+Math.min(100,Math.floor(100*(mb-remaining)/mb))+'%\n')
   }else write(ios?r.ok?'!':'.':r.ok?'Reply from '+ip+': bytes='+size+' time='+r.ms+'ms'+(r.ttl?' TTL='+r.ttl:'')+'\n':'Request timed out.\n')
   if(mb?remaining<=0||failures>=5:sent>=count)finish()
   else timer=setTimeout(tick,mb?0:1000-delay)
  },delay)
 }
 write((mb?'Átvitel · '+mb+' MB':ios?'Sending '+count+', '+size+'-byte ICMP Echos to '+ip:'Pinging '+ip+' with '+size+' bytes of data:')+'\n')
 tick()
 return ()=>finish(true)
}
