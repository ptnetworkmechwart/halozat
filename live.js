import {updateISP} from './provider.js'
import {labNow} from './labClock.js'
// Coarse, serializable deadlines. Nothing here runs on the render loop.
// The lab opens with its existing links settled. A changed link starts afresh.
import {isStrip,connectedSupply,circuit,plugged,supplied,loads,circuitName,batteryDevices,allEndpoints,isPhone,battery,dev,portname,client,allClients,accessPoints,present} from './physical.js'
import {effectivePeer,resolveEffCables,network,makeDevice,dhcpDetail,wifiNetworks,wirelessConf,recoverStartup} from './sim.js'
import {frame} from './traffic.js'
import {advanceRouting} from './routing.js'
import {clearLease,advanceLeases} from './leases.js'
export const bootSeconds=id=>id.startsWith('SW')?40:id==='SRV'?45:id.startsWith('PC')?14:id.startsWith('LT')?9:id.startsWith('PRT')?8:id.startsWith('AP')||id==='WR1'?20:28
export function bootText(s,id,now=labNow()){
 const end=s.live?.boot[id]
 if(!end)return ''
 const left=Math.max(0,Math.ceil((end-now)/1000)),ratio=1-left/bootSeconds(id)
 const os=s.devices[id]?'IOS':id==='SRV'?'Server OS':/^(PC|LT)/.test(id)?'Windows':'Firmware'
 const phase=ratio<.17?'POST · hardverellenőrzés':ratio<.33?'RAM · memória ellenőrzése':ratio<.72?os+' betöltése':ratio<.9?'Konfiguráció betöltése':'Szolgáltatások indítása'
 return id+' · '+phase+' · '+left+' s'
}
export function saveStartup(d,running){
 const {startup,saved,...config}=d
 d.startup=structuredClone(config)
 for(const p of Object.values(d.startup.ports))if(p.ispDhcp)p.ip=p.mask=''
 d.saved=running(d)
}
function resetVolatile(s,id,restoreConfig){
 const l=s.live,d=s.devices[id]
 if(d&&restoreConfig)s.devices[id]=d.startup?{...structuredClone(d.startup),saved:d.saved,startup:d.startup}:makeDevice(id)
 if(id.startsWith('R'))s.translations=(s.translations||[]).filter(q=>(q.router||'R1')!==id)
 for(const table of [l.arp,l.mac,l.dns])delete table[id]
 for(const table of [l.stats,l.err])for(const k in table)if(dev(k)===id)delete table[k]
}
export function restart(s,id,now=labNow(),firstPower=false){
 const live=s.live
 if(!live||live.boot[id]||!supplied(s,id,now))return
 resetVolatile(s,id,!firstPower)
 live.boot[id]=now+bootSeconds(id)*1000
 record(s,id,'Rendszerindítás · '+bootSeconds(id)+' s',now)
 if(allEndpoints.includes(id)){
  const p=client(s,id)
  delete p.discover
  if(p.dhcp){p.ip='';p.retry=live.boot[id];delete p.expires;delete p.renew}
 }
}
export function enableLive(s,now=labNow()){
 if(!s.live){
  s.live={boot:{},ports:{},err:{},arp:{},mac:{},dns:{},stats:{},neighbors:{},gateways:{},blocked:{},storm:[],known:[]}
  for(const d of Object.values(s.devices))if(d.saved&&!d.startup){
   // Older saves only stored the printed configuration. Migrate on first load in sim.js.
   recoverStartup(s,d)
  }
  advance(s,now,true)
 }
 return s.live
}
export function phase(s,k,vlan){
 const l=s.live,p=l?.ports[k]
 if(!l)return 'FWD'
 if(l.err[k])return 'ERR'
 if(!p)return 'DOWN'
 if(p.phase==='NEG'||p.phase==='LACP'||p.phase==='PAgP')return p.phase
 if(s.devices[dev(k)]?.noTree?.[vlan])return 'FWD'
 return p.phase
}
export function portInfo(s,k,now=labNow()){
 const l=s.live,p=l?.ports[k]
 if(!l)return ''
 if(l.boot[dev(k)])return bootText(s,dev(k),now)
 if(l.err[k])return 'err-disabled · BPDU Guard'
 if(!p)return ''
 const ms=p.next-now
 const label={LIS:'Listening',NEG:'Auto-negotiation',LRN:'Learning',DISC:'Discarding',FWD:'Forwarding',BLK:'Blocking'}
 const state=l.blocked[k]||p.phase
 return (label[state]||state)+(ms>0?' · '+Math.ceil(ms/1000)+' s':'')+' · '+p.speed+' Mb/s · '+p.duplex+(p.mismatch?' · duplex mismatch':'')
}
// Retain a bounded history for the M view. No per-packet entries.
function record(s,id,text,time=labNow()){
 const list=s.live.events??=[]
 list.unshift({id,text,time})
 if(list.length>80)list.length=80
}
const listeners=new WeakMap()
export function listen(s,fn){listeners.set(s,fn)}
export function logEvent(s,id,line){
 record(s,id,line)
 listeners.get(s)?.(id,line)
}
const logLink=(s,k,up)=>{
 const n=portname(k),state=up?'up':'down'
 logEvent(s,dev(k),'%LINK-3-UPDOWN: Interface '+n+', changed state to '+state)
 logEvent(s,dev(k),'%LINEPROTO-5-UPDOWN: Line protocol on Interface '+n+', changed state to '+state)
}
export function remoteLinks(s,old){
 const active=p=>!!p&&p.phase!=='NEG'
 for(const k of new Set([...Object.keys(old),...Object.keys(s.live.ports)])){
  const p=s.live.ports[k]
  if(s.devices[dev(k)]&&active(p)!==active(old[k])){
   const line=portname(k)+', changed state to '+(active(p)?'up':'down')
   listeners.get(s)?.(dev(k),'%LINK-3-UPDOWN: Interface '+line)
   listeners.get(s)?.(dev(k),'%LINEPROTO-5-UPDOWN: Line protocol on Interface '+line)
  }
 }
}
function updateLinks(s,now,settled){
 const l=s.live,old=l.ports,ports={}
 for(const {a,b,type} of resolveEffCables(s,true)){
  const cfg=k=>s.devices[dev(k)]?.ports[portname(k)]||{}
  const serial=type==='ser'
  const max=k=>portname(k).startsWith('Fa')||cfg(k).duplex==='half'?100:1000
  const x=cfg(a),y=cfg(b)
  const speed=x.speed||y.speed||Math.min(max(a),max(b))
  if(speed>Math.min(max(a),max(b))||x.speed&&y.speed&&x.speed!==y.speed)continue
  if([a,b].some(k=>l.err[k]))continue
  const duplex=(p,q)=>p.duplex||(q.duplex&&q.speed&&speed<1000?'half':'full')
  const mismatch=duplex(x,y)!==duplex(y,x)
  const sig=[a,b,speed,x.duplex,y.duplex,x.speed,y.speed].join('|')
  for(const [k,peer] of [[a,b],[b,a]]){
   const sw=dev(k).startsWith('SW'),otherSW=dev(peer).startsWith('SW')
   const p=cfg(k),q=cfg(peer)
   if(sw&&otherSW&&p.guard&&p.fast){
    l.err[k]=true
    logEvent(s,dev(k),'%PM-4-ERR_DISABLE: bpduguard error on '+portname(k))
    delete ports[a];delete ports[b];break
   }
   const prev=old[k]
   const start=prev?.sig===sig?prev.start:now-(settled?60000:0)
   const carrier=start+(serial?0:speed===1000?2000:1000)
   const group=p.channel?[p.channel,p.neg,q.channel,q.neg].join('/'):''
   const join=prev?.group===group&&prev.start===start?prev.join:Math.max(carrier,settled?start:now)
   const bundled=join+(group&&p.neg!=='on'?2000:0)
   const fast=!sw||p.fast&&!otherSW
   const rapid=s.devices[dev(k)]?.rapid&&(!otherSW||s.devices[dev(peer)]?.rapid)
   const delay=fast?0:rapid?1000:15000
   const steps=[[carrier,'NEG'],[bundled,group?(['auto','desirable'].includes(p.neg)?'PAgP':'LACP'):'LIS'],[bundled+delay,rapid?'DISC':'LIS'],[bundled+2*delay,'LRN']]
   const [next,phase]=steps.find(([t])=>now<t)||[0,'FWD']
   ports[k]={peer,sig,start,group,join,next,phase,speed,duplex:duplex(p,q),mismatch}
   if(!settled&&s.devices[dev(k)]&&phase!=='NEG'&&(!prev||prev.phase==='NEG')){
    logLink(s,k,true)
    if(mismatch)logEvent(s,dev(k),'%CDP-4-DUPLEX_MISMATCH: '+portname(k)+' ↔ '+peer)
   }
   if(sw&&otherSW){
    const vlan=c=>c.mode==='trunk'?c.native:c.access
    const warn=vlan(p)!==vlan(q)?vlan(p)+' / '+vlan(q):''
    if(warn&&warn!==prev?.warn)logEvent(s,dev(k),'%CDP-4-NATIVE_VLAN_MISMATCH: '+portname(k)+' ↔ '+peer+' ('+warn+')')
    ports[k].warn=warn
   }
  }
 }
 for(const k in old)if(!ports[k]||ports[k].sig!==old[k].sig){
  if(old[k].phase!=='NEG'&&s.devices[dev(k)])logLink(s,k,false)
  const table=l.mac[dev(k)]||{}
  for(const addr in table)if(table[addr].port===portname(k))delete table[addr]
 }
 l.ports=ports
}
function roaming(s,now){
 for(const [id,p] of [['PC',s.pc],...Object.entries(s.clients)]){
  if(!p?.wifi?.target||p.wifiOff||!supplied(s,id,now)||s.live.boot[id]){if(p?.wifi)delete p.wifi.ready;continue}
  const w=p.wifi
  if(w.ready){
   if(w.ready>now)continue
   delete w.ready
   if(!p.ip||p.dhcp){p.dhcp=true;p.retry=now}
  }
  const nets=wifiNetworks(s,id).filter(n=>n.ssid===w.ssid&&n.mode!=='router'&&n.wired)
  if(w.target==='WR1'&&s.wireless.WR1.mode==='router')continue
  const old=nets.find(n=>n.id===w.target)
  const best=nets.find(n=>n.id!=='WR1'&&(n.sec==='open'||wirelessConf(s)[n.id]?.pass===w.pass))
  if(best&&best.id!==w.target&&best.signal>(old?.signal||0)+(old?15:0)){
   record(s,id,'Wi-Fi roaming · '+w.target+' → '+best.id,now)
   w.target=best.id;w.ready=now+800
  }
 }
}
// A power cut also cancels a partially completed boot. Preserve only NVRAM.
function powerLost(s,id,now){
 resetVolatile(s,id,true)
 delete s.live.boot[id]
 if(allEndpoints.includes(id)){
  const p=client(s,id)
  clearLease(p)
  if(p.dhcp)Object.assign(p,{ip:'',mask:'',gw:'',dns:''})
  if(p.wifi)delete p.wifi.ready
 }
 record(s,id,'Tápellátás megszűnt',now)
}
function updatePower(s,now){
 const l=s.live,p=s.power,prev=l.feed
 const {list}=loads(s)
 for(const c of [1,2,3]){
  if(!!l.trips?.[c]!==!!p.breaker[c])record(s,'230 V',circuitName(c)+(p.breaker[c]?' · Túlterhelés, biztosíték leoldott':' · Biztosíték visszakapcsolva'),now)
 }
 l.trips={...p.breaker}
 for(const id of Object.keys(p.sockets))if(!list.includes(id))delete p.sockets[id]
 const active={}
 for(const id of batteryDevices){
  const charging=connectedSupply(s,id)&&!p.breaker[circuit(s,id)]
  if(!!p.battery[id]?.charging!==charging){
   const level=battery(s,id,now)
   p.battery[id]={at:now,level,charging}
  }
  if(!list.includes(id)&&present(s,id))list.push(id)
 }
 for(const id of list){
  if(isStrip(id)||!supplied(s,id,now))continue
  active[id]=true
  if(prev&&!prev[id]){
   if(isPhone(id)){
    const c=client(s,id)
    if(c.dhcp)c.retry=now
   }else restart(s,id,now,true)
  }
 }
 for(const id in prev)if(!active[id])powerLost(s,id,now)
 l.feed=active
 return list
}
export function advance(s,now=labNow(),settled=false){
 const l=s.live
 if(!l)return
 for(const table of [l.arp,l.mac,l.dns])for(const entries of Object.values(table)){
  for(const key in entries)if(entries[key].until<=now)delete entries[key]
 }
 const manual=!!s.power?.sockets
 const ids=manual?updatePower(s,now):[...Object.keys(s.devices),...accessPoints.filter(id=>present(s,id)),...allClients.filter(id=>present(s,id)),'SRV','WR1'].filter(id=>present(s,id))
 for(const id of ids)if(!manual&&!settled&&!l.known.includes(id))restart(s,id,now)
 l.known=ids
 for(const id in l.boot)if(l.boot[id]<=now||!ids.includes(id)){
  if(ids.includes(id))record(s,id,'Indítás kész',now)
  delete l.boot[id]
 }
 for(const k in l.err)if(!s.devices[dev(k)]?.ports[portname(k)]?.up)delete l.err[k]
 const before=l.ports
 updateLinks(s,now,settled)
 updateISP(s,now,effectivePeer(s,'ISP:LAN'),(id,msg)=>record(s,id,msg,now))
 roaming(s,now)
 let net=network(s)
 let changed=false
 const prev=l.blocked
 l.blocked={}
 for(const tree of net.trees)for(const [k,,st] of tree.ports)if(st==='BLK')l.blocked[k]=st
 // An alternate becoming designated goes through learning again.
 for(const k in prev)if(!l.blocked[k]&&!Object.keys(s.devices[dev(k)]?.noTree||{}).length&&l.ports[k]?.phase==='FWD'){
  const p=l.ports[k]
  changed=true;p.join=now
  const rapid=s.devices[dev(k)]?.rapid&&s.devices[dev(p.peer)]?.rapid
  p.phase=rapid?'DISC':'LIS';p.next=now+(rapid?1000:15000)
 }
 if(changed)net=network(s)
 const storm=[...new Set(net.loops.flatMap(n=>net.members(n)))]
 for(const node of storm)if(!l.storm.includes(node)&&node.includes('@')){
  logEvent(s,node.split('@')[0],'%SW_MATM-4-MACFLAP_NOTIF: VLAN '+node.split('@')[1]+' · broadcast storm')
 }
 l.storm=storm
 const oldN=l.neighbors,oldG=l.gateways
 advanceRouting(s,net,now,settled)
 // Relearn the virtual MAC on the new port via a gratuitous ARP.
 for(const h of net.hsrp)if(h.elected){
  const k=h.g+'@'+h.ip
  if(oldG[k]?.until&&!l.gateways[k].until)
   frame(s,net,{...h.r,ip:h.ip,virtual:true,group:h.g},null,64,now,true)
 }
 const hosts=[['PC',s.pc],...Object.entries(s.clients)]
 const oldMsg=hosts.map(([,p])=>p?.leaseMsg)
 advanceLeases(s,now,dhcpDetail)
 if(settled)return
 const states={NEG:'Auto-negotiation',FWD:'Forwarding',LIS:'Listening',LRN:'Learning',BLK:'Blocking',DISC:'Discarding'}
 for(const [k,p] of Object.entries(l.ports)){
  const state=l.blocked[k]||p.phase
  if(s.devices[dev(k)]&&state!==(prev[k]||before[k]?.phase))record(s,dev(k),portname(k)+' · '+(states[state]||state)+' · '+p.peer,now)
 }
 for(const [k,n] of Object.entries(l.neighbors))if(n.state!==oldN[k]?.state)record(s,n.id,'OSPF · '+n.via+' · '+n.state,now)
 for(const [k,n] of Object.entries(oldN))if(!l.neighbors[k])record(s,n.id,'OSPF · '+n.via+' · DOWN',now)
 for(const [k,g] of Object.entries(l.gateways))if(g.name!==oldG[k]?.name||g.until!==oldG[k]?.until)record(s,dev(g.name),'HSRP · '+k+' · '+(g.until?'Átvétel folyamatban':'Active'),now)
 hosts.forEach(([id,p],i)=>{if(p?.leaseMsg&&oldMsg[i]!==p.leaseMsg)record(s,id,p.leaseMsg,now)})
}
export function due(s,now=labNow()){
 const l=s.live
 if(!l)return true
 if(s.power?.sockets&&batteryDevices.some(id=>!!l.feed?.[id]!==((present(s,id)||plugged(s,id))&&battery(s,id,now)>0)))return true
 if(l.isp?.next<=now)return true
 return Object.values(l.boot).some(t=>t<=now)||Object.values(l.ports).some(p=>p.next&&p.next<=now)||
  Object.values(l.neighbors).some(p=>p.next<=now)||Object.values(l.gateways).some(p=>p.until&&p.until<=now)||
  [s.pc,...Object.values(s.clients)].some(p=>p&&(p.wifi?.ready<=now||p.discover?.next<=now||p.retry<=now||p.expires<=now||p.renew<=now))
}
