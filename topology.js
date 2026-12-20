import {installed,runStatus} from './wall.js'
import {accessPoints,extraUpstairs,rackLabel,isMini,fieldLaptop,miniSwitches,portable,mobilePlace,battery} from './physical.js'
import {powered,supplied,plugged,connectedSupply,stripOutage,present,isSchool,isSite2,isPrinter} from './physical.js'
import {allClients,phones,printers,allEndpoints,wallOutlets,outletInfo,adminForWall,wallForAdmin,client,dev,portname,names,label,state,wire,peer,other,laptops,dceEnd} from './physical.js'
import {network,rackSlots,serverConf,wirelessConf,wirelessPos,cabinetState,wifiConnected,diagnostics,linkReady,printerConf} from './sim.js'

function roundRect(g,x,y,w,h,r=10){
 r=Math.min(r,w/2,h/2)
 g.beginPath()
 g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r)
 g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
 g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r)
 g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y)
 g.closePath()
}

function nodeKey(p){
 let d=dev(p),k=portname(p)
 if(d==='WAN')return 'WAN'
 if(d==='PP')return allClients[+k-1]||d
 if(d==='WO'||d==='WP')return 'WALL:'+k
 if(d==='WA')return 'WALL:'+wallForAdmin(k)
 if(d==='RISER')return 'RISER:G'+(k.endsWith('2')?'2':'1')
 return d
}

function roomShort(room){
 return ['Szerverlabor','Gépterem 1','Gépterem 2','Emelet','Titkárság','Burgundia'][room]||'Labor'
}

function deviceSub(s,id){
 if(id==='WAN')return 'Mechwart ↔ Burgundia'
 if(id==='ISP')return '198.51.100.1 · WAN'
 if(id==='SRV'){
  let srv=serverConf(s)
  let tags=[srv.services.dhcp.enabled?'DHCP':'',srv.services.dns.enabled?'DNS':'',srv.services.http.enabled?'HTTP':''].filter(Boolean).join('/')
  return (srv.ip||'Nincs IP')+(tags?' · '+tags:'')
 }
 if(id==='WR1'){
  let w=wirelessConf(s).WR1,wp=wirelessPos(s).WR1
  return (w.enabled?w.ssid+' · '+w.ip:'Kikapcsolva')+(wp?' · '+roomShort(wp.room):'')
 }
 if(accessPoints.includes(id)){
  let a=wirelessConf(s)[id],wp=wirelessPos(s)[id]
  return (a?.enabled?a.ssid:'Ki')+(wp?' · '+roomShort(wp.room):'')
 }
 if(s.devices[id]){
  let d=s.devices[id]
  if(id.startsWith('R')){
   let ips=Object.entries(d.ports).filter(([,p])=>p.ip&&p.up).map(([n,p])=>n.replace('Gi0/','G')+':'+p.ip)
   return ips.slice(0,2).join(' · ')||'Router'
  }
  let svis=Object.entries(d.ports).filter(([n,p])=>n.startsWith('Vlan')&&p.ip&&p.up).map(([n,p])=>n+': '+p.ip)
  let vlans=Object.keys(d.vlans).filter(v=>v!=='1')
  return svis[0]||(vlans.length?'VLAN '+vlans.join(','):'L2 Switch')
 }
 if(allEndpoints.includes(id)){
  let c=client(s,id)
  let wf=wifiConnected(s,id)
  return (c.ip||'Nincs IP')+(wf.ok?' · Wi-Fi':'')
 }
 return 'RS-232 · COM1'
}

function portBadge(s,p){
 let d=dev(p),k=portname(p)
 if(d==='WAN')return 'WAN-S'+k.slice(1)+' '+k[0]
 if(d==='WO')return k
 if(d==='WA')return k
 if(d==='WP')return k+' (R)'
 if(d==='RISER')return k.startsWith('DN')?'G'+k.slice(2)+'↓':'G'+k.slice(2)+'↑'
 if(d==='PP')return 'LAN'
 let dv=s.devices[d]
 if(!dv)return k
 let po=dv.ports[k]
 if(!po)return k
 if(!d.startsWith('R')){
  if(po.mode==='trunk')return k+' (TRK)'
  if(po.access&&po.access!==1)return k+' (V'+po.access+')'
 }
 return k
}

function drawPortChip(g,x,y,w,h,txt,status,tag=''){
 // status: 'free' | 'up' | 'down' | 'con' | 'wifi' | 'wait'
 const colors={
  free:{bg:'#f1f5f9',bd:'#cbd5e1',fg:'#64748b'},
  up:{bg:'#dcfce7',bd:'#16a34a',fg:'#14532d'},
  down:{bg:'#fee2e2',bd:'#dc2626',fg:'#991b1b'},
  con:{bg:'#ccfbf1',bd:'#0d9488',fg:'#115e59'},
  wifi:{bg:'#ede9fe',bd:'#7c3aed',fg:'#5b21b6'},
  wait:{bg:'#fef3c7',bd:'#d97706',fg:'#92400e'}
 }[status]||{bg:'#f1f5f9',bd:'#cbd5e1',fg:'#64748b'}
 roundRect(g,x,y,w,h,3.5)
 g.fillStyle=colors.bg;g.fill()
 g.lineWidth=status==='free'?1:1.5;g.strokeStyle=colors.bd;g.stroke()
 g.fillStyle=colors.fg
 g.textAlign='center'
 g.font=(status==='free'?'600 ':'700 ')+(h>=18?9.5:8.5)+'px ui-monospace, SFMono-Regular, monospace'
 g.fillText(txt,x+w/2,y+(tag?h*.48:h*.68),Math.max(1,w-2))
 if(tag){
  g.font='700 7.5px ui-monospace, SFMono-Regular, monospace'
  g.fillText(tag,x+w/2,y+h*.88,Math.max(1,w-2))
 }
}

function portStatus(s,fullPort){
 let w=wire(s,fullPort)
 if(!w)return 'free'
 if(w.type==='con')return 'con'
 let st=state(s,w)
 if(st==='WAIT'&&!s.live?.err[fullPort])return 'wait'
 return st==='UP'?(linkReady(s,fullPort)?'up':'wait'):'down'
}

// Use the very same cells for the cable anchors and the port badges.
function switchGrid(pw,mini){
 const rightW=Math.min(72,pw*.22),leftW=pw-rightW-6
 const cols=mini?4:leftW<95?6:leftW<185?8:12,rows=mini?2:24/cols
 const gap=2,cw=(leftW-gap*(cols-1))/cols,ch=80/rows-3
 return {rightW,leftW,gap,cw,ch,cols}
}

function extraRows(s){
 const rows=Object.entries(rackSlots(s)).filter(([n,list])=>+n>2&&list.length)
 const mobile=[...miniSwitches,fieldLaptop].filter(id=>present(s,id))
 if(mobile.length)rows.push(['mobile',mobile])
 return rows
}
export function topologyHeight(s){
 return 1080+(present(s,'PC17')?152:0)+extraRows(s).length*208
}
export function drawTopology(canvas,s,net=network(s)){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 g.save()
 const height=topologyHeight(s)
 g.scale(W/1800,H/height)

 // Clean Mechwart whiteboard canvas with subtle grid
 g.fillStyle='#f8fafc'
 g.fillRect(0,0,1800,height)
 g.fillStyle='#e2e8f0'
 for(let x=36;x<1776;x+=36)for(let y=88;y<1020;y+=36)g.fillRect(x,y,2,2)

 // Header bar
 g.fillStyle='#1b3a6b'
 g.fillRect(0,0,1800,68)
 g.fillStyle='#c98a1d'
 g.fillRect(0,68,1800,5)
 g.fillStyle='#ffffff'
 g.font='700 24px system-ui, -apple-system, sans-serif'
 g.textAlign='left'
 const site2=isSite2(s),school=isSchool(s)||site2
 g.fillText(site2?'MECHWART ↔ BURGUNDIA  ·  2D TOPOLÓGIA':school?'DSZC MECHWART · KIS ISKOLA  ·  2D TOPOLÓGIA':'DSZC MECHWART LABOR  ·  2D TOPOLÓGIA',28,43)

 const slots=rackSlots(s)
 const r1Devs=slots[1],r2Devs=slots[2]
 const cab=cabinetState(s),wp=wirelessPos(s)
 const activeUp=s.cables.filter(w=>state(s,w)==='COM'||linkReady(s,w.a)).length
 const wifiLinks=allEndpoints.map(id=>({id,wf:wifiConnected(s,id)})).filter(x=>x.wf.ok)
 const stored=['WR1',...accessPoints,'PH1','PH2'].filter(id=>cab[id]==='cabinet').map(id=>names[id]||id)
 g.font='600 17px ui-monospace, SFMono-Regular, monospace'
 g.fillStyle='#e2e8f0'
 g.textAlign='right'
 g.fillText(s.cables.length+' kábel ('+activeUp+' aktív)  ·  '+wifiLinks.length+' Wi-Fi  ·  '+Object.keys(s.devices).length+' router és switch'+(stored.length?'  ·  Szekrényben: '+stored.join(', '):''),1772,42,1030)

 const headings=[],reserved=[]
 const zone=(x,y,w,h,title,bg,border,titleCol)=>{
  roundRect(g,x,y,w,h,12)
  g.fillStyle=bg;g.fill()
  g.lineWidth=2;g.strokeStyle=border;g.stroke()
  g.fillStyle=titleCol
  g.font='700 14px system-ui, sans-serif'
  g.textAlign='left'
  const width=Math.min(w-28,g.measureText(title).width)
  reserved.push({x:x+14+width/2,y:y+17,w:width+10,h:22})
  headings.push(()=>{
   g.textAlign='left';g.font='700 14px system-ui, sans-serif'
   g.fillStyle=bg;g.fillRect(x+10,y+6,width+8,22)
   g.fillStyle=titleCol;g.fillText(title,x+14,y+23,w-28)
  })
 }

 // Top row: WAN + Rack 01 + Rack 02
 zone(20,86,204,174,'WAN / INTERNET','#f1f5f9','#94a3b8','#334155')
 zone(240,86,878,342,site2?'RACK 01 · MECHWART (KÖZPONT · R1, SW1, SW2)':'RACK 01 · ADMIN TEREM / FÖLDSZINT','#eff6ff','#93c5fd','#1d4ed8')
 zone(1134,86,646,342,site2?'RACK 02 · BURGUNDIA (FIÓKTELEP · R2, R3, SW3)':'RACK 02 · EMELET (FENTI IRODA)','#fef3c7','#d97706','#9a3412')

 // Middle row: Structured Wall Ports (Admin A1-A16 <-> F1-F8 & E1-E8 + Risers G1-G2)
 zone(20,444,1760,126,'FALI PORTOK  ·  ADMIN A1–A8 (↔ FÖLDSZINT F1–F8)   |   ADMIN A9–A16 (↔ EMELET E1–E8)   |   GERINC G1–G2','#ffffff','#94a3b8','#1b3a6b')

 // Bottom row: Ground Floor & 2nd Floor Endpoints (including placed WR1 / AP1 / AP2 / TEL / PRT)
 zone(20,586,1098,424,site2?'MECHWART · SRV-01, PRT-01, LAPTOPOK & PC 01–12':school?'FÖLDSZINT · SZERVERTEREM, 101–102 INFÓ TEREM & TITKÁRSÁG / IGAZGATÓSÁG':'FÖLDSZINTI ESZKÖZÖK · SZERVER, PRT-01, LAPTOPOK, GÉPTEREM 1–2 & WI-FI','#f8fafc','#cbd5e1','#334155')
 zone(1134,586,646,424,site2?'BURGUNDIA (2 KIS SZOBA) · LT-04, PRT-02, B-PC1 & B-PC2':school?'EMELET · 201-ES TEREM, TANÁRI SZOBA & KÖNYVTÁR':'EMELETI ESZKÖZÖK · PC 09–12 & ELHELYEZETT WI-FI',site2?'#fffbeb':'#f5f3ff',site2?'#f59e0b':'#c4b5fd',site2?'#9a3412':'#6d28d9')

 // Node layout registry: id -> {x, y, w, h, kind}
 const pos={}
 pos['ISP']={x:122,y:184,w:168,h:96,kind:'wan'}

 if(site2||s.cables.some(w=>[w.a,w.b].some(p=>dev(p)==='WAN'))){
  zone(20,274,204,154,'SOROS BÉRELT VONAL','#fff7ed','#fb923c','#9a3412')
  pos.WAN={x:122,y:361,w:168,h:102,kind:'serial'}
 }

 // Rack 01 routers (top) & switches (bottom)
 const r1Routers=r1Devs.filter(id=>id.startsWith('R'))
 const r1Switches=r1Devs.filter(id=>!id.startsWith('R'))
 r1Routers.forEach((id,i)=>{
  let step=844/Math.max(1,r1Routers.length)
  pos[id]={x:257+step*(i+.5),y:178,w:Math.min(248,step-16),h:106,kind:'router'}
 })
 r1Switches.forEach((id,i)=>{
  let step=844/Math.max(1,r1Switches.length)
  pos[id]={x:257+step*(i+.5),y:334,w:Math.min(390,step-16),h:146,kind:'switch'}
 })

 // Rack 02 routers (top) & switches (bottom)
 const r2Routers=r2Devs.filter(id=>id.startsWith('R'))
 const r2Switches=r2Devs.filter(id=>!id.startsWith('R'))
 r2Routers.forEach((id,i)=>{
  let step=612/Math.max(1,r2Routers.length)
  pos[id]={x:1151+step*(i+.5),y:178,w:Math.min(248,step-16),h:106,kind:'router'}
 })
 r2Switches.forEach((id,i)=>{
  let step=612/Math.max(1,r2Switches.length)
  pos[id]={x:1151+step*(i+.5),y:r2Routers.length?334:264,w:Math.min(380,step-16),h:146,kind:'switch'}
 })

 // Wall ports strip nodes: WALL:F1..F8, WALL:E1..E8, RISER:G1, RISER:G2
 const stripItems=[
  ...wallOutlets.map(k=>({id:'WALL:'+k,kind:'wall',wk:k,aid:adminForWall(k)})),
  {id:'RISER:G1',kind:'riser',num:'1'},
  {id:'RISER:G2',kind:'riser',num:'2'}
 ]
 stripItems.forEach((it,i)=>{
  let gap=(i>=8?12:0)+(i>=16?12:0)
  let cw=91,startX=36+i*94.5+gap
  pos[it.id]={x:startX+cw/2,y:517,w:cw,h:76,kind:it.kind,meta:it}
 })

 // Dynamically collect placed Wireless Routers, Access Points, and active Phones per floor!
 const groundDynamic=[]
 const upperDynamic=[]
 const addIfPlaced=(id,kind)=>{
  if(!present(s,id))return
  let st=cab[id]
  let wired=s.cables.some(w=>dev(w.a)===id||dev(w.b)===id)
  if(st!=='placed'&&!wired)return
  let r=wp[id]?.room??(id==='AP2'||id==='WR1'?3:1)
  if(site2?r===5:r===3)upperDynamic.push({id,kind})
  else groundDynamic.push({id,kind})
 }
 addIfPlaced('WR1','wr')
 for(const id of accessPoints)addIfPlaced(id,'ap')
 for(let ph of phones){
  let st=cab[ph]
  let wf=wifiConnected(s,ph)
  if(st==='cabinet'&&!wf.ok)continue
  let pRoom=s.phonePos?.[ph]?.room??(ph==='PH2'?3:0)
  if(wf.ok&&wp[wf.target])pRoom=wp[wf.target].room
  if(site2?pRoom===5:pRoom===3)upperDynamic.push({id:ph,kind:'phone'})
  else groundDynamic.push({id:ph,kind:'phone'})
 }

 // Ground floor top row: SRV-01 + PRT-01 + LT-01..03 + any ground-floor placed WR1 / AP1 / AP2 / Phones
 const groundTop=[
  ...(present(s,'SRV')?[{id:'SRV',kind:'srv'}]:[]),
  ...(present(s,'PRT1')?[{id:'PRT1',kind:'printer'}]:[]),
  ...groundDynamic,
  ...laptops.filter(id=>id!=='LT4'&&id!==fieldLaptop&&present(s,id)).map(id=>({id,kind:'laptop'}))
 ]
 if(present(s,'LT4'))upperDynamic.unshift({id:'LT4',kind:'laptop'})
 if(present(s,'PRT2'))upperDynamic.unshift({id:'PRT2',kind:'printer'})
 {
  let avail=1066,step=avail/groundTop.length
  groundTop.forEach((item,i)=>{
   let w=Math.min(item.kind==='wr'?190:item.kind==='srv'?188:item.kind==='ap'?168:142,step-12)
   pos[item.id]={x:36+step*(i+.5),y:668,w,h:96,kind:item.kind}
  })
 }

 // Ground floor PCs: site2 (all 12 Mechwart PCs + B-PC1/B-PC2 in Burgundia), School (5+5), or Lab (4+4)
 if(site2){
  allClients.slice(0,6).forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:125+i*177.5,y:812,w:166,h:82,kind:'pc'}
  })
  allClients.slice(6,12).forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:125+i*177.5,y:938,w:166,h:82,kind:'pc'}
  })
  ;['PC13','PC14'].forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:1302+i*310,y:838,w:264,h:84,kind:'pc'}
  })
 }else if(school){
  ;['PC','PC2','PC3','PC4','PC13'].forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:144+i*212,y:812,w:194,h:84,kind:'pc'}
  })
  ;['PC5','PC6','PC7','PC8','PC14'].forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:144+i*212,y:940,w:194,h:84,kind:'pc'}
  })
 }else{
  allClients.slice(0,4).forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:164+i*256,y:812,w:222,h:84,kind:'pc'}
  })
  allClients.slice(4,8).forEach((id,i)=>{
   if(!present(s,id))return
   pos[id]={x:164+i*256,y:940,w:222,h:84,kind:'pc'}
  })
 }

 // Upstairs top row: any upstairs placed WR1 / AP1 / AP2 / Phones
 if(upperDynamic.length){
  let avail=614,step=avail/upperDynamic.length
  upperDynamic.forEach((item,i)=>{
   let w=Math.min(item.kind==='wr'?210:190,step-14)
   pos[item.id]={x:1150+step*(i+.5),y:668,w,h:96,kind:item.kind}
  })
 }else{
  reserved.push({x:1457,y:668,w:540,h:26})
  headings.push(()=>{
   g.fillStyle=site2?'#fffbeb':'#f5f3ff';g.fillRect(1187,655,540,26)
   g.fillStyle='#64748b';g.font='italic 13px system-ui, sans-serif';g.textAlign='center'
   g.fillText('A kihelyezett hozzáférési pontok és Wi-Fi-routerek itt jelennek meg.',1457,672,528)
  })
 }

 // Upstairs PCs: Lab (2x2 PC-09..12) or School (2x3 including TANAR-01 & TANAR-02); site2 already placed B-PC1/2
 if(site2){
 }else if(school){
  ['PC9','PC10','PC15','PC11','PC12','PC16'].forEach((id,i)=>{
   let col=i%3,row=Math.floor(i/3)
   if(!present(s,id))return
   pos[id]={x:1251+col*206,y:812+row*128,w:192,h:84,kind:'pc'}
  })
 }else{
  allClients.slice(8,12).forEach((id,i)=>{
   let col=i%2,row=Math.floor(i/2)
   if(!present(s,id))return
   pos[id]={x:1302+col*310,y:812+row*128,w:264,h:84,kind:'pc'}
  })
 }

 let rowY=1022
 if(present(s,'PC17')){
  zone(20,rowY,1760,142,'EMELET · MÁSODIK GÉPSOR','#f5f3ff','#c4b5fd','#5b21b6')
  extraUpstairs.forEach((id,i)=>pos[id]={x:240+i*440,y:rowY+85,w:312,h:84,kind:'pc'})
  rowY+=152
 }
 for(const [n,list] of extraRows(s)){
  zone(20,rowY,1760,198,n==='mobile'?'HORDOZHATÓ ESZKÖZÖK':rackLabel(n).toUpperCase()+(+n===5?' · EMELET':' · ADMIN'),'#eff6ff','#93c5fd','#1e40af')
  const step=1720/list.length
  list.forEach((id,i)=>{
   const router=id.startsWith('R')
   pos[id]={x:40+(i+.5)*step,y:rowY+111,w:Math.min(390,step-12),h:id===fieldLaptop?96:router?106:146,kind:id===fieldLaptop?'laptop':router?'router':'switch'}
  })
  rowY+=208
 }
 // Compute exact per-port anchor coordinates so every cable starts/ends directly at its exact port chip!
 const portAnchors={}
 const regPort=(fp,x,y,w,h)=>{portAnchors[fp]={x:x+w/2,y:y+h/2,topY:y,botY:y+h,leftX:x,rightX:x+w}}
 for(let it of stripItems){
  let n=pos[it.id],x=n.x-n.w/2,y=n.y-n.h/2
  if(it.kind==='wall'){
   regPort('WA:'+it.aid,x+5,y+5,n.w-10,20)
   regPort('WP:'+it.wk,x+5,y+5,n.w-10,20)
   regPort('WO:'+it.wk,x+5,y+38,n.w-10,20)
  }else{
   regPort('RISER:DN'+it.num,x+5,y+23,n.w-10,19)
   regPort('RISER:UP'+it.num,x+5,y+47,n.w-10,19)
  }
 }
 for(let [id,n] of Object.entries(pos)){
  if(n.kind==='wall'||n.kind==='riser')continue
  let x=n.x-n.w/2,y=n.y-n.h/2,py=y+52,pw=n.w-16
  if(n.kind==='router'&&s.devices[id]){
   let dv=s.devices[id],rPorts=[...Object.keys(dv.ports).filter(k=>!k.includes('.')),'CON']
   let gap=4,cw=(pw-gap*(rPorts.length-1))/rPorts.length
   rPorts.forEach((pn,idx)=>regPort(id+':'+pn,x+8+idx*(cw+gap),py,cw,38))
  }else if(n.kind==='switch'&&s.devices[id]){
   let {rightW,leftW,gap,cw,ch,cols}=switchGrid(pw,isMini(id))
   for(let i=0;i<(isMini(id)?8:24);i++){
    let col=i%cols,row=Math.floor(i/cols)
    regPort(id+':Fa0/'+(i+1),x+8+col*(cw+gap),py+row*(ch+3),cw,ch)
   }
   let rx=x+8+leftW+6,rh=23
   ;['Gi0/1','Gi0/2','CON'].forEach((pn,idx)=>regPort(id+':'+pn,rx,py+idx*(rh+3),rightW,rh))
  }else if(n.kind==='wr'){
   let wPorts=['WAN','LAN1','LAN2','LAN3','LAN4'],gap=3,cw=(pw-gap*5)/6
   wPorts.forEach((pn,idx)=>regPort('WR1:'+pn,x+8+idx*(cw+gap),py,cw,30))
   regPort('WR1:WIFI',x+8+5*(cw+gap),py,cw,30)
  }else if(n.kind==='ap'){
   let cw=(pw-5)/2
   regPort(id+':LAN',x+8,py,cw,30)
   regPort(id+':WIFI',x+8+cw+5,py,cw,30)
  }else if(n.kind==='srv'){
   regPort('SRV:LAN',x+8,py,(pw-4)/2,30);regPort('SRV:CON',x+10+pw/2,py,(pw-4)/2,30)
  }else if(n.kind==='serial'){
   for(let [i,k] of ['A1','B1','A2','B2'].entries())regPort('WAN:'+k,x+8+i%2*78,py+Math.floor(i/2)*23,74,19)
  }else if(n.kind==='wan'){
   regPort('ISP:LAN',x+8,py,pw,30)
  }else if(n.kind==='laptop'){
   regPort(id+':COM',x+8,py,pw,30)
  }else if(n.kind==='printer'){
   regPort(id+':LAN',x+8,py,pw,30)
  }else if(n.kind==='phone'){
   regPort(id+':WIFI',x+8,py,pw,30)
  }else if(n.kind==='pc'){
   let pp='PP:'+String(allClients.indexOf(id)+1).padStart(2,'0'),cw=(pw-5)/2
   regPort(pp,x+8,py,cw,22)
   regPort(id+':WIFI',x+8+cw+5,py,cw,22)
  }
 }

 // Collect edges directly (cables to WO/WA/WP/RISER visibly connect through their exact wall/riser box!)
 const edges=[]
 const pendingWall=[]
 for(let wk of wallOutlets){
  let aid=adminForWall(wk),wo='WO:'+wk,wa='WA:'+aid,wpP='WP:'+wk
  let wRoom=wire(s,wo),wAdm=wire(s,wa),wRack=wire(s,wpP)
  if(wRoom&&!wAdm&&!wRack)pendingWall.push(wk+' ('+label(other(wRoom,wo))+') → '+aid+' üres')
  else if((wAdm||wRack)&&!wRoom)pendingWall.push(aid+' ('+label(other(wAdm||wRack,wAdm?wa:wpP))+') → '+wk+' üres')
 }
 for(let n of ['1','2']){
  let dn='RISER:DN'+n,upP='RISER:UP'+n
  let w1=wire(s,dn),w2=wire(s,upP)
  if(w1&&!w2)pendingWall.push('G'+n+' (Fsz) → Em üres')
  else if(w2&&!w1)pendingWall.push('G'+n+' (Em) → Fsz üres')
 }
 for(let w of s.cables){
  let st=state(s,w)
  let ok=st==='COM'||st==='UP'&&linkReady(s,w.a)
  let isRiser=dev(w.a)==='RISER'||dev(w.b)==='RISER'
  edges.push({a:w.a,b:w.b,tag:w.tag,type:isRiser?'riser':w.type,ok,st,dce:dceEnd(s,w)})
 }

 // Helper to compute clean start/end anchor on exact port chip or device border
 const edgeAnchor=(portStr,otherPt)=>{
  let pa=portAnchors[portStr]
  let k=nodeKey(portStr),n=pos[k]
  if(!n)return null
  let ax=pa?pa.x:n.x
  let d=dev(portStr)
  if(k.startsWith('WALL:')){
   return {x:ax,y:(d==='WA'||d==='WP')?n.y-n.h/2:n.y+n.h/2}
  }
  if(k.startsWith('RISER:')){
   return {x:ax,y:n.y-n.h/2}
  }
  if(otherPt){
   if(Math.abs(otherPt.y-n.y)<n.h*.55){
    return {x:otherPt.x<n.x?n.x-n.w/2:n.x+n.w/2,y:pa?pa.y:n.y}
   }
   if(otherPt.y<n.y)return {x:ax,y:n.y-n.h/2}
   return {x:ax,y:n.y+n.h/2}
  }
  return {x:ax,y:n.y}
 }

 // Draw cable curves BEFORE nodes (so lines tuck cleanly under cards) and save pills to draw cleanly ON TOP!
 const pillQueue=[]
 const pairCounts=new Map()
 for(let e of edges){
  let ka=nodeKey(e.a),kb=nodeKey(e.b)
  let na=pos[ka],nb=pos[kb]
  if(!na||!nb)continue
  let pk=[ka,kb].sort().join('|')
  let idx=pairCounts.get(pk)||0
  pairCounts.set(pk,idx+1)

  let pa=edgeAnchor(e.a,nb),pb=edgeAnchor(e.b,na)
  let col=e.type==='ser'?'#dc2626':e.type==='con'?'#0d9488':e.type==='cross'?'#ea580c':e.type==='riser'?'#ca8a04':'#2563eb'
  if(!e.ok)col='#991b1b'

  let mx=(pa.x+pb.x)/2,my=(pa.y+pb.y)/2
  let dx=pb.x-pa.x,dy=pb.y-pa.y,len=Math.hypot(dx,dy)||1
  let offset=(idx%2===0?1:-1)*(idx===0?10:18+idx*14)
  let cx=mx+(-dy/len)*offset,cy=my+(dx/len)*offset

  g.save()
  g.beginPath()
  g.moveTo(pa.x,pa.y)
  g.quadraticCurveTo(cx,cy,pb.x,pb.y)
  g.strokeStyle=col
  g.lineWidth=e.type==='riser'?3.8:e.type==='con'?2.4:2.8
  if(!e.ok)g.setLineDash([7,5])
  g.stroke()
  g.restore()

  // Single concise midpoint pill showing exact port-to-port pair (e.g. "Fa0/4 ↔ A4") so labels never crowd device borders!
  let ba=portBadge(s,e.a),bb=portBadge(s,e.b)
  if(e.type==='ser'&&e.dce){
   if(e.dce===e.a)ba+=' ⏱'
   else if(e.dce===e.b)bb+=' ⏱'
  }
  let txt=ba&&bb?(ba+' ↔ '+bb):(ba||bb)
  if(e.tag)txt=e.tag+' · '+txt
  if(txt)pillQueue.push({pa,pb,cx,cy,txt,col})
 }

 // All edges stay under the cards, including Wi-Fi across floors.
 for(let {id,wf} of wifiLinks){
  let a=pos[id],b=pos[wf.target]
  if(!a||!b)continue
  let pa={x:a.x,y:a.y-a.h/2},pb={x:b.x,y:b.y-b.h/2}
  let cx=(a.x+b.x)/2,cy=Math.min(pa.y,pb.y)-30,col='#7c3aed'
  g.save();g.beginPath();g.moveTo(pa.x,pa.y);g.quadraticCurveTo(cx,cy,pb.x,pb.y)
  g.strokeStyle=col;g.lineWidth=2.5;g.setLineDash([6,4]);g.stroke();g.restore()
  pillQueue.push({pa,pb,cx,cy,col,txt:'Wi-Fi'})
 }
 for(let draw of headings)draw()

 // Draw Wall & Riser strip boxes
 for(let it of stripItems){
  let n=pos[it.id],x=n.x-n.w/2,y=n.y-n.h/2
  if(it.kind==='wall'){
   let wk=it.wk,aid=it.aid,wo='WO:'+wk,wa='WA:'+aid,wpP='WP:'+wk
   let wRoom=wire(s,wo),wAdm=wire(s,wa),wRack=wire(s,wpP)
   let up=!!(wRoom&&(wAdm||wRack)&&linkReady(s,wo))
   if(!installed(s,wk)){
    g.fillStyle='#ffedd5';g.fillRect(x,y,n.w,n.h)
    g.fillStyle='#9a3412';g.font='600 13px system-ui';g.textAlign='center'
    g.fillText(wk+' ↔ '+aid,n.x,n.y-6,n.w-4)
    g.fillText(s.wallRuns?.[wk]?'Szerelés':'Nincs kiépítve',n.x,n.y+15,n.w-5)
    continue
   }
   let half=!!((wRoom||wAdm||wRack)&&!up)
   let isFloor2=wk.startsWith('E')
   let bg=up?'#f0fdf4':half?'#fffbeb':'#f8fafc'
   let bd=up?'#16a34a':half?'#f59e0b':isFloor2?'#a78bfa':'#93c5fd'
   roundRect(g,x,y,n.w,n.h,7)
   g.fillStyle=bg;g.fill()
   g.lineWidth=up||half?2:1.4;g.strokeStyle=bd;g.stroke()

   // Top chip (Admin A1..A16)
   drawPortChip(g,x+5,y+5,n.w-10,20,aid,wAdm||wRack?(up?'up':'wait'):'free')
   // Center connector arrow
   g.fillStyle=up?'#15803d':half?'#b45309':'#94a3b8'
   g.font='700 9.5px system-ui, sans-serif'
   g.textAlign='center'
   g.fillText('↕',n.x,y+34)
   // Bottom chip (Room F1..F8 / E1..E8)
   drawPortChip(g,x+5,y+38,n.w-10,20,wk,wRoom?(up?'up':'wait'):'free')
   // Tiny room/peer note
   g.fillStyle='#475569'
   g.font='600 8.5px system-ui, sans-serif'
   let note=wRoom?names[dev(other(wRoom,wo))]||dev(other(wRoom,wo)):outletInfo(s,wk).room.split('·')[0].trim().slice(0,11)
   g.fillText(note,n.x,y+70)
  }else{
   let dn='RISER:DN'+it.num,upP='RISER:UP'+it.num
   let w1=wire(s,dn),w2=wire(s,upP),up=!!(w1&&w2&&linkReady(s,dn))
   let half=!!((w1||w2)&&!up)
   roundRect(g,x,y,n.w,n.h,7)
   g.fillStyle=up?'#f0fdf4':half?'#fffbeb':'#fefce8';g.fill()
   g.lineWidth=2;g.strokeStyle=up?'#16a34a':'#d97706';g.stroke()
   g.fillStyle='#92400e';g.font='700 11px ui-monospace, monospace';g.textAlign='center'
   g.fillText('GERINC G'+it.num,n.x,y+17)
   const key='G'+it.num
   if(!installed(s,key)){
    g.fillText(runStatus(s,key),n.x,y+45,n.w-6)
    continue
   }
   drawPortChip(g,x+5,y+23,n.w-10,19,'FSZ',w1?(up?'up':'wait'):'free')
   drawPortChip(g,x+5,y+47,n.w-10,19,'EMELET',w2?(up?'up':'wait'):'free')
  }
 }

 // Draw Device Nodes with ALL their ports clearly displayed!
 const palette={
  wan:{bd:'#475569',bar:'#334155'},
  router:{bd:'#1d4ed8',bar:'#1b3a6b'},
  switch:{bd:'#0284c7',bar:'#0369a1'},
  srv:{bd:'#0f766e',bar:'#115e59'},
  wr:{bd:'#7c3aed',bar:'#6d28d9'},
  ap:{bd:'#7c3aed',bar:'#6d28d9'},
  phone:{bd:'#0284c7',bar:'#0369a1'},
  laptop:{bd:'#0d9488',bar:'#0f766e'},
  pc:{bd:'#64748b',bar:'#334155'}
 }

 for(let [id,n] of Object.entries(pos)){
  if(n.kind==='wall'||n.kind==='riser')continue
  let p=palette[n.kind]||palette.pc
  let isEp=allEndpoints.includes(id)
  let linked=edges.some(e=>e.ok&&(nodeKey(e.a)===id||nodeKey(e.b)===id))||wifiLinks.some(w=>w.id===id||w.wf.target===id)
  let diag=isEp&&diagnostics(s,id,net),online=isEp&&(diag.online||diag.localDns||diag.gateway)
  let x=n.x-n.w/2,y=n.y-n.h/2

  g.save()
  g.shadowColor='rgba(15,23,42,0.09)';g.shadowBlur=7;g.shadowOffsetY=2
  roundRect(g,x,y,n.w,n.h,9)
  g.fillStyle=linked?'#ffffff':'#f8fafc';g.fill()
  g.restore()

  roundRect(g,x,y,n.w,n.h,9)
  g.lineWidth=linked?2.2:1.4
  g.strokeStyle=online?'#16a34a':linked?p.bd:'#cbd5e1'
  g.stroke()

  // Top header strip
  g.save()
  roundRect(g,x,y,n.w,n.h,9);g.clip()
  g.fillStyle=linked?p.bar:'#94a3b8'
  g.fillRect(x,y,n.w,7)
  g.restore()

  // Status dot
  g.beginPath()
  g.arc(x+n.w-12,y+20,4.8,0,Math.PI*2)
  g.fillStyle=online?'#22c55e':linked?'#38bdf8':'#cbd5e1'
  g.fill()

  // Device title
  let title=s.devices[id]?.hostname||(site2&&id==='PC13'?'B-PC1':site2&&id==='PC14'?'B-PC2':names[id]||id)
  g.fillStyle=linked?'#0f172a':'#475569'
  g.font='700 14.5px system-ui, sans-serif'
  g.textAlign='left'
  g.fillText(title,x+10,y+25,n.w-32)

  // Subtitle (IP / VLAN / SSID / Room)
  const off=!supplied(s,id),starting=!!s.live?.boot[id]
  let sub=off?(n.kind==='phone'||id===fieldLaptop?'Lemerült':plugged(s,id)?connectedSupply(s,id)?'Biztosíték leoldott':stripOutage(s,id):'Nincs tápellátás'):starting?'Indítás…':deviceSub(s,id)
  if(portable(id)){
   const where=roomShort(mobilePlace(s,id)?.room)
   sub=where+' · '+sub+(id===fieldLaptop?' · '+Math.ceil(battery(s,id)*100)+'%':'')
  }
  g.fillStyle=off?'#a43624':starting?'#935800':'#475569'
  g.font='600 11px ui-monospace, SFMono-Regular, monospace'
  let maxCh=Math.max(10,Math.floor((n.w-20)/6.7))
  if(sub.length>maxCh)sub=sub.slice(0,maxCh-1)+'…'
  g.fillText(sub,x+10,y+42,n.w-20)

  // Render ALL ports on this device!
  let py=y+52,pw=n.w-16
  if(n.kind==='router'&&s.devices[id]){
   let dv=s.devices[id]
   let rPorts=[...Object.keys(dv.ports).filter(k=>!k.includes('.')),'CON']
   let gap=4,cw=(pw-gap*(rPorts.length-1))/rPorts.length
   rPorts.forEach((pn,idx)=>{
    let st=portStatus(s,id+':'+pn)
    let po=dv.ports[pn]
    let tag=po?.ip?po.ip.split('.').slice(-2).join('.'):''
    drawPortChip(g,x+8+idx*(cw+gap),py,cw,38,pn.replace(/^Se/,'S'),st,tag)
   })
  }else if(n.kind==='switch'&&s.devices[id]){
   let dv=s.devices[id]
   let {rightW,leftW,gap,cw,ch,cols}=switchGrid(pw,isMini(id))
   for(let i=0;i<(isMini(id)?8:24);i++){
    let col=i%cols,row=Math.floor(i/cols),pn='Fa0/'+(i+1)
    let po=dv.ports[pn],st=portStatus(s,id+':'+pn)
    let tag=po?.mode==='trunk'?'TRK':(po?.access&&po.access!==1)?'V'+po.access:''
    drawPortChip(g,x+8+col*(cw+gap),py+row*(ch+3),cw,ch,String(i+1),st,tag)
   }
   let rx=x+8+leftW+6,rh=23
   ;['Gi0/1','Gi0/2','CON'].forEach((pn,idx)=>{
    let po=dv.ports[pn],st=portStatus(s,id+':'+pn)
    let tag=po?.mode==='trunk'?'TRK':(po?.access&&po.access!==1)?'V'+po.access:''
    let lbl=pn==='CON'?'CON':pn.replace('Gi0/','G')+(tag?' '+tag:'')
    drawPortChip(g,rx,py+idx*(rh+3),rightW,rh,lbl,st)
   })
  }else if(n.kind==='wr'){
   let wPorts=['WAN','LAN1','LAN2','LAN3','LAN4']
   let gap=3,cw=(pw-gap*5)/6
   wPorts.forEach((pn,idx)=>{
    let st=portStatus(s,'WR1:'+pn)
    drawPortChip(g,x+8+idx*(cw+gap),py,cw,30,pn.replace('LAN','L'),st)
   })
   let wfOn=powered(s,id)&&wirelessConf(s).WR1?.enabled
   drawPortChip(g,x+8+5*(cw+gap),py,cw,30,'WiFi',wfOn?'wifi':'free')
  }else if(n.kind==='ap'){
   let cw=(pw-5)/2
   drawPortChip(g,x+8,py,cw,30,'LAN',portStatus(s,id+':LAN'))
   drawPortChip(g,x+8+cw+5,py,cw,30,'Wi-Fi',powered(s,id)&&wirelessConf(s)[id]?.enabled?'wifi':'free')
  }else if(n.kind==='srv'){
   drawPortChip(g,x+8,py,(pw-4)/2,30,'LAN',portStatus(s,'SRV:LAN'))
   drawPortChip(g,x+10+pw/2,py,(pw-4)/2,30,'CON',portStatus(s,'SRV:CON'))
  }else if(n.kind==='serial'){
   for(let [i,k] of ['A1','B1','A2','B2'].entries())drawPortChip(g,x+8+i%2*78,py+Math.floor(i/2)*23,74,19,'S'+k[1]+' · '+k[0],portStatus(s,'WAN:'+k))
  }else if(n.kind==='wan'){
   drawPortChip(g,x+8,py,pw,30,'WAN · LAN',portStatus(s,'ISP:LAN'))
  }else if(n.kind==='laptop'){
   drawPortChip(g,x+8,py,pw,30,'COM (RS-232)',portStatus(s,id+':COM'))
  }else if(n.kind==='printer'){
   let prt=printerConf(s,id)
   drawPortChip(g,x+8,py,pw,30,'LAN · '+(prt.jobs?.length||0)+' lap',portStatus(s,id+':LAN'))
  }else if(n.kind==='phone'){
   let wf=wifiConnected(s,id)
   drawPortChip(g,x+8,py,pw,30,wf.ok?'Wi-Fi → '+wf.target:'Wi-Fi (nincs)',wf.ok?'wifi':'free')
  }else if(n.kind==='pc'){
   let pp='PP:'+String(allClients.indexOf(id)+1).padStart(2,'0')
   let wf=wifiConnected(s,id),cw=(pw-5)/2
   drawPortChip(g,x+8,py,cw,22,'LAN',portStatus(s,pp))
   drawPortChip(g,x+8+cw+5,py,cw,22,wf.ok?'Wi-Fi → '+wf.target:'Wi-Fi',wf.ok?'wifi':'free')
  }
 }

 // Search along the actual curve. If it is entirely hidden or extremely short,
 // keep the port chips readable and leave the full pair in the cable tester.
 reserved.push(...Object.values(pos))
 g.font='700 9.5px ui-monospace, SFMono-Regular, monospace'
 for(let {pa,pb,cx,cy,col,txt} of pillQueue){
  const w=g.measureText(txt).width+10,h=16
  for(let i=0;i<39;i++){
   const t=.5+(i%2?1:-1)*Math.ceil(i/2)/40,u=1-t
   const x=u*u*pa.x+2*t*u*cx+t*t*pb.x,y=u*u*pa.y+2*t*u*cy+t*t*pb.y
   if(x-w/2<20||x+w/2>1780||y<85||y>1004)continue
   if(reserved.some(o=>Math.abs(o.x-x)<(o.w+w)/2+4&&Math.abs(o.y-y)<(o.h+h)/2+4))continue
   reserved.push({x,y,w,h})
   roundRect(g,x-w/2,y-h/2,w,h,4.5)
   g.fillStyle='#ffffff';g.fill();g.lineWidth=1.5;g.strokeStyle=col;g.stroke()
   g.fillStyle='#0f172a';g.textAlign='center';g.fillText(txt,x,y+3.3)
   break
  }
 }

 g.translate(0,height-1080)
 // Bottom legend & pending wall warning bar
 g.fillStyle='#ffffff'
 roundRect(g,20,1022,1760,44,8);g.fill()
 g.lineWidth=1.5;g.strokeStyle='#cbd5e1';g.stroke()

 const legend=[
  ['#2563eb','Egyenes UTP',false],
  ['#ea580c','Kereszt UTP',false],
  ['#dc2626','Serial WAN',false],
  ['#0d9488','Konzol (COM/CON)',false],
  ['#ca8a04','Fali gerinc (G1/G2)',false],
  ['#7c3aed','Wi-Fi kapcsolat',true],
  ['#dc2626','DOWN / Hiba',true]
 ]
 let lx=38
 for(let [col,txt,dash] of legend){
  g.save()
  g.beginPath();g.moveTo(lx,1044);g.lineTo(lx+28,1044)
  g.strokeStyle=col;g.lineWidth=3.5
  if(dash)g.setLineDash([6,4])
  g.stroke();g.restore()
  g.fillStyle='#334155';g.font='600 13px system-ui, sans-serif';g.textAlign='left'
  g.fillText(txt,lx+35,1049)
  lx+=g.measureText(txt).width+60
 }

 // Port status color key
 const pKey=[['#dcfce7','#16a34a','Aktív port'],['#fef3c7','#d97706','1 oldal vár'],['#f1f5f9','#94a3b8','Szabad port']]
 for(let [bg,bd,txt] of pKey){
  roundRect(g,lx,1035,18,18,4);g.fillStyle=bg;g.fill();g.lineWidth=1.5;g.strokeStyle=bd;g.stroke()
  g.fillStyle='#334155';g.font='600 12.5px system-ui, sans-serif';g.textAlign='left'
  g.fillText(txt,lx+24,1049)
  lx+=g.measureText(txt).width+42
 }

 if(pendingWall.length){
  let warn='⚠ Várakozik: '+pendingWall.slice(0,3).join('  |  ')+(pendingWall.length>3?' (+'+(pendingWall.length-3)+')':'')
  g.fillStyle='#b45309'
  g.font='700 12.5px ui-monospace, SFMono-Regular, monospace'
  g.textAlign='right'
  if(g.measureText(warn).width>1764-lx)warn='⚠ '+pendingWall.length+' nyitott vég · Kábelvizsgáló'
  g.fillText(warn,1764,1049,Math.max(1,1764-lx))
 }

 g.restore()
}
