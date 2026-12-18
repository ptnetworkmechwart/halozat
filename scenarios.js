import {fresh,plan,checks,cli,session,running,diagnostics,dhcp,dhcpDetail,reach,serverConf,serverDiag,resolveDNS,makeDevice,sandboxConf} from './sim.js'
import {clients,extraClients,client,defaultPatch,laptopFor,wire} from './physical.js'
import {guides,wanGuide,dhcpGuide} from './guides.js'
import {dns6,server6,ping6,status6,linklocal,global6} from './ipv6.js'
export function applyCommands(s,id,commands){
 const t={...session(id),laptop:laptopFor(s,id)}
 for(let line of commands.split('\n')){
 let out=cli(s,t,line)
 if(out.startsWith('%'))throw new Error(id+' / '+line+' / '+out)
 }
}
export const common6=`enable
configure terminal
ipv6 unicast-routing
interface gi0/0.40
ipv6 address 2001:db8:40::1/64
ipv6 address fe80::1 link-local
exit
interface gi0/1
ipv6 address 2001:db8:ffff::2/64
exit
ipv6 route ::/0 2001:db8:ffff::1
end`
export const steps6=[
 ['SLAAC','A VLAN 30 alinterfészén használj 2001:db8:30::1/64 globális és fe80::1 link-local címet. A PC-01 automatikusan állítsa elő a saját címét. A jelzők legyenek A=1, M=0, O=0.',`enable
configure terminal
ipv6 unicast-routing
interface gi0/0.30
ipv6 address 2001:db8:30::1/64
ipv6 address fe80::1 link-local
end`],
 ['Stateless DHCPv6','A címet továbbra is a PC állítsa elő. Az O jelzővel kérjen külön DNS-adatot a DHCPv6-kiszolgálótól. A=1, M=0, O=1.',`enable
configure terminal
ipv6 dhcp pool INFO
dns-server ${dns6}
domain-name netshift.test
exit
interface gi0/0.30
ipv6 dhcp server INFO
ipv6 nd other-config-flag
end`],
 ['Stateful DHCPv6','Ossz ki címet és DNS-t DHCPv6-tal. Tiltsd le a SLAAC-címképzést az A jelzővel, és kapcsold be az M jelzőt. Az átjárót továbbra is a routerhirdetés adja.',`enable
configure terminal
ipv6 dhcp pool IRODA6
address prefix 2001:db8:30::/64
dns-server ${dns6}
exit
interface gi0/0.30
no ipv6 nd other-config-flag
ipv6 nd managed-config-flag
ipv6 nd prefix default no-autoconfig
ipv6 dhcp server IRODA6
end`],
 ['Kézi címzés','A PC-04 IPv6 lapján válaszd a kézi beállítást. Adj meg egyedi globális címet a 2001:db8:30::/64 hálózatból, saját link-local címet, az R1 fe80::1 átjáróját és egy IPv6-os DNS-kiszolgálót. A PC-01 maradjon stateful módban.',`Globális cím  2001:db8:30::44
Prefixhossz   64
Link-local    fe80::44
Átjáró        fe80::1
DNS           ${dns6}`]
]
export function sixGoals(s){
 let h=status6(s,'PC'),p=status6(s,'PC4')
 let ok=h.gua&&h.gw==='fe80::1'&&s.devices.R1.ports['Gi0/0.30']?.v6?.ip==='2001:db8:30::1'&&ping6(s,'PC',server6)
 return [!!(ok&&h.slaac&&!h.M&&!h.O),!!(ok&&h.slaac&&h.O&&!h.M&&h.resolve),!!(ok&&h.lease&&h.M&&!h.A&&h.resolve),!!(ok&&h.lease&&!h.A&&p.mode==='manual'&&linklocal(s.clients.PC4.ipv6?.ll)&&p.bits===64&&p.gw==='fe80::1'&&p.resolve&&ping6(s,'PC4',server6))]
}
export const stepsSrv=[
 ['Szerver külön VLAN-ban','Helyezd az SRV-01 szervert a 40-es VLAN-ba az SW2 Fa0/2 portján, majd az SRV-01 Hálózat lapján állítsd be a statikus IPv4-címét (172.16.8.138 / 255.255.255.192, átjáró 172.16.8.129).',`SW2 konzol (LT-02):
enable
configure terminal
interface fa0/2
switchport mode access
switchport access vlan 40
no shutdown
end

SRV-01 → Hálózat (S gomb):
IPv4:    172.16.8.138
Maszk:   255.255.255.192
Átjáró:  172.16.8.129`],
 ['DHCP-szerver és IP Helper Address','Az SRV-01 másik VLAN-ban van, mint az irodai PC-k (VLAN 30). Kapcsold be az SRV-01 DHCP-szolgáltatását, vegyél fel egy IRODA készletet a 172.16.8.0/25 hálózathoz (átjáró: 172.16.8.1, DNS: 172.16.8.138), majd az R1 Gi0/0.30 alinterfészén állítsd be az ip helper-address 172.16.8.138 parancsot. Végül kérj DHCP-címet a PC-01 gépen.',`R1 konzol (LT-03):
enable
configure terminal
interface gi0/0.30
ip helper-address 172.16.8.138
end

SRV-01 → DHCP-szerver:
Szolgáltatás: BE
Készlet: IRODA · 172.16.8.0 / 255.255.255.128
Kezdő–Záró: 172.16.8.10 – 172.16.8.100
Átjáró: 172.16.8.1 · DNS: 172.16.8.138`],
 ['DNS-szerver','Kapcsold be az SRV-01 DNS-szolgáltatását, és vegyél fel A-rekordot a mechwart.hu névhez (172.16.8.138). Ellenőrizd a PC-01 parancssorában az nslookup mechwart.hu paranccsal.',`SRV-01 → DNS-szerver:
Szolgáltatás: BE
A-rekord: mechwart.hu → 172.16.8.138

PC-01 parancssor:
nslookup mechwart.hu
ping mechwart.hu`],
 ['Belső webszerver','Kapcsold be az SRV-01 HTTP webszerver szolgáltatását, majd nyisd meg a http://mechwart.hu oldalt a PC-01 és a PC-02 böngészőjében is (a PC-02-n is kérj DHCP-címet).',`SRV-01 → Webszerver:
HTTP (Port 80): BE

PC-01 és PC-02:
1) Hálózat → DHCP-cím kérése
2) Böngésző → http://mechwart.hu`]
]
export function srvGoals(s){
 let srv=serverConf(s),sd=serverDiag(s)
 let sw2p=s.devices.SW2?.ports['Fa0/2']
 let step1=!!(sw2p?.up&&sw2p.mode==='access'&&sw2p.access===40&&sd.gateway&&srv.ip==='172.16.8.138'&&srv.mask==='255.255.255.192'&&srv.gw==='172.16.8.129')
 let r30=s.devices.R1?.ports['Gi0/0.30']
 let helperOk=!!(r30?.helpers?.includes('172.16.8.138'))
 let pc1=s.pc
 let step2=!!(step1&&srv.services.dhcp.enabled&&helperOk&&pc1.dhcp&&pc1.dhcpServer==='172.16.8.138'&&pc1.viaRelay==='172.16.8.1'&&pc1.dns==='172.16.8.138')
 let dnsRes=resolveDNS(s,'PC','mechwart.hu')
 let step3=!!(step2&&srv.services.dns.enabled&&dnsRes.ok&&dnsRes.local&&dnsRes.ip==='172.16.8.138')
 let step4=!!(step3&&srv.services.http.enabled&&s.verifiedDns?.PC&&s.verifiedDns?.PC2)
 return [step1,step2,step3,step4]
}
export function readyLab(kind='sandbox'){
 let s=fresh(1);s.kind=kind;defaultPatch(s)
 let g=guides(1)
 for(let [,examples] of g.slice(2,6))for(let [id,lines] of examples)applyCommands(s,id,lines)
 for(let c of [wanGuide(1),dhcpGuide(1),common6])applyCommands(s,'R1',c)
 if(kind!=='six')for(let [,,cmd] of steps6.slice(0,2))applyCommands(s,'R1',cmd)
 for(let id of clients)dhcp(s,id)
 let srv=serverConf(s)
 srv.services.dns.enabled=true
 srv.services.http.enabled=true
 srv.services.dhcp.pools=[{name:'IRODA',net:'172.16.8.0',mask:'255.255.255.128',start:'172.16.8.10',end:'172.16.8.100',gw:'172.16.8.1',dns:'172.16.8.138'}]
 if(kind==='sandbox'){
  // Add upstairs Rack 02 switch (SW3) so user can cable inter-floor riser (RISER:DN1 <-> RISER:UP1) & upstairs wall outlets!
  s.devices.SW3=makeDevice('SW3')
  // Wire Gépterem 2 (PC-05..PC-08) in VLAN 50 with DHCP Relay to SRV-01
  for(let i=0;i<4;i++){
   s.cables.push({a:'PP:0'+(i+5),b:'SW2:Fa0/'+(i+6),type:'lan'})
   s.walls[i+4]=true
  }
  applyCommands(s,'SW1','enable\nconf t\nvlan 50\nname Gepterem2\nend')
  applyCommands(s,'SW2','enable\nconf t\nvlan 50\nname Gepterem2\nexit\nint fa0/6\nswitchport mode access\nswitchport access vlan 50\nexit\nint fa0/7\nswitchport mode access\nswitchport access vlan 50\nexit\nint fa0/8\nswitchport mode access\nswitchport access vlan 50\nexit\nint fa0/9\nswitchport mode access\nswitchport access vlan 50\nend')
  applyCommands(s,'R1','enable\nconf t\nint gi0/0.50\nencapsulation dot1Q 50\nip address 172.16.8.225 255.255.255.224\nip helper-address 172.16.8.138\nip nat inside\nno shut\nend')
  srv.services.dhcp.enabled=true
  srv.services.dhcp.pools.push({name:'GEPTEREM2',net:'172.16.8.224',mask:'255.255.255.224',start:'172.16.8.230',end:'172.16.8.250',gw:'172.16.8.225',dns:'172.16.8.138'})
  for(let id of extraClients)dhcp(s,id)
  // Also pre-wire AP1 (ground floor) to SW2:Fa0/10 in VLAN 30 so Wi-Fi works right away, while upstairs SW3 riser & PC-09..12 are ready for the user to cable!
  s.cables.push({a:'AP1:LAN',b:'SW2:Fa0/10',type:'lan'})
  applyCommands(s,'SW2','enable\nconf t\nint fa0/10\nswitchport mode access\nswitchport access vlan 30\nend')
  sandboxConf(s)
 }
 s.answers=plan(1).rows.map(r=>r.cidr)
 for(let d of Object.values(s.devices))d.saved=running(d)
 s.stage=0
 return s
}
const config=(iface,cmd)=>'enable\nconfigure terminal\ninterface '+iface+'\n'+cmd+'\nend'
export const tickets=[
 {name:'Kovács Anna',team:'Pénzügy',id:'PC2',title:'Nem töltődnek be az oldalak',text:'Szia! A megosztott szervert elérem, de a böngésző szerint nincs internetem. A kollégám gépén működik az oldal.',hints:['Hasonlítsd össze az IP-címmel és a névvel végzett próbát.','A PC-02 parancssorában próbáld ki a ping 1.1.1.1 és az nslookup www.netshift.test parancsokat.','A PC-02 Hálózat lapján kérj új DHCP-címet, vagy állítsd a DNS-t 1.1.1.1-re.'],break(s){s.clients.PC2.dns='192.0.2.77';s.clients.PC2.dhcp=false}},
 {name:'Nagy Márton',team:'Értékesítés',id:'PC3',title:'Költözés után nincs hálózat',text:'Átültem a harmadik géphez. A hálózati ikon piros lett, azóta a belső szervert sem látom.',hints:['Indulj a fizikai rétegtől. Világít a linkjelző?','A PC-03 LAN portját és a PP 03 fali aljzatot ellenőrizd.','A Hálózat lapon kattints a LAN, majd a fali aljzat képére.'],break(s){s.walls[2]=false}},
 {name:'Fekete Zsófi',team:'HR',id:'PC4',title:'A kábel világít, még sincs net',text:'Ma reggel óta csak az én gépem nem működik. Már az átjáró sem válaszol, pedig tegnap minden rendben volt.',hints:['Van link, de nincs átjáró? Hasonlítsd össze a portot egy működő kollégáéval.','A PP 04 az SW2 Fa0/5 portjára fut. Nézd meg a show vlan brief kimenetét. Az iroda VLAN-ja 30.','Az SW2-n állítsd vissza az access VLAN-t.'],device:'SW2',fix:config('fa0/5','switchport mode access\nswitchport access vlan 30'),break(s){s.devices.SW2.ports['Fa0/5'].access=40}},
 {name:'Tóth Levente',team:'Beszerzés',id:'PC2',title:'A terem egyik fele offline',text:'A bejárat felőli első gép működik, de a másik három nem éri el a hálózatot. A kábeleket már megnéztük.',hints:['Keresd a három érintett gép közös hálózati útját.','Nézd meg a show interfaces trunk kimenetét az SW1 és az SW2 konzolján. Átmegy a 30-as VLAN?','Az SW1 Gi0/2 portján engedélyezd újra a 30-as VLAN-t.'],device:'SW1',fix:config('gi0/2','switchport trunk allowed vlan add 30'),break(s){s.devices.SW1.ports['Gi0/2'].allow='40,90'}},
 {name:'Szabó Dóra',team:'Ügyfélszolgálat',id:'PC',title:'Az egész iroda érintett',text:'A belső oldalak jók, de senki nem éri el a külső hálózatot. IP-címmel sem sikerül.',hints:['A belső hálózat működik. Nézd meg, hol szakad meg a kifelé tartó forgalom.','Az R1-en ellenőrizd a show ip route kimenetét. Van útvonal az ismeretlen hálózatokhoz?','Állítsd vissza az R1 alapértelmezett útvonalát az ISP felé.'],device:'R1',fix:'enable\nconfigure terminal\nip route 0.0.0.0 0.0.0.0 198.51.100.1\nend',break(s){s.devices.R1.route=''}},
 {name:'Varga Réka',team:'Üzemeltetés',id:'PC',title:'Eltűnt az SW2 felügyelete',text:'Az internet rendben van, de az SW2 menedzsmentcíme nem válaszol. A PC-01-ről próbálom elérni a 172.16.8.195 címet.',check:'native',hints:['A felügyelet külön VLAN-ban működik. Vizsgáld meg a switchek közötti kapcsolatot.','A show interfaces trunk parancsban hasonlítsd össze az SW1 Gi0/2 és az SW2 Gi0/1 natív VLAN-ját.','Az SW2-n egyeztesd a natív VLAN-t a másik oldallal.'],device:'SW2',fix:config('gi0/1','switchport trunk native vlan 90'),break(s){s.devices.SW2.ports['Gi0/1'].native=1}},
 {name:'Balogh Máté',team:'Fejlesztés',id:'PC3',title:'Az IPv6-os oldal nem nyílik meg',text:'A normál oldal elérhető. A v6.netshift.test névvel viszont senkinek sem sikerül, pedig IPv6-címet látok.',check:'stateless',hints:['Ellenőrizd az IPv6-címet és azt, hogy van-e külön DNS v6.','A PC-03 IPv6 lapján keresd az O jelzőt. Az R1 INFO készlete adja a DNS-t, a címet SLAAC állítja elő.','Engedélyezd az egyéb adatok kérését az R1 irodai alinterfészén.'],device:'R1',fix:config('gi0/0.30','ipv6 nd other-config-flag'),break(s){s.devices.R1.ports['Gi0/0.30'].other6=false}},
 {name:'Kiss Nóra',team:'Tesztelés',id:'PC4',title:'Nem kapunk DHCPv6-címet',text:'Az átállás óta csak fe80-as címünk van. A DHCPv6-tól kellene címet kapnunk, de az IPv6-os alkalmazás nem indul.',check:'stateful',hints:['Ellenőrizd, kér-e címet a PC. Nézd meg a routerhirdetés M és A jelzőit.','Az R1-en ellenőrizd a show ipv6 interface gi0/0.30 és a show ipv6 dhcp pool kimenetét. Az IRODA6 készletnek az interfészen is aktívnak kell lennie.','Rendeld hozzá az IRODA6 készletet az irodai alinterfészhez.'],device:'R1',fix:config('gi0/0.30','ipv6 dhcp server IRODA6'),break(s){applyCommands(s,'R1',steps6[2][2]);s.devices.R1.ports['Gi0/0.30'].pool6=''}},
 {name:'Molnár Ádám',team:'Logisztika',id:'PC2',title:'Lejárt a címem',text:'A gép újraindítása után nincs IPv4-címem. Ha megújítom, a címkérés időtúllépéssel leáll.',check:'dhcp',hints:['Próbáld ki a PC-02-n az ipconfig /renew parancsot.','Az R1-en a show running-config paranccsal nézd meg az IRODA DHCP-készlet hálózati címét. A helyes irodai hálózat 172.16.8.0/25.','Javítsd az IRODA készletet, majd a PC-02-n kérj új DHCP-címet.'],device:'R1',fix:'enable\nconfigure terminal\nip dhcp pool IRODA\nnetwork 172.16.8.0 255.255.255.128\nend',break(s){s.devices.R1.pool.net='172.16.9.0';s.clients.PC2.ip=''}},
 {name:'Horváth Bence',team:'Informatika',id:'PC2',title:'Nem válaszol a központi DHCP-szerver',text:'A DHCP-t átköltöztettük az SRV-01 szerverre (VLAN 40 · 172.16.8.138), de az irodai VLAN 30 gépei nem kapnak tőle új címet.',check:'relay',hints:['Az SRV-01 másik VLAN-ban van, mint a PC-k. A broadcast DHCP-kérések nem mennek át maguktól a routeren.','Ellenőrizd az R1 Gi0/0.30 alinterfészét a show ip interface gi0/0.30 paranccsal. Be van állítva az ip helper-address?','Állítsd be az R1 Gi0/0.30 alinterfészén az ip helper-address 172.16.8.138 parancsot.'],device:'R1',fix:config('gi0/0.30','ip helper-address 172.16.8.138'),break(s){delete s.devices.R1.pool;s.devices.R1.pools4={};let srv=serverConf(s);srv.services.dhcp.enabled=true}}
]
export function createSlot(k){
 if(typeof k==='number')return fresh(k)
 if(k==='empty'){let s={...fresh(1),kind:'sandbox',variant:'lab',wallRuns:{},riserVersion:1};s.devices.SW3=makeDevice('SW3');s.server.ip='';s.server.mask='';s.server.gw='';s.server.services.dns.records=[];sandboxConf(s);return s}
 if(k==='school'){
  let s={...fresh(1),kind:'sandbox',variant:'school'}
  s.devices.SW3=makeDevice('SW3');s.devices.SW4=makeDevice('SW4')
  s.server.ip='';s.server.mask='';s.server.gw='';s.server.services.dns.records=[]
  s.server.services.http.title='DSZC Mechwart — Kis Iskola Intranet'
  s.server.services.http.heading='Üdvözöl a Mechwart Kis Iskola belső portálja!'
  s.server.services.http.body='DSZC Mechwart András · Kis Iskola hálózati szimulátor\n\nHelyiségek: Szerverterem, 101-es és 102-es Infó terem, Titkárság & Igazgatóság, 201-es Emeleti terem, Tanári szoba és Könyvtár.'
  sandboxConf(s)
  return s
 }
 if(k==='site2'){
  let s={...fresh(1),kind:'sandbox',variant:'site2'}
  s.devices.R2=makeDevice('R2');s.devices.R3=makeDevice('R3')
  s.devices.SW3=makeDevice('SW3')
  s.rackSlots={1:['R1','SW1','SW2'],2:['R2','R3','SW3']}
  s.server.ip='';s.server.mask='';s.server.gw='';s.server.services.dns.records=[]
  s.server.services.http.title='DSZC Mechwart ↔ Burgundia — Két Telephelyes Hálózat'
  s.server.services.http.heading='Üdvözöl a Mechwart Központi Szerver!'
  s.server.services.http.body='Mechwart (Debrecen Központ) ↔ Burgundia (Fióktelep)\n\nFogd a piros Serial (WAN) kábelt (Kivitel ↗), menj ki az ajtón az udvaron át Burgundiába, dugd be a másik routerbe, állítsd be a clock rate 64000 parancsot a DCE oldalon, majd konfiguráld a statikus és alapértelmezett statikus útvonalakat (ip route)!'
  sandboxConf(s)
  return s
 }
 if(k==='wired')return readyLab()
 if(k==='six')return readyLab('six')
 if(k==='srv'){
  let s=readyLab('srv')
  delete s.devices.R1.pool;s.devices.R1.pools4={}
  s.devices.SW2.ports['Fa0/2'].access=1
  let srv=serverConf(s)
  srv.ip='';srv.mask='';srv.gw=''
  srv.services.dhcp={enabled:false,pools:[]}
  srv.services.dns={enabled:false,forward:true,records:[]}
  srv.services.http.enabled=false
  for(let id of clients)Object.assign(client(s,id),{ip:'',mask:'',gw:'',dns:'',dhcp:false,dhcpServer:'',viaRelay:''})
  for(let d of Object.values(s.devices))d.saved=running(d)
  s.stage=0
  return s
 }
 let n=Number(k.slice(1)),s=readyLab('ticket')
 s.ticket=n;s.hints=0;s.attempts=0;tickets[n].break(s)
 for(let d of Object.values(s.devices))d.saved=running(d)
 return s
}
export function solved(s){
 let t=tickets[s.ticket]
 if(!clients.every(id=>diagnostics(s,id).online&&reach(s,plan(s.index).rows[1].host,id)==='SRV'))return false
 if(t.check==='native')return reach(s,'172.16.8.195')==='SW2'&&s.devices.SW2.ports['Gi0/1'].native===s.devices.SW1.ports['Gi0/2'].native
 if(t.check==='dhcp')return s.clients.PC2.dhcp&&dhcp(structuredClone(s),'PC2')
 if(t.check==='relay'){let res=dhcpDetail(structuredClone(s),'PC2');return res.ok&&res.source===serverConf(s).ip&&res.relay==='172.16.8.1'}
 if(['stateless','stateful'].includes(t.check))return clients.every(id=>{
 let p=status6(s,id)
 return p.resolve&&(t.check==='stateful'?p.lease&&!p.slaac:p.slaac&&!p.M&&p.O)
 })
 return true
}
export function vlsm(base,entries){
 let [addr,len,...extra]=base.trim().split('/'),parts=addr.split('.')
 if(!/^\d+$/.test(len)||+len<1||+len>30||extra.length||parts.length!==4||!parts.every(p=>/^\d{1,3}$/.test(p)&&+p<256))throw Error('Érvényes IPv4 hálózatot adj meg prefixszel.')
 let start=parts.reduce((a,b)=>a*256+Number(b),0),num=start,size=2**(32-len)
 if(num%size)throw Error('A megadott cím nem hálózati határra esik.')
 let dotted=n=>[24,16,8,0].map(k=>(n>>>k)&255).join('.')
 let list=entries.trim().split(/[,;\s]+/).map(Number).sort((a,b)=>b-a)
 if(list.length>64||list.some(q=>!Number.isInteger(q)||q<1))throw Error('1–64 pozitív egész gépigényt adj meg.')
 return list.map(q=>{
 let bits=Math.ceil(Math.log2(q+2)),end=num+2**bits-1
 if(end>=start+size)throw Error('Nincs elég cím ebben a hálózatban.')
 let row={q,net:dotted(num)+'/'+(32-bits),mask:dotted(2**32-2**bits),first:dotted(num+1),last:dotted(end-1),bc:dotted(end)}
 num=end+1;return row
 })
}
