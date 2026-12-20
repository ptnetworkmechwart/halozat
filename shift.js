// Classroom exercises run on a temporary, pre-wired copy of the training network.
import {readyLab,applyCommands,tickets} from './scenarios.js'
import {migrate,initPower,powered,client,clients,validPower} from './physical.js'
import {network,diagnostics,reach,printerConf,rackSlots,cabinetState,running,dhcpDetail} from './sim.js'
import {enableLive,advance} from './live.js'

export const roles=['Hálózati mérnök','Technikus','Rendszergazda','Üzemeltető']
export const jobs={
 dns:['Kovács Anna · PC-02','A szerver elérhető, de a külső weboldalak neve alapján semmi nem nyílik meg.','Hasonlítsd össze a névfeloldást és az IP-címes elérést.'],
 wire:['Nagy Márton · PC-03','A rack rendezése óta eltűnt a hálózati kapcsolat.','Kövesd a 03-as aljzatot a patch panelig.'],
 vlan:['Tanári ügyelet · PC-04','Világít a port, de a gép nem éri el az átjáróját.','Hasonlítsd össze az SW2 hozzáférési portjait.'],
 trunk:['Gépterem · 101','A terem egyik fele nem éri el a hálózatot. A helyi kábelek rendben vannak.','Vizsgáld meg a két switch közötti trunk engedélyezett VLAN-jait.'],
 wan:['Igazgató · 101','A belső szerver elérhető, de senki nem tud kijutni az internetre.','Nézd meg az R1 útválasztási tábláját.'],
 power:['Vizsgabiztos · PC-01','A gép teljesen sötét. A szomszédos monitorok működnek.','Kövesd a tápkábelt az elosztóig. Indításkor várd meg a rendszer betöltését.'],
 paper:['Titkárság · PRT-01','Nem jön ki a vizsgalap. Kérünk egy új tesztoldalt a 172.16.8.119 című nyomtatóra.','A készülék ellenőrzése után PC-ről add ki a print 172.16.8.119 parancsot.'],
 dhcp:['Könyvtáros · PC-02','Lejárt a címem. Automatikus IPv4-címet kellene kapnom.','Ellenőrizd az R1 címkészletét, majd újítsd meg a bérletet.']
}
export const scenarios={
 exam:['Érettségi előtt 30 perccel','dns','vlan','power','paper'],
 entry:['Első munkanap','wire','paper'],
 campus:['Iskolai ügyelet','dhcp','trunk'],
 outage:['Leállt a külső kapcsolat','wan','vlan','wire']
}
export function planShift(code){
 if(code==='random')code=Object.keys(jobs)[Math.floor(Math.random()*Object.keys(jobs).length)]
 if(Object.hasOwn(scenarios,code))return scenarios[code].slice(1)
 if(Object.hasOwn(jobs,code))return [code]
 throw Error('Ismeretlen feladat.')
}
export function inject(s,key,now){
 const m=s.exercise
 if(!Object.hasOwn(jobs,key)||m.jobs.includes(key)||m.end||now>=m.deadline)return false
 if((key==='dns'&&m.jobs.includes('dhcp'))||(key==='dhcp'&&m.jobs.includes('dns')))return false
 if(key==='power')delete s.power.sockets.PC
 else if(key==='paper'){const p=printerConf(s);p.paper=0;p.jobs=[]}
 else if(key==='wire'){
  s.cables=s.cables.filter(w=>![w.a,w.b].includes('PP:03'))
  s.walls[2]=false
 }else tickets[{dns:0,vlan:2,trunk:3,wan:4,dhcp:8}[key]].break(s)
 m.jobs.push(key)
 advance(s,now)
 return true
}
export function startShift(previous,code,minutes,now=Date.now(),faults=planShift(code)){
 const s=readyLab()
 s.variant=previous.variant||'lab';s.drilling=false;s.played=true
 s.resetId=(previous.resetId||0)+1
 s.cables.push({a:'PRT1:LAN',b:'SW1:Fa0/6',type:'lan'})
 applyCommands(s,'SW1','enable\nconf t\nint fa0/6\nswitchport mode access\nswitchport access vlan 30\nno shut\nend')
 s.devices.SW1.saved=running(s.devices.SW1)
 Object.assign(printerConf(s),{ip:'172.16.8.119',mask:'255.255.255.128',gw:'172.16.8.1'})
 migrate(s);rackSlots(s);cabinetState(s);initPower(s,true);enableLive(s,now)
 if(!validPower(s))throw Error('Érvénytelen hálózati betáp.')
 s.exercise={code,start:now,deadline:now+minutes*60000,jobs:[],hints:[],notes:[],roles:{},points:0}
 for(const key of faults)inject(s,key,now)
 evaluate(s,now)
 return s
}
export function assess(s){
 const m=s.exercise,net=network(s)
 const pcs=clients.map(id=>!!(powered(s,id)&&diagnostics(s,id,net).online&&reach(s,'172.16.8.138',id)==='SRV'))
 const printer=printerConf(s)
 const printed=!m.jobs.includes('paper')||printer.jobs.length>0
 const print=!!(printed&&powered(s,'PRT1')&&printer.paper&&printer.ip==='172.16.8.119'&&clients.some(id=>reach(s,printer.ip,id)==='PRT1'))
 if(m.jobs.includes('dhcp')&&pcs[1])pcs[1]=!!(s.clients.PC2.dhcp&&dhcpDetail(structuredClone(s),'PC2').ok)
 return [...pcs,print]
}
// Score against the simulated network, never against a player's completion button.
export function evaluate(s,now=Date.now()){
 const m=s.exercise
 if(!m||m.end)return
 const expired=now>=m.deadline
 if(!expired||!m.checks)m.checks=assess(s)
 const count=m.checks.filter(Boolean).length
 const bonus=count===5?Math.round(200*Math.max(0,m.deadline-now)/(m.deadline-m.start)):0
 m.points=Math.max(0,count*160+bonus-40*m.hints.length)
 if(count===5||expired){m.end=Math.min(now,m.deadline);m.success=count===5&&!expired}
}
export function remaining(m,now){
 const n=Math.max(0,Math.ceil((m.deadline-(m.end||now))/1000))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
export function message(m,action,value,author,now){
 if(!m||m.end||m.deadline<=now)return false
 if(action==='hint'&&m.jobs.includes(value)&&!m.hints.includes(value)){
  m.hints.push(value)
 }else if(action==='role'&&roles.includes(value)){
  if(Object.values(m.roles).includes(value))return false
  m.roles['@'+author]=value
 }else if(action==='note'&&typeof value==='string'&&value.trim()&&value.length<=150&&!/[<>]/.test(value)){
  m.notes.unshift({author,text:value.trim(),time:now});m.notes.length=Math.min(16,m.notes.length)
 }else return false
 return true
}
