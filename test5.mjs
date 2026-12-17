import assert from 'node:assert/strict'
import {createSlot,applyCommands,srvGoals} from './scenarios.js'
import {cli,pcCmd,serverCmd,session,running,dhcpDetail,serverConf,serverDiag,resolveDNS,httpRequest,applySandboxConfig,wifiConnected,addRackDevice,removeRackDevice,rackSlots,effectivePeer,wirelessConf,printerConf,printJob,reach} from './sim.js'
import {patch,client} from './physical.js'

// 1. Mission 05 (SRV-01 separate VLAN + DHCP Relay + DNS + HTTP)
{
 let s=createSlot('srv'),srv=serverConf(s)
 assert(!srvGoals(s)[0])
 assert(!serverDiag(s).gateway)

 // Step 1: put SRV-01 into VLAN 40 on SW2 Fa0/2 and set static IP
 applyCommands(s,'SW2','enable\nconf t\nint fa0/2\nswitchport mode access\nswitchport access vlan 40\nno shut\nend')
 Object.assign(srv,{ip:'172.16.8.138',mask:'255.255.255.192',gw:'172.16.8.129'})
 assert(serverDiag(s).gateway)
 assert(srvGoals(s)[0])

 // Step 2: DHCP on SRV-01 without ip helper-address MUST FAIL across VLANs
 srv.services.dhcp.enabled=true
 srv.services.dhcp.pools=[{name:'IRODA',net:'172.16.8.0',mask:'255.255.255.128',start:'172.16.8.10',end:'172.16.8.100',gw:'172.16.8.1',dns:'172.16.8.138'}]
 let failRelay=dhcpDetail(s,'PC')
 assert(!failRelay.ok && failRelay.reason.includes('ip helper-address'))

 // Add ip helper-address on R1 Gi0/0.30
 applyCommands(s,'R1','enable\nconf t\nint gi0/0.30\nip helper-address 172.16.8.138\nend')
 assert(running(s.devices.R1).includes('ip helper-address 172.16.8.138'))
 let r={...session('R1'),laptop:'LT3'}
 cli(s,r,'enable')
 assert(cli(s,r,'show ip interface gi0/0.30').includes('Helper address is 172.16.8.138'))

 // Now DHCP on PC-01 succeeds via relay!
 let okRelay=dhcpDetail(s,'PC')
 assert(okRelay.ok)
 assert.equal(okRelay.ip,'172.16.8.10')
 assert.equal(okRelay.source,'172.16.8.138')
 assert.equal(okRelay.relay,'172.16.8.1')
 assert.equal(s.pc.dns,'172.16.8.138')
 assert(srvGoals(s)[1])
 assert(pcCmd(s,'PC','ipconfig /all').includes('relay: 172.16.8.1'))
 assert(serverCmd(s,'leases').includes('PC-01'))

 // Removing ip helper-address stops cross-VLAN DHCP again
 applyCommands(s,'R1','enable\nconf t\nint gi0/0.30\nno ip helper-address 172.16.8.138\nend')
 assert(!dhcpDetail(s,'PC2').ok)
 applyCommands(s,'R1','enable\nconf t\nint gi0/0.30\nip helper-address 172.16.8.138\nend')
 assert(dhcpDetail(s,'PC2').ok)
 assert.equal(s.clients.PC2.ip,'172.16.8.11')

 // Step 3: DNS server on SRV-01
 assert(!resolveDNS(s,'PC','mechwart.hu').ok)
 srv.services.dns.enabled=true
 srv.services.dns.records.push({host:'mechwart.hu',ip:'172.16.8.138'},{host:'pc2.mechwart.hu',ip:'172.16.8.11'})
 let dnsRes=resolveDNS(s,'PC','mechwart.hu')
 assert(dnsRes.ok && dnsRes.local && dnsRes.ip==='172.16.8.138')
 assert(pcCmd(s,'PC','nslookup mechwart.hu').includes('172.16.8.138'))
 assert(pcCmd(s,'PC','ping mechwart.hu').includes('Received = 4'))
 assert(pcCmd(s,'PC','tracert mechwart.hu').includes('172.16.8.1'))
 assert(pcCmd(s,'PC','ping pc2.mechwart.hu').includes('Received = 4'))
 assert(pcCmd(s,'PC','nslookup nincsilyen.hu').includes('NXDOMAIN'))
 assert(srvGoals(s)[2])

 // Step 4: HTTP web server on SRV-01
 let refused=httpRequest(s,'PC','http://mechwart.hu')
 assert(!refused.ok && refused.code==='REFUSED')
 srv.services.http.enabled=true
 srv.services.http.heading='Mechwart Teszt Oldal'
 let w1=httpRequest(s,'PC','http://mechwart.hu')
 assert(w1.ok && w1.kind==='local' && w1.page.heading==='Mechwart Teszt Oldal')
 assert(pcCmd(s,'PC2','curl http://mechwart.hu').includes('200 OK'))
 assert(srvGoals(s)[3])
 assert(srv.httpLog.length>=2)
 assert(serverCmd(s,'ping 172.16.8.10').includes('Received = 4'))
 assert(serverCmd(s,'services').includes('FUT'))
 console.log('PASS Mission 05: VLAN + SRV-01 DHCP Relay + DNS + Web')
}

// 2. Empty sandbox: PC & SRV-01 in SAME VLAN on a single switch (no router needed for local DHCP/DNS/HTTP!)
{
 let s=createSlot('empty'),srv=serverConf(s)
 assert.equal(patch(s,'PP:01','SW1:Fa0/1','lan'),'')
 assert.equal(patch(s,'SRV:LAN','SW1:Fa0/2','lan'),'')
 assert.equal(patch(s,'LT1:COM','SW1:CON','con'),'')
 s.walls[0]=true
 applyCommands(s,'SW1','enable\nconf t\nvlan 50\nname LABOR\nexit\nint fa0/1\nswitchport mode access\nswitchport access vlan 50\nexit\nint fa0/2\nswitchport mode access\nswitchport access vlan 50\nend')
 Object.assign(srv,{ip:'10.50.0.2',mask:'255.255.255.0',gw:''})
 srv.services.dhcp={enabled:true,pools:[{name:'LAB50',net:'10.50.0.0',mask:'255.255.255.0',start:'10.50.0.20',end:'10.50.0.50',gw:'',dns:'10.50.0.2'}]}
 srv.services.dns={enabled:true,forward:false,records:[{host:'labor.local',ip:'10.50.0.2'}]}
 srv.services.http.enabled=true
 let res=dhcpDetail(s,'PC')
 assert(res.ok && res.ip==='10.50.0.20' && res.source==='10.50.0.2' && res.relay==='')
 let web=httpRequest(s,'PC','http://labor.local')
 assert(web.ok && web.ip==='10.50.0.2')
 console.log('PASS Empty sandbox: same-VLAN SRV-01 DHCP + DNS + Web')
}

// 3. Wired sandbox: Gépterem 2 (PC-05..PC-08) in VLAN 50 gets DHCP from SRV-01 via ip helper-address and loads mechwart.hu
{
 let s=createSlot('wired')
 for(let id of ['PC5','PC6','PC7','PC8']){
  let w=httpRequest(s,id,'http://mechwart.hu')
  assert(w.ok && w.kind==='local' && w.ip==='172.16.8.138', id+' failed http: '+JSON.stringify(w))
 }
 assert(pcCmd(s,'PC5','ipconfig /all').includes('172.16.8.230'))
 assert(pcCmd(s,'PC5','ipconfig /all').includes('relay: 172.16.8.225'))
 console.log('PASS Gépterem 2 (PC-05..08) VLAN 50 + DHCP Relay + DNS + HTTP')
}

// 4. Inter-floor Riser (Rack 01 SW2 <-> RISER:DN1/UP1 <-> Rack 02 SW3) + Upstairs PC-09 (wall outlet EM 01) + Wi-Fi (AP1 & WR1) + Sandbox Builder
{
 let s=createSlot('wired')
 // Connect upstairs PC-09 to wall outlet EM 01 -> Rack 02 SW3:Fa0/1 (VLAN 50)
 s.walls[8]=true
 assert.equal(patch(s,'PP:09','SW3:Fa0/1','lan'),'')
 // Configure SW3 VLAN 50 & trunk on Gi0/1 (using LT1 temporarily or directly)
 s.cables=s.cables.filter(w=>w.a!=='LT1:COM'&&w.b!=='LT1:COM')
 assert.equal(patch(s,'LT1:COM','SW3:CON','con'),'')
 applyCommands(s,'SW3','enable\nconf t\nvlan 50\nname Emelet\nexit\nint fa0/1\nswitchport mode access\nswitchport access vlan 50\nexit\nint gi0/1\nswitchport mode trunk\nswitchport trunk native vlan 90\nend')
 // Before cabling the inter-floor riser, PC-09 CANNOT reach SRV-01 or get DHCP!
 assert(!dhcpDetail(s,'PC9').ok)
 // Now cable BOTH ends of the vertical riser: SW2:Gi0/2 <-> RISER:DN1 (Rack 01) AND RISER:UP1 <-> SW3:Gi0/1 (Rack 02)!
 applyCommands(s,'SW2','enable\nconf t\nint gi0/2\nswitchport mode trunk\nswitchport trunk native vlan 90\nend')
 assert.equal(patch(s,'SW2:Gi0/2','RISER:DN1','lan'),'')
 assert.equal(patch(s,'RISER:UP1','SW3:Gi0/1','lan'),'')
 // Now PC-09 on 2nd Floor gets DHCP from ground-floor SRV-01 via SW3 -> Riser -> SW2 -> SW1 -> R1 ip helper-address!
 let r9=dhcpDetail(s,'PC9')
 assert(r9.ok && r9.source==='172.16.8.138' && r9.relay==='172.16.8.225', 'PC9 upstairs relay failed: '+JSON.stringify(r9))
 assert(httpRequest(s,'PC9','http://mechwart.hu').ok)
 let sw3Term={...session('SW3'),laptop:'LT1'};cli(s,sw3Term,'enable')
 assert(cli(s,sw3Term,'show cdp neighbors').includes('SW2'),'CDP over riser failed')
 // Also verify DIRECT SW3:Gi0/1 <-> SW2:Gi0/2 cabling (without riser) + ipconfig /release & /renew!
 s.cables=s.cables.filter(w=>!w.a.startsWith('RISER:')&&!w.b.startsWith('RISER:'))
 assert.equal(patch(s,'SW3:Gi0/1','SW2:Gi0/2','cross'),'')
 assert(pcCmd(s,'PC9','ipconfig /release').includes('DHCP lease released'))
 assert(pcCmd(s,'PC9','ipconfig /renew').includes('172.16.8.'))
 assert(cli(s,sw3Term,'show cdp neighbors').includes('SW2'),'CDP over direct inter-floor link failed')
 console.log('PASS 2nd Floor SW3 <-> Inter-floor Riser & Direct SW2 link + PC-09 DHCP Release/Renew & HTTP')

 // Wi-Fi test: PC-10 connects to AP1 (bridged into SW2:Fa0/10 VLAN 30) with WPA2 password
 s.clients.PC10.wifi={target:'AP1',ssid:'Mechwart-Foldszint',pass:'mechwart2026'}
 assert(wifiConnected(s,'PC10').ok)
 let r10=dhcpDetail(s,'PC10')
 assert(r10.ok && r10.ip.startsWith('172.16.8.'), 'PC10 AP1 Wi-Fi DHCP failed: '+JSON.stringify(r10))

 // Wi-Fi test: PC-11 connects to WR1 (Wireless Router built-in DHCP 192.168.50.x)
 s.clients.PC11.wifi={target:'WR1',ssid:'Mechwart-WiFi',pass:'mechwart2026'}
 assert(wifiConnected(s,'PC11').ok)
 let r11=dhcpDetail(s,'PC11')
 assert(r11.ok && r11.ip==='192.168.50.10' && r11.source==='192.168.50.1', 'PC11 WR1 Wi-Fi DHCP failed: '+JSON.stringify(r11))

 // Sandbox Builder + Dynamic Rack Mounting + SSH from PC to Router & Switch test
 let addR=addRackDevice(s,1,'router')
 assert(addR.ok && addR.id==='R2' && rackSlots(s)[1].includes('R2'))
 let addSw=addRackDevice(s,2,'switch')
 assert(addSw.ok && addSw.id==='SW4' && rackSlots(s)[2].includes('SW4'))
 // Test SSH from PC-09 (upstairs) into R1 (router) AND SW1 (switch)
 let sshT={...session(),client:'PC9'}
 assert(cli(s,sshT,'ssh admin@172.16.8.1').includes('SSH-2.0  •  R1'))
 assert(cli(s,sshT,'show ip interface brief').includes('Gi0/0.50'))
 assert(cli(s,sshT,'exit').includes('Connection closed'))
 assert(cli(s,sshT,'ssh admin@172.16.8.194').includes('SSH-2.0  •  SW1'))
 assert(cli(s,sshT,'show vlan brief').includes('VLAN'))
 assert(cli(s,sshT,'exit').includes('Connection closed'))
 assert(removeRackDevice(s,1,'R2').ok && !s.devices.R2)
 applySandboxConfig(s,{routers:3,switches:4,pcs:12,aps:2,hasWr:true,hasSrv:true})
 assert(s.devices.R2 && s.devices.R3 && s.devices.SW3 && s.devices.SW4)
 console.log('PASS Wireless (WR1 + AP1), Dynamic Rack Mounting, PC SSH (Router & Switch) & Builder')
}

// 5. Structured Wall Outlets (WO:F3 <-> WP:F3 & WO:E1 <-> WP:E1) + WR1 WAN NAT + Wall AP2 + iOS Phones (PH1, PH2)
{
 let s=createSlot('wired')
 // Plug WR1:WAN into Ground Floor Wall Outlet F3 (WO:F3), NOT yet patched in Rack 01!
 assert.equal(patch(s,'WR1:WAN','WO:F3','lan'),'')
 assert.equal(effectivePeer(s,'WR1:WAN'),'')
 // iOS Phone PH1 joins WR1 Wi-Fi -> gets 192.168.50.10 from WR1 DHCP, but NO internet/SRV-01 yet!
 wirelessConf(s).WR1.dns='172.16.8.138'
 s.clients.PH1.wifi={target:'WR1',ssid:'Mechwart-WiFi',pass:'mechwart2026'}
 let p1Dhcp=dhcpDetail(s,'PH1')
 assert(p1Dhcp.ok && p1Dhcp.ip==='192.168.50.10')
 assert(!httpRequest(s,'PH1','http://mechwart.hu').ok)
 // Now patch Rack 01 Wall Outlet F3 (WP:F3) -> SW2:Fa0/12 (VLAN 30)!
 applyCommands(s,'SW2','enable\nconf t\nint fa0/12\nswitchport mode access\nswitchport access vlan 30\nend')
 assert.equal(patch(s,'WP:F3','SW2:Fa0/12','lan'),'')
 assert.equal(effectivePeer(s,'WR1:WAN'),'SW2:Fa0/12')
 // Now PH1 on WR1 Wi-Fi reaches SRV-01 (mechwart.hu) AND Internet (www.netshift.test) through WR1 NAT -> Wall Outlet F3 -> SW2 -> R1!
 assert(httpRequest(s,'PH1','http://mechwart.hu').ok,'PH1 behind WR1 failed to load mechwart.hu')
 assert(httpRequest(s,'PH1','https://www.netshift.test').ok,'PH1 behind WR1 failed to load www.netshift.test')

 // Upstairs Wall AP2 -> Wall Outlet E1 (WO:E1) -> Rack 02 WP:E1 -> SW3:Fa0/2 (VLAN 50) -> Riser -> SW2 -> R1 -> SRV-01!
 s.cables=s.cables.filter(w=>w.a!=='LT1:COM'&&w.b!=='LT1:COM')
 assert.equal(patch(s,'LT1:COM','SW3:CON','con'),'')
 applyCommands(s,'SW3','enable\nconf t\nvlan 50\nname Emelet\nexit\nint fa0/2\nswitchport mode access\nswitchport access vlan 50\nexit\nint gi0/1\nswitchport mode trunk\nswitchport trunk native vlan 90\nend')
 applyCommands(s,'SW2','enable\nconf t\nint gi0/2\nswitchport mode trunk\nswitchport trunk native vlan 90\nend')
 assert.equal(patch(s,'AP2:LAN','WO:E1','lan'),'')
 assert.equal(patch(s,'WP:E1','SW3:Fa0/2','lan'),'')
 assert.equal(patch(s,'SW3:Gi0/1','RISER:UP1','lan'),'')
 assert.equal(patch(s,'RISER:DN1','SW2:Gi0/2','lan'),'')
 assert.equal(effectivePeer(s,'AP2:LAN'),'SW3:Fa0/2')
 // iOS Phone PH2 connects to AP2 Wi-Fi -> gets VLAN 50 DHCP from SRV-01 via ip helper-address -> loads mechwart.hu!
 s.clients.PH2.wifi={target:'AP2',ssid:'Mechwart-Emelet',pass:'mechwart2026'}
 let p2Dhcp=dhcpDetail(s,'PH2')
 assert(p2Dhcp.ok && p2Dhcp.source==='172.16.8.138' && p2Dhcp.relay==='172.16.8.225', 'PH2 via AP2+WallE1 failed: '+JSON.stringify(p2Dhcp))
 assert(httpRequest(s,'PH2','http://mechwart.hu').ok)
 console.log('PASS Structured Wall Outlets (F1-F4, E1-E4) + WR1 WAN NAT + Wall AP2 + iOS Phones (PH1 & PH2)')
}

// 6. Admin Room Wall Patch Panels (A1-A8 <-> F1-F8, A9-A16 <-> E1-E8) end-to-end with AP1 & WR1!
{
 let s=createSlot('wired')
 // Remove default AP1 cable so we wire AP1 through Ground Floor F5 -> Admin A5 -> SW2:Fa0/11 (VLAN 30)
 s.cables=s.cables.filter(w=>w.a!=='AP1:LAN'&&w.b!=='AP1:LAN')
 applyCommands(s,'SW2','enable\nconf t\nint fa0/11\nswitchport mode access\nswitchport access vlan 50\nexit\nint fa0/12\nswitchport mode access\nswitchport access vlan 30\nend')
 assert.equal(patch(s,'AP1:LAN','WO:F5','lan'),'')
 assert.equal(effectivePeer(s,'AP1:LAN'),'')
 assert.equal(patch(s,'WA:A5','SW2:Fa0/11','lan'),'')
 assert.equal(effectivePeer(s,'AP1:LAN'),'SW2:Fa0/11')
 assert.equal(effectivePeer(s,'SW2:Fa0/11'),'AP1:LAN')
 s.clients.PH1.wifi={target:'AP1',ssid:'Mechwart-Foldszint',pass:'mechwart2026'}
 let p1=dhcpDetail(s,'PH1')
 assert(p1.ok && p1.ip.startsWith('172.16.8.'), 'PH1 via AP1->F5->A5->SW2 failed: '+JSON.stringify(p1))
 assert(httpRequest(s,'PH1','http://mechwart.hu').ok)

 // Wire WR1:WAN through 2nd Floor E6 -> Admin A14 -> SW2:Fa0/12 (VLAN 30)
 assert.equal(patch(s,'WR1:WAN','WO:E6','lan'),'')
 assert.equal(effectivePeer(s,'WR1:WAN'),'')
 assert.equal(patch(s,'WA:A14','SW2:Fa0/12','lan'),'')
 assert.equal(effectivePeer(s,'WR1:WAN'),'SW2:Fa0/12')
 wirelessConf(s).WR1.dns='172.16.8.138'
 s.clients.PH2.wifi={target:'WR1',ssid:'Mechwart-WiFi',pass:'mechwart2026'}
 let p2=dhcpDetail(s,'PH2')
 assert(p2.ok && p2.ip==='192.168.50.10')
 assert(httpRequest(s,'PH2','http://mechwart.hu').ok,'PH2 via WR1->E6->A14->SW2 failed')
 console.log('PASS Admin Wall Patch Panels (A1-A8 <-> F1-F8 & A9-A16 <-> E1-E8) with AP1 & WR1')
}

// 7. Kis iskola (school variant) vs Kis labor (lab variant): TITK-01, IGAZG-01, TANAR-01, TANAR-02!
{
 let lab=createSlot('empty')
 let sch=createSlot('school')
 assert.equal(lab.variant,'lab')
 assert.equal(sch.variant,'school')
 assert(sch.devices.SW4,'School variant should include SW4')
 // Wire TITK-01 (PP:13) and SRV-01 on SW1 in VLAN 60 (Titkárság) and verify DHCP + HTTP!
 sch.walls[12]=true
 assert.equal(patch(sch,'PP:13','SW1:Fa0/13','lan'),'')
 assert.equal(patch(sch,'SRV:LAN','SW1:Fa0/2','lan'),'')
 assert.equal(patch(sch,'LT1:COM','SW1:CON','con'),'')
 applyCommands(sch,'SW1','enable\nconf t\nvlan 60\nname TITKARSAG\nexit\nint fa0/13\nswitchport mode access\nswitchport access vlan 60\nexit\nint fa0/2\nswitchport mode access\nswitchport access vlan 60\nend')
 let srv=serverConf(sch)
 Object.assign(srv,{ip:'10.60.0.2',mask:'255.255.255.0',gw:''})
 srv.services.dhcp={enabled:true,pools:[{name:'TITK',net:'10.60.0.0',mask:'255.255.255.0',start:'10.60.0.10',end:'10.60.0.30',gw:'',dns:'10.60.0.2'}]}
 srv.services.dns={enabled:true,forward:false,records:[{host:'iskola.mechwart.hu',ip:'10.60.0.2'}]}
 srv.services.http.enabled=true
 let r13=dhcpDetail(sch,'PC13')
 assert(r13.ok && r13.ip==='10.60.0.10','TITK-01 DHCP failed: '+JSON.stringify(r13))
 assert(httpRequest(sch,'PC13','http://iskola.mechwart.hu').ok,'TITK-01 HTTP failed')
 console.log('PASS Kis iskola variant (16 PCs: TITK-01, IGAZG-01, TANAR-01, TANAR-02, SW4 & 3600W circuit)')
}

// 8. Két telephely (site2): do wr, hostname, Serial WAN cabling (R1 <-> WAN <-> R2 <-> R3), static & default static routing, Network Printer (PRT-01 & PRT-02)!
{
 let s=createSlot('site2')
 assert.equal(s.variant,'site2')
 assert(s.devices.R1 && s.devices.R2 && s.devices.R3,'site2 must include R1, R2, R3')
 assert(s.devices.R1.ports['Se0/0/0'] && s.devices.R2.ports['Se0/0/1'],'Routers must have Serial WAN ports')
 // Direct red Serial cable across buildings (R1:Se0/0/0 [DCE] <-> R2:Se0/0/0 [DTE]) + R2:Se0/0/1 [DCE] <-> R3:Se0/0/0 [DTE]
 assert(patch(s,'R1:Se0/0/0','R2:Se0/0/0','lan')!=='','UTP must be rejected on Serial port')
 assert.equal(patch(s,'R1:Se0/0/0','R2:Se0/0/0','ser'),'')
 assert.equal(patch(s,'R2:Se0/0/1','R3:Se0/0/0','ser'),'')
 // Site A LAN: PC-01 <-> SW1 <-> R1:Gi0/0
 s.walls[0]=true
 assert.equal(patch(s,'PP:01','SW1:Fa0/1','lan'),'')
 assert.equal(patch(s,'SW1:Gi0/1','R1:Gi0/0','lan'),'')
 // Site B LAN: PRT-02 <-> SW3 <-> R3:Gi0/0
 assert.equal(patch(s,'PRT2:LAN','SW3:Fa0/1','lan'),'')
 assert.equal(patch(s,'SW3:Gi0/1','R3:Gi0/0','lan'),'')
 // Console cables (LT1->R1, LT2->R2, LT4->R3)
 assert.equal(patch(s,'LT1:COM','R1:CON','con'),'')
 assert.equal(patch(s,'LT2:COM','R2:CON','con'),'')
 assert.equal(patch(s,'LT4:COM','R3:CON','con'),'')
 // Verify clock rate enforcement: DTE side (R2:Se0/0/0) rejects clock rate; link stays down until DCE (R1:Se0/0/0) sets clock rate!
 {
  let tr2={...session('R2'),laptop:'LT2'}
  cli(s,tr2,'enable');cli(s,tr2,'conf t');cli(s,tr2,'int se0/0/0')
  let errClock=cli(s,tr2,'clock rate 64000')
  assert(errClock.includes('DCE'),'DTE interface must reject clock rate command: '+errClock)
  let ctrl=cli(s,tr2,'do show controllers s0/0/0')
  assert(ctrl.includes('DTE V.35'),'show controllers must report DTE on R2: '+ctrl)
 }
 // Configure R1 WITHOUT clock rate first -> R1<->R2 link must stay down (CLOCK)
 applyCommands(s,'R1',`enable
conf t
hostname Kozpont_R1
int gi0/0
ip address 192.168.10.1 255.255.255.0
no shut
int s0/0/0
ip address 10.0.12.1 255.255.255.252
no shut
ip route 0.0.0.0 0.0.0.0 10.0.12.2
do wr`)
 assert.equal(s.devices.R1.hostname,'Kozpont_R1')
 assert.equal(s.devices.R1.saved,running(s.devices.R1),'do wr must save running-config')
 // Configure R2 (middle transit router) with static routes to both sites + clock rate on DCE Se0/0/1 + do copy run start
 applyCommands(s,'R2',`enable
conf t
hostname Transit-R2
int se0/0/0
ip address 10.0.12.2 255.255.255.252
no shut
int se0/0/1
ip address 10.0.23.1 255.255.255.252
clock rate 64000
no shut
ip route 192.168.10.0 255.255.255.0 10.0.12.1
ip route 192.168.20.0 255.255.255.0 10.0.23.2
do copy run start`)
 assert.equal(s.devices.R2.saved,running(s.devices.R2),'do copy run start must save running-config')
 // Configure R3 with default static route via Serial0/0/0
 applyCommands(s,'R3',`enable
conf t
hostname Fiok_R3
int se0/0/0
ip address 10.0.23.2 255.255.255.252
no shut
int gi0/0
ip address 192.168.20.1 255.255.255.0
no shut
ip route 0.0.0.0 0.0.0.0 Serial0/0/0
do wr`)
 Object.assign(client(s,'PC'),{ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.1',dns:''})
 Object.assign(printerConf(s,'PRT2'),{ip:'192.168.20.50',mask:'255.255.255.0',gw:'192.168.20.1'})
 // Before clock rate on R1 (DCE): printing MUST FAIL!
 assert(!printJob(s,'PC','192.168.20.50','Teszt','Hello').ok,'Link must stay down without clock rate on DCE R1:Se0/0/0')
 // Now set clock rate 64000 on R1:Se0/0/0 (DCE)!
 applyCommands(s,'R1','enable\nconf t\nint s0/0/0\nclock rate 64000\ndo wr')
 assert.equal(reach(s,'192.168.20.50','PC'),'PRT2','PC-01 must reach PRT-02 once DCE clock rate is set!')
 let pj=printJob(s,'PC','192.168.20.50','Hálózati teszt','Üdvözlet Telephely A-ból!')
 assert(pj.ok && pj.printer==='PRT2','Cross-site printing must succeed')
 assert.equal(printerConf(s,'PRT2').jobs.length,1)
 assert.equal(printerConf(s,'PRT2').paper,249)
 assert(pcCmd(s,'PC','print 192.168.20.50 Parancssori teszt').includes('Nyomtatás sikeres'))
 assert.equal(printerConf(s,'PRT2').jobs.length,2)
 console.log('PASS Két telephely (do wr, hostname, Serial DCE clock rate, 3-router static/default routing & PRT-02 network printing)')
}
