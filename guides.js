import {plan} from './sim.js'
export function guides(index){
 let {rows,dual}=plan(index),[a,b,c]=rows
 let cmds=lines=>['enable','configure terminal',...lines,'end'].join('\n')
 let switches=dual?['SW1','SW2']:['SW1']
 let list=switches.map((id,i)=>[id,cmds([...rows.flatMap(r=>['vlan '+r.vid,'exit']),...(!i?['interface fa0/1','switchport mode access','switchport access vlan '+a.vid,'exit']:[]),...(!dual||i?['interface fa0/2','switchport mode access','switchport access vlan '+b.vid,'exit',...[3,4,5].flatMap(n=>['interface fa0/'+n,'switchport mode access','switchport access vlan '+a.vid,'exit'])]:[])])])
 let trunks=switches.map((id,i)=>[id,cmds((dual&&!i?[1,2]:[1]).flatMap(n=>['interface gi0/'+n,'switchport mode trunk','switchport trunk native vlan '+c.vid,'no shutdown','exit']))])
 let router=cmds(['interface gi0/0','no shutdown','exit',...rows.flatMap(r=>['interface gi0/0.'+r.vid,'encapsulation dot1Q '+r.vid+(r===c?' native':''),'ip address '+r.gw+' '+r.mask,'no shutdown','exit'])])
 let svi=switches.map((id,i)=>[id,cmds(['interface vlan '+c.vid,'ip address '+(i?c.second:c.host)+' '+c.mask,'no shutdown','exit','ip default-gateway '+c.gw])])
 return [
 ['A gépigényhez adj két címet a hálózati és a broadcast cím miatt. Keresd meg a legkisebb kettőhatványt, amelyikben ez elfér. Például 14 géphez 16 cím kell, így a prefix 32 − 4 = /28. A következő hálózat az előző broadcast címe után kezdődik.',[['Hálózatok',rows.map(r=>r.cidr).join('\n')]]],
 ['A PC-01 Hálózat lapján kérj DHCP-címet, vagy állíts be kézi címet. Példa az IP-cím, maszk, átjáró és DNS sorrendjében.',[['PC-01',[a.host,a.mask,a.gw,'1.1.1.1'].join('\n')]]],
 ['Kösd a laptop COM portját az eszköz CON portjához a türkiz kábellel, majd nyisd meg a laptopot. Az access port egyetlen VLAN-ba helyezi a végpontot. Ellenőrzéshez használd a show vlan brief parancsot.',list],
 ['A trunk több VLAN-t szállít. A natív VLAN keretei címke nélkül mennek át, ezért mindkét oldalon azonos azonosító kell. A show interfaces trunk csak az aktív linkeket mutatja.',trunks],
 ['Az R1 fizikai interfészét is engedélyezni kell. Az alinterfészek adják a VLAN-ok átjáróit. Ellenőrizd a trunkot is, ha az alinterfészek készen vannak, de ez a cél még hiányzik.',[['R1',router]]],
 ['Az SVI a switch saját IP-címe a felügyeleti VLAN-ban. A másik alhálózatra küldött válaszokat az alapértelmezett átjáró továbbítja.',svi],
 ['Nyisd meg a PC-01 parancssorát. Ha nincs válasz, használd az ipconfig, a show ip interface brief és a show interfaces trunk parancsot a megfelelő eszközön.',[['PC-01','ping '+b.host]]],
 ['A PC-01 parancssorában jelentkezz be mindegyik eszközre. A laborban az admin kulcsa előre telepítve van. Az exit paranccsal térhetsz vissza a PC-re.',[['PC-01',[a.gw,c.host,...(dual?[c.second]:[])].map(ip=>'ssh admin@'+ip+'\nexit').join('\n')]]],
 ['Mindegyik eszközön mentsd el az aktuális konfigurációt. A célfájl nevére nyomj Entert. A játék automatikus mentése ettől független.',Object.keys({SW1:1,...(dual?{SW2:1}:{}),R1:1}).map(id=>[id,'enable\ncopy running-config startup-config\n'])],
 ['A Kábelezés nézetben válassz kábelt, kattints az egyik majd a másik aljzatra. A foglalt portból kattintással húzhatod ki a dugót.',[['Bekötés','PP 01 → SW1 Fa0/1\nSW1 Gi0/1 → R1 Gi0/0\n'+(dual?'SW1 Gi0/2 → SW2 Gi0/1\n':'')+'SRV-01 → '+(dual?'SW2':'SW1')+' Fa0/2\nPP 02–04 → '+(dual?'SW2':'SW1')+' Fa0/3–5\nISP → R1 Gi0/1\nMinden PC → saját fali aljzat']]],
 ['Minden gépet külön csatlakoztass a falhoz. A gépteremben kézzel adhatod meg a címeket, vagy kérj DHCP-címet az R1-től.',[['R1 · opcionális DHCP',dhcpGuide(index)]]],
 ['Az R1 Gi0/1 a szolgáltatói interfész. Az iroda forgalmához konfigurálj címfordítást és alapértelmezett útvonalat.',[['R1',wanGuide(index)]]],
 ['A négy gépen külön nyisd meg a böngészőt. A hálózati próba megmutatja, hol akad el a forgalom.',[['PC-01 – PC-04','ping 1.1.1.1\nnslookup www.netshift.test\ntracert www.netshift.test']]]
 ]
}

export function wanGuide(i){
 let {rows:[a]}=plan(i)
 return ['enable','configure terminal','interface gi0/0.'+a.vid,'ip nat inside','exit','interface gi0/1','ip address 198.51.100.2 255.255.255.252','ip nat outside','no shutdown','exit','ip route 0.0.0.0 0.0.0.0 198.51.100.1','access-list 1 permit '+a.cidr.split('/')[0]+' 0.0.0.'+(255-Number(a.mask.split('.').at(-1))),'ip nat inside source list 1 interface gi0/1 overload','end'].join('\n')
}
export function dhcpGuide(i){
 let {rows:[a]}=plan(i)
 return ['enable','configure terminal','ip dhcp excluded-address '+a.gw+' '+a.gw.replace(/1$/,'9'),'ip dhcp pool IRODA','network '+a.cidr.split('/')[0]+' '+a.mask,'default-router '+a.gw,'dns-server 1.1.1.1','end'].join('\n')
}
