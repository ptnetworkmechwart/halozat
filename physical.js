import {shortage,cableKind} from './market.js'
import {wallPower,supplyArea,sameArea,maxStrips,migrateSockets} from './mains.js'
export const accessPoints=['AP1','AP2','AP3','AP4']
import {labNow} from './labClock.js'
import {initRuns,installed,runKey} from './wall.js'
export const extraUpstairs=['PC17','PC18','PC19','PC20']
export const adminRacks=[1,3,4,10,11]
export const rackNumbers=s=>[...adminRacks,2,...(isSite2(s)?[5]:[])]
export const rackLabel=n=>'Rack '+String(n).padStart(2,'0')
export const clients=['PC','PC2','PC3','PC4'],extraClients=['PC5','PC6','PC7','PC8'],floor2Clients=['PC9','PC10','PC11','PC12'],schoolClients=['PC13','PC14','PC15','PC16'],allClients=[...clients,...extraClients,...floor2Clients,...schoolClients,...extraUpstairs],phones=['PH1','PH2'],printers=['PRT1','PRT2'],allEndpoints=[...allClients,...phones,...printers],laptops=['LT1','LT2','LT3','LT4','LT5']
export const fieldLaptop='LT5',miniSwitches=['SW101','SW102','SW103','SW104']
export const isMini=id=>miniSwitches.includes(id)
export const portable=id=>id===fieldLaptop||isMini(id)
export const mobilePlace=(s,id)=>s.sandbox?.placed?.find(q=>q.targetId===id)
export const batteryDevices=[...phones,fieldLaptop]
export const miniPorts=[...Array.from({length:8},(_,i)=>'Fa0/'+(i+1)),'Gi0/1','Gi0/2']
export const wallOutlets=['F1','F2','F3','F4','F5','F6','F7','F8','E1','E2','E3','E4','E5','E6','E7','E8']
export const adminWallPorts=Array.from({length:16},(_,i)=>'A'+(i+1))
export const wallMeta={
 F1:{code:'F1',admin:'A1',room:'Szerverlabor · keleti fal',rack:1,apMount:'AP TARTÓ · F1'},
 F2:{code:'F2',admin:'A2',room:'Gépterem 1 · nyugati fal',rack:1,apMount:''},
 F3:{code:'F3',admin:'A3',room:'Gépterem 2 · déli fal',rack:1,apMount:'AP TARTÓ · F3'},
 F4:{code:'F4',admin:'A4',room:'Gépterem 1 · déli fal',rack:1,apMount:'AP TARTÓ · F4'},
 F5:{code:'F5',admin:'A5',room:'Szerverlabor · déli fal',rack:1,apMount:''},
 F6:{code:'F6',admin:'A6',room:'Gépterem 1 · délkeleti fal',rack:1,apMount:''},
 F7:{code:'F7',admin:'A7',room:'Gépterem 2 · délnyugati fal',rack:1,apMount:''},
 F8:{code:'F8',admin:'A8',room:'Gépterem 2 · délkeleti fal',rack:1,apMount:''},
 E1:{code:'E1',admin:'A9',room:'Emelet · nyugati fal',rack:2,apMount:'AP TARTÓ · E1'},
 E2:{code:'E2',admin:'A10',room:'Emelet · déli fal',rack:2,apMount:'AP TARTÓ · E2'},
 E3:{code:'E3',admin:'A11',room:'Emelet · keleti fal',rack:2,apMount:'AP TARTÓ · E3'},
 E4:{code:'E4',admin:'A12',room:'Emelet · délkeleti fal',rack:2,apMount:''},
 E5:{code:'E5',admin:'A13',room:'Emelet · délnyugati fal',rack:2,apMount:''},
 E6:{code:'E6',admin:'A14',room:'Emelet · keleti sarok',rack:2,apMount:''},
 E7:{code:'E7',admin:'A15',room:'Emelet · keleti fal (észak)',rack:2,apMount:''},
 E8:{code:'E8',admin:'A16',room:'Emelet · északkeleti fal',rack:2,apMount:''}
}
export function outletInfo(s,key){
 const meta=wallMeta[key],o=s.wallRuns?.[key]?.outlet
 if(!o)return meta
 const side=o.ry===0?'északi':o.ry===Math.PI?'déli':o.ry>0?'nyugati':'keleti'
 return {...meta,room:['Szerverlabor','Gépterem 1','Gépterem 2','Emelet'][o.room]+' · '+side+' fal',apMount:''}
}
export const adminForWall=k=>wallMeta[k]?.admin||''
export const wallForAdmin=a=>wallOutlets.find(k=>wallMeta[k].admin===a)||''
export const isUpstairsPC=id=>extraUpstairs.includes(id)||floor2Clients.includes(id)||id==='PC15'||id==='PC16'
export const isSchool=s=>s?.variant==='school'
export const isSite2=s=>s?.variant==='site2'
export const isPhone=id=>phones.includes(id)
export const isPrinter=id=>printers.includes(id)
export const names={LT1:'LT-01',LT2:'LT-02',LT3:'LT-03',LT4:'LT-04',PP:'PP',ISP:'ISP',PC:'PC-01',PC2:'PC-02',PC3:'PC-03',PC4:'PC-04',PC5:'PC-05',PC6:'PC-06',PC7:'PC-07',PC8:'PC-08',PC9:'PC-09',PC10:'PC-10',PC11:'PC-11',PC12:'PC-12',PC13:'TITK-01',PC14:'IGAZG-01',PC15:'TANAR-01',PC16:'TANAR-02',PH1:'TEL-01',PH2:'TEL-02',PRT1:'PRT-01',PRT2:'PRT-02',SRV:'SRV-01',SW1:'SW1',SW2:'SW2',SW3:'SW3',SW4:'SW4',SW5:'SW5',SW6:'SW6',SW7:'SW7',SW8:'SW8',R1:'R1',R2:'R2',R3:'R3',R4:'R4',R5:'R5',R6:'R6',WR1:'WR1',AP1:'AP1',AP2:'AP2',RISER:'GERINC',WAN:'WAN-SERIAL',WO:'FALI',WP:'FALI',WA:'ADMIN'}
for(let id of accessPoints)names[id]=id
names[fieldLaptop]='LT-05'
for(const id of miniSwitches)names[id]=id
for(let id of extraUpstairs)names[id]='PC-'+id.slice(2)
for(let i=1;i<=35;i++)for(let prefix of ['SW','R'])names[prefix+i]=prefix+i
export const types={
 lan:{name:'Egyenes',color:'#388eff',note:'Cat 6 · T568B ↔ T568B'},
 cross:{name:'Kereszt',color:'#ffa229',note:'Cat 6 · T568A ↔ T568B'},
 con:{name:'Konzol',color:'#45f2dd',note:'Rollover · 9600 8N1'},
 ser:{name:'Serial (WAN)',color:'#dc2626',note:'DCE/DTE · Router ↔ Router WAN'}
}
export const dev=p=>p.split(':')[0],portname=p=>p.split(':')[1]
export const label=p=>{
 let d=dev(p),k=portname(p)
 if(d==='PP')return names[allClients[+k-1]]||('PC-'+k)
 if(d==='WO')return k+' (Fali ↔ '+(adminForWall(k)||'')+')'
 if(d==='WA')return k+' (Admin ↔ '+(wallForAdmin(k)||'')+')'
 if(d==='WP')return (wallMeta[k]?.code||('Fali '+k))+' (Rack)'
 if(d==='RISER')return k.startsWith('DN')?'GERINC G'+k.slice(2)+' (Fsz)':'GERINC G'+k.slice(2)+' (Em)'
 if(d==='WAN')return 'WAN-S'+k.slice(1)+(k.startsWith('A')?' (Mechwart)':' (Burgundia)')
 return (names[d]||d)+' '+k
}
const serial=p=>['COM','CON'].includes(portname(p))
const wanSer=p=>/^Se\d/.test(portname(p))||dev(p)==='WAN'
const sw=p=>p.startsWith('SW')||p.startsWith('WR')
export function targets(s){
 let dest=s.index?'SW2':'SW1'
 return [
 ['PP:01','SW1:Fa0/1','lan'],
 ['SW1:Gi0/1','R1:Gi0/0','lan'],
 ...(s.index?[['SW1:Gi0/2','SW2:Gi0/1','cross']]:[]),
 ['SRV:LAN',dest+':Fa0/2','lan'],
 ['PP:02',dest+':Fa0/3','lan'],
 ['PP:03',dest+':Fa0/4','lan'],
 ['PP:04',dest+':Fa0/5','lan'],
 ['ISP:LAN','R1:Gi0/1','lan']
 ].map(([a,b,type])=>({a,b,type}))
}
export function ready(s){return targets(s).every(({a,b})=>peer(s,a)===b&&compatible(s,wire(s,a)))}
export function wire(s,p){return s.cables.find(w=>w.a===p||w.b===p)}
export function other(w,p){return w.a===p?w.b:w.a}
export function peer(s,p){let w=wire(s,p);return w?other(w,p):''}
export function patch(s,a,b,type,previous){
 if([a,b].some(p=>isMini(dev(p))&&(!s.devices[dev(p)]||!['CON',...miniPorts].includes(portname(p)))))return 'Nincs ilyen mini switch port.'
 if([a,b].some(p=>dev(p)===fieldLaptop&&(!present(s,fieldLaptop)||portname(p)!=='COM')))return 'A hordozható laptop COM portját használd.'
 if(!types[type]||a===b||dev(a)===dev(b)&&s.kind!=='sandbox')return 'Két különböző eszköz aljzatát válaszd.'
 if([a,b].some(p=>!installed(s,runKey(p))))return 'Előbb építsd ki a fali szakaszt a terem vagy az admin aljzatánál!'
 if(wire(s,a)||wire(s,b))return 'Foglalt port. Előbb húzd ki a csatlakozót.'
 if(type==='con'){
 if(!([a,b].some(p=>portname(p)==='COM')&&[a,b].some(p=>portname(p)==='CON')))return 'A konzolkábel a laptop COM és egy CON aljzat közé való.'
 }else if(type==='ser'){
 if(!(wanSer(a)&&wanSer(b)))return 'A Serial (WAN) kábel két soros WAN port (Se0/0/0, Se0/0/1 vagy WAN-S1/S2) közé való.'
 }else if(serial(a)||serial(b))return 'Ehhez az aljzathoz válaszd a konzolkábelt.'
 else if(wanSer(a)||wanSer(b))return 'Soros WAN porthoz (Se0/0/0, Se0/0/1) válaszd a piros Serial (WAN) kábelt!'
 const missing=shortage(s,cableKind(type));if(missing)return missing
 let rec={a,b,type}
 if(type==='ser'){
  if(s.devices[dev(a)]&&s.devices[dev(b)])rec.dce=a
  else if(dev(a)==='WAN'&&portname(a).startsWith('A'))rec.dce=b
  else if(dev(b)==='WAN'&&portname(b).startsWith('A'))rec.dce=a
 }
 // A re-patch preserves the label and which end of a direct serial cable is DCE.
 if(previous?.type===type&&(previous.a===a||previous.b===a)){
  if(previous.tag)rec.tag=previous.tag
  if(type==='ser'&&s.devices[dev(a)]&&s.devices[dev(b)]&&previous.dce)rec.dce=previous.dce===a?a:b
  if(other(previous,a)===b)rec={...previous}
 }
 s.cables.push(rec)
 return ''
}
export function dceEnd(s,w){
 if(!w||w.type!=='ser')return ''
 if(w.dce&&s.devices[dev(w.dce)])return w.dce
 if(s.devices[dev(w.a)]&&s.devices[dev(w.b)])return w.a
 if(dev(w.a)==='WAN'&&portname(w.a).startsWith('A')&&s.devices[dev(w.b)])return w.b
 if(dev(w.b)==='WAN'&&portname(w.b).startsWith('A')&&s.devices[dev(w.a)])return w.a
 return ''
}
export function compatible(s,w){
 if(w.type==='con'||w.type==='ser')return true
 if([w.a,w.b].includes('ISP:LAN'))return w.type==='lan'
 if(['RISER','WO','WP','WA'].includes(dev(w.a))||['RISER','WO','WP','WA'].includes(dev(w.b)))return w.type!=='con'
 if(s.autoMDIX&&(sw(w.a)||sw(w.b)))return true
 return (sw(w.a)===sw(w.b))===(w.type==='cross')
}
export function present(s,id){
 if(!id)return false
 if(id===fieldLaptop)return !!mobilePlace(s,id)
 if(/^R\d+$|^SW\d+$/.test(id))return !!s.devices[id]
 if(accessPoints.indexOf(id)>=2&&s.cabinet?.[id]!=='placed')return false
 if(extraUpstairs.includes(id))return s.kind==='sandbox'&&!!s.variant
 if(id==='PRT2')return isSite2(s)
 if(isSite2(s)&&['PC15','PC16'].includes(id))return false
 if(schoolClients.includes(id)&&!isSchool(s)&&!isSite2(s))return false
 let sb=s.kind==='sandbox'?s.sandbox:null
 if(sb){
  if(id==='SRV'&&!sb.hasSrv||id==='WR1'&&!sb.hasWr||id==='PRT1'&&sb.hasPrt===false||id.startsWith('AP')&&+id.slice(2)>sb.aps)return false
  if(allClients.includes(id)&&allClients.indexOf(id)>=sb.pcs)return false
 }
 return s.cabinet?.[id]!=='cabinet'
}
export function state(s,w,raw=false){
 if(!w)return 'EMPTY'
 if([w.a,w.b].some(k=>!installed(s,runKey(k))))return 'WALL'
 if([w.a,w.b].some(k=>!present(s,dev(k)==='PP'?allClients[+portname(k)-1]:dev(k))))return 'DOWN'
 if(w.type==='con'&&[w.a,w.b].every(k=>supplied(s,dev(k)))&&[w.a,w.b].some(k=>s.live?.boot[dev(k)]))return 'COM'
 if(!raw&&s.live&&[w.a,w.b].some(k=>s.live.err[k]||s.live.ports[k]?.phase==='NEG'))return 'WAIT'
 if([w.a,w.b].some(k=>!powered(s,dev(k)==='PP'?allClients[+portname(k)-1]:dev(k))))return 'POWER'
 if(w.via?.length&&w.metres<w.required)return 'SHORT'
 if(w.type==='con')return 'COM'
 if([w.a,w.b].some(p=>dev(p)==='PP'&&!s.walls[Number(portname(p))-1]))return 'WALL'
 if(!compatible(s,w))return 'MDI-X'
 for(let p of [w.a,w.b])if(s.devices[dev(p)]&&!s.devices[dev(p)].ports[portname(p)]?.up)return 'DOWN'
 if(w.type==='ser'){
  let dce=dceEnd(s,w)
  if(dce&&!s.devices[dev(dce)]?.ports[portname(dce)]?.clock)return 'CLOCK'
 }
 return 'UP'
}
export function consoleDevice(s,id='LT1'){return state(s,wire(s,id+':COM'))==='COM'?dev(peer(s,id+':COM')):''}
export function laptopFor(s,id){return laptops.find(l=>consoleDevice(s,l)===id)}
export function client(s,id){if(id==='PC')return s.pc;s.clients??={};s.clients[id]??={};return s.clients[id]}
export function socket(id){if(isPhone(id))return id+':WIFI';if(isPrinter(id))return id+':LAN';return 'PP:'+String(allClients.indexOf(id)+1).padStart(2,'0')}
export function defaultPatch(s){
 s.cables=targets(s);for(let i=0;i<4;i++)s.walls[i]=true
 Object.keys(s.devices).slice(0,3).forEach((id,i)=>s.cables.push({a:laptops[i]+':COM',b:id+':CON',type:'con'}))
}
export function migrate(s){
 if(!s.power?.sockets)delete s.power
 initRuns(s)
 if(isSite2(s)&&s.sandbox?.pcs>14)s.sandbox.pcs=14
 if(s.walls){while(s.walls.length<allClients.length)s.walls.push(false);for(let id of [...extraClients,...floor2Clients,...schoolClients,...extraUpstairs,...phones,...printers]){s.clients??={};s.clients[id]??={}}for(let d of Object.values(s.devices||{})){if(d.id?.startsWith('R')){d.ports['Se0/0/0']??={up:false,mode:'dynamic auto',access:1,native:1,allow:'all',ip:'',mask:'',tag:0,untag:false,nat:'',desc:''};d.ports['Se0/0/1']??={up:false,mode:'dynamic auto',access:1,native:1,allow:'all',ip:'',mask:'',tag:0,untag:false,nat:'',desc:''}}}return}
 s.done=false;s.autoMDIX??=true
 s.clients={PC2:{},PC3:{},PC4:{},PC5:{},PC6:{},PC7:{},PC8:{},PC9:{},PC10:{},PC11:{},PC12:{},PC13:{},PC14:{},PC15:{},PC16:{},PH1:{},PH2:{},PRT1:{},PRT2:{}}
 s.walls=Array(allClients.length).fill(false)
 s.verified={};s.pc.dns='1.1.1.1'
 const map={'PC:LAN':'PP:01','PC2:LAN':'PP:02','PC:COM':'LT1:COM'}
 s.cables??=[]
 for(let w of s.cables)for(let k of ['a','b']){
 if(map[w[k]])w[k]=map[w[k]]
 if(w[k].startsWith('PP:'))s.walls[Number(portname(w[k]))-1]=true
 }
}

// Fixed wall outlets and strip sockets are shared by all equipment in the room.
// Passive patch panels, risers and the simulated ISP need no local supply.
export const mainsDevice=id=>/^(?:PC\d*|SW\d+|R\d+|SRV|LT\d+|AP\d+|WR1|PRT\d+)$/.test(id)
export function appliances(s){
 return [...Object.keys(s.devices),'SRV',...allClients,...laptops,'WR1',...accessPoints,...printers].filter(id=>present(s,id))
}
export function initPower(s,connected=false){
 if(!s.power?.sockets){
  if(s.live)delete s.live.feed
  s.power={sockets:{},breaker:{},battery:{}}
  if(connected)for(const id of appliances(s))s.power.sockets[id]=true
 }
 s.power.breaker??={};s.power.battery??={}
 if(Object.values(s.power.sockets).some(v=>v===true||typeof v==='string'&&!v.startsWith('AC')&&!v.includes('.')))
  migrateSockets(s,new Set([...appliances(s),...phones]))
}
export const isStrip=id=>/^EXT[1-9]\d?$/.test(id)
export const stripOf=key=>/^EXT[1-9]\d?\.[1-4]$/.test(key)?key.split('.')[0]:''
export const powerName=id=>isStrip(id)?'Elosztó '+id.slice(3):/^AC\d\d$/.test(id)?'Fali aljzat '+id.slice(2):names[id]||id
export const cordLength=id=>isStrip(id)?7:4
// Older saves stored true for a cable in the outlet beside its own device.
export function destination(s,id){
 const value=s.power?.sockets?.[id]
 return value===true?id:typeof value==='string'?value:''
}
export function occupant(s,key){
 return Object.keys(s.power?.sockets||{}).find(id=>destination(s,id)===key)
}
export function validPower(s){
 const used=new Set(),p=s.power
 if(!p?.sockets)return true
 const devices=new Set([...appliances(s),...phones])
 for(const [id,q] of Object.entries(p.strips||{})){
  if(!isStrip(id)||Number(id.slice(3))>maxStrips||typeof q?.on!=='boolean'||![q?.x,q?.y,q?.z,q?.ry].every(Number.isFinite)||![0,1,2,3,4,5].includes(q.room))return false
 }
 for(const id of Object.keys(p.sockets)){
  const key=destination(s,id),strip=stripOf(key)
  if(used.has(key)||!(devices.has(id)||p.strips?.[id]))return false
  if(strip&&isStrip(id))return false
  const to=strip?p.strips?.[strip]:wallPower(s).find(q=>q.id===key)
  if(!sameArea(s,supplyArea(s,id),to))return false
  used.add(key)
 }
 return true
}
export function connectedSupply(s,id){
 const key=destination(s,id),strip=stripOf(key)
 if(!strip)return !!key
 return !!s.power.strips?.[strip]?.on&&plugged(s,strip)&&!stripOf(destination(s,strip))
}
export function stripOutage(s,id){
 const strip=stripOf(destination(s,id))
 return strip&&!plugged(s,strip)?'Elosztó kihúzva':'Elosztó kikapcsolva'
}
export function circuit(s,id){
 const key=destination(s,id)||id,strip=stripOf(key)
 return localCircuit(s,strip?destination(s,strip)||strip:key)
}
export function localCircuit(s,id){
 if(s.power?.sockets){
  if(isPhone(id))return 1
  const room=(id.startsWith('AC')?wallPower(s).find(q=>q.id===id)?.room:undefined)??s.power.strips?.[id]?.room??s.wirelessPos?.[id]?.room??s.sandbox?.placed?.find(q=>q.targetId===id)?.room
  if(room!=null)return room===5?3:room===3?2:1
  if(isSite2(s)&&(['PC13','PC14','PRT2','LT4'].includes(id)||s.rackSlots?.[2]?.includes(id)))return 3
 }
 return s.power?.plug?.[id]??((s.rackSlots?.[2]||[]).includes(id)||(s.rackSlots?.[5]||[]).includes(id)||isUpstairsPC(id)||s.wirelessPos?.[id]?.room===3||id==='AP2'&&!s.wirelessPos?.AP2||id==='PRT2'||id==='LT4'?2:1)
}
export const circuitName=c=>['','Földszint','Emelet','Burgundia'][c]
export const plugged=(s,id)=>!!destination(s,id)
const discharge=30*60000,charge=10000
export function battery(s,id,now=labNow()){
 const b=s.power?.battery?.[id]
 if(!b)return 0
 const dt=Math.max(0,now-b.at)
 return Math.max(0,Math.min(1,b.level+(b.charging?dt/charge:-dt/discharge)))
}
export function chargePhone(s,id,on,now=labNow()){
 s.power.battery[id]={at:now,level:battery(s,id,now),charging:on}
 if(on)s.power.sockets[id]=true
 else delete s.power.sockets[id]
}
export function supplied(s,id,now=labNow()){
 if(s.power?.sockets){
  if(batteryDevices.includes(id))return battery(s,id,now)>0
  if(!mainsDevice(id)&&!isStrip(id))return true
  return connectedSupply(s,id)&&!s.power.breaker[circuit(s,id)]
 }
 const c=circuit(s,id)
 return !!c&&!s.power?.breaker?.[c]&&!s.power?.off?.[id]
}
export function powered(s,id){
 return !s.live?.boot[id]&&supplied(s,id)
}
export function watts(id){return isStrip(id)?0:isMini(id)?18:id==='SRV'?430:id.startsWith('PC')?165:id.startsWith('SW')?72:id.startsWith('R')?54:id.startsWith('LT')?45:id.startsWith('PRT')?35:15}
export function circuitCap(s){return isSchool(s)||isSite2(s)?3600:2300}
export function loads(s,trip=true){
 const list=appliances(s),load=[0,0,0,0],cap=circuitCap(s)
 if(s.power?.sockets)list.push(...phones.filter(id=>plugged(s,id)),...Object.keys(s.power.strips||{}))
 for(const id of list)if(s.power?.sockets?connectedSupply(s,id):!s.power?.off?.[id])load[circuit(s,id)]+=watts(id)
 if(trip)for(let i of [1,2,3])if(load[i]>cap){s.power??={};(s.power.breaker??={})[i]='trip'}
 return {list,load,cap}
}
