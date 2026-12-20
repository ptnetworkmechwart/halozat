import {shortage} from './market.js'
import {updateISP,publicSite,publicServer,ispIP,ispMask,ispGateway} from './provider.js'
import {labNow} from './labClock.js'
import {saveStartup,bootText,advance,restart,portInfo} from './live.js'
import {ask,clearLease} from './leases.js'
import {ospfCommand,neighbors,learnedRoutes} from './routing.js'
import {arpTable,macTable,counters,radioQuality,frame} from './traffic.js'
import {issueSheet} from './paper.js'
import {vlanSet,trunkList,canonicalShow,showFilter} from './ios.js'
import {switching,elect,extension,portLines,reports} from './switching.js'
import {powered,plugged,isMini,miniPorts,fieldLaptop,mobilePlace,portable} from './physical.js'
import {present,rackNumbers,extraUpstairs,accessPoints} from './physical.js'
import {same6,parse6,cfg6,run6,iface6,show6,ping6,info6,status6,web6} from './ipv6.js'
import {clients,allClients,floor2Clients,phones,printers,allEndpoints,wallOutlets,adminForWall,wallForAdmin,isPhone,isPrinter,isSchool,isSite2,client,names,laptops,laptopFor,socket,other} from './physical.js'
import {targets,ready,dev,portname,wire,state,peer,defaultPatch,consoleDevice,dceEnd,label} from './physical.js'
export const missions=[
 ['Első üzembe helyezés','Az iroda és a szerverek között még nincs kapcsolat. Építsd fel a két VLAN-t és a menedzsmenthálózatot.', '192.168.10.',[50,25,12],[10,20,99]],
 ['Új irodaszárny','A szerver az új SW2-re került. Az SW1 és az SW2 közötti trunkon is vidd át mindhárom VLAN-t.', '172.16.8.',[100,45,20],[30,40,90]],
 ['Kiesés hajnalban','Az éjszakai átállás után megszakadt a kapcsolat. A címterv alapján keresd meg a hibás bekötést, a hibás portbeállítást, a natív VLAN eltérését a leállított interfészt és a hibás DNS-címet.', '10.24.0.',[60,30,6],[12,24,88]]
]
let port=(up=true)=>({up,mode:'dynamic auto',access:1,native:1,allow:'all',ip:'',mask:'',tag:0,untag:false,desc:''})
export function plan(index){
 let [name,story,base,counts,ids]=missions[index],offset=0
 let rows=counts.map((hosts,i)=>{
 let bits=Math.ceil(Math.log2(hosts+2)),prefix=32-bits,size=2**bits
 let r={secondPC:base+(offset+11),name:['Iroda','Szerverek','Felügyelet'][i],hosts,vid:ids[i],cidr:base+offset+'/'+prefix,gw:base+(offset+1),mask:'255.255.255.'+(256-size),host:base+(offset+(i===2?2:Math.min(10,size-2))),second:base+(offset+3),bc:base+(offset+size-1)}
 offset+=size;return r})
 return {name,story,base,rows,dual:index!==0}
}
export function defaultServer(index=0){
 let b=plan(index).rows[1]
 return {
  ip:b.host,mask:b.mask,gw:b.gw,dns:'',
  services:{
   dhcp:{enabled:false,pools:[]},
   dns:{enabled:false,forward:true,records:[
    {host:'mechwart.hu',ip:b.host},
    {host:'www.mechwart.hu',ip:b.host},
    {host:'intranet.mechwart.hu',ip:b.host},
    {host:'srv01.mechwart.local',ip:b.host}
   ]},
   http:{enabled:true,
    title:'DSZC Mechwart András — Hálózati Labor',
    heading:'Üdvözöl a Mechwart belső webszervere!',
    body:'DSZC Mechwart András Gépipari és Informatikai Technikum · Debrecen\n\nEz a weboldal az SRV-01 szervergépről töltődött be a helyi hálózaton keresztül.\nHasználhatod VLAN-ok közötti útválasztás, DNS-névfeloldás és HTTP-szolgáltatás tesztelésére.'
   }
  },
  httpLog:[]
 }
}
export function serverConf(s){
 let def=defaultServer(s.index||0)
 if(!s.server){s.server=def;return s.server}
 if(!s.server.services)s.server.services=def.services
 if(!s.server.services.dhcp)s.server.services.dhcp=def.services.dhcp
 if(!Array.isArray(s.server.services.dhcp.pools))s.server.services.dhcp.pools=[]
 if(!s.server.services.dns)s.server.services.dns=def.services.dns
 if(!Array.isArray(s.server.services.dns.records))s.server.services.dns.records=def.services.dns.records
 if(!s.server.services.http)s.server.services.http=def.services.http
 if(s.server.services.http.https===undefined)s.server.services.http.https=true
 if(!Array.isArray(s.server.services.http.files)){
  let h=s.server.services.http
  s.server.services.http.files=[
   {name:'copyrights.html',editable:true,content:'<html>\n<head><title>Copyrights</title></head>\n<body>\n<h1>Cisco Packet Tracer / NetShift</h1>\n<p>DSZC Mechwart András Gépipari és Informatikai Technikum — Hálózati Labor.</p>\n</body>\n</html>'},
   {name:'cscoptlogo177x111.jpg',editable:false,content:''},
   {name:'helloworld.html',editable:true,content:'<html>\n<head><title>Hello World</title></head>\n<body>\n<h1>Hello World!</h1>\n<p>Az SRV-01 HTTP webszerver sikeresen válaszolt.</p>\n</body>\n</html>'},
   {name:'image.html',editable:true,content:'<html>\n<head><title>Image</title></head>\n<body>\n<h1>Mechwart Labor</h1>\n<img src="cscoptlogo177x111.jpg" alt="Logo">\n</body>\n</html>'},
   {name:'index.html',editable:true,content:'<html>\n<head><title>'+h.title+'</title></head>\n<body>\n<h1>'+h.heading+'</h1>\n<p>'+h.body+'</p>\n</body>\n</html>'}
  ]
 }
 if(!Array.isArray(s.server.httpLog))s.server.httpLog=[]
 return s.server
}
export function makeDevice(id){
 let isR=id.startsWith('R')
 const switchPorts=isMini(id)?miniPorts:[...Array.from({length:24},(_,i)=>'Fa0/'+(i+1)),'Gi0/1','Gi0/2']
 let ports=isR?{'Gi0/0':port(false),'Gi0/1':port(false),'Gi0/2':port(false),'Se0/0/0':port(false),'Se0/0/1':port(false)}:Object.fromEntries([...switchPorts,'Vlan1'].map(n=>[n,port(n!=='Vlan1')]))
 if(id==='R1')delete ports['Gi0/2']
 return {id,hostname:id,vlans:{1:'default'},ports,gateway:'',saved:''}
}
// A portable device owns its position independently of the fixed rack inventory.
export function portableConnected(s,id){
 return plugged(s,id)||s.cables.some(w=>[dev(w.a),dev(w.b)].includes(id))
}
export function movePortable(s,id,point){
 if(!portable(id)||s.kind!=='sandbox')return 'Ismeretlen eszköz.'
 if(portableConnected(s,id))return 'Áthelyezés előtt húzd ki az összes kábelt!'
 const item=mobilePlace(s,id)
 if(item)Object.assign(item,point)
 else{
  const missing=shortage(s,isMini(id)?'mini':'laptop')
  if(missing)return missing
  if(isMini(id))s.devices[id]=makeDevice(id)
  sandboxConf(s).placed.push({...point,targetId:id,kind:id===fieldLaptop?'notebook':'mini'})
 }
 return ''
}
export function rackSlots(s){
 if(!s.rackSlots){
  let r1=['R1','SW1',...(s.devices.SW2?['SW2']:[])]
  let r2=[...(s.devices.SW3?['SW3']:[]),...(s.devices.SW4?['SW4']:[])]
  for(let id of Object.keys(s.devices)){
   if(isMini(id))continue
   if(!r1.includes(id)&&!r2.includes(id))r2.push(id)
  }
  s.rackSlots={1:r1,2:r2}
 }
 for(let rk of Object.keys(s.rackSlots)){
  s.rackSlots[rk]=s.rackSlots[rk].filter(id=>!!s.devices[id]&&!isMini(id))
 }
 for(let id of Object.keys(s.devices)){
  if(isMini(id))continue
  if(!Object.values(s.rackSlots).some(list=>list.includes(id))){
   (id==='SW3'||id==='SW4'||id==='R2'||id==='R3'?s.rackSlots[2]:s.rackSlots[1]).push(id)
  }
 }
 return s.rackSlots
}
export function wirelessPos(s){
 s.wirelessPos??={
  WR1:{x:6.4,y:4.10,z:2.4,ry:-Math.PI/3,room:3},
  AP1:{x:-1.80,y:2.25,z:-.84,ry:Math.PI,room:1},
  AP2:{x:3.20,y:4.10+2.25,z:5.82,ry:Math.PI,room:3}
 }
 return s.wirelessPos
}
export function cabinetState(s){
 s.cabinet??={WR1:'cabinet',PH1:'cabinet',PH2:'cabinet',AP1:'placed',AP2:'placed'}
 s.phonePos??={
  PH1:{x:.48,y:0,z:2.55,ry:-.35,room:0},
  PH2:{x:2.8,y:4.10,z:2.15,ry:.25,room:3}
 }
 for(const id of accessPoints)s.cabinet[id]??='cabinet'
 return s.cabinet
}
export function resolveEffCables(s,raw=false){
 let eff=[]
 for(let w of s.cables)for(let a of [w.a,w.b]){
  if(['WO','WP','WA','RISER','WAN'].includes(dev(a))||state(s,w,raw)!=='UP')continue
  let b=effectivePeer(s,a,raw)
  if(b&&a<b&&effectivePeer(s,b,raw)===a)eff.push({a,b,type:w.type})
 }
 return eff
}
export function effectivePeer(s,p,raw=false){
 if(!raw&&s.live&&s.devices[dev(p)]&&!s.live.ports[p])return ''
 let cur=p,seen=new Set([p])
 for(let step=0;step<=s.cables.length;step++){
  let w=wire(s,cur)
  if(!w||state(s,w,raw)!=='UP')return ''
  let nxt=other(w,cur)
  if(seen.has(nxt))return ''
  seen.add(nxt)
  let d=dev(nxt),k=portname(nxt)
  if(d==='WO'){
   let wa='WA:'+adminForWall(k)
   cur=wire(s,wa)?wa:'WP:'+k
   continue
  }
  if(d==='WA'){cur='WO:'+wallForAdmin(k);continue}
  if(d==='WP'){if(wire(s,'WA:'+adminForWall(k)))return '';cur='WO:'+k;continue}
  if(d==='RISER'){cur='RISER:'+(k.startsWith('DN')?'UP'+k.slice(2):'DN'+k.slice(2));continue}
  if(d==='WAN'){cur='WAN:'+(k.startsWith('A')?'B'+k.slice(1):'A'+k.slice(1));continue}
  if(!raw&&s.live&&s.devices[d]&&!s.live.ports[nxt])return ''
  return nxt
 }
 return ''
}
// A passive jack can see a device even when the opposite side is open.
// Follow the link from that device to check the entire physical path.
export function linkReady(s,p){
 const near=effectivePeer(s,p)
 if(!near)return false
 const far=effectivePeer(s,near)
 if(s.live&&[near,far].some(k=>s.live.blocked[k]||s.live.ports[k]&&s.live.ports[k].phase!=='FWD'))return false
 return !!far&&far!==near&&effectivePeer(s,far)===near
}
export function addRackDevice(s,rackId,kind){
 if(!rackNumbers(s).includes(rackId)||!['router','switch'].includes(kind))return {ok:false,reason:'Ismeretlen rack vagy eszköz.'}
 let slots=rackSlots(s)[rackId]??=[]
 if(slots.length>=5)return {ok:false,reason:'Ez a rack szekrény megtelt (max. 5 eszköz).'}
 let prefix=kind==='router'?'R':'SW',maxN=rackNumbers(s).length*5,nextId=''
 for(let i=1;i<=maxN;i++){let cand=prefix+i;if(!s.devices[cand]){nextId=cand;break}}
 if(!nextId)return {ok:false,reason:'Elérted a maximális '+(kind==='router'?'router':'switch')+' számot.'}
 const reason=shortage(s,kind)
 if(reason)return {ok:false,reason}
 s.devices[nextId]=makeDevice(nextId)
 slots.push(nextId)
 if(s.kind==='sandbox'){
  let sb=sandboxConf(s)
  sb.routers=Object.keys(s.devices).filter(id=>id.startsWith('R')).length
  sb.switches=Object.keys(s.devices).filter(id=>id.startsWith('SW')&&!isMini(id)).length
 }
 return {ok:true,id:nextId}
}
export function removeRackDevice(s,rackId,id){
 if(id==='WR1'||id==='R1'||id==='SW1')return {ok:false,reason:'Az alapeszköz ('+id+') nem szerelhető ki.'}
 if(!s.kind&&id==='SW2'&&plan(s.index).dual)return {ok:false,reason:'Az SW2 szükséges ehhez a küldetéshez.'}
 if(plugged(s,id))return {ok:false,reason:'Kiszerelés előtt húzd ki a tápkábelt!'}
 let slots=rackSlots(s)[rackId]||[]
 let idx=slots.indexOf(id)
 if(idx<0)return {ok:false,reason:'Az eszköz nincs ebben a rackben.'}
 slots.splice(idx,1)
 delete s.devices[id]
 if(s.sandbox?.placed)s.sandbox.placed=s.sandbox.placed.filter(q=>q.targetId!==id)
 s.cables=s.cables.filter(w=>dev(w.a)!==id&&dev(w.b)!==id)
 if(s.kind==='sandbox'){
  let sb=sandboxConf(s)
  sb.routers=Object.keys(s.devices).filter(id=>id.startsWith('R')).length
  sb.switches=Object.keys(s.devices).filter(id=>id.startsWith('SW')&&!isMini(id)).length
 }
 return {ok:true}
}
export function wirelessConf(s){
 s.wireless??={
  WR1:{enabled:true,mode:'router',ssid:'Mechwart-WiFi',sec:'wpa2',pass:'mechwart2026',channel:6,ip:'192.168.50.1',mask:'255.255.255.0',dhcp:true,start:'192.168.50.10',end:'192.168.50.100',dns:'1.1.1.1'},
  AP1:{enabled:true,ssid:'Mechwart-Foldszint',sec:'wpa2',pass:'mechwart2026',channel:1},
  AP2:{enabled:true,ssid:'Mechwart-Emelet',sec:'wpa2',pass:'mechwart2026',channel:11}
 }
 for(const id of accessPoints){
  const radio=s.wireless[id]??={enabled:true,ssid:'Mechwart-'+id,sec:'wpa2',pass:'mechwart2026',channel:id==='AP3'?6:11}
  const range=Number(String(radio.range).replace(',','.'))
  radio.range=range>=3&&range<=12?range:10
 }
 return s.wireless
}
export function sandboxConf(s){
 s.sandbox??={routers:Object.keys(s.devices).filter(id=>id.startsWith('R')).length||1,switches:Object.keys(s.devices).filter(id=>id.startsWith('SW')&&!isMini(id)).length||2,pcs:isSchool(s)?16:isSite2(s)?14:12,hasSrv:true,hasWr:true,hasPrt:true,aps:2,placed:[]}
 return s.sandbox
}
export function applySandboxConfig(s,cfg){
 let sb=sandboxConf(s)
 cfg={...sb,...cfg}
 if(Number(cfg.routers)+Number(cfg.switches)>10)throw new RangeError('Két rackben összesen 10 eszköz fér el.')
 let maxPcs=isSchool(s)?16:isSite2(s)?14:12
 Object.assign(sb,{
  routers:Math.max(1,Math.min(6,+cfg.routers||1)),
  switches:Math.max(1,Math.min(8,+cfg.switches||1)),
  pcs:Math.max(1,Math.min(maxPcs,+cfg.pcs||4)),
  hasSrv:cfg.hasSrv!==false,
  hasWr:cfg.hasWr!==false,
  aps:Math.max(0,Math.min(2,+(cfg.aps??2)))
 })
 let slots=rackSlots(s)
 for(let [prefix,want] of [['R',sb.routers],['SW',sb.switches]]){
  let ids=Object.keys(s.devices).filter(id=>id.startsWith(prefix)&&!isMini(id)).sort((a,b)=>parseInt(a.slice(prefix.length))-parseInt(b.slice(prefix.length)))
  for(let id of ids.slice(want))delete s.devices[id]
 }
 rackSlots(s)
 for(let [prefix,want] of [['R',sb.routers],['SW',sb.switches]]){
  let count=Object.keys(s.devices).filter(id=>id.startsWith(prefix)&&!isMini(id)).length
  for(let i=1;count<want;i++){
   let id=prefix+i
   if(s.devices[id])continue
   let preferred=prefix==='SW'&&i<3||id==='R1'?1:2
   slots[slots[preferred].length<5?preferred:3-preferred].push(id)
   s.devices[id]=makeDevice(id);count++
  }
 }
 sb.placed=(sb.placed||[]).filter(item=>present(s,item.targetId))
 for(let i=sb.pcs;i<allClients.length;i++)s.walls[i]=false
 s.cables=s.cables.filter(w=>[w.a,w.b].every(k=>present(s,dev(k)==='PP'?allClients[+portname(k)-1]:dev(k))))
 return sb
}
// The training maps use a distance budget in metres, with additional loss
// at interior partitions, the reinforced floor and the separate building.
export function radioSettings(s,id,bandKey){
 const d=wirelessConf(s)[id]
 if(id!=='WR1'||!bandKey)return d
 const b=d.pt?.bands?.[bandKey]
 if(!b)return d
 return {...d,enabled:d.enabled&&b.mode!=='Disabled',band:bandKey==='24'?2.4:5,ssid:b.ssid,
  pass:b.pass,sec:b.sec==='Disabled'?'open':'wpa2',channel:parseInt(b.channel,10)||({24:6,51:36,52:149})[bandKey]}
}
export function wifiSignal(s,id,radio,band){
 if(!id||!s.variant)return 100
 const tx=wirelessPos(s)[radio]
 if(!tx)return 0
 const i=allClients.indexOf(id)
 let rx=s.sandbox?.placed?.find(q=>q.targetId===id)
 if(!rx&&isPhone(id))rx=s.phonePos?.[id]
 if(!rx&&i>=0){
  if(i<8)rx={x:(i<4?-3.6:8.4)+2.4*(i%4),z:-4.78,room:i<4?1:2}
  else if(i<12||i>=16)rx={x:-2.2+2.65*(i%4),z:i<12?-4.78:-1.28,room:3}
  else if(isSite2(s))rx={x:i===12?23.78:26.08,z:1.25,room:5}
  else rx=i<14?{x:i===12?8.8:15,z:2.1,room:4}:{x:9.55,z:i===14?-4.55:3.55,room:3}
 }
 if(!rx)return 0
 const floor=(tx.room===3)!==(rx.room===3)
 const outside=(tx.room===5)!==(rx.room===5)
 const wall=tx.room!==rx.room||isSchool(s)&&rx.room===3&&(tx.x>7.05)!==(rx.x>7.05)
 const distance=Math.hypot(tx.x-rx.x,tx.z-rx.z)+(outside?12:floor?8:wall?2.3:0)
 const radius=(radio==='WR1'?10:wirelessConf(s)[radio]?.range||10)*((band||wirelessConf(s)[radio]?.band)===5?.78:1)
 return Math.max(0,Math.round(100*(1-distance/radius)))
}
export function wifiNetworks(s,receiver){
 if(receiver&&!powered(s,receiver))return []
 let w=wirelessConf(s),sb=s.kind==='sandbox'?sandboxConf(s):null,cab=s.cabinet
 let list=[]
 if((!sb||sb.hasWr)&&cab?.WR1!=='cabinet'){
  let wanUp=!!effectivePeer(s,'WR1:WAN')
  let lanUp=[1,2,3,4].some(n=>!!effectivePeer(s,'WR1:LAN'+n))
  if(powered(s,'WR1')&&w.WR1.enabled){
   for(const key of (w.WR1.pt?.bands?['24','51','52']:[''])){
    const band=radioSettings(s,'WR1',key)
    if(!band.enabled||w.WR1.pt?.bands?.[key]?.broadcast===false)continue
    list.push({id:'WR1',bandKey:key,band:band.band||2.4,name:'WR1',ssid:band.ssid,sec:band.sec,channel:band.channel,mode:band.mode,wired:wanUp||lanUp})
   }
  }
 }
 for(let i=1;i<=accessPoints.length;i++){
  if(sb&&i>sb.aps)continue
  let id='AP'+i,ap=w[id]
  if(cab?.[id]==='cabinet'||i>2&&cab?.[id]!=='placed')continue
  if(powered(s,id)&&ap?.enabled)list.push({id,name:id,ssid:ap.ssid,sec:ap.sec,channel:ap.channel,mode:'ap',wired:!!effectivePeer(s,id+':LAN')})
 }
 const visible=list.map(n=>({...n,band:n.band||w[n.id].band||2.4,signal:wifiSignal(s,receiver,n.id,n.band)})).filter(n=>n.signal>0)
 return visible.map(n=>({...n,...radioQuality(s,receiver,n,visible)})).sort((a,b)=>b.signal-a.signal)
}
export function wifiConnected(s,id){
 let p=client(s,id),wf=p?.wifi
 if(!wf?.target||!powered(s,id)||!powered(s,wf.target)||p.wifiOff||!present(s,id)||!present(s,wf.target))return {ok:false}
 if(wf.ready)return {ok:false,reason:'Hitelesítés folyamatban'}
 if(!wifiSignal(s,id,wf.target,radioSettings(s,wf.target,wf.bandKey)?.band))return {ok:false,reason:'Hatótávon kívül'}
 if(s.cabinet?.[wf.target]==='cabinet')return {ok:false}
 let ap=radioSettings(s,wf.target,wf.bandKey)
 if(!ap?.enabled||wf.ssid&&wf.ssid!==ap.ssid)return {ok:false}
 if(ap.sec&&ap.sec!=='open'&&wf.pass!==ap.pass)return {ok:false,reason:'Hibás jelszó'}
 if(wf.target.startsWith('AP')&&!effectivePeer(s,wf.target+':LAN'))return {ok:false}
 return {ok:true,target:wf.target,bandKey:wf.bandKey,ssid:ap.ssid,mode:ap.mode||'ap'}
}
export function fresh(index){
 const {rows:[a,b,c],dual}=plan(index)
 let s={index,clients:{PC2:{},PC3:{},PC4:{},PC5:{},PC6:{},PC7:{},PC8:{},PC9:{},PC10:{},PC11:{},PC12:{},PC13:{},PC14:{},PC15:{},PC16:{},...Object.fromEntries(extraUpstairs.map(id=>[id,{}])),PH1:{},PH2:{}},walls:Array(allClients.length).fill(false),verified:{},verifiedLocal:{},verifiedDns:{},server:defaultServer(index),cables:[],autoMDIX:true,answers:['','',''],pc:{ip:'',mask:'',gw:''},devices:{},ping:false,ssh:[],done:false}
 wirelessConf(s)
 for(let id of dual?['SW1','SW2','R1','SW3']:['SW1','R1','SW3']){
 s.devices[id]=makeDevice(id)
 }
 if(index===2){
 let r=s.devices.R1
 r.ports['Gi0/1']={...port(),ip:'198.51.100.2',mask:'255.255.255.252',nat:'outside'}
 r.route='198.51.100.1';r.acl={id:'1',addr:a.cidr.split('/')[0],wild:'0.0.0.63'};r.overload='1'
 defaultPatch(s)
 s.cables.find(w=>w.a==='PP:02').b='SW2:Fa0/6'
 s.devices.SW2.ports['Fa0/3']={...port(),mode:'access',access:a.vid}
 for(let id of clients)Object.assign(client(s,id),ipPlan(s,id))
 s.clients.PC4.dns='192.0.2.99'
 for(let k of [4,5])s.devices.SW2.ports['Fa0/'+k]={...port(),mode:'access',access:a.vid}
 for(let id in s.devices){
 let d=s.devices[id]
 if(id==='R1'){
 for(let r of [a,b,c])d.ports['Gi0/0.'+r.vid]={...port(),tag:r.vid,untag:r===c,ip:r.gw,mask:r.mask}
 d.ports['Gi0/0.'+a.vid].nat='inside'
 }else{
 for(let r of [a,b,c])d.vlans[r.vid]=r.name
 d.ports['Fa0/'+(id==='SW1'?1:2)]={...port(),mode:'access',access:a.vid}
 d.ports['Gi0/1']={...port(),mode:'trunk',native:id==='SW1'?c.vid:1}
 if(id==='SW1')d.ports['Gi0/2']={...port(),mode:'trunk',native:c.vid}
 d.ports['Vlan'+c.vid]={...port(),ip:id==='SW1'?c.host:c.second,mask:c.mask};d.gateway=c.gw
 }
 d.saved=running(d)
 }}
 return s
}
export const ipok=x=>!!x&&/^\d{1,3}(\.\d{1,3}){3}$/.test(x)&&x.split('.').every(n=>+n<=255&&String(+n)===n)
const num=x=>String(x).split('.').reduce((a,b)=>a*256+Number(b),0)>>>0
const dotted=n=>[24,16,8,0].map(k=>(n>>>k)&255).join('.')
const prefix=m=>num(m).toString(2).split('0')[0].length
export const valid=(ip,m)=>ipok(ip)&&ipok(m)&&/^1+0{2,}$/.test(num(m).toString(2).padStart(32,'0'))&&!!(num(ip)&~num(m))&&(num(ip)|num(m))!==-1
let same=(a,b,m)=>ipok(a)&&ipok(b)&&ipok(m)&&(num(a)&num(m))===(num(b)&num(m))
let router=d=>d.id.startsWith('R'),svi=n=>n.startsWith('Vlan'),sub=n=>n.includes('.')
let allows=(p,v)=>p&&p.up&&p.mode==='trunk'&&(p.allow==='all'||p.allow.split(',').some(t=>{let [a,b]=t.split('-');return v>=+a&&v<=+(b||a)}))
let access=(d,n,v)=>{let p=d.ports['Fa0/'+n];return p.up&&p.mode==='access'&&p.access===v&&!!d.vlans[v]}
function trunk(d,n,v){return !!d.vlans[v]&&allows(d.ports['Gi0/'+n],v)}
export function up(s,d,n){
 let p=d.ports[n]
 if(!p?.up||!powered(s,d.id))return false
 if(svi(n)){
 let v=+n.slice(4)
 return !!d.vlans[v]&&Object.keys(d.ports).some(k=>!svi(k)&&up(s,d,k)&&(d.ports[k].mode==='trunk'?allows(d.ports[k],v):d.ports[k].access===v))
 }
 if(sub(n))return up(s,d,n.split('.')[0])
 return !!effectivePeer(s,d.id+':'+n)
}
// Build layer-2 broadcast domains using the physical port pairs and 802.1Q tags.
export function network(s){
 let {rows:[a,b,c]}=plan(s.index),ds=s.devices,adj=new Map(),wconf=wirelessConf(s)
 const add=(x,y)=>{if(!adj.has(x))adj.set(x,new Set());adj.get(x).add(y)}
 const link=(x,y)=>{add(x,y);add(y,x)}
 let effCables=resolveEffCables(s)
 const pins=p=>{
 let id=dev(p),k=portname(p),d=ds[id],result=new Map()
 if(['RISER','WAN','WO','WP','WA'].includes(id))return result
 if(id==='WR1'){
  result.set(0,k==='WAN'&&wconf.WR1.mode==='router'?'WR1:WAN':'WR1:LAN')
  return result
 }
 if(!d){
 let endpoint=id==='PP'?allClients[+k-1]:id
 // One configured IP stack per simulated PC. A selected Wi-Fi adapter cannot bridge the Ethernet VLAN.
 if(id!=='PP'||!wifiConnected(s,endpoint).ok)result.set(0,endpoint)
 return result
 }
 if(router(d)){
 result.set(0,id+':'+k)
 for(let [n,t] of Object.entries(d.ports))if(n.startsWith(k+'.')&&t.up&&t.tag)result.set(t.untag?0:t.tag,id+':'+n)
 return result
 }
 let q=d.ports[k]
 if(!q)return result
 if(q.mode==='trunk'){
 for(let v of Object.keys(d.vlans).map(Number))if(allows(q,v))result.set(v===q.native?0:v,id+'@'+v)
 }else if(d.vlans[q.access])result.set(0,id+'@'+q.access)
 return result
 }
 let fabric=switching(s,effCables,pins)
 for(let [x,y] of fabric.links)link(x,y)
 // Bridge Wi-Fi clients (PCs + iOS Phones) to their connected AP or WR1
 for(let id of allEndpoints){
  let wf=wifiConnected(s,id)
  if(wf.ok)link(id,wf.target==='WR1'?'WR1:LAN':wf.target)
 }
 function members(n){
 let nodes=new Set([n])
 for(let v of nodes)for(let k of adj.get(v)||[])nodes.add(k)
 return [...nodes].sort()
 }
 const domain=n=>members(n)[0]
 let endpoints=[],rs=[]
 let srv=serverConf(s)
 for(let [id,conf] of [...allEndpoints.map(id=>[id,client(s,id)]),['SRV',srv]]){
 if(adj.has(id)&&valid(conf.ip,conf.mask))endpoints.push({...conf,id,domain:domain(id)})
 }
 if(powered(s,'WR1')&&present(s,'WR1')&&wconf.WR1.enabled&&wconf.WR1.mode==='router'&&valid(wconf.WR1.ip,wconf.WR1.mask)){
  if(!adj.has('WR1:LAN'))add('WR1:LAN','WR1:LAN')
  rs.push({ip:wconf.WR1.ip,mask:wconf.WR1.mask,domain:domain('WR1:LAN'),id:'WR1',nat:'inside'})
 }
 for(let d of Object.values(ds))for(let [n,p] of Object.entries(d.ports)){
 if(!p.ip||!up(s,d,n))continue
 if(svi(n))endpoints.push({...p,n,id:d.id,domain:domain(d.id+'@'+n.slice(4)),gw:d.gateway})
 else if(router(d)&&adj.has(d.id+':'+n))rs.push({...p,n,domain:domain(d.id+':'+n),id:d.id})
 }
 let hsrp=elect(s,rs,valid)
 return {...fabric,hsrp,members,adj,devices:ds,endpoints,rs,domain,linked:n=>adj.has(n)}
}
// Forward and return paths must both work. A router only sees its own connected networks.
const onLink=(a,b)=>a.domain===b.domain&&same(a.ip,b.ip,a.mask)&&same(a.ip,b.ip,b.mask)
function staticRoutes(d){
 const list=[...(d.routes||[])]
 if(d.route)list.push({addr:'0.0.0.0',mask:'0.0.0.0',via:d.route})
 return list
}
const routeOrder=(a,b)=>num(b.mask)-num(a.mask)||(a.distance||1)-(b.distance||1)
const activeVia=(links,q)=>links.some(p=>!p.virtual&&(!q.exit||p.n===q.exit)&&(q.via==='dhcp'?p.ispDhcp&&p.ip===ispIP:ipok(q.via)?same(p.ip,q.via,p.mask):p.n===q.via))
function forward(s,net,src,dst,legs){
 let {rs,linked,domain}=net
 if(src===dst||onLink(src,dst)){legs?.push([src,dst]);return []}
 const isR=src.id.startsWith('R')
 if(!isR&&same(src.ip,dst.ip,src.mask))return null
 let r=isR?src:rs.find(p=>p.ip===src.gw&&onLink(src,p))
 if(!isR&&r)legs?.push([src,r])
 let hops=[],visited=new Set()
 while(r&&!visited.has(r.id)){
  visited.add(r.id)
  if(r.id!==src.id)hops.push(r.ip)
  if(r.id===dst.id)return hops
  let links=rs.filter(p=>p.id===r.id)
  const exit=links.find(p=>onLink(p,dst))
  if(exit){legs?.push([exit,dst]);return hops}
  if(r.id==='WR1'){
   if(!linked('WR1:WAN')||!effectivePeer(s,'WR1:WAN'))return null
   if(domain('WR1:WAN')===dst.domain)return hops
   r=rs.find(q=>q.id!=='WR1'&&q.domain===domain('WR1:WAN'))
   continue
  }
  if(links.some(p=>same(p.ip,dst.ip,p.mask)))return null
  let d=s.devices[r.id]
  let best=staticRoutes(d).concat(learnedRoutes(s,rs,d.id)).filter(q=>same(q.addr,dst.ip,q.mask)&&activeVia(links,q)).sort(routeOrder)[0]
  let via=best?.via
  if(!via){r=null;continue}
  if(ipok(via))r=rs.find(q=>q.ip===via&&links.some(p=>(!best.exit||best.exit===p.n)&&onLink(p,q)))
  else{
   let ep=links.find(p=>p.n===via)
   r=ep?rs.find(q=>q.id!==r.id&&onLink(ep,q)):null
  }
  if(r)legs?.push([links.find(p=>onLink(p,r)),r])
 }
 return null
}
export function tracePath(s,target,from='PC',source='',net=network(s),capture=false){
 let nodes=net.endpoints.concat(net.rs)
 let unique=p=>!nodes.some(q=>q!==p&&q.domain===p.domain&&q.ip===p.ip)
 for(let src of nodes.filter(p=>p.id===from&&unique(p)&&(!source||p.ip===source||p.n===normal(source)))){
  for(let dst of nodes.filter(p=>p.ip===target&&unique(p))){
   const legs=capture?[]:null
   let hops=forward(s,net,src,dst,legs)
   if(!hops)continue
   let nat=net.rs.find(p=>p.id==='WR1'&&src.gw===p.ip&&onLink(src,p))
   let ret=src
   if(nat&&hops.length){
    let wan=net.rs.find(q=>q.domain===net.domain('WR1:WAN')&&q.id!=='WR1')
    if(!wan&&net.domain('WR1:WAN')!==dst.domain)continue
    ret=wan||dst
   }
   if(!forward(s,net,dst,ret))continue
   if(hops.at(-1)!==target)hops.push(target)
   return capture?{id:dst.id,hops,src,dst,legs}:{id:dst.id,hops}
  }
 }
 return null
}
export function reach(s,target,from='PC'){return tracePath(s,target,from)?.id||''}

export const publicIP='203.0.113.42',site='www.netshift.test',dnsServers=['1.1.1.1','8.8.8.8']
export function ipPlan(s,id){
 const a=plan(s.index).rows[0]
 return {ip:dotted(num(a.host)+clients.indexOf(id)),gw:a.gw,mask:a.mask,dns:'1.1.1.1'}
}
function usable(s,id,net=network(s)){
 let {endpoints,rs}=net,p=endpoints.find(h=>h.id===id)
 return !!p&&!endpoints.concat(rs).some(q=>q!==p&&q.domain===p.domain&&q.ip===p.ip)
}
export function serverReachableFromRouter(s,srvIp){
 let srv=serverConf(s),{rs,endpoints}=network(s)
 let se=endpoints.find(e=>e.id==='SRV'&&e.ip===srvIp)
 if(!se)return null
 let srvGw=rs.find(t=>t.domain===se.domain&&t.ip===se.gw&&same(se.ip,t.ip,se.mask)&&same(se.ip,t.ip,t.mask))
 return srvGw?se:null
}
export function serverDiag(s,net=network(s)){
 let srv=serverConf(s),w=wire(s,'SRV:LAN'),link=!!effectivePeer(s,'SRV:LAN'),st=w&&!link?'DOWN':state(s,w)
 let addr=link&&usable(s,'SRV',net)
 let {rs,endpoints}=net,se=endpoints.find(e=>e.id==='SRV')
 let g=se&&rs.find(t=>t.domain===se.domain&&t.ip===srv.gw&&same(srv.ip,t.ip,srv.mask)&&same(srv.ip,t.ip,t.mask))
 let gw=!!(addr&&g)
 let wan=!!(gw&&g.id===wanLink(s,net)?.id)
 return {link,state:st,peer:w?peer(s,'SRV:LAN'):'',address:addr,gateway:gw,wan}
}
export function resolveDNS(s,id,rawHost,direct=false){
 const key=String(rawHost).trim().toLowerCase().replace(/\.$/,'')
 if(!s.live||direct||!/^[a-z0-9][a-z0-9.-]{0,252}$/.test(key))return lookupDNS(s,id,rawHost)
 const cache=s.live.dns[id]??={}
 const now=labNow()
 if(cache[key]?.until>now)return {...cache[key],cached:true}
 for(const host in cache)if(cache[host].until<=now)delete cache[host]
 const result=lookupDNS(s,id,key)
 if(result.ok){
  if(Object.keys(cache).length>=64)delete cache[Object.keys(cache)[0]]
  cache[key]={...result,until:now+60000}
 }
 return result
}
function lookupDNS(s,id,rawHost){
 let host=String(rawHost||'').trim().toLowerCase().replace(/\.$/,'')
 if(!host||s.live?.storm.includes(id))return {ok:false,timeout:true}
 if(s.live){
  const net=network(s),src=net.endpoints.find(e=>e.id===id)
  const dst=net.endpoints.concat(net.rs).find(e=>src&&e.ip===src.dns&&e.domain===src.domain)
  if(src&&dst){frame(s,net,src,dst,84);frame(s,net,dst,src,124)}
 }
 let p=client(s,id),srv=serverConf(s),d=diagnostics(s,id)
 if(p.dns&&p.dns===srv.ip){
  if(!d.address||reach(s,srv.ip,id)!=='SRV'||!srv.services.dns.enabled)return {ok:false,timeout:true,server:srv.ip}
  let cur=host,recs=srv.services.dns.records||[]
  for(let hop=0;hop<4;hop++){
   let rec=recs.find(r=>String(r.host||'').trim().toLowerCase().replace(/\.$/,'')===cur)
   if(!rec)break
   let rtype=(rec.type||'A Record').toUpperCase()
   if(rtype.startsWith('CNAME')&&rec.ip){cur=String(rec.ip).trim().toLowerCase().replace(/\.$/,'');continue}
   if(ipok(rec.ip))return {ok:true,server:srv.ip,name:rec.host,ip:rec.ip,local:true}
   break
  }
  if(srv.services.dns.forward&&publicSite(cur)&&serverDiag(s).wan){
   return {ok:true,server:srv.ip,name:host,ip:publicSite(cur).ip,forwarded:true}
  }
  return {ok:false,nxdomain:true,server:srv.ip}
 }
 if(dnsServers.includes(p.dns)&&d.internet){
  logNat(s,id,'udp',p.dns,53)
  if(publicSite(host))return {ok:true,server:p.dns,name:host,ip:publicSite(host).ip,external:true}
  return {ok:false,nxdomain:true,server:p.dns}
 }
 return {ok:false,timeout:true,server:p.dns||''}
}
export function httpRequest(s,id,rawUrl){
 let isHttps=/^https:\/\//i.test(String(rawUrl||'').trim())
 let clean=String(rawUrl||'').trim().replace(/^https?:\/\//i,'')
 let host=clean.split(/[/?#]/)[0].split(':')[0].toLowerCase().replace(/\.$/,'')
 let path='/'+clean.split('/').slice(1).join('/')
 let p=client(s,id),srv=serverConf(s),d=diagnostics(s,id)
 if(s.live?.storm.includes(id))return {ok:false,reason:'Broadcast storm · HTTP timeout'}
 if(!host)return {ok:false,reason:'Adj meg egy webcímet vagy IP-címet.'}
 let wf=wifiConnected(s,id)
 if(wf.ok&&wf.target==='WR1'){
  let pol=wirelessConf(s).WR1?.pt?.restrictions
  if(pol?.status==='enabled'&&pol.action==='always'){
   let urlStr=(host+path).toLowerCase()
   let blockedUrl=(pol.urls||[]).some(u=>u&&urlStr.includes(u.trim().toLowerCase()))
   let blockedKw=(pol.keywords||[]).some(k=>k&&urlStr.includes(k.trim().toLowerCase()))
   if(blockedUrl||blockedKw)return {ok:false,code:'BLOCKED',host,reason:'Hozzáférés letiltva a WR1 (Access Restrictions) szabályzat által.'}
  }
 }
 let ip='',dnsInfo=null
 if(ipok(host)){ip=host}
 else{
  dnsInfo=resolveDNS(s,id,host)
  if(!dnsInfo.ok){
   return {ok:false,code:dnsInfo.nxdomain?'NXDOMAIN':'DNS_TIMEOUT',host,dnsServer:dnsInfo.server||'',reason:dnsInfo.nxdomain?'A(z) '+host+' domain név nem található a(z) '+dnsInfo.server+' DNS-szerveren.':'Nincs válasz a DNS-kiszolgálótól ('+(p.dns||'nincs beállítva')+'). Ellenőrizd a DNS-címet és a hálózati kapcsolatot.'}
  }
  ip=dnsInfo.ip
 }
 if(ip===srv.ip&&valid(srv.ip,srv.mask)){
  if(!d.address||reach(s,srv.ip,id)!=='SRV')return {ok:false,kind:'local',code:'UNREACHABLE',host,ip,dnsServer:dnsInfo?.server||'',reason:'Az SRV-01 szerver ('+srv.ip+') nem érhető el. Ellenőrizd a kábelt, a VLAN-t, a trunkot és az átjárót.'}
  if(isHttps?!srv.services.http.https:!srv.services.http.enabled)return {ok:false,kind:'local',code:'REFUSED',host,ip,dnsServer:dnsInfo?.server||'',reason:'ERR_CONNECTION_REFUSED · Az SRV-01 webszerver ('+(isHttps?'HTTPS :443':'HTTP :80')+') szolgáltatása ki van kapcsolva.'}
  let now=new Date().toTimeString().slice(0,5)
  srv.httpLog.unshift({time:now,from:p.ip,client:names[id],host,path,status:200})
  srv.httpLog=srv.httpLog.slice(0,25)
  s.verifiedLocal??={};s.verifiedLocal[id]=true
  if(dnsInfo?.local){s.verifiedDns??={};s.verifiedDns[id]=true}
  let page=srv.services.http
  let fname=path.replace(/^\/+/,'').toLowerCase()
  if(fname&&fname!=='index.html'){
   let f=(srv.services.http.files||[]).find(x=>x.name.toLowerCase()===fname)
   if(f){
    let tm=f.content.match(/<title[^>]*>([\s\S]*?)<\/title>/i),hm=f.content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
    let stripped=f.content.replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<title[\s\S]*?<\/title>/gi,'').replace(/<h1[\s\S]*?<\/h1>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
    page={title:tm?tm[1].trim():f.name,heading:hm?hm[1].trim():f.name,body:stripped||f.content}
   }
  }
  return {ok:true,kind:'local',host,path,ip,dnsServer:dnsInfo?.server||'',page}
 }
 const page=publicServer(ip)
 if(page){
  let known=!!publicSite(host)
  let ok=known?(d.internet&&!!dnsInfo?.ok):d.internet
  if(!ok)return {ok:false,kind:'external',host,ip,reason:d.issue||'A külső tesztoldal nem érhető el.'}
  logNat(s,id,'tcp',ip,isHttps?443:80)
  if(known&&ip===publicIP){s.verified[id]=true}
  return {ok:true,kind:'external',known,host,ip,page,router:d.wanId,port:d.wanPort,protocol:isHttps?'HTTPS':'HTTP',dnsServer:dnsInfo?.server||''}
 }
 if(d.address&&reach(s,ip,id))return {ok:false,code:'REFUSED',host,ip,dnsServer:dnsInfo?.server||'',reason:'ERR_CONNECTION_REFUSED · A(z) '+ip+' címen nem fut webszerver.'+(dnsInfo?' (DNS feloldás sikeres: '+host+' → '+ip+')':'')}
 return {ok:false,code:'UNREACHABLE',host,ip,dnsServer:dnsInfo?.server||'',reason:d.issue||'A célállomás ('+ip+') nem érhető el.'}
}
export function wanLink(s,net,requireRoute=true){
 const key=effectivePeer(s,'ISP:LAN'),id=dev(key),n=portname(key)
 const r=s.devices[id],p=r?.ports[n]
 if(!r||!router(r)||p?.ip!==ispIP||p.mask!==ispMask)return null
 const links=(net||network(s)).rs.filter(q=>q.id===id)
 if(!links.some(q=>q.n===n))return null
 const best=staticRoutes(r).filter(q=>q.mask==='0.0.0.0'&&activeVia(links,q)).sort(routeOrder)[0]
 if(requireRoute&&(!best||![ispGateway,n,'dhcp'].includes(best.via)||best.exit&&best.exit!==n))return null
 return {id,n,r,p}
}
export const hasWAN=(s,net)=>!!wanLink(s,net)
export const externalIP=ip=>!!publicServer(ip)||dnsServers.includes(ip)||ip===ispGateway
export function routerInternet(s,id,ip,net){
 return externalIP(ip)&&wanLink(s,net,ip!==ispGateway)?.id===id
}
// Keep the original single-entry format readable in saved labs.
function accessRules(d){
 return d.accessRules??(d.acl?[{action:'permit',...d.acl}]:[])
}
function covered(r,ip){
 let rule=accessRules(r).find(q=>q.id===r.overload&&((num(ip)^num(q.addr))&~num(q.wild))===0)
 return rule?.action==='permit'
}
function configureAcl(d,line){
 let m=/^(no )?access-list (\d+)(?: (permit|deny) (.+))?$/.exec(line)
 if(!m)return
 let [,remove,id,action,source]=m
 if(!(+id>=1&&+id<=99||+id>=1300&&+id<=1999)||!remove&&!source)return '% Invalid standard ACL'
 id=String(+id)
 let entries=accessRules(d)
 if(!source)entries=entries.filter(q=>q.id!==id)
 else{
  let [addr,wild='0.0.0.0',extra]=source.split(' ')
  if(extra)return '% Invalid ACL source'
  if(source==='any'){addr='0.0.0.0';wild='255.255.255.255'}
  else if(addr==='host'&&source.includes(' ')){addr=wild;wild='0.0.0.0'}
  if(!ipok(addr)||!ipok(wild))return '% Invalid ACL source'
  const sameEntry=q=>q.id===id&&q.addr===addr&&q.wild===wild&&q.action===action
  if(remove)entries=entries.filter(q=>!sameEntry(q))
  else if(!entries.some(sameEntry))entries.push({id,action,addr,wild})
 }
 delete d.acl;d.accessRules=entries
 return ''
}
export function diagnostics(s,id,net=network(s)){
 let p=client(s,id),a=ipPlan(s,id)
 let wf=wifiConnected(s,id)
 let link=!!effectivePeer(s,socket(id))||wf.ok
 let address=link&&usable(s,id,net)
 let {rs,endpoints,domain,linked}=net,src=endpoints.find(t=>t.id===id)
 let g=src&&rs.find(t=>t.domain===src.domain&&t.ip===p.gw&&same(p.ip,p.gw,p.mask)&&same(p.ip,p.gw,t.mask))
 let gateway=!!(address&&g)
 const wan=wanLink(s,net),r=wan?.r
 const wr=g?.id==='WR1'&&linked('WR1:WAN')&&effectivePeer(s,'WR1:WAN')
 const ingress=wr?rs.find(q=>q.id===wan?.id&&q.domain===domain('WR1:WAN')):g
 // In the DHCP exercise the ISP handles translation unless manual NAT
 // has been selected. Explicit inside/outside rules and ACLs take precedence.
 const managed=!!wan?.p.ispDhcp&&!r.overload&&!Object.values(r.ports).some(p=>p.nat)
 const nat=wan?.p.nat==='outside'&&ingress?.nat==='inside'&&(r.overloadPort||'Gi0/1')===wan.n&&
  (wr?!!r.overload:covered(r,p.ip))
 let internet=!!(gateway&&wan&&ingress?.id===wan.id&&ingress.n!==wan.n&&(managed||nat))
 let srv=serverConf(s)
 let localDns=!!(address&&p.dns&&p.dns===srv.ip&&srv.services.dns.enabled&&reach(s,srv.ip,id)==='SRV')
 let dns=internet&&(dnsServers.includes(p.dns)||(localDns&&srv.services.dns.forward&&!!serverReachableFromRouter(s,srv.ip)))
 let stages=[[wf.ok?'Wi-Fi · '+wf.ssid:'Ethernet',link,s.walls[allClients.indexOf(id)]?'Ellenőrizd a kábelt és a switchportot.':'Csatlakoztasd a PC-t kábellel vagy Wi-Fi-n.'],
 ['IPv4',address,valid(p.ip,p.mask)?'IP-címütközés. Ellenőrizd a többi gépet.':'Adj meg címet vagy kérj DHCP-bérletet.'],
 ['Átjáró',gateway,'Ellenőrizd a VLAN-t, a maszkot és az átjáró címét.'],
 ['Internet · IP',internet,wan?'Ellenőrizd az átjárót, a NAT-ot és az ACL-t ezen a routeren · '+wan.id:'Ellenőrizd az ISP-kábelt, a WAN-címet és az alapértelmezett útvonalat.'],
 ['DNS',dns||localDns,'Ellenőrizd a DNS-kiszolgáló címét (1.1.1.1 vagy SRV-01).']]
 return {link,wifi:wf.ok,address,gateway,internet,wanId:wan?.id,wanPort:wan?.n,managed,dns,localDns,stages,issue:stages.find(x=>!x[1])?.[2]||'',online:dns}
}
export function dhcpDetail(s,id,preview=false){
 if(!powered(s,id))return {ok:false,reason:'Nincs tápellátás vagy még tart az indítás.'}
 let p=client(s,id),r=s.devices.R1,srv=serverConf(s),wconf=wirelessConf(s)
 let wf=wifiConnected(s,id)
 if(s.live&&preview){
  const net=network(s)
  if(net.linked(id))frame(s,net,{id},null,342,labNow(),true)
 }
 if(s.live?.storm.includes(id))return {ok:false,reason:'Broadcast storm · DHCP timeout'}
 if(!effectivePeer(s,socket(id))&&!wf.ok)return {ok:false,reason:'Nincs fizikai vagy Wi-Fi kapcsolat.'}
 let {rs,domain,endpoints}=network(s),dom=domain(id)
 let candidates=rs.filter(t=>!t.virtual&&t.domain===dom)
 let route=candidates.find(t=>t.helpers?.includes(srv.ip)&&reach(s,t.ip,'SRV')===t.id)||candidates.find(t=>t.helpers?.length)||candidates.find(t=>s.devices[t.id]?.pool?.net)||candidates[0]
 let srvEp=endpoints.find(e=>e.id==='SRV')
 let allocate=(pool,source,relay,excludes=[])=>{
  let poolNet=pool.net&&ipok(pool.net)&&pool.net!=='0.0.0.0'?pool.net:(ipok(pool.start)&&ipok(pool.mask)?dotted((num(pool.start)&num(pool.mask))>>>0):'')
  if(!poolNet||!ipok(pool.mask)||pool.mask==='0.0.0.0')return null
  let start=(num(poolNet)&num(pool.mask))>>>0,limit=start+(~num(pool.mask)>>>0)
  let first=pool.start&&ipok(pool.start)&&same(pool.start,poolNet,pool.mask)?Math.max(start+1,num(pool.start)):start+1
  let last=pool.end&&ipok(pool.end)&&same(pool.end,poolNet,pool.mask)?Math.min(limit-1,num(pool.end)):(pool.maxUsers>0?Math.min(limit-1,first+Number(pool.maxUsers)-1):limit-1)
  let blocked=new Set([
   ...allEndpoints.filter(c=>c!==id&&client(s,c)?.discover?.source===source).map(c=>client(s,c).discover.ip),
   ...allEndpoints.filter(c=>c!==id&&present(s,c)&&client(s,c).ip&&client(s,c).dhcp&&client(s,c).dhcpServer===source).map(c=>client(s,c).ip),
   ...endpoints.filter(c=>c.id!==id&&c.domain===dom).map(c=>c.ip),
   ...rs.filter(t=>t.domain===dom).map(t=>t.ip),
   ...(srvEp?[srvEp.ip]:[]),
   ...(pool.gw?[pool.gw]:[])
  ])
  let ranges=excludes.map(([a,b])=>[num(a),num(b)])
  let can=i=>i>=first&&i<=last&&i>start&&i<limit&&!blocked.has(dotted(i))&&!ranges.some(([a,b])=>a<=i&&i<=b)
  const requested=p.discover?.ip||p.ip
  let pick=p.dhcp&&ipok(requested)&&can(num(requested))?num(requested):0
  for(let i=first;!pick&&i<=last;i++){
   let range=ranges.find(([a,b])=>a<=i&&i<=b)
   if(range)i=range[1]
   else if(can(i))pick=i
  }
  if(!pick)return null
  const requestedTTL=Number(pool.seconds)||Number(wconf.WR1.ip===source&&wconf.WR1.pt?.leaseTime)*60||3600
  const seconds=Math.max(60,Math.min(31536000,requestedTTL))
  if(preview)return {ok:true,ip:dotted(pick),source,seconds}
  Object.assign(p,{ip:dotted(pick),mask:pool.mask,gw:pool.gw||'',dns:pool.dns||'',domainName:pool.domainName||'',dhcp:true,dhcpServer:source,dhcpPool:pool.name||'',viaRelay:relay||''})
  return {ok:true,ip:p.ip,source,seconds,pool:pool.name||'',relay:relay||''}
 }
 // 0) Wireless Router (WR1) built-in DHCP in router mode
 if(route?.id==='WR1'&&wconf.WR1.enabled&&wconf.WR1.mode==='router'&&wconf.WR1.dhcp){
  let netAddr=dotted((num(wconf.WR1.ip)&num(wconf.WR1.mask))>>>0)
  let res=allocate({name:'WR1-WLAN',net:netAddr,mask:wconf.WR1.mask,start:wconf.WR1.start,end:wconf.WR1.end,gw:wconf.WR1.ip,dns:wconf.WR1.dns},wconf.WR1.ip,'')
  if(res)return res
  return {ok:false,reason:'A WR1 DHCP-készlete betelt.'}
 }
 // 1) Local SRV-01 DHCP in the SAME broadcast domain
 if(srv.services.dhcp.enabled&&srvEp&&srvEp.domain===dom){
  let pool=(srv.services.dhcp.pools||[]).find(q=>{let pn=q?.net&&q.net!=='0.0.0.0'?q.net:(ipok(q?.start)&&ipok(q?.mask)?dotted((num(q.start)&num(q.mask))>>>0):'');return pn&&q.mask&&q.mask!=='0.0.0.0'&&q.mask===srvEp.mask&&same(srvEp.ip,pn,q.mask)})
  if(pool){
   let res=allocate(pool,srv.ip,'')
   if(res)return res
   return {ok:false,reason:'Az SRV-01 DHCP-készlete betelt ('+pool.name+').'}
  }
 }
 // 2) Cross-VLAN DHCP Relay via Router ip helper-address -> SRV-01
 if(route&&route.helpers?.length&&route.helpers.includes(srv.ip)){
  if(reach(s,route.ip,'SRV')===route.id&&srv.services.dhcp.enabled){
   let pool=(srv.services.dhcp.pools||[]).find(q=>{let pn=q?.net&&q.net!=='0.0.0.0'?q.net:(ipok(q?.start)&&ipok(q?.mask)?dotted((num(q.start)&num(q.mask))>>>0):'');return pn&&q.mask&&q.mask!=='0.0.0.0'&&q.mask===route.mask&&same(route.ip,pn,q.mask)})
   if(pool){
    let res=allocate(pool,srv.ip,route.ip)
    if(res)return res
    return {ok:false,reason:'Az SRV-01 DHCP-készlete betelt ('+pool.name+').'}
   }
  }
 }
 // The helper may also point to a remote IOS DHCP server. The relay's
 // subnet selects the pool and both routers must have a return path.
 for(let relay of candidates)for(let helper of relay.helpers||[]){
  let remote=rs.find(q=>q.ip===helper&&!q.virtual&&q.id!==relay.id)
  let rd=remote&&s.devices[remote.id]
  if(!rd||!tracePath(s,helper,relay.id,relay.ip))continue
  for(let pool of [rd.pool,...Object.values(rd.pools4||{})]){
   if(pool?.net&&pool.mask===relay.mask&&same(relay.ip,pool.net,pool.mask)){
    let res=allocate(pool,helper,relay.ip,[...(rd.excludes||[]),rd.exclude].filter(Boolean))
    if(res)return res
   }
  }
 }
 // 3) Local Router (R1/R2/R3) DHCP pool
 let exhausted=''
 for(let local of candidates){
  let rd=s.devices[local.id]
  if(!rd)continue
  for(let pool of [rd.pool,...Object.values(rd.pools4||{})]){
   if(!pool?.net||pool.mask!==local.mask||!same(local.ip,pool.net,pool.mask))continue
   let res=allocate(pool,local.ip,'',[...(rd.excludes||[]),rd.exclude].filter(Boolean))
   if(res)return res
   exhausted=rd.id
  }
 }
 if(exhausted)return {ok:false,reason:'A(z) '+exhausted+' DHCP-készlete betelt.'}
 if(route&&route.helpers?.length){
  if(!route.helpers.includes(srv.ip))return {ok:false,reason:'Az ip helper-address ('+route.helpers.join(', ')+') nem az SRV-01 címére ('+(srv.ip||'nincs')+') mutat.'}
  if(reach(s,route.ip,'SRV')!==route.id)return {ok:false,reason:'Az SRV-01 és a(z) '+route.id+' relé között nincs kétirányú kapcsolat. Ellenőrizd a VLAN-t, az átjárót és az útvonalakat.'}
  if(!srv.services.dhcp.enabled)return {ok:false,reason:'Az SRV-01 DHCP-szolgáltatása ki van kapcsolva.'}
  return {ok:false,reason:'Az SRV-01-en nincs a(z) '+dotted((num(route.ip)&num(route.mask))>>>0)+'/'+prefix(route.mask)+' hálózathoz tartozó DHCP-készlet.'}
 }
 if(srv.services.dhcp.enabled&&srvEp&&srvEp.domain!==dom&&route){
  return {ok:false,reason:'Az SRV-01 másik VLAN-ban van — állítsd be a(z) '+route.id+' kliensoldali interfészén az ip helper-address '+srv.ip+' parancsot!'}
 }
 return {ok:false,reason:'DHCP-időtúllépés. A kiszolgáló nem válaszolt.'}
}
export function dhcp(s,id){return dhcpDetail(s,id).ok}
export function logNat(s,id,proto,external,to){
 const d=diagnostics(s,id)
 if(!d.internet||d.managed)return
 s.translations??=[]
 let ip=client(s,id).ip,now=Date.now()
 let existing=s.translations.find(t=>(t.router||'R1')===d.wanId&&t.proto===proto&&t.ip===ip&&t.external===external&&t.to===to)
 if(existing){existing.time=now;return}
 let port=49152+Math.floor(Math.random()*15990)
 while(s.translations.some(t=>t.port===port))port++
 s.translations.push({router:d.wanId,ip,proto,external,port,to:to||port,time:now})
 s.translations=s.translations.slice(-72)
}
function translations(s,id){
 if(wanLink(s)?.id!==id)return []
 return (s.translations||[]).filter(t=>(t.router||'R1')===id&&Date.now()-t.time<(t.proto==='tcp'?300000:60000))
}
export function serverCmd(s,text){
 if(!powered(s,'SRV'))return 'Az eszköz nem üzemel.'
 let line=text.trim().toLowerCase().replace(/\s+/g,' '),[cmd,arg]=line.split(' '),srv=serverConf(s),sd=serverDiag(s)
 if(cmd==='ipconfig')return 'SRV-01 / Ethernet 0 · '+(sd.link?'Connected ('+sd.peer+')':sd.state)+'\nIPv4 address    : '+(srv.ip||'0.0.0.0')+'\nSubnet mask     : '+(srv.mask||'0.0.0.0')+'\nDefault gateway : '+(srv.gw||'—')+'\nÁtjáró elérhető : '+(sd.gateway?'Igen':'Nem')
 if(cmd==='netstat'||cmd==='services'){
  let rows=[
   ['UDP :67','DHCP-szerver',srv.services.dhcp.enabled?'FUT ('+srv.services.dhcp.pools.length+' készlet)':'LEÁLLÍTVA'],
   ['UDP :53','DNS-szerver',srv.services.dns.enabled?'FUT ('+srv.services.dns.records.length+' rekord)':'LEÁLLÍTVA'],
   ['TCP :80','Webszerver (HTTP)',srv.services.http.enabled?'FUT':'LEÁLLÍTVA']
  ]
  return 'Proto   Szolgáltatás        Állapot\n'+rows.map(r=>r[0].padEnd(8)+r[1].padEnd(20)+r[2]).join('\n')
 }
 if(cmd==='leases'){
  let active=allEndpoints.filter(id=>present(s,id)&&client(s,id).dhcp&&client(s,id).dhcpServer===srv.ip&&client(s,id).ip)
  if(!active.length)return 'Nincs aktív DHCP-bérlet az SRV-01 szerveren.'
  return 'Kliens   IP-cím           Készlet      Relay (giaddr)\n'+active.map(id=>{let p=client(s,id);return names[id].padEnd(9)+p.ip.padEnd(17)+(p.dhcpPool||'—').padEnd(13)+(p.viaRelay||'Helyi VLAN')}).join('\n')
 }
 if(cmd==='tracert'&&ipok(arg)){
  let trace=tracePath(s,arg,'SRV')
  return trace?'Tracing route to '+arg+'\n'+trace.hops.map((h,i)=>(i+1)+'   '+h).join('\n')+'\nTrace complete.':' * * * Request timed out.'
 }
 if(cmd==='ping'){
  if(!ipok(arg))return 'ping <IPv4-cím>'
  let ok=arg==='127.0.0.1'||arg===srv.ip||(sd.address&&!!reach(s,arg,'SRV'))
  return 'Pinging '+arg+' with 32 bytes of data:\n'+Array.from({length:4},(_,i)=>ok?'Reply from '+arg+': bytes=32 time='+(1+i%2)+'ms TTL=64':'Request timed out.').join('\n')+'\nPackets: Sent = 4, Received = '+(ok?'4, Lost = 0':'0, Lost = 4')
 }
 return 'ipconfig   services   netstat   leases   ping <IP>   tracert <IP>   cls'
}
export function printerConf(s,id='PRT1'){
 let p=client(s,id)
 p.model??=(id==='PRT2'?'HP LaserJet Pro · Telephely B':'HP LaserJet Pro M404n')
 p.paper??=250
 p.jobs??=[]
 return p
}
export function printJob(s,fromId,targetAddr,title='Tesztoldal',body=''){
 let raw=String(targetAddr||'').trim()
 if(!raw)return {ok:false,reason:'Add meg a nyomtató IP-címét vagy DNS-nevét!'}
 let ip=raw,viaDns=''
 if(!ipok(raw)){
  let d=resolveDNS(s,fromId,raw)
  if(!d.ok)return {ok:false,reason:d.nxdomain?'A(z) '+raw+' domain név nem található a DNS-szerveren.':'Nem sikerült feloldani a(z) '+raw+' nevet (ellenőrizd a DNS-kiszolgálót).'}
  ip=d.ip;viaDns=raw
 }
 let hit=reach(s,ip,fromId)
 if(!hit)return {ok:false,reason:'A nyomtató ('+ip+') nem érhető el a hálózaton! Ellenőrizd az IP-címet, a kábelt, a VLAN-t és a statikus útvonalakat (ip route).'}
 if(!isPrinter(hit))return {ok:false,reason:'A(z) '+ip+' címen lévő eszköz ('+(names[hit]||hit)+') nem hálózati nyomtató.'}
 if(!powered(s,hit))return {ok:false,reason:'A(z) '+names[hit]+' nyomtató ki van kapcsolva (nincs áram).'}
 let prt=printerConf(s,hit)
 if(prt.paper<=0)return {ok:false,reason:'Elfogyott a papír a(z) '+names[hit]+' nyomtatóból!'}
 let now=new Date().toTimeString().slice(0,5)
 let job={id:Date.now(),time:now,from:names[fromId]||fromId,fromIp:client(s,fromId).ip||'',title:(title||'Tesztoldal').trim(),body:(body||'').trim()||'Nyomtatási tesztoldal sikeresen megérkezett a hálózaton keresztül.',pages:1,viaDns}
 issueSheet(s,hit,job)
 prt.jobs.unshift(job);prt.jobs=prt.jobs.slice(0,25)
 prt.paper=Math.max(0,prt.paper-1)
 prt.lastPrint=Date.now()
 return {ok:true,printer:hit,printerName:names[hit],ip,job,viaDns}
}
export function pcCmd(s,id,text){
 if(!powered(s,id))return 'Az eszköz nem üzemel.'
 let line=text.trim().toLowerCase().replace(/\s+/g,' '),[cmd,arg]=line.split(' '),p=client(s,id),d=diagnostics(s,id)
 if(line==='arp -a')return arpTable(s,id)
 if(line==='arp -d *'){if(s.live)delete s.live.arp[id];return ''}
 if(line==='ipconfig /displaydns')return Object.entries(s.live?.dns[id]||{}).filter(([,v])=>v.until>labNow()).map(([k,v])=>k+'   '+v.ip+'   TTL '+Math.ceil((v.until-labNow())/1000)).join('\n')||'DNS cache empty.'
 if(line==='ipconfig /flushdns'&&s.live)delete s.live.dns[id]
 if(line==='ipconfig /renew'){
  if(s.live){ask(s,id);return p.leaseMsg}
  let r=dhcpDetail(s,id)
  if(!r.ok)return 'Windows IP Configuration\n\nAn error occurred while renewing interface Ethernet 0:\n'+r.reason
  return 'Windows IP Configuration\n\nDHCP ACK  '+p.ip+(r.source?'  (szerver: '+r.source+(r.relay?', relay: '+r.relay:'')+')':'')+'\nEthernet adapter Ethernet 0:\n   IPv4 Address. . . . . . . . . . . : '+p.ip+'\n   Subnet Mask . . . . . . . . . . . : '+p.mask+'\n   Default Gateway . . . . . . . . . : '+(p.gw||'—')+'\n   DNS Servers . . . . . . . . . . . : '+(p.dns||'—')
 }
 if(line==='ipconfig /release'){
 if(p.dhcp)clearLease(p)
 if(!p.dhcp&&!p.ip)return 'Windows IP Configuration\n\nNo active IPv4 lease to release.'
 if(!p.dhcp)return 'Windows IP Configuration\n\nStatikus konfiguráció (DHCP nincs engedélyezve). Használd az ipconfig /renew parancsot DHCP kéréshez.'
 Object.assign(p,{ip:'',mask:'',gw:'',dns:'',domainName:'',dhcpServer:'',dhcpPool:'',viaRelay:''})
 return 'Windows IP Configuration\n\nEthernet adapter Ethernet 0:\n   IPv4 Address. . . . . . . . . . . : 0.0.0.0\n   Subnet Mask . . . . . . . . . . . : 0.0.0.0\n   Default Gateway . . . . . . . . . : —\nDHCP lease released.'
 }
 if(line==='ipconfig /flushdns')return 'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.'
 if(line==='ipconfig /renew6')return info6(s,id)
 let count=4,size=32,version=''
 if(cmd==='ping'||cmd==='tracert'){
  const args=line.split(' ').slice(1),usage=cmd+' [-4 | -6] '+(cmd==='ping'?'[-n count] [-l size] ':'[-d] ')+'<IP | domain>'
  arg=''
  for(let i=0;i<args.length;i++){
   let word=args[i]
   if(word==='-4'||word==='-6'){
    if(version&&version!==word)return usage
    version=word
   }else if(cmd==='ping'&&(word==='-n'||word==='-l')){
    let value=args[++i]
    if(!/^\d+$/.test(value)||+value>(word==='-n'?100:65500)||+value<1)return usage
    if(word==='-n')count=+value;else size=+value
   }else if(cmd==='tracert'&&word==='-d')continue
   else if(word.startsWith('-')||arg)return usage
   else arg=word
  }
  if(!arg||version==='-4'&&arg.includes(':')||version==='-6'&&ipok(arg))return usage
 }
 const stats=ok=>'Packets: Sent = '+count+', Received = '+(ok?count:0)+', Lost = '+(ok?'0 (0% loss)':count+' (100% loss)')
 if(['ping','tracert'].includes(cmd)&&version!=='-4'&&(version==='-6'||arg.includes(':')||arg==='v6.netshift.test')){
 let target=arg,q=status6(s,id)
 if(target==='v6.netshift.test'||target===site){if(!q.resolve)return 'DNS request timed out.';target=web6}
 let ok=ping6(s,id,target)
 if(cmd==='tracert'){
  const hops=ok?[...new Set([...(q.gateway&&!target.startsWith('fe80:')&&!q.addresses.includes(target)&&target!=='::1'&&target!==q.gw&&!same6(q.gua,target,q.bits)?[q.gw]:[]),target])]:[]
  return 'Tracing route to '+target+'\n'+(ok?hops.map((h,i)=>' '+(i+1)+'   '+h).join('\n')+'\nTrace complete.':' * * * Request timed out.')
 }
 return 'Pinging '+target+' with '+size+' bytes of data:\n'+Array.from({length:count},()=>ok?'Reply from '+target+': time=1ms':'Request timed out.').join('\n')+'\n'+stats(ok)
 }
 if(cmd==='nslookup'&&arg==='v6.netshift.test'){let h=status6(s,id);return h.resolve?'Server: '+h.dns+'\nAAAA: '+web6:'DNS request timed out.'}
 if(cmd==='ipconfig'){
  if(!['ipconfig','ipconfig /all'].includes(line))return 'ipconfig [/all | /release | /renew | /renew6 | /flushdns]'
  let adapter=d.wifi?'Wireless LAN adapter Wi-Fi':'Ethernet adapter Ethernet 0'
  return 'Windows IP Configuration\n\n'+(p.dhcp&&p.domainName?'Connection-specific DNS Suffix: '+p.domainName+'\n':'')+adapter+' · '+(d.link?'Connected':'Media disconnected')+'\n   DHCP Enabled. . . . . . . . . . . : '+(p.dhcp?'Yes':'No')+(p.expires?'\n   Lease expires . . . . . . . . . . : '+new Date(p.expires).toLocaleTimeString():'')+(p.leaseMsg?'\n   '+p.leaseMsg:'')+(p.dhcp&&p.dhcpServer?'\n   DHCP Server . . . . . . . . . . . : '+p.dhcpServer+(p.viaRelay?' (relay: '+p.viaRelay+')':''):'')+'\n   IPv4 Address. . . . . . . . . . . : '+(p.ip||'0.0.0.0')+'\n   Subnet Mask . . . . . . . . . . . : '+(p.mask||'0.0.0.0')+'\n   Default Gateway . . . . . . . . . : '+(p.gw||'—')+'\n   DNS Servers . . . . . . . . . . . : '+(p.dns||'—')+'\n\n'+info6(s,id)
 }
 if(cmd==='curl'){
  if(!arg)return 'curl <http://domain | IP>'
  let res=httpRequest(s,id,arg)
  if(!res.ok)return 'curl: '+res.reason
  return res.kind==='local'?'HTTP/1.1 200 OK\nServer: SRV-01 ('+res.ip+')\nTitle: '+res.page.title+'\n\n'+res.page.heading+'\n'+res.page.body:'HTTP/1.1 200 OK\nHost: '+res.host+' ('+res.ip+')'
 }
 if(cmd==='nslookup'){
  if(!arg)return 'nslookup <domain>'
  let res=resolveDNS(s,id,arg,true)
  if(res.ok)return 'Server:  '+res.server+'\nName:    '+res.name+'\nAddress: '+res.ip
  if(res.nxdomain)return 'Server:  '+res.server+'\nNXDOMAIN · A(z) '+arg+' név nem található.'
  return 'DNS request timed out.'
 }
 if(cmd==='ping'||cmd==='tracert'){
 if(!arg)return cmd+' <IP | domain>'
 let ip=arg
 if(!ipok(arg)){
  let res=resolveDNS(s,id,arg)
  if(!res.ok)return 'Could not resolve host '+arg
  ip=res.ip
 }
 let ext=externalIP(ip)
 let ok=ip==='127.0.0.1'||ip===p.ip||(ext?d.internet:d.address&&!!reach(s,ip,id))
 if(ok&&ext)logNat(s,id,'icmp',ip,1)
 let routed=!ext&&ip!==p.ip&&ip!=='127.0.0.1'&&p.mask&&!same(p.ip,ip,p.mask)&&d.gateway
 if(cmd==='tracert'&&!ext&&ok&&ip!==p.ip&&ip!=='127.0.0.1'){
 let hops=tracePath(s,ip,id)?.hops||[ip]
 return 'Tracing route to '+ip+'\n'+hops.map((h,i)=>'  '+(i+1)+'    <1 ms   '+h).join('\n')+'\nTrace complete.'
 }
 if(cmd==='tracert')return 'Tracing route to '+ip+(ip!==arg?' ['+arg+']':'')+'\n'+((ext||routed)&&d.gateway?'  1    <1 ms   '+p.gw+'\n':'')+(ok?(ext?'  2     4 ms   198.51.100.1\n  3    12 ms   ':routed?'  2     1 ms   ':'  1     1 ms   ')+ip+'\nTrace complete.':'  *   *   *  Request timed out.')
 if(ok&&id==='PC'&&(ip===plan(s.index).rows[1].host||ip===serverConf(s).ip))s.ping=true
 return 'Pinging '+ip+(ip!==arg?' ['+arg+']':'')+' with '+size+' bytes of data:\n'+Array.from({length:count},(_,i)=>ok?'Reply from '+ip+': bytes='+size+' time='+(ext?12+i:1+i%2)+'ms TTL='+(ext?61:routed?62:64):'Request timed out.').join('\n')+'\n'+stats(ok)
 }
 if(cmd==='print'){
  if(!arg)return 'print <nyomtató IP | domain> [üzenet]'
  let msg=text.trim().split(/\s+/).slice(2).join(' ')||'Parancssori tesztoldal ('+names[id]+')'
  let res=printJob(s,id,arg,'Parancssori nyomtatás',msg)
  return res.ok?'✓ Nyomtatás sikeres: '+res.printerName+' ('+res.ip+') — „'+res.job.title+'”':'Nyomtatási hiba: '+res.reason
 }
 return 'ipconfig /all   ipconfig /release   ipconfig /renew   ipconfig /flushdns   ipconfig /renew6   ping [-t]   arp -a   arp -d *   ipconfig /displaydns   ping -6   tracert   nslookup   curl   print   ssh admin@<IP>   cls'
}
function ispConfig(d,t,line,a,end){
 let port=d.ports[t.iface]
 if(t.mode.includes('if')&&port&&a[0]==='ip'&&a[1]&&'helper-address'.startsWith(a[1])){
  if(a.length!==3||!ipok(a[2]))return '% Invalid helper address'
  port.helpers??=[]
  if(!port.helpers.includes(a[2]))port.helpers.push(a[2])
  return ''
 }
 if(t.mode.includes('if')&&port&&a[0]==='no'&&a[1]==='ip'&&a[2]&&'helper-address'.startsWith(a[2])){
  if(a.length===3){delete port.helpers;return ''}
  if(a.length===4&&ipok(a[3])){
   port.helpers=(port.helpers||[]).filter(h=>h!==a[3])
   if(!port.helpers.length)delete port.helpers
   return ''
  }
  return '% Invalid helper address'
 }
 if(t.mode.includes('if')&&port&&/^ip nat (inside|outside)$/.test(line)){port.nat=end;return ''}
 if(t.mode.includes('if')&&port&&/^no ip nat (inside|outside)$/.test(line)){if(port.nat===end)delete port.nat;return ''}
 if(/^(no )?ip route /.test(line)){
 const remove=a[0]==='no',[addr,mask,...args]=a.slice(remove?3:2)
 const bad='% Invalid network, mask or next hop / exit interface.'
 if(!ipok(addr)||!ipok(mask)||!/^1*0*$/.test(num(mask).toString(2).padStart(32,'0'))||(num(addr)&~num(mask)))return bad
 let exit='',via='',distance=1
 if(args.length&&!ipok(args[0])&&args[0]!=='dhcp'){
  let name=args.shift()
  if(/^[a-z]+$/.test(name)&&args.length)name+=args.shift()
  exit=normal(name)
  if(!d.ports[exit])return bad
 }
 if(args[0]==='dhcp'&&mask==='0.0.0.0')via=args.shift()
 else if(ipok(args[0])){
  via=args.shift()
  if(!remove&&(+via.split('.')[0]===0||+via.split('.')[0]>=224))return bad
  if(!remove&&Object.values(d.ports).some(p=>p.ip===via))return '% Invalid next hop address (this router)'
 }else if(exit){via=exit;exit=''}
 const explicitDistance=args.length===1&&/^\d+$/.test(args[0])
 if(explicitDistance)distance=+args.shift()
 if(args.length||(!via&&(!remove||explicitDistance))||distance<1||distance>254)return bad
 const keep=q=>{
  if(q.addr!==addr||q.mask!==mask)return true
  if(remove&&!via)return false
  if(q.via!==via||(q.exit||'')!==exit)return true
  return (remove?explicitDistance:true)&&distance!==(q.distance||1)
 }
 const entries=staticRoutes(d).filter(keep)
 if(!remove)entries.push({addr,mask,via,...(exit?{exit}:{}),...(distance>1?{distance}:{})})
 const primary=entries.find(q=>q.mask==='0.0.0.0'&&!q.distance&&!q.exit)
 d.route=primary?.via||''
 d.routes=entries.filter(q=>q!==primary)
 return ''
 }
 const acl=configureAcl(d,line)
 if(acl!==undefined)return acl
 if(/^(no )?ip nat inside source list \d+ (interface|int) (g|gi|gig|gigabitethernet) ?0\/[012] overload$/.test(line)){
  const id=String(+a[a.indexOf('list')+1])
  if(!(+id>=1&&+id<=99||+id>=1300&&+id<=1999))return '% Invalid standard ACL'
  const exit=normal(a.slice(a.indexOf('list')+3,-1).join(''))
  if(!d.ports[exit])return '% Invalid interface'
  if(a[0]!=='no'){d.overload=id;d.overloadPort=exit}
  else if(d.overload===id&&(d.overloadPort||'Gi0/1')===exit){d.overload='';delete d.overloadPort}
  return ''
 }
 if(/^(no )?ip dhcp excluded-address /.test(line)){
 if(![1,2].includes(a.length-a.indexOf('excluded-address')-1))return '% Invalid address range'
 let first=a[a.indexOf('excluded-address')+1]
 if(!ipok(first)||!ipok(end)||num(first)>num(end))return '% Invalid address range'
 let ranges=[...(d.excludes||[]),d.exclude].filter(pair=>pair&&(pair[0]!==first||pair[1]!==end))
 if(a[0]!=='no')ranges.push([first,end])
 d.exclude=ranges.pop();d.excludes=ranges;return ''
 }
 if(line.startsWith('no ip dhcp pool ')&&a.length===5){
 if(d.pool?.name===end)delete d.pool
 if(d.pools4)delete d.pools4[end]
 t.mode='config';return ''
 }
 if(line.startsWith('ip dhcp pool ')&&a.length===4){
 if(!/^[a-z0-9_-]+$/.test(end)||end in Object.prototype)return '% Invalid pool name'
 if(d.pool?.name!==end){
 d.pools4??={}
 if(d.pool)d.pools4[d.pool.name]=d.pool
 d.pool=d.pools4[end]||{name:end}
 delete d.pools4[end]
 }
 t.mode='dhcp-config';t.pool4=end;return ''}
 if(t.mode==='dhcp-config'){
 let pool=t.pool4&&d.pool?.name!==t.pool4?d.pools4?.[t.pool4]:d.pool
 if(!pool){t.mode='config';return '% Pool not found.'}
 if(line==='no lease'){delete pool.seconds;return ''}
 if(a[0]==='lease'){
  const [days,hours=0,minutes=0]=a.slice(1).map(Number)
  if(a.length<2||a.length>4||!a.slice(1).every(w=>/^\d+$/.test(w))||days>365||hours>23||minutes>59)return '% lease days [hours [minutes]]'
  const ttl=(days*24+hours)*3600+minutes*60
  if(!ttl)return '% Minimum lease: 1 minute'
  pool.seconds=ttl;return ''
 }
 if(/^no (network|default-router|dns-server|domain-name)$/.test(line)){
  if(end==='network'){delete pool.net;delete pool.mask}
  else delete pool[{'dns-server':'dns','default-router':'gw','domain-name':'domainName'}[end]]
  return ''
 }
 if(a.length===3&&a[0]==='network'&&ipok(a[1])&&ipok(a[2])){
 if(!/^1+0{2,}$/.test(num(a[2]).toString(2).padStart(32,'0'))||(num(a[1])&~num(a[2]))!==0)return '% Invalid subnet or mask'
 pool.net=a[1];pool.mask=a[2];return ''}
 if(a.length===2&&a[0]==='default-router'&&ipok(end)){pool.gw=end;return ''}
 if(a.length===2&&a[0]==='dns-server'&&ipok(end)){pool.dns=end;return ''}
 if(a.length===2&&a[0]==='domain-name'&&/^[a-z0-9.-]+$/.test(end)){pool.domainName=end;return ''}
 }
}

export function checks(s){
 let {rows:[a,b,c],dual}=plan(s.index),{SW1:x,SW2:y,R1:r}=s.devices,sw=y?[x,y]:[x],ds=[x,...(y?[y]:[]),r],rs=network(s).rs
 let vl=sw.every(d=>[a,b,c].every(t=>!!d.vlans[t.vid]))
 let tk=(d,n)=>d.ports['Gi0/'+n].native===c.vid&&[a,b,c].every(t=>trunk(d,n,t.vid))
 let items=[
 ['VLSM-címterv',[a,b,c].every((t,i)=>s.answers[i]===t.cidr)],
 ['PC-01 IPv4-címe',diagnostics(s,'PC').address&&s.pc.mask===a.mask&&s.pc.gw===a.gw&&same(s.pc.ip,a.gw,a.mask)],
 ['VLAN-ok és access portok',vl&&access(x,1,a.vid)&&access(y||x,2,b.vid)&&[3,4,5].every(n=>access(y||x,n,a.vid))],
 ['Trunk és natív VLAN',tk(x,1)&&(!dual||tk(x,2)&&tk(y,1))],
 ['R1 alinterfészek',[a,b,c].every(t=>rs.some(q=>q.tag===t.vid&&q.ip===t.gw&&q.mask===t.mask&&q.untag===(t===c)))],
 ['Switchmenedzsment',sw.every(d=>{let p=d.ports['Vlan'+c.vid];return p?.up&&p.ip===(d===x?c.host:c.second)&&p.mask===c.mask&&d.gateway===c.gw})],
 ['Ping a PC-ről a szerverre',s.ping&&!!reach(s,b.host)],
 ['SSH a PC-ről minden eszközre',ds.every(d=>s.ssh.includes(d.id)&&reach(s,d===r?a.gw:d===x?c.host:c.second)===d.id)],
 ['Konfigurációk mentése',ds.every(d=>d.saved===running(d))],
 ['Rack és fali aljzatok',ready(s)&&s.walls.slice(0,4).every(Boolean)],
 ['Helyi hálózat · 4 gép',clients.every(id=>reach(s,b.host,id)==='SRV')],
 ['WAN, útvonal és NAT',hasWAN(s)&&r.ports['Gi0/1'].nat==='outside'&&!!r.overload&&rs.some(p=>p.nat==='inside'&&p.tag===a.vid)&&covered(r,a.host)],
 ['Webteszt · '+clients.filter(id=>s.verified[id]&&diagnostics(s,id).online).length+' / 4',clients.every(id=>s.verified[id]&&diagnostics(s,id).online)]]
 return items
}
function full(n){return n.replace(/^Gi/,'GigabitEthernet').replace(/^Fa/,'FastEthernet').replace(/^Se/,'Serial')}
export function running(d){
 let out=['hostname '+d.hostname,...run6(d)]
 if(d.rapid)out.push('spanning-tree mode rapid-pvst')
 for(const v in d.noTree)out.push('no spanning-tree vlan '+v)
 if(d.loggingSync)out.push('line console 0',' logging synchronous','!')
 if(d.ospf){
  out.push('router ospf '+d.ospf.pid)
  if(d.ospf.rid)out.push(' router-id '+d.ospf.rid)
  for(const n of d.ospf.nets)out.push(' network '+n.ip+' '+n.wild+' area '+n.area)
  out.push('!')
 }
 for(let [v,k] of Object.entries(d.priority||{}))out.push('spanning-tree vlan '+v+' priority '+k)
 if(!router(d))for(let [v,name] of Object.entries(d.vlans))if(v!=='1')out.push('vlan '+v,' name '+name,'!')
 for(let [n,p] of Object.entries(d.ports)){
 if(JSON.stringify(p)===JSON.stringify(port())&&n.startsWith('Fa'))continue
 out.push('interface '+full(n),...portLines(p))
 for(const timer of ['hello','dead'])if(p[timer])out.push(' ip ospf '+timer+'-interval '+p[timer])
 if(p.desc)out.push(' description '+p.desc)
 if(p.tag)out.push(' encapsulation dot1Q '+p.tag+(p.untag?' native':''))
 if(p.mode==='trunk'||p.native!==1||p.allow!=='all'){
 if(p.native!==1)out.push(' switchport trunk native vlan '+p.native)
 if(p.allow!=='all')out.push(' switchport trunk allowed vlan '+p.allow)}
 if(p.access!==1)out.push(' switchport access vlan '+p.access)
 if(p.mode!=='dynamic auto')out.push(' switchport mode '+p.mode)
 out.push(...iface6(p))
 if(p.nat)out.push(' ip nat '+p.nat)
 for(let h of p.helpers||[])out.push(' ip helper-address '+h)
 if(p.ispDhcp)out.push(' ip address dhcp')
 else if(p.ip)out.push(' ip address '+p.ip+' '+p.mask)
 if(p.clock)out.push(' clock rate '+p.clock)
 if(!p.up)out.push(' shutdown')
 out.push('!')
 }
 for(let q of d.routes||[])out.push('ip route '+q.addr+' '+q.mask+' '+(q.exit?q.exit+' ':'')+q.via+(q.distance?' '+q.distance:''))
 if(d.route)out.push('ip route 0.0.0.0 0.0.0.0 '+d.route)
 for(let q of accessRules(d))out.push('access-list '+q.id+' '+q.action+' '+q.addr+' '+q.wild)
 if(d.overload)out.push('ip nat inside source list '+d.overload+' interface '+full(d.overloadPort||'Gi0/1')+' overload')
 for(let pair of [...(d.excludes||[]),d.exclude].filter(Boolean))out.push('ip dhcp excluded-address '+pair.join(' '))
 for(let p of [d.pool,...Object.values(d.pools4||{})].filter(Boolean)){
 out.push('ip dhcp pool '+p.name)
 if(p.net)out.push(' network '+p.net+' '+p.mask)
 if(p.gw)out.push(' default-router '+p.gw)
 if(p.dns)out.push(' dns-server '+p.dns)
 if(p.domainName)out.push(' domain-name '+p.domainName)
 if(p.seconds)out.push(' lease '+Math.floor(p.seconds/86400)+' '+Math.floor(p.seconds/3600)%24+' '+Math.floor(p.seconds/60)%60)
 out.push('!')
 }
 if(d.gateway)out.push('ip default-gateway '+d.gateway)
 return out.join('\n')+'\nend'
}
function show(s,d,t){
 if(t==='ip ospf neighbor'||t==='ip ospf neighbors')return neighbors(s,d.id)
 if(t==='arp'||t==='ip arp')return arpTable(s,d.id)
 if(/^mac[ -]address[ -]table( dynamic)?$/.test(t))return macTable(s,d.id)
 if(t==='logging')return (s.live?.events||[]).filter(e=>e.id===d.id).slice().reverse().map(e=>new Date(e.time).toLocaleTimeString('hu-HU')+' '+e.text).join('\n')||'No messages.'
 if(t==='interfaces counters')return Object.keys(d.ports).map(n=>n+' '+counters(s,d.id+':'+n)).join('\n')
 if(/^(standby|spanning-tree|etherchannel|lacp|pagp)/.test(t))return reports(network(s),d,t)??'% Invalid show command'
 let ports=Object.entries(d.ports),l=t.split(' '),m=match
 if(t.startsWith('ipv6'))return show6(s,d,t)
 if(m(t,'interfaces'))return ports.map(([n])=>show(s,d,'interfaces '+n.toLowerCase())).join('\n\n')
 if(m(t,'ip interface'))return ports.map(([n])=>show(s,d,'ip interface '+n.toLowerCase())).join('\n\n')
 if(m(t,'interfaces description'))return 'Interface    Status    Protocol    Description\n'+ports.map(([n,p])=>{
  let active=up(s,d,n)
  return n.padEnd(13)+(active?'up':p.up?'down':'admin down').padEnd(11)+(active?'up':'down').padEnd(12)+p.desc
 }).join('\n')
 if(l.length>=3&&'running-config'.startsWith(l[0])&&'interface'.startsWith(l[1])){
  let n=normal(l.slice(2).join(''))
  if(!d.ports[n])return '% Invalid interface'
  let rows=running(d).split('\n'),idx=rows.indexOf('interface '+full(n))
  return idx===-1?'interface '+full(n)+'\n!':rows.slice(idx,rows.indexOf('!',idx)+1).join('\n')
 }
 if(!router(d)&&m(t,'interfaces switchport'))return ports.filter(([n])=>!svi(n)).map(([n])=>show(s,d,'interfaces '+n.toLowerCase()+' switchport')).join('\n\n')
 if(!router(d)&&/^vlan id \d+$/.test(t)){
  const id=+l[2]
  return d.vlans[id]?show(s,d,'vlan brief').split('\n').filter((row,i)=>!i||parseInt(row)===id).join('\n'):'% VLAN not found'
 }
 if(m(t,'running-config'))return 'Building configuration...\n'+running(d)
 if(m(t,'startup-config'))return d.saved||'% Non-volatile configuration memory is not present'
 if(router(d)&&m(t,'dhcp lease'))return ports.filter(([,p])=>p.ispDhcp).map(([n,p])=>full(n)+' · '+(p.ip?'BOUND · '+p.ip+' '+p.mask+'\nDefault gateway '+ispGateway+' · DNS 1.1.1.1':'Waiting for DHCP')).join('\n')||'No DHCP lease.'
 if(m(t,'ip interface brief'))return 'Interface              IP-Address      OK? Method Status                 Protocol\n'+ports.map(([n,p])=>{
  let w=wire(s,d.id+':'+n),st=state(s,w),isUp=up(s,d,n)
  let stTxt=!p.up?'administratively down':(isUp||st==='CLOCK')?'up':'down'
  let prTxt=isUp?'up':st==='CLOCK'?'down (no clock rate)':'down'
  return n.padEnd(23)+(p.ip||'unassigned').padEnd(16)+'YES '+(p.ispDhcp?'DHCP   ':'manual ')+stTxt.padEnd(23)+prTxt
 }).join('\n')
 if(router(d)&&'controllers'.startsWith(l[0])&&l[1]){
  let n=normal(l.slice(1).join('')),p=d.ports[n]
  if(p&&n.startsWith('Se')){
   let w=wire(s,d.id+':'+n),dce=dceEnd(s,w),myKey=d.id+':'+n
   let role=!w?'No serial cable attached':dce===myKey?'DCE V.35, '+(p.clock?'clock rate '+p.clock:'no clock (set clock rate 64000)'):'DTE V.35'+(dce?' (DCE: '+label(dce)+')':'')
   return 'Interface '+full(n)+'\nHardware is PowerQUICC MPC860 (HWIC-2T)\n'+role
  }
 }
 if(l.length>=3&&'ip'.startsWith(l[0])&&'interfaces'.startsWith(l[1])&&!'brief'.startsWith(l[2])){
  let n=normal(l.slice(2).join('')),p=d.ports[n]
  if(p)return full(n)+' is '+(!p.up?'administratively down':up(s,d,n)?'up':'down')+', line protocol is '+(up(s,d,n)?'up':'down')+'\n  Internet address is '+(p.ip?p.ip+'/'+prefix(p.mask):'unassigned')+'\n  Helper address is '+(p.helpers?.length?p.helpers.join(', '):'not set')+(p.nat?'\n  IP NAT: '+p.nat:'')
 }
 if(!router(d)&&(/^vl(an?)?$/.test(t)||m(t,'vlan brief')))return 'VLAN Name                   Status    Ports\n'+Object.entries(d.vlans).map(([v,name])=>v.padEnd(5)+name.padEnd(23)+'active    '+ports.filter(([n,p])=>!svi(n)&&p.mode!=='trunk'&&p.access==v).map(([n])=>n).join(', ')).join('\n')
 if(!router(d)&&m(t,'interfaces trunk'))return 'Port      Mode    Encapsulation  Status     Native vlan\n'+ports.filter(([n,p])=>p.mode==='trunk'&&up(s,d,n)).map(([n,p])=>n.padEnd(10)+'on      802.1q         trunking   '+p.native+'\n          Vlans allowed: '+p.allow).join('\n')
 if(!router(d)&&m(t,'interfaces status'))return 'Port      Status          Vlan\n'+ports.filter(([n])=>!svi(n)).map(([n,p])=>n.padEnd(10)+(s.live?.err[d.id+':'+n]?'err-disabled':up(s,d,n)?'connected':p.up?'notconnect':'disabled').padEnd(16)+(p.mode==='trunk'?'trunk':p.access)+'  '+portInfo(s,d.id+':'+n)).join('\n')
 if(router(d)&&m(t,'ip nat translations'))return 'Pro  Inside global          Inside local           Outside local          Outside global\n'+translations(s,d.id).map(q=>q.proto.padEnd(5)+('198.51.100.2:'+q.port).padEnd(23)+(q.ip+':'+q.port).padEnd(23)+(q.external+':'+q.to).padEnd(23)+q.external+':'+q.to).join('\n')
 if(router(d)&&m(t,'ip nat statistics'))return 'Total active translations: '+translations(s,d.id).length+'\nOutside interfaces: '+ports.filter(([n,p])=>p.nat==='outside').map(([n])=>n).join(', ')+'\nInside interfaces: '+ports.filter(([n,p])=>p.nat==='inside').map(([n])=>n).join(', ')
 if(router(d)&&m(t,'ip dhcp pool'))return [d.pool,...Object.values(d.pools4||{})].filter(Boolean).map(q=>'Pool '+q.name+'    '+(q.net||'unconfigured')+' '+(q.mask||'')+'    Gateway '+(q.gw||'—')+'    DNS '+(q.dns||'—')).join('\n')||'No DHCP pools.'
 if(router(d)&&m(t,'ip dhcp binding'))return 'IP address         Client ID\n'+allEndpoints.filter(id=>present(s,id)&&client(s,id).dhcp&&client(s,id).ip&&ports.some(([,p])=>p.ip&&p.ip===client(s,id).dhcpServer)).map(id=>client(s,id).ip.padEnd(19)+names[id]).join('\n')
 if(router(d)&&/^(ip )?access-lists?( \d+)?$/.test(t)){
  let entries=accessRules(d),id=l.at(-1),ids=[...new Set(entries.map(q=>q.id))]
  return ids.filter(k=>!/^\d+$/.test(id)||id===k).map(k=>'Standard IP access list '+k+'\n'+entries.filter(q=>q.id===k).map((q,i)=>' '+10*(i+1)+' '+q.action+' '+q.addr+' '+q.wild).join('\n')).join('\n')
 }
 if(t==='ip route ospf'||m(t,'ip route')||/^ip (?:ro|rou|rout|route) (static|connected|[\d.]+)$/.test(t)){
  if(!router(d))return 'Default gateway is '+(d.gateway||'not set')
  const active=ports.filter(([n,p])=>up(s,d,n)&&p.ip).map(([n,p])=>({...p,n}))
  let selected=new Map()
  for(let q of staticRoutes(d).concat(learnedRoutes(s,network(s).rs,d.id)).filter(q=>activeVia(active,q)).sort(routeOrder)){
   const key=q.addr+'/'+prefix(q.mask)
   if(!selected.has(key))selected.set(key,[q])
   else if((selected.get(key)[0].distance||1)===(q.distance||1))selected.get(key).push(q)
  }
  let filter=l[2],connected=active.filter(p=>!ipok(filter)||same(p.ip,filter,p.mask)),routes=[...selected.values()].flat()
  if(ipok(filter)){
   const best=routes.find(q=>same(q.addr,filter,q.mask))
   routes=connected.length||!best?[]:routes.filter(q=>q.mask===best.mask&&q.addr===best.addr)
  }
  if(filter==='static'||filter==='ospf'){
   connected=[]
   routes=routes.filter(q=>!!q.ospf===(filter==='ospf'))
  }
  if(filter==='connected')routes=[]
  if(filter&&!ipok(filter)&&!['static','connected','ospf'].includes(filter))return '% Invalid IPv4 address'
  if(ipok(filter)&&!connected.length&&!routes.length)return '% Network not in table'
  return 'Codes: C - connected, L - local, S - static, O - OSPF, * - candidate default\n'
   +routes.map(q=>(q.ospf?'O    ':q.mask==='0.0.0.0'?'S*   ':'S    ')+q.addr+'/'+prefix(q.mask)+' ['+(q.distance||1)+'/'+(q.cost||0)+'] '+(q.via==='dhcp'?'via '+ispGateway+' (DHCP)':ipok(q.via)?'via '+q.via+(q.exit?', '+full(q.exit):''):'is directly connected, '+full(q.via))+'\n').join('')
   +connected.map(p=>'C    '+dotted(num(p.ip)&num(p.mask))+'/'+prefix(p.mask)+' is directly connected, '+full(p.n)+'\nL    '+p.ip+'/32 is directly connected, '+full(p.n)).join('\n')
 }
 if(m(t,'cdp neighbors')){
 let eff=resolveEffCables(s)
 let links=eff.filter(w=>s.devices[dev(w.a)]&&s.devices[dev(w.b)]).map(({a,b})=>[dev(a),portname(a),dev(b),portname(b)])
 return 'Device ID    Local Intrfce    Port ID\n'+links.filter(([a,b,c,e])=>s.devices[c]&&up(s,s.devices[a],b)&&(a===d.id||c===d.id)).map(([a,b,c,e])=>a===d.id?c.padEnd(13)+b.padEnd(17)+e:a.padEnd(13)+e.padEnd(17)+b).join('\n')
 }
 if('interfaces'.startsWith(l[0])&&l[1]){
 let detail='switchport'.startsWith(l.at(-1))&&l.length>2
 let n=normal(l.slice(1,detail?-1:undefined).join('')),p=d.ports[n]
 if(detail&&(router(d)||svi(n)))return '% Not a switchport'
 if(p){
  let w=wire(s,d.id+':'+n),st=state(s,w),isUp=up(s,d,n),dce=dceEnd(s,w)
  let serInfo=n.startsWith('Se')&&w?'\nSerial mode: '+(dce===d.id+':'+n?'DCE (clock rate: '+(p.clock||'NOT SET — run clock rate 64000')+')':'DTE'+(dce?' (DCE: '+label(dce)+')':'')):''
  return full(n)+' is '+(!p.up?'administratively down':(isUp||st==='CLOCK')?'up':'down')+', line protocol is '+(isUp?'up':st==='CLOCK'?'down (no clock rate on DCE)':'down')+'\n'+(s.live&&!detail&&!svi(n)?'  '+portInfo(s,d.id+':'+n)+'\n  '+counters(s,d.id+':'+n)+'\n':'')+(p.desc?'Description: '+p.desc+'\n':'')+(svi(n)||router(d)?'Internet address: '+(p.ip?p.ip+'/'+prefix(p.mask):'unassigned')+(p.helpers?.length?'\nHelper address: '+p.helpers.join(', '):'')+serInfo:'Administrative Mode: '+p.mode+'\nAccess Mode VLAN: '+p.access+'\nTrunking Native Mode VLAN: '+p.native+'\nTrunking VLANs Enabled: '+p.allow)
 }
 }
 if(m(t,'version'))return 'NetShift IOS simulator • '+(router(d)?'Router':'Catalyst switch')+' • lab subset 1.0'
 return '% Ismeretlen lekérdezés. Írd be: show ?'
}
let match=(text,pattern)=>{let a=text.split(' '),b=pattern.split(' ');return a.length===b.length&&a.every((t,i)=>t&&b[i].startsWith(t))}
function normal(n){return n.replace(/^(g|gi|gig|giga|gigabitethernet)(?=\d)/i,'Gi').replace(/^(f|fa|fast|fastethernet)(?=\d)/i,'Fa').replace(/^(s|se|ser|serial)(?=\d)/i,'Se').replace(/^vl(an?)?(?=\d)/i,'Vlan')}
let vid=n=>/^\d+$/.test(n)&&+n>=1&&+n<=4094
export function session(id='PC',ssh=false){return {id,ssh,mode:'',iface:'',vlan:0,copy:false}}
export function prompt(s,t){
 if(t.confirm)return t.confirm==='erase'?'Erase startup-config? [confirm] ':'Proceed with reload? [confirm] '
 if(t.copy)return 'Destination filename [startup-config]? '
 if(t.id==='PC')return 'C:\\Users\\Diak> '
 return (s.devices[t.id]?.hostname||t.id)+((t.mode.startsWith('config')||t.mode==='dhcp-config')?'('+t.mode+')':'')+(t.mode?'#':'>')+' '
}
export function recoverStartup(s,d){
 if(d.saved===running(d)){saveStartup(d,running);return}
 // Import a text-only legacy startup config using an isolated simulated console.
 const base=makeDevice(d.id),t={...session(d.id),mode:'config',laptop:'LT1'}
 const tmp={...s,live:null,devices:{...s.devices,[d.id]:base},cables:[{a:'LT1:COM',b:d.id+':CON',type:'con'}]}
 for(const line of d.saved.split('\n')){
  if(line==='!'){t.mode='config';continue}
  if(!line.startsWith(' '))t.mode='config'
  cli(tmp,t,line)
 }
 d.startup=base
}
export function cli(s,t,input){
 const result=command(s,t,input)
 if(!s.live&&t.id!=='PC'&&s.devices[t.id]?.id.startsWith('R'))updateISP(s,labNow(),effectivePeer(s,'ISP:LAN'))
 if(s.live&&t.id!=='PC'&&/^(?:no )?(?:ip add\w*\b|sh(?:ut(?:down)?)?|speed|duplex|reload|spanning-tree|channel-group|default interface)\b/i.test(input.trim()))advance(s)
 return result
}
function command(s,t,input){
 let raw=input.trim().replace(/\s+/g,' '),line=raw.toLowerCase(),a=line.split(' '),end=a.at(-1),d=s.devices[t.id],m=p=>match(line,p)
 const invalid='% Invalid input detected.  ? = súgó'
 if(t.id!=='PC'&&!d)return '% Az eszköz már nincs a rackben.'
 if(s.live?.boot[t.id])return bootText(s,t.id)
 if(!powered(s,t.id==='PC'?t.client||'PC':t.id))return '% Nincs áramellátás.'
 if(t.id!=='PC'&&!t.ssh&&(!t.laptop||consoleDevice(s,t.laptop)!==t.id))return '% Nincs konzolkapcsolat. Kösd a laptop COM portját a kiválasztott eszköz CON portjához.'
 if(t.ssh&&reach(s,t.destination,t.client||'PC')!==t.id){Object.assign(t,session());return 'SSH: a hálózati kapcsolat megszakadt.'}
 if(t.confirm){
  const op=t.confirm;delete t.confirm
  if(line&&line!=='yes')return 'Cancelled.'
  if(op==='erase'){delete d.startup;d.saved='';return 'Erase complete.'}
  restart(s,d.id);t.mode='';t.iface='';delete t.range
  return 'System restart · '+bootText(s,d.id)
 }
 if(t.copy){
 t.copy=false;if(line&&line!=='startup-config')return '% Mentés megszakítva.'
 saveStartup(d,running);return 'Building configuration...\n[OK]'}
 if(!line||line==='!')return ''
 if(t.id==='PC'){
 if(a[0]!=='ssh')return pcCmd(s,t.client||'PC',raw)
 if(a[0]==='ssh'){
 if(a.length<2)return 'ssh admin@<IP>    ssh -l admin <IP>'
 if(!((a.length===2&&(!end.includes('@')||end.startsWith('admin@')))||(a.length===4&&a[1]==='-l'&&a[2]==='admin')))return 'Access denied. Laborfelhasználó: admin'
 let id=reach(s,end.split('@').at(-1),t.client||'PC')
 if(!s.devices[id])return 'SSH: a cél nem érhető el. Ellenőrizd az IP-címet és a hálózati útvonalat.'
 if((!t.client||t.client==='PC')&&!s.ssh.includes(id))s.ssh.push(id)
 Object.assign(t,session(id,true),{destination:end.split('@').at(-1)});return 'SSH-2.0  •  '+id+'  •  admin\nHitelesítve a labor előre telepített SSH-kulcsával.'}
 }
 let cfg=(t.mode.startsWith('config')||t.mode==='dhcp-config')
 if((cfg||t.mode==='priv')&&line.startsWith('do ')){
  let subRaw=raw.slice(3).trim(),subL=subRaw.toLowerCase()
  if(match(subL,'write memory')||match(subL,'copy running-config startup-config')||subL==='wr'||subL==='write'||subL==='wr m'||subL==='wr mem'){
   saveStartup(d,running);return 'Building configuration...\n[OK]'
  }
  return cli(s,{...t,mode:'priv'},subRaw)
 }
 if(line.endsWith('?')||line==='help'){
 const prefix=line.slice(0,-1).trim()
 if(/^sh\w* ip$/.test(prefix))return 'interface brief   interface <port>   route [connected | static | IPv4]'+(router(d)?'   dhcp pool   dhcp binding   nat translations   nat statistics   access-lists':'')
 if(/^sh\w* ipv6$/.test(prefix))return 'interface brief   interface <port>   neighbors   route   dhcp binding   dhcp pool'
 if(/^int\w*$/.test(prefix))return Object.keys(d.ports).join('   ')+(router(d)?'':'   vlan <1-4094>   range   port-channel')
 if(t.mode==='dhcp-config')return 'network <IPv4> <mask>   default-router <IPv4>   dns-server <IPv4>   domain-name <name>   lease days [hours [minutes]]   no   exit   end'
 if(t.mode==='config-dhcpv6')return 'address prefix <IPv6/length>   dns-server <IPv6>   domain-name <name>   lease days [hours [minutes]]   no   exit   end'
 if(!router(d)&&prefix.startsWith('sw'))return 'switchport mode access | trunk   switchport access vlan <id>   switchport trunk native vlan <id>   switchport trunk allowed vlan [add | remove | except] <list> | all | none'
 if(prefix==='ip address'&&router(d))return 'dhcp   <IPv4> <mask>'
 if(prefix.startsWith('ip route'))return 'ip route <network> <mask> <next-hop | interface [next-hop] | dhcp> [distance 1-254]'
 if(prefix==='ping')return 'ping <IPv4> [source IP | interface] [repeat 1-100]   ping ipv6 <IPv6> [source interface] [repeat 1-100]'

 if(line.startsWith('sh'))return 'show dhcp lease | logging | interfaces counters | interfaces [port] | ip arp | mac address-table | ip ospf neighbor | interfaces description | spanning-tree | etherchannel summary | lacp neighbor | pagp neighbor | standby brief | running-config | startup-config | ip interface brief | ip interface <port> | ip route | cdp neighbors | version | ip dhcp pool | ip dhcp binding | ip nat translations | ip nat statistics | access-lists | ipv6 interface brief | ipv6 route | ipv6 dhcp binding | ipv6 neighbors'+(router(d)?'':' | vlan brief | interfaces trunk | interfaces status | interfaces <port> switchport')
 return !t.mode?'enable   show ?   ping   exit':!cfg?'configure terminal   show ?   ping   copy running-config startup-config   write memory   disable   exit':'interface   hostname   shutdown   no shutdown   ip address   do show ?   exit   end\n'+(router(d)?'encapsulation dot1Q <VLAN> [native]   ip helper-address <IP>   ip nat inside / outside   ip route   access-list   ip dhcp pool   network   default-router   dns-server   ipv6 address   ipv6 unicast-routing   ipv6 nd   ipv6 dhcp pool   ipv6 dhcp server   standby <group> ip / priority / preempt':'channel-group <id> mode active / passive / desirable / auto   spanning-tree vlan <vid> root primary   vlan   name   switchport mode access / trunk   switchport access vlan   switchport trunk native vlan   switchport trunk allowed vlan   ip default-gateway')
 }
 if(!cfg&&a[0]==='ping'&&(a[1]==='ipv6'||a[1]?.includes(':'))){
 if(a[1]==='ipv6')a.splice(1,1)
 if(parse6(a[1])===null)return '% Hibás IPv6-cím.'
 let source='',repeat=5
 for(let i=2;i<a.length;i+=2){
  if(a[i]==='source'&&a[i+1])source=normal(a[i+1])
  else if(a[i]==='repeat'&&/^\d{1,3}$/.test(a[i+1])&&+a[i+1]>0&&+a[i+1]<=100)repeat=+a[i+1]
  else return invalid
 }
 const ok=ping6(s,t.id,a[1],source)
 return (ok?'!':'.').repeat(repeat)+'\nSuccess rate is '+(ok?100:0)+' percent ('+(ok?repeat:0)+'/'+repeat+')'
 }
 if(!cfg&&['ping','traceroute','trace'].includes(a[0])){
 if(a[0]==='ping'&&a[1]==='ip')a.splice(1,1)
 let ip=a[1],source='',repeat=5
 for(let i=2;i<a.length;i+=2){
  if(a[i]==='source'&&a[i+1])source=a[i+1]
  else if(a[i]==='repeat'&&/^\d{1,3}$/.test(a[i+1])&&+a[i+1]>0&&+a[i+1]<=100)repeat=+a[i+1]
  else return invalid
 }
 if(!ipok(ip))ip=publicSite(ip)?.ip||ip
 if(!ipok(ip))return '% Hibás IPv4-cím.'
 let path=tracePath(s,ip,t.id,source)
 const ext=routerInternet(s,t.id,ip)
 const ok=!!path||ext&&(!source||network(s).rs.some(q=>q.id===t.id&&(q.ip===source||q.n===normal(source))))
 if(a[0]!=='ping')return 'Tracing the route to '+ip+'\n'+(ok?(path?.hops||[...new Set(['198.51.100.1',ip])]).map((v,i)=>' '+(i+1)+'   '+v+'  1 ms').join('\n'):' * * *')
 return 'Sending '+repeat+', 100-byte ICMP Echos to '+ip+'\n'+(ok?'!':'.').repeat(repeat)+'\nSuccess rate is '+(ok?100:0)+' percent ('+(ok?repeat:0)+'/'+repeat+')'
 }
 if(m('exit')||line==='logout'){
 delete t.range
 if(!cfg){Object.assign(t,session());return 'Connection closed.'}
 t.mode=t.mode==='config'?'priv':'config';return ''}
 if(!cfg){
 if(m('enable')){t.mode='priv';return ''}
 if(m('disable')){t.mode='';return ''}
 if('show'.startsWith(a[0])&&a[1]){
 if(!t.mode&&('running-config'.startsWith(a[1])||'startup-config'.startsWith(a[1])))return '% Privileged EXEC szükséges: enable'
 let [query,filter,...rest]=a.slice(1).join(' ').split(/\s*\|\s*/)
 if(rest.length||filter==='')return invalid
 return showFilter(show(s,d,canonicalShow(query)),filter)}
 if(t.mode==='priv'){
 if(line==='clear counters'){
  if(s.live)for(const k of Object.keys(s.live.stats))if(dev(k)===d.id)delete s.live.stats[k]
  return ''
 }
 if(line==='clear arp-cache'||line==='clear ip arp'){if(s.live)delete s.live.arp[d.id];return ''}
 if(line==='clear mac address-table dynamic'){if(s.live)delete s.live.mac[d.id];return ''}
 if(s.live&&(line==='reload'||line==='write erase'||line==='erase startup-config')){
  t.confirm=line==='reload'?'reload':'erase'
  return t.confirm==='reload'&&d.saved!==running(d)?'Unsaved configuration will be lost. Enter = confirm, no = cancel.':'Enter = confirm, no = cancel.'
 }
 if(router(d)&&line==='clear ip nat translation *'){s.translations=(s.translations||[]).filter(q=>(q.router||'R1')!==d.id);return ''}
 if(m('configure terminal')){t.mode='config';return 'Enter configuration commands, one per line. End with CNTL/Z.'}
 if(m('copy running-config startup-config')){t.copy=true;return ''}
 if(m('write memory')||line==='wr'||line==='write'||line==='wr m'||line==='wr mem'){saveStartup(d,running);return 'Building configuration...\n[OK]'}
 }return invalid}
 if(m('end')){delete t.range;t.mode='priv';return ''}
 if(/^(?:no )?sp(?:an)? /.test(line))line=line.replace(/\bsp(?:an)? /,'spanning-tree ')
 if(/^(?:no )?chan(?:nel)?-g(?:r(?:o(?:u)?)?)? /.test(line))line=line.replace(/chan[\w-]+ /,'channel-group ')
 if(/^line con(?:sole)? 0$/.test(line)){t.mode='config-line';return ''}
 if(/^(no )?logging synchronous$/.test(line)){d.loggingSync=!line.startsWith('no');return ''}
 if(router(d)){const out=ospfCommand(d,t,line,ipok);if(out!==undefined)return out}
 if(!t.range&&t.mode==='config-if'&&/^(Gi|Fa)/.test(t.iface)&&!sub(t.iface)&&/^(no )?(speed|duplex)\b/.test(line)){
  const p=d.ports[t.iface],key=a[0]==='no'?a[1]:a[0]
  if(a[0]==='no'||end==='auto'){delete p[key];return ''}
  if(key==='speed'&&['10','100','1000'].includes(end)&&!(end==='1000'&&(t.iface.startsWith('Fa')||p.duplex==='half')))p.speed=+end
  else if(key==='duplex'&&['half','full'].includes(end)&&!(end==='half'&&p.speed===1000))p.duplex=end
  else return invalid
  return ''
 }
 const ext=extension(d,t,line,normal,ipok,(n,cmd=raw)=>command(s,{...t,range:null,mode:'config-if',iface:n},cmd))
 if(ext!==undefined)return ext
 let v6=cfg6(d,t,line);if(v6!==undefined)return v6
 if(router(d)){let result=ispConfig(d,t,line,a,end);if(result!==undefined)return result}
 if(/^def(?:ault)? int(?:erface)? /.test(line)){
  const n=normal(a.slice(2).join(''))
  if(!d.ports[n])return '% Invalid interface'
  d.ports[n]=port(sub(n)||(!router(d)&&!svi(n)))
  delete t.range;t.mode='config';return ''
 }
 if(a.length===2&&a[0]==='no'&&'hostname'.startsWith(a[1])){d.hostname=d.id;return ''}
 if(a.length===2&&'hostname'.startsWith(a[0])&&/^[a-z0-9][a-z0-9_.-]{0,62}$/.test(end)){d.hostname=raw.split(' ')[1];return ''}
 if(!router(d)){
 if(/^(no )?vl(?:an)? [\d, -]+$/.test(line)){
  const remove=a[0]==='no',ids=vlanSet(a.slice(remove?2:1).join(' ').replace(/\s*([,-])\s*/g,'$1'))
  if(!ids||remove&&ids.has(1))return '% Invalid or reserved VLAN'
  for(let id of ids)if(remove)delete d.vlans[id];else d.vlans[id]??='VLAN'+String(id).padStart(4,'0')
  delete t.range;t.vlan=ids.size===1?[...ids][0]:0
  t.mode=!remove&&t.vlan?'config-vlan':'config';return ''
 }
 if(m('no ip default-gateway')){d.gateway='';return ''}
 if(t.mode==='config-vlan'&&m('no name')){d.vlans[t.vlan]='VLAN'+String(t.vlan).padStart(4,'0');return ''}
 if(t.mode==='config-vlan'&&'name'.startsWith(a[0])&&a.length===2){d.vlans[t.vlan]=raw.split(' ')[1];return ''}
 if(a[0]==='ip'&&a.length===3&&'default-gateway'.startsWith(a[1])&&ipok(end)){d.gateway=end;return ''}
 }
 if(a[0]==='no'&&a[1]&&'interface'.startsWith(a[1])){
 let n=normal(a.slice(2).join(''))
 if(!d.ports[n]||(!sub(n)&&!svi(n)))return '% Invalid interface'
 delete d.ports[n];t.mode='config';return ''}
 if('interface'.startsWith(a[0])&&a.length>=2){
 let n=normal(a.slice(1).join(''))
 if(!d.ports[n]){
 if(!router(d)&&svi(n)&&vid(n.slice(4)))d.ports[n]=port(false)
 else if(router(d)&&/^Gi0\/[012]\.\d+$/.test(n)&&d.ports[n.split('.')[0]])d.ports[n]=port()
 else return '% Invalid interface'}
 delete t.range;t.iface=n;t.mode=sub(n)?'config-subif':'config-if';return ''}
 if(!t.mode.includes('if'))return invalid
 let p=d.ports[t.iface]
 if(!p){t.mode='config';return '% Interface no longer exists.'}
 if(m('no shutdown')||m('shutdown')){p.up=a.length===2;return ''}
 if(t.iface.startsWith('Se')&&a.length===3&&a[0]==='clock'&&a[1]==='rate'&&/^\d+$/.test(a[2])&&+end>=300&&+end<=8000000){
  let myKey=d.id+':'+t.iface,w=wire(s,myKey),dce=dceEnd(s,w)
  if(w&&dce&&dce!==myKey)return '% This command applies only to DCE interfaces. (A DCE oldal: '+label(dce)+')'
  p.clock=Number(a[2]);return ''
 }
 if(t.iface.startsWith('Se')&&a[0]==='no'&&a[1]==='clock'&&a[2]==='rate'){delete p.clock;return ''}
 if(m('no description')){p.desc='';return ''}
 if('description'.startsWith(a[0])&&a.length>1){p.desc=raw.slice(a[0].length+1);return ''}
 if(router(d)||svi(t.iface)){
 if(sub(t.iface)&&m('no encapsulation dot1q')){p.tag=0;p.untag=false;p.ip=p.mask='';return ''}
 if(m('ip address dhcp')){
  if(!router(d)||!/^Gi0\/[012]$/.test(t.iface))return invalid
  if(!p.ispDhcp){p.ip=p.mask='';p.ispDhcp=true}
  return ''
 }
 if(m('no ip address dhcp')&&!p.ispDhcp)return ''
 if(m('no ip address dhcp')||m('no ip address')||a.length===5&&match(a.slice(0,3).join(' '),'no ip address')&&a[3]===p.ip&&end===p.mask){delete p.ispDhcp;p.ip=p.mask='';return ''}
 if(sub(t.iface)&&'encapsulation'.startsWith(a[0])&&a[1]&&'dot1q'.startsWith(a[1])&&vid(a[2])&&(a.length===3||a.length===4&&'native'.startsWith(end))){
 let native=a.length===4
 if(Object.entries(d.ports).some(([n,q])=>q!==p&&n.split('.')[0]===t.iface.split('.')[0]&&(q.tag===+a[2]||native&&q.untag)))return '% Duplicate VLAN ID or native VLAN'
 p.tag=+a[2];p.untag=native;return ''}
 if(a[0]==='ip'&&a.length===4&&'address'.startsWith(a[1])){
 if(sub(t.iface)&&!p.tag)return '% Configure encapsulation dot1Q first.'
 if(!valid(a[2],end))return '% Bad mask or host address'
 if(Object.values(d.ports).some(q=>q!==p&&q.ip&&(same(q.ip,a[2],end)||same(q.ip,a[2],q.mask))))return '% Overlapping subnet'
 delete p.ispDhcp;p.ip=a[2];p.mask=end;return ''}
 }else{
 if(m('switchport mode access')||m('switchport mode trunk')){p.mode='access'.startsWith(end)?'access':'trunk';return ''}
 let base=a.slice(0,-1).join(' ')
 if(match(base,'switchport access vlan')&&vid(end)){p.access=+end;d.vlans[p.access]??='VLAN'+end.padStart(4,'0');return ''}
 if(match(base,'switchport trunk native vlan')&&vid(end)){p.native=+end;return ''}
 if(a.length>=5&&match(a.slice(0,4).join(' '),'switchport trunk allowed vlan')){
  let op=['add','remove','except'].find(v=>v.startsWith(a[4]))||''
  const spec=a.slice(op?5:4).join(' ').replace(/\s*([,-])\s*/g,'$1')
  let result=trunkList(p.allow,op,spec)
  if(!result)return '% Invalid VLAN list'
  p.allow=result;return ''
 }
 if(m('no switchport mode')){p.mode='dynamic auto';return ''}
 if(m('no switchport access vlan')){p.access=1;return ''}
 if(m('no switchport trunk allowed vlan')){p.allow='all';return ''}
 if(m('no switchport trunk native vlan')){p.native=1;return ''}
 }
 return invalid
}

export function completion(t,text){
 let list=t.id==='PC'?['ipconfig /all','ipconfig /release','ipconfig /renew','ipconfig /flushdns','ipconfig /renew6','ping','tracert','nslookup','curl','print','ssh','cls']:(t.mode.startsWith('config')||t.mode==='dhcp-config')?['ipv6 address','ipv6 unicast-routing','ipv6 dhcp pool','ipv6 dhcp server','ipv6 nd other-config-flag','ipv6 nd managed-config-flag','interface','interface Serial0/0/0','interface Serial0/0/1','clock rate 64000','ip route','ip route 0.0.0.0 0.0.0.0','hostname','vlan','name','no shutdown','shutdown','end','exit','ip address','ip helper-address','ip default-gateway','description','switchport mode access','switchport mode trunk','switchport trunk allowed vlan','switchport trunk native vlan','switchport access vlan','encapsulation dot1Q','channel-group','interface range','interface port-channel','standby','spanning-tree vlan','spanning-tree cost','do wr','do show','do show ip route','do show ip interface brief']:['enable','disable','exit','configure terminal','copy running-config startup-config','write memory','wr','show running-config','show startup-config','show ip interface brief','show ip interface','show ip route','show ipv6 interface brief','show ipv6 route','show ipv6 dhcp binding','show interfaces trunk','show interfaces status','show vlan brief','show cdp neighbors','show etherchannel summary','show lacp neighbor','show pagp neighbor','show spanning-tree','show standby brief','ping']
 if(t.id!=='PC'){
  const cfg=t.mode.includes('config')
  list.push(...(cfg?['no description','default interface','do show running-config','do show interfaces description','do show ipv6 interface brief','ip dhcp pool','ip dhcp excluded-address','ip nat inside','ip nat outside','access-list','switchport trunk allowed vlan add','switchport trunk allowed vlan remove','switchport trunk allowed vlan except']:['show controllers','show interfaces','show interfaces description','show interfaces switchport','show ip dhcp binding','show ip dhcp pool','show ip nat statistics','show ip nat translations','show access-lists','traceroute']))
  if(t.id.startsWith('R'))list.push(cfg?'ip address dhcp':'show dhcp lease')
  if(['dhcp-config','config-dhcpv6'].includes(t.mode))list.push('network','default-router','dns-server','domain-name','address prefix')
 }
 let q=text.trimStart().toLowerCase().split(/\s+/)
 let words=list.map(x=>x.split(' ')).filter(a=>q.every((part,i)=>a[i]?.toLowerCase().startsWith(part)))
 for(let [i,part] of q.entries()){
  let exact=words.filter(a=>a[i].toLowerCase()===part)
  if(exact.length)words=exact
 }
 if(!words.length)return text
 let key=words[0].slice(0,q.length).join(' ')
 return words.every(a=>a.slice(0,q.length).join(' ')===key)?key+' ':text
}
