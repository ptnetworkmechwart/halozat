import {enableBudget,validMarket,shortage,cableKind,transact,availableUnits} from './market.js'
import {supplyDesk} from './shopUI.js'
import {startShift,evaluate,message,remaining} from './shift.js'
import {dispatch} from './shiftUI.js'
import {maxStrips} from './mains.js'
import {powerHint,changePlug} from './powerUI.js'
import {monitor} from './monitor.js'
import {labNow} from './labClock.js'
import {setupLab,timedCommand,interrupt} from './liveUI.js'
import {advance,bootText} from './live.js'
import {clearLease} from './leases.js'
import {inHand,putSheet,pickSheet,sheetsAt,releaseSheets} from './paper.js'
import {occupant,destination,isStrip,stripOf,powerName,cordLength,localCircuit,validPower,initPower,plugged,supplied,mainsDevice,circuit,battery,chargePhone,outletInfo} from './physical.js'
import {installed,betaWall,runKey,isRiser,runStatus} from './wall.js'
import {installation} from './wallUI.js'
import {accessPoints,rackLabel} from './physical.js'
import {renderPTServer,resetPTServerTab,renderPTWirelessRouter,renderPTAccessPoint,renderPTPrinter} from './ptui.js'
import {gameMenu} from './gameMenu.js'
import {online,record,notifyChange,connectionInfo,connect,restartRoom,sessionEnding} from './online.js'
import {updateObject} from './shared.js'
import {panel} from './tester.js'
import {movePortable,portableConnected} from './sim.js'
import {present,allEndpoints,dev,isMini,portable,miniSwitches,fieldLaptop,mobilePlace,miniPorts} from './physical.js'
import {createSlot,tickets,steps6,stepsSrv,common6,solved,sixGoals,srvGoals,vlsm} from './scenarios.js'
import {status6,dns6,web6,server6,linklocal,global6,canon} from './ipv6.js'
import {radioSettings,valid,ipok,serverConf,serverDiag,serverCmd,dhcpDetail,httpRequest,wirelessConf,wirelessPos,cabinetState,wifiNetworks,wifiConnected,sandboxConf,makeDevice,rackSlots,linkReady,effectivePeer,printerConf,printJob} from './sim.js'
import {drawTopology,topologyHeight} from './topology.js'
import {clients,extraClients,floor2Clients,schoolClients,allClients,phones,printers,wallMeta,adminForWall,wallForAdmin,isUpstairsPC,isSchool,isSite2,isPhone,isPrinter,client,names,laptops,laptopFor,targets,socket,wire,patch,peer} from './physical.js'
import {logNat,diagnostics,pcCmd,dhcp,site,ipPlan} from './sim.js'
import {wanGuide,dhcpGuide} from './guides.js'
import {cableUI} from './cableui.js'
import {migrate,state,label,consoleDevice,types} from './physical.js'
import {world} from './world.js'
import {plan,fresh,session,checks,cli,prompt,reach,completion} from './sim.js'
import {guides} from './guides.js'
const $=id=>document.getElementById(id),icon=id=>'<svg><use href="#i-'+id+'"/></svg>',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const canvas=$('world'),overlay=$('overlay'),win=$('window'),lsKey='netshift.hu.v1'
let data={states:[fresh(0),fresh(1),fresh(2)],active:0,mute:false},storage=true
try{let stored=!online&&JSON.parse(localStorage.getItem(lsKey));if(stored?.states?.length===3)data=stored}catch{storage=false}
data.states.forEach(st=>{migrate(st);if(!st.devices.SW3)st.devices.SW3=makeDevice('SW3')})
const playerName=online?.name||'local'
let cable=null
data.extra??={}
if(online){
 let sl=online.variant==='school'||online.state?.variant==='school'?'school':(online.variant==='site2'||online.state?.variant==='site2'?'site2':'empty')
 data.extra[sl]=structuredClone(online.state)
 data.slot=sl
}
if(!data.extra.empty||data.extra.empty.variant==='school'||data.extra.empty.variant==='site2')data.extra.empty=createSlot('empty')
data.extra.empty.variant??='lab'
if(!data.extra.school||data.extra.school.variant!=='school')data.extra.school=createSlot('school')
if(!data.extra.site2||data.extra.site2.variant!=='site2')data.extra.site2=createSlot('site2')
const maps=['empty','school','site2']
if(!maps.includes(data.slot))data.slot='empty'
// Keep both saves for each map. Only a launch changes the active profile.
const slotKey=(k=data.slot,funded=data.funded)=>!online&&funded?'funded-'+k:k
function newLab(k,funded){
 const st=createSlot(k)
 prepareLab(st)
 if(funded)enableBudget(st)
 return st
}
const requestedMap=!online&&new URLSearchParams(location.search).get('map')
const requestedBudget=new URLSearchParams(location.search).get('funded')==='1'
if(maps.includes(requestedMap)&&(requestedMap!==data.slot||!!data.funded!==requestedBudget)){
 data.funded=requestedBudget
 data.slot=requestedMap
 delete data.view
}
function prepareLab(st){
 migrate(st)
 if(st.kind==='sandbox'){
  cabinetState(st);rackSlots(st)
  // Preserve a previously operating lab on migration. New maps start unplugged.
  initPower(st,!!(st.live||st.cables.length))
 }
}
for(let st of Object.values(data.extra)){prepareLab(st);if(st.kind!=='sandbox'&&!st.devices.SW3)st.devices.SW3=makeDevice('SW3')}
let s=data.extra[slotKey()]??=newLab(data.slot,data.funded),info=plan(s.index),tutorial=guides(s.index),context,master,ambient,room,keys={},frame,rack=false,tab=0,mode='',terms={},term='PC',hint=-1,showCode=false,toastTimer,angle=0,carry=null,placing=null,placeRot=0
let clock=0,number=i=>'0'+(i+1)
let saveTimer=0,playing=!!online||maps.includes(requestedMap)
const wallJob=installation({view:()=>room.buildWall,state:()=>s,save,hud,record,clickSound,toast,beep})
const pauseMenu=gameMenu({
 exercise:()=>!!s.exercise,
 online,description:()=>[modeName(),mode==='cable'?'Kábelezés':'',connectionInfo()].filter(Boolean).join(' · '),
 inGame:()=>playing&&!sessionEnding(),
 pause(){
  wallJob.release()
  keys={};drag=null;wantLock=false
  releaseLook()
 },
 resume(){
  lastRender=0
  wantLock=!mode&&!!room
  if(wantLock)lockLook()
 },
 save:exportProgress,load:importProgress,graphics:()=>room?.graphics,
 restart(){
  if(s.exercise)throw Error('Aktív gyakorlat')
  if(online)return restartRoom()
  s=data.extra[slotKey()]=newLab(data.slot,data.funded)
  s.played=true
  resetView()
  clearTimeout(saveTimer);saveTimer=1;flush()
 },
 async leave(){
  wallJob.stop()
  if(online){await leaveLab();return}
  flush()
  if(location.protocol==='file:'){
   cable?.dispose();cable=null;carry=null;placing=null
   syncCarry();syncPlaceBar();playing=false;menu()
  }
 }
})
function resetView(note){
 cable?.dispose(true);cable=null;carry=null;placing=null;placeRot=0
 mode='';keys={};drag=null;wallJob.stop()
 terms={};term='PC';rack=false;tab=0;hint=-1;showCode=false
 terminalFocus='LT1';chosen='PC';heldPlug='';wallDrag=false
 phoneLogs={};srvLog='';serialVia='';delete window.__printDraft
 info=plan(s.index);tutorial=guides(s.index)
 frame=null;clock=step=0;lastRadarKey=lastClockTxt=''
 realtime.setup()
 room?.outlets.cancelMotion(s)
 syncCarry();syncPlaceBar()
 room?.jump(isSchool(s)?'school':0)
 close(true)
 toast(note||'Pálya újrakezdve · Minden kábel kihúzva.')
}
function snapshot(){
 if(mode!=='cable'||!cable)return s
 return {...s,cables:cable.committed()}
}
function flush(){
 if(!saveTimer&&(!room||mode||JSON.stringify(data.view)===JSON.stringify(room.position())))return
 clearTimeout(saveTimer);saveTimer=0
 if(online)return
 try{
  if(room)data.view=room.position()
  localStorage.setItem(lsKey,JSON.stringify({...data,extra:{...data.extra,[slotKey()]:snapshot()}}));storage=true
 }catch{if(storage)toast('A böngésző nem tudja menteni a labort.');storage=false}
}
function save(){
 if(online){notifyChange(false);return}
 if(!saveTimer)saveTimer=setTimeout(flush,250)
}
function exportProgress(){
 let snap=JSON.parse(JSON.stringify(snapshot()))
 delete snap.exercise
 releaseSheets(snap)
 if(!online){saveTimer=1;flush()}
 let code=(online?.code||'egyeni').replace(/[^A-Z0-9_-]/gi,'')
 let stamp=new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')
 let payload={
  app:'NetShift',version:2,savedAt:new Date().toISOString(),
  lobby:online?.code||'egyeni',player:online?.name||'Helyi',
  view:room?.position?.()||data.view||null,
  state:snap
 }
 try{
  let blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
  let url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=`NetShift-${code}-${stamp}.netshift.json`
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),4000)
  toast('✓ Haladás elmentve a saját eszközödre ('+a.download+')!')
  return true
 }catch{toast('Nem sikerült a mentési fájl letöltése.');return false}
}
async function importProgress(file){
 if(s.exercise)return 'Előbb fejezd be a gyakorlatot.'
 const resetId=s.resetId
 if(file.size>2*1024*1024)return 'A mentési fájl túl nagy.'
 const parsed=JSON.parse(await file.text(),(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v)
 if(s.exercise||online&&s.resetId!==resetId)return 'Betöltés közben újraindult a közös pálya. Válaszd ki újra a fájlt.'
 const imported=parsed?.state??parsed
 if(!imported?.devices||!imported.pc||!Array.isArray(imported.cables)||!Number.isInteger(imported.index))return 'Érvénytelen NetShift mentési fájl.'
 imported.variant??='lab'
 if(imported.variant!==(s.variant??'lab'))return 'Ez a mentés másik pályához tartozik. A főmenüben válaszd ki a hozzá tartozó pályát.'
 if(online&&s.market)imported.market=structuredClone(s.market)
 if(!!imported.market!==!!s.market)return 'A mentéshez válaszd a megfelelő szabályt a főmenüben (Sandbox vagy Gazdálkodás).'
 delete imported.exercise;delete imported._reserve
 imported.kind='sandbox'
 if(online){
  imported.drilling=s.drilling
  imported.resetId=s.resetId
  imported.wallRuns??={}
  imported.riserVersion=1
 }
 releaseSheets(imported)
 prepareLab(imported)
 if(!validMarket(imported))return 'A készlet nem fedezi a mentett hálózatot.'
 if(!validPower(imported))return 'Hibás vagy többszörösen foglalt konnektor a mentésben.'
 sandboxConf(imported)
 const ends=imported.cables.flatMap(w=>[w.a,w.b])
 if(!ends.every(k=>typeof k==='string'&&/^[\w]+:[\w/]+$/.test(k))||new Set(ends).size!==ends.length)return 'A mentési fájl hibás kábelezési adatokat tartalmaz.'
 cable?.dispose(true);cable=null
 carry=null;placing=null;terms={};phoneLogs={};srvLog=''
 wallJob.stop()
 updateObject(s,imported)
 syncCarry();syncPlaceBar()
 close(false)
 if(parsed.view&&!online)room?.restore(parsed.view)
 if(online){notifyChange(true);record('Mentés betöltve fájlból')}
 else{saveTimer=1;flush()}
 toast('✓ Mentés betöltve ('+s.cables.length+' kábel, '+Object.keys(s.devices).length+' eszköz)!')
}
window.addEventListener('pagehide',flush)
document.addEventListener('visibilitychange',()=>{if(document.hidden){wallJob.release();lastRender=0;keys={};flush()}})
setInterval(()=>{if(!online&&room&&!mode&&JSON.stringify(data.view)!==JSON.stringify(room.position()))save()},1600)
function toast(message){$('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
const serverAudioSources=[[2.48,1.1,1.42],[3.21,1.1,2.22],[3.94,1.1,3.02],[-4.83,1.1,1.73],[-4.83,1.1,2.65],[1.98,1.1,.02],[9.85,5.2,-1.2]]
function updateServerAudio(){
 if(!ambient||!context)return
 let target=0
 const running=n=>s.rackSlots?.[n]?.some(id=>supplied(s,id))
 if(mode==='cable'||mode==='server'){
  target=(mode==='server'||Object.keys(s.rackSlots||{}).some(running)) ? .075 : 0
 }else if(!mode&&frame?.pos){
  let px=frame.pos.x,py=frame.pos.y??1.55,pz=frame.pos.z,best=99
  for(let [i,[sx,sy,sz]] of serverAudioSources.entries()){
   if(i===5?!supplied(s,'SRV'):!running([1,3,4,10,11,0,isSite2(s)?5:2][i]))continue
   if(sx===1.98&&(!present(s,"SRV")||s.sandbox?.placed.some(it=>it.kind==="srv")))continue
   let d=Math.hypot(px-sx,py-sy,pz-sz)
   if(d<best)best=d
  }
  for(let it of (sandboxConf(s).placed||[])){
   if(it.kind!=='srv'||!supplied(s,'SRV'))continue
   let d=Math.hypot(px-it.x,py-((it.room===3?4.1:0)+1.1),pz-it.z)
   if(d<best)best=d
  }
  let prox=Math.max(0,1-Math.max(0,best-1.1)/4.6)
  target=prox*prox*.11
 }
 ambient.gain.setTargetAtTime(target,context.currentTime,.12)
}
function sound(){
 if(data.mute||!navigator.userActivation?.hasBeenActive)return
 try{
 if(!context){
 context=new AudioContext();master=context.createGain();master.gain.value=.18;master.connect(context.destination)
 let buf=context.createBuffer(1,context.sampleRate*3,context.sampleRate),arr=buf.getChannelData(0),last=0
 for(let i=0;i<arr.length;i++){let w=Math.random()*2-1;last=(last+.04*w)/1.04;arr[i]=last*2.2}
 let noise=context.createBufferSource(),lp=context.createBiquadFilter(),hp=context.createBiquadFilter()
 lp.type='lowpass';lp.frequency.value=320
 hp.type='highpass';hp.frequency.value=65
 noise.buffer=buf;noise.loop=true;ambient=context.createGain();ambient.gain.value=0
 noise.connect(lp);lp.connect(hp);hp.connect(ambient);ambient.connect(master);noise.start()
 let fan=context.createOscillator(),fg=context.createGain();fan.type='sine';fan.frequency.value=98;fg.gain.value=.009
 fan.connect(fg);fg.connect(ambient);fan.start()
 updateServerAudio()
 }
 if(context.state==='suspended')context.resume()
 }catch{}
}
function beep(f=720,l=.09,v=.23,delay=0){
 if(!context||data.mute)return
 let node=context.createOscillator(),vol=context.createGain(),now=context.currentTime+delay
 node.frequency.value=f;vol.gain.setValueAtTime(v,now);vol.gain.exponentialRampToValueAtTime(.0001,now+l)
 node.connect(vol);vol.connect(master);node.start(now);node.stop(now+l)
}
function syncSound(){
 $('audio').innerHTML=icon(data.mute?'mute':'sound')
 if(master)master.gain.value=data.mute||document.hidden?0:.18
}
syncSound()
$('audio').onclick=()=>{data.mute=!data.mute;sound();syncSound();beep();save()}
document.addEventListener('visibilitychange',syncSound)
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('A böngésző menüjében válaszd a teljes képernyőt.')}}
$('mapBtn').onclick=openBoard
function heldPhone(){
 let cab=cabinetState(s)
 return cab.PH1==='hand'?'PH1':cab.PH2==='hand'?'PH2':''
}
function syncPhoneHand(){
 room?.setCarryPhone(heldPhone())
}
function takePower(id){
 if(carry||placing||inHand(s,playerName))return toast('Előbb tedd le a kézben lévő tárgyat.')
 if(plugged(s,id))return toast('A dugó a konnektorban van · '+outletName(destination(s,id))+' · Ott húzd ki az E gombbal.')
 if(mode==='cable'){cable.dispose();cable=null;close(true)}
 if(mode==='cabinet')close(true)
 if(!room?.outlets.has(id))return toast('Az eszköz már nincs itt.')
 carry={type:'mains',source:id}
 syncCarry();clickSound('pick')
}
function outletName(key){
 const strip=stripOf(key)
 return strip?powerName(strip)+' / '+key.split('.')[1]:powerName(key)+' · 230 V'
}
function powerAction(id,reset=false,target){
 const err=changePlug(s,id,reset,(on,msg)=>{
  if(!reset){
   carry=on?null:{type:'mains',source:id}
   syncCarry()
  }
  record(msg);clickSound(on?'in':'out');refresh();updateServerAudio();toast(msg)
 },target)
 if(err)toast(err)
}
function usePower(q){
 const key=q.id,owner=occupant(s,key),src=carry?.source
 if(src){
  if(q.power!=='socket')return toast('Célozz egy szabad 230 V-os aljzatra!')
  if(owner)return toast('Foglalt aljzat · '+powerName(owner))
  const error=room.outlets.canReach(src,key)
  if(error)return toast(error)
  return powerAction(src,false,key)
 }
 if(q.power==='socket'){
  if(owner)return powerAction(owner)
  if(!q.strip&&s.power.breaker[localCircuit(s,key)])return powerAction(key,true)
  return toast('Szabad aljzat · Vedd fel a tápkábelt az eszköznél a G gombbal!')
 }
 if(q.power==='strip'&&plugged(s,key))return switchStrip(key)
 takePower(key)
}
function switchStrip(id){
 const strip=s.power.strips[id]
 strip.on=!strip.on
 const msg=powerName(id)+(strip.on?' · Bekapcsolva':' · Kikapcsolva')
 record(msg);refresh();clickSound(strip.on?'in':'out');toast(msg)
}
function packStrip(id){
 if(plugged(s,id)||[1,2,3,4].some(i=>occupant(s,id+'.'+i)))return toast('Előbb húzd ki az elosztó összes kábelét!')
 delete s.power.strips[id]
 refresh();toast('Az elosztó visszakerült a kábeldobozba.')
}
function showDevicePower(id){
 if(!s.power?.sockets||!mainsDevice(id))return false
 if(!plugged(s,id)&&!(id===fieldLaptop&&supplied(s,id))){takePower(id);return true}
 if(!supplied(s,id)){toast(powerHint(s,id)+' · '+outletName(destination(s,id)));return true}
 if(!s.live?.boot[id])return false
 open('boot');realtime.showBoot(id)
 return true
}
function openCabinet(){
 open('cabinet');win.className='compact'
 let cab=cabinetState(s)
 let statusTxt=st=>st==='cabinet'?'Szekrényben':st==='hand'?'Kézben (nálad van)':'Elhelyezve a teremben'
 let itemRow=(id,title,desc,kind)=>{
  let st=cab[id]
  let btns=''
  if(kind==='phone'){
   btns=st==='cabinet'?`<button class="action" data-cab="takePh" data-id="${id}">Kivétel kézbe</button>`
    : (st==='hand'?`<button class="action" data-cab="usePh" data-id="${id}">Megnyitás</button>`:`<button class="action ghost" data-cab="takePh" data-id="${id}">Kézbe vétel</button>`)
     +`<button class="action ghost" data-cab="store" data-id="${id}">Visszatétel</button>`
  }else{
   btns=st==='cabinet'?`<button class="action" data-cab="placeDev" data-id="${id}">Kivétel és elhelyezés (3D)</button>`
    : `<button class="action ghost" data-cab="placeDev" data-id="${id}">Áthelyezés (3D)</button><button class="action ghost" data-cab="store" data-id="${id}">Visszatétel</button>`
  }
  if(st==='cabinet'&&kind!=='phone'&&shortage(s,id==='WR1'?'wifi':'ap'))btns='<small>Rendelhető · I</small>'
  if(kind==='phone'&&st==='cabinet')btns=`<button class="action ghost" data-cab="charge" data-id="${id}">${plugged(s,id)?'Töltő csatlakoztatva':'Töltőkábel felvétele'} · <span data-charge="${id}"></span></button>`+btns
  return `<div class="srvRow"><div><strong>${title}</strong> <span class="cabPill ${st}">${statusTxt(st)}</span><small>${desc}</small></div><div class="row">${btns}</div></div>`
 }
 win.innerHTML=top('Szerverlabor  /  Eszközszekrény','box')+`<div class="dialog">
  ${s.market?.parcel?'<button class="action" id="pickParcel">Csomag átvétele és kibontása</button>':''}
  <div class="tag">Hordozható hálózati eszközök</div><h1>Eszközszekrény</h1>
  <p>A telefonokat előbb töltsd fel a konnektorról. A teljes töltés 10 másodperc, az üzemidő 30 perc. A kézben lévő eszközt a <strong>Q</strong> gombbal bármikor visszarakhatod a szekrénybe, a telefont pedig a <strong>T</strong> gombbal veheted elő.</p>
  <div class="srvRow"><div><strong>Mini switch</strong><small>8 gépport · 2 gigabites uplink · CON · ${Math.min(availableUnits(s,'mini'),miniSwitches.filter(id=>!s.devices[id]).length)} db elérhető</small></div><button class="action" data-cab="mini">N · Elhelyezés</button></div>
  <div class="srvRow"><div><strong>LT-05 · Hordozható laptop</strong><small>COM · Töltöttség <span data-charge="LT5"></span> · 10 mp töltés, 30 perc üzemidő</small></div><button class="action" data-cab="notebook">H · ${present(s,fieldLaptop)?'Áthelyezés':'Elhelyezés'}</button></div>
  ${itemRow('PH1','TEL-01 (Okostelefon)','Wi-Fi + Safari + Terminál · bárhová magaddal viheted','phone')}
  ${itemRow('PH2','TEL-02 (Okostelefon)','Wi-Fi + Safari + Terminál · bárhová magaddal viheted','phone')}
  ${itemRow('WR1','WR1 (Asztali Wireless Router)','Bármelyik szobában asztalra tehető, fali csatlakozóról kap netet','wr')}
  ${accessPoints.map(id=>itemRow(id,id+' (Fali Access Point)','AP tartóra szerelhető · Alap hatótáv 10 m','ap')).join('')}
  <div class="row" style="margin-top:14px"><button class="action ghost" data-do="close">Bezárás · Esc</button></div>
 </div>`
 showCharge()
 if($('pickParcel'))$('pickParcel').onclick=pickup
 win.querySelectorAll('[data-cab]').forEach(b=>b.onclick=()=>{
  let act=b.dataset.cab,id=b.dataset.id
  if(act==='mini'||act==='notebook')return beginPortable(act==='mini'?miniSwitches.find(q=>!s.devices[q]):fieldLaptop)
  if(act==='charge'){takePower(id);return}
  if(act==='takePh'){
   if(!battery(s,id))return toast('Lemerült telefon · Dugd be a töltőt és várj néhány másodpercet!')
   if(plugged(s,id))chargePhone(s,id,false)
   for(let otherPh of ['PH1','PH2'])if(otherPh!==id&&cab[otherPh]==='hand')cab[otherPh]='cabinet'
   cab[id]='hand';clickSound('in');save();hud();syncPhoneHand()
   close(true)
   toast('✓ '+names[id]+' a kezedben! Nyomd meg a T gombot bárhol a használathoz!')
  }else if(act==='usePh'){
   phoneWin(id)
  }else if(act==='placeDev'){
   if(plugged(s,id))return toast('Áthelyezés előtt húzd ki a tápkábeleket a konnektorból!')
   const missing=shortage(s,id==='WR1'?'wifi':'ap')
   if(cab[id]!=='placed'&&missing)return toast(missing)
   const kind=id==='WR1'?'wr':id.toLowerCase()
   placing='move_'+kind;placeRot=wirelessPos(s)[id]?.ry||0
   close(true);room?.setPlaceGhost(kind,placeRot);syncPlaceBar()
   toast('Vidd a(z) '+id+' eszközt bármelyik szobába és kattints / nyomd meg az E-t a lerakáshoz!')
  }else if(act==='store'){
   if(plugged(s,id))return toast('Előbb húzd ki a tápkábeleket a konnektorból!')
   cab[id]='cabinet'
   // Disconnect physical cables if returning wireless equipment to cabinet
   if(id==='WR1'||accessPoints.includes(id)){
    s.cables=s.cables.filter(w=>!w.a.startsWith(id+':')&&!w.b.startsWith(id+':'))
   }
   clickSound('out');save();hud();syncPhoneHand()
   toast((names[id]||id)+' visszatéve az Eszközszekrénybe.')
   openCabinet()
  }
 })
}
function showCharge(){
 for(const el of win.querySelectorAll('[data-charge]')){
  const id=el.dataset.charge
  const txt=Math.ceil(battery(s,id)*100)+'%'
  if(el.textContent!==txt)el.textContent=txt
 }
 if(mode==='phone'&&!battery(s,win.dataset.phone)){close(false);toast('Lemerült telefon · A szekrényben tudod feltölteni.')}
}
setInterval(()=>{
 if(['phone','cabinet','console'].includes(mode))showCharge()
 if(mode==='console'&&terminalFocus===fieldLaptop&&!supplied(s,fieldLaptop)){
  close(false);toast('Lemerült a laptop. A G gombbal vedd fel a töltőkábelt.')
 }
 if(mode==='port'&&$('miniStatus'))miniStatus($('miniStatus').dataset.id)
},500)
let fieldPlacement=null
function beginPortable(id){
 if(!id)return toast('Mind a négy mini switch használatban van. Nézz az egyikre és nyomj V-t.')
 if(placing||carry||inHand(s,playerName))return toast('Előbb tedd le a kézben lévő tárgyat a Q gombbal.')
 if(portableConnected(s,id))return toast('Áthelyezés előtt húzd ki az összes kábelt!')
 const old=mobilePlace(s,id)
 const missing=shortage(s,isMini(id)?'mini':'laptop')
 if(!old&&missing)return toast(missing)
 fieldPlacement={id,previous:JSON.stringify(old)}
 placing=isMini(id)?'mini':'notebook'
 placeRot=old?.ry||0
 if(mode==='cabinet')close(true)
 room.setPlaceGhost(placing,placeRot,id)
 syncPlaceBar()
 toast('Nézz egy szabad padlórészre. Kék előnézetnél leteheted az eszközt.')
}

let movingStrip=''
function beginStrip(id=''){
 if(carry||inHand(s,playerName))return toast('Előbb tedd le a kézben lévő tárgyat a Q gombbal.')
 if(!id&&shortage(s,'strip'))return toast(shortage(s,'strip'))
 const strips=s.power.strips||{}
 if(id&&!strips[id])return toast('Az elosztó már nincs itt.')
 if(!id&&Object.keys(strips).length>=maxStrips)return toast('Mind a '+maxStrips+' elosztó használatban van.')
 movingStrip=id
 placing='strip';placeRot=strips[id]?.ry||0
 if(mode==='box')close(true)
 room.setPlaceGhost('strip',placeRot,id)
 syncPlaceBar()
 toast('Nézz a padlóra. Ha az előnézet kék, leteheted az elosztót.')
}
function syncPlaceBar(){
 let bar=$('placeBar')
 if(!bar)return
 if(!placing){fieldPlacement=null;movingStrip='';bar.hidden=true;bar.innerHTML='';room?.setPlaceGhost('');return}
 bar.hidden=false
 let labels={strip:'Négyes elosztó · 7 m',pc:'PC munkaállomás',router:'Router',switch:'Switch',srv:'Szerver (SRV)',wr:'Wireless Router (WR1 · asztalra)',ap:'Access Point (fali tartóra)',move_wr:'WR1 Wireless Router (asztalra)',place_ph1:'TEL-01 (állványra)',place_ph2:'TEL-02 (állványra)'}
 if(placing==='strip'||fieldPlacement){
  let title=movingStrip?powerName(movingStrip)+' áthelyezése':labels.strip
  if(fieldPlacement)title=isMini(fieldPlacement.id)?fieldPlacement.id+' · Mini switch':'LT-05 · Hordozható laptop'
  bar.innerHTML=`<div><strong>${title}</strong><span>Bal klikk / E · Lerakás</span></div>
   <button id="rotPlace">Forgatás (R)</button><button id="exitPlace">Mégse (Q)</button>`
 }else{
  let isWall=placing.startsWith('move_ap')
  if(isWall)labels[placing]=placing.slice(5).toUpperCase()+' Access Point (fali tartóra)'
  bar.innerHTML=`<div><strong>3D Elhelyező mód · ${labels[placing]||placing}</strong><span>${isWall?'Nézz egy kihelyezett <b>AP TARTÓ</b> fali lap felé · <b>Bal klikk / E</b> Felszerelés · <b>Q</b> Vissza szekrénybe':'Mozgasd a kamerát · <b>Bal klikk / E</b> Lerakás · <b>R</b> Forgatás · <b>Q</b> Vissza szekrénybe'}</span></div>${isWall?'':'<button id="rotPlace">Forgatás (R)</button>'}<button id="exitPlace">Vissza (Q)</button>`
 }
 if($('rotPlace'))$('rotPlace').onclick=()=>{placeRot=(placeRot+Math.PI/2)%(Math.PI*2);room?.setPlaceGhost(placing==='move_wr'?'wr':placing==='place_ph1'?'ph1':placing==='place_ph2'?'ph2':placing,placeRot);lockLook()}
 $('exitPlace').onclick=()=>{dropHeld();lockLook()}
}
function dropHeld(){
 if(carry?.type==='mains'){
  carry=null;syncCarry();toast('A dugó visszakerült az eszközhöz.');return true
 }
 if(putSheet(s,playerName)){refresh();toast('A lap visszakerült oda, ahonnan felvetted.');return true}
 if(placing){
  let map={move_wr:'WR1',place_ph1:'PH1',place_ph2:'PH2'}
  let devId=placing.startsWith('move_ap')?placing.slice(5).toUpperCase():map[placing]
  placing=null;syncPlaceBar()
  if(devId){
   let cab=cabinetState(s)
   cab[devId]='cabinet'
   if(devId==='WR1'||accessPoints.includes(devId))s.cables=s.cables.filter(w=>!w.a.startsWith(devId+':')&&!w.b.startsWith(devId+':'))
   save();hud();syncPhoneHand();beep(320,.05,.12)
   toast((names[devId]||devId)+' visszatéve az Eszközszekrénybe.')
  }
  return true
 }
 if(carry){
  carry=null;syncCarry();beep(320,.05,.12)
  toast('Kábel visszatéve a kábeldobozba.')
  return true
 }
 let ph=heldPhone()
 if(ph){
  cabinetState(s)[ph]='cabinet';save();hud();syncPhoneHand();beep(320,.05,.12)
  toast(names[ph]+' visszatéve az Eszközszekrénybe.')
  return true
 }
 return false
}
function confirmPlace(){
 if(!placing)return
 const gp=room?.placementPoint()
 if(!gp){
  if(room?.placementError())toast(room.placementError())
  else if(!placing.startsWith('move_ap'))toast('Foglalt vagy nem használható hely. Nézz szabad területre.')
  else toast('Az Access Pointot csak egy kihelyezett AP TARTÓ fali lapra lehet felszerelni! Nézz a fali tartó felé.')
  return
 }
 if(fieldPlacement){
  const {id,previous}=fieldPlacement
  if(previous!==JSON.stringify(mobilePlace(s,id))){
   placing=null;syncPlaceBar();return toast('A társad elmozdította az eszközt.')
  }
  const error=movePortable(s,id,gp)
  if(error)return toast(error)
  placing=null;syncPlaceBar();record(names[id]+' elhelyezve');refresh();clickSound('in')
  return toast(names[id]+(isMini(id)?' · G tápkábel · E portok':' · G töltőkábel · E konzol')+' · V mozgatás')
 }
 if(placing==='strip'){
  const strips=s.power.strips??={}
  if(movingStrip){
   const error=room.outlets.stripError(movingStrip,gp)
   if(error)return toast(error)
   Object.assign(strips[movingStrip],gp)
   const msg=powerName(movingStrip)+' áthelyezve.'
   placing=null;syncPlaceBar();record(msg);refresh();clickSound('in');toast(msg)
   return
  }
  if(shortage(s,'strip'))return toast(shortage(s,'strip'))
  let n=1
  while(strips['EXT'+n])n++
  if(n>maxStrips)return toast('Mind a '+maxStrips+' elosztó használatban van.')
  strips['EXT'+n]={...gp,on:true}
  placing=null;syncPlaceBar();refresh();clickSound('in')
  record(powerName('EXT'+n)+' lerakva.')
  toast('Elosztó '+n+' · G tápkábel · V mozgatás · R kapcsoló')
  return
 }
 let cab=cabinetState(s)
 if(placing.startsWith('move_ap')){
  const id=placing.slice(5).toUpperCase()
  for(const otherId of accessPoints){
   if(otherId===id)continue
  let op=wirelessPos(s)[otherId]
  if(cab[otherId]==='placed'&&op&&Math.hypot(op.x-gp.x,op.z-gp.z)<.4&&op.room===gp.room){
   toast('Erre az AP tartóra már fel van szerelve a(z) '+otherId+'!')
   return
  }
 }
 }
 if(placing==='place_ph1'||placing==='place_ph2'){
  let id=placing==='place_ph1'?'PH1':'PH2'
  s.phonePos[id]={...gp};cab[id]='placed'
  placing=null;syncPlaceBar();clickSound('in');save();hud();syncPhoneHand()
  toast('✓ '+names[id]+' letéve a szobában!')
  return
 }
 if(placing==='move_wr'||placing.startsWith('move_ap')){
  let id=placing==='move_wr'?'WR1':placing.slice(5).toUpperCase()
  const missing=shortage(s,id==='WR1'?'wifi':'ap')
  if(cab[id]!=='placed'&&missing)return toast(missing)
  if(s.kind==='sandbox'){
   let sb=sandboxConf(s)
   if(id==='WR1')sb.hasWr=true
   else sb.aps=Math.max(sb.aps,+id.slice(2))
  }
  wirelessPos(s)[id]={...gp};cab[id]='placed'
  placing=null;syncPlaceBar();clickSound('in');save();hud()
  let roomName=gp.room===5?'Burgundia':isSchool(s)?(['Szerverterem','101 · Infó terem','102 · Infó terem','Emelet / Tanári','Titkárság'][gp.room]||'Iskola'):(['Szerverlabor','Gépterem 1','Gépterem 2','Emelet'][gp.room]||'Labor')
  toast('✓ '+id+' · '+roomName+' · G a tápkábelhez, UTP a hálózathoz.')
  return
 }
}
function wirelessWin(id){
 open('wireless');win.className='compact';win.dataset.radio=id
 if(realtime.showBoot(id))return
 let wc=wirelessConf(s),d=wc[id]
 if(id==='WR1'){
  renderPTWirelessRouter(win,s,{
   refresh,toast,beep,close,
   ports:()=>openPortPlug(id),
   moveWr:()=>{placing='move_wr';placeRot=wirelessPos(s).WR1?.ry||0;close();room?.setPlaceGhost('wr',placeRot);syncPlaceBar()},
   storeWr:()=>{cabinetState(s).WR1='cabinet';s.cables=s.cables.filter(w=>!w.a.startsWith('WR1:')&&!w.b.startsWith('WR1:'));clickSound('out');close();refresh();toast('WR1 visszatéve az Eszközszekrénybe.')}
  })
  return
 }
 renderPTAccessPoint(win,s,id,{
  refresh,toast,beep,
  moveAp:()=>{placing='move_'+id.toLowerCase();close();room?.setPlaceGhost(id.toLowerCase(),0);syncPlaceBar()},
  storeAp:()=>{cabinetState(s)[id]='cabinet';s.cables=s.cables.filter(w=>!w.a.startsWith(id+':')&&!w.b.startsWith(id+':'));clickSound('out');close();refresh();toast(id+' visszatéve az Eszközszekrénybe.')}
 })
}
function readPaper(at){
 open('paper');win.className='compact'
 const pile=sheetsAt(s,at).reverse()
 let index=0
 function show(){
  const page=pile[index]
  win.innerHTML=top((isPrinter(at)?'Kiadótálca':'Asztal')+' · '+names[at],'pc')+`<div class="paperViewer">
   <div class="row"><button id="prevSheet" class="action ghost" ${index?'':'disabled'}>‹</button>
    <b>${index+1} / ${pile.length}</b><button id="nextSheet" class="action ghost" ${index+1<pile.length?'':'disabled'}>›</button>
    <button class="action" id="takeSheet">Lap felvétele</button>
    <button class="action ghost" id="useMachine">${isPrinter(at)?'Nyomtató':'Számítógép'} használata</button>
   </div>
   <article><small>NETSHIFT　/　${esc(page.from)}</small><h2>${esc(page.title)}</h2><p>${esc(page.body)}</p></article>
  </div>`
  $('prevSheet').onclick=()=>{index--;show()}
  $('nextSheet').onclick=()=>{index++;show()}
  $('useMachine').onclick=()=>isPrinter(at)?printerWin(at):desktop(at)
  $('takeSheet').onclick=()=>{
   if(!pickSheet(s,page.id,playerName)){close();return toast('A lap már nincs itt.')}
   record('Nyomtatott lap felvétele');save();close()
  }
 }
 show()
}
function printerWin(id='PRT1'){
 open('printer')
 win.dataset.printer=id
 renderPTPrinter(win,s,id,{refresh,toast,beep})
}
function syncCarry(){
 for(let [i,id] of allClients.entries())s.walls[i]=!!wire(s,socket(id))
 room?.setCarry(carry)
 let bar=$('carryBar')
 if(!bar)return
 if(!carry){bar.hidden=true;bar.innerHTML='';return}
 if(carry.type==='mains'){
  const id=carry.source
  bar.hidden=false;bar.style.setProperty('--wire','#f5a928')
  bar.innerHTML=`<i class="dot"></i><div><strong>${esc(powerName(id))} · Tápkábel · <b id="cordLength"></b> / ${cordLength(id)} m</strong><span>Nézz egy szabad ${isStrip(id)?'fali konnektorra':'fali konnektorra vagy elosztóra'} · E bedugás</span></div><button id="dropCarry">Elengedés · Q</button>`
  $('dropCarry').onclick=dropHeld
  return
 }
 let t=types[carry.type]
 bar.hidden=false
 bar.style.setProperty('--wire',t.color)
 let step=carry.from
  ? label(carry.from)+' → '+(carry.type==='ser'?'Másik soros port · E':carry.type==='con'?(carry.from.endsWith(':COM')?'CON port · E':'Laptop COM port · E'):'Célport kiválasztása · E')
  : carry.type==='ser'?'Router Serial vagy WAN-S port · E':carry.type==='con'?'Laptop COM vagy eszköz CON · E':'Ethernet-port kiválasztása · E'
 bar.innerHTML=`<i class="dot"></i><div><strong>Kézben: ${t.name} kábel (${t.note})</strong><span>${esc(step)}</span></div><button id="dropCarry" title="Kábel eltétele (Q)">Eltétel · Q</button>`
 $('dropCarry').onclick=()=>{carry=null;syncCarry();beep(320,.05,.12);toast('Kábel visszatéve.')}
}
function openCableBox(){
 open('box');win.className='compact'
 win.innerHTML=top('Kábeldoboz  /  Válassz kábelt','box')+`<div class="dialog"><div class="tag">Fizikai kábelezés</div><h1>Vegyél ki egy kábelt</h1>
 <p>Válassz kábelt, majd sétálj oda a laptophoz, szerverhez, PC-hez vagy a Rack 01-hez, és az <strong>E</strong> gombbal dugd be az egyik végét, majd vidd a másik végéhez!</p>
 <div class="cableGrid">
  <button class="cablePick" style="--wire:${types.lan.color}" data-do="pickCable" data-n="lan"><div><b>Egyenes UTP kábel</b><small>Cat 6 · T568B ↔ T568B · PC ↔ fali aljzat, SRV-01 ↔ switch, switch ↔ router</small></div><kbd>1</kbd></button>
  <button class="cablePick" style="--wire:${types.cross.color}" data-do="pickCable" data-n="cross"><div><b>Kereszt UTP kábel</b><small>Cat 6 · T568A ↔ T568B · Switch ↔ switch vagy PC ↔ PC közvetlen bekötés</small></div><kbd>2</kbd></button>
  <button class="cablePick" style="--wire:${types.con.color}" data-do="pickCable" data-n="con"><div><b>Konzolkábel (Rollover)</b><small>RS-232 · 9600 8N1 · Laptop COM ↔ Switch / Router / SRV-01 CON</small></div><kbd>3</kbd></button>
  <button class="cablePick" style="--wire:${types.ser.color}" data-do="pickCable" data-n="ser"><div><b>Serial WAN kábel (DCE / DTE)</b><small>Piros soros WAN · Router Se0/0/0 ↔ Router Se0/0/0 vagy WAN-S1/S2 telephelyek között</small></div><kbd>4</kbd></button>
 </div>
 <button class="action ghost stripPick" data-do="strip">L · Négyes elosztó · 7 m · Lerakás a padlóra</button>
 <div class="row">${carry?'<button class="action ghost" data-do="dropCable">Kézben lévő kábel visszatétele</button>':''}<button class="action ghost" data-do="close">Bezárás · Esc</button></div></div>`
}
function clickSound(kind='in'){
 if(!context||data.mute)return
 let frames=Math.floor(context.sampleRate*.065),buf=context.createBuffer(1,frames,context.sampleRate),samples=buf.getChannelData(0)
 for(let i=0;i<frames;i++){let t=i/context.sampleRate;samples[i]=(Math.random()*2-1)*(.78*Math.exp(-t*250)+(t>.024?.62*Math.exp(-280*(t-.024)):0))}
 let src=context.createBufferSource();src.buffer=buf;src.playbackRate.value=kind==='in'?1.1:.74;src.connect(master);src.start()
 beep(kind==='in'?148:92,.058,.42)
}
function handleCarryUse(id){
 if(id.startsWith('box')){openCableBox();return}
 if(id==='cabinet'){openCabinet();return}

 openPortPlug(id)
}
function installWall(key){
 if(mode)close(true)
 marker.hidden=true;$('toast').hidden=true
 wallJob.begin(key,frame.room)
 wantLock=true;lookWithoutLock=true;lockLook()
}
function miniStatus(id){
 const box=$('miniStatus')
 if(!box)return
 box.textContent=!plugged(s,id)?'Nincs táp · G a teremben':powerHint(s,id)
 for(const btn of win.querySelectorAll('[data-mini]')){
  const p=btn.dataset.mini,w=wire(s,p)
  const lit=p.endsWith(':CON')?state(s,w)==='COM':linkReady(s,p)
  btn.classList.toggle('linked',!!lit)
 }
}
function miniPanel(id){
 open('port');win.className='portWin'
 const panelPort=port=>{
  const p=id+':'+port,w=wire(s,p),c=port==='CON',conf=s.devices[id].ports[port]
  const target=w?label(peer(s,p)):carry?.from===p?'Kézben':'Szabad'
  const tag=c?'9600 8N1':conf.mode==='trunk'?'TRUNK':'VLAN '+conf.access
  return `<button data-mini="${p}" class="${c?'serial':port.startsWith('Gi')?'gig':''} ${w?'used':''}" title="${esc(w?'Kihúzás · '+target:port)}">
   <b>${port}</b><i></i><span>${esc(tag)}</span><small>${esc(target)}</small></button>`
 }
 win.innerHTML=top(id+'  /  Menedzselhető mini switch','rack')+`<div class="dialog miniPanel">
  <div class="miniHead"><strong>NETSHIFT <em>8 + 2</em></strong><span id="miniStatus" data-id="${id}"></span></div>
  <div class="miniFace">${miniPorts.slice(0,8).map(panelPort).join('')}</div>
  <div class="miniFace uplinks">${[...miniPorts.slice(8),'CON'].map(panelPort).join('')}</div>
  <p>${carry?'Kézben · '+esc(types[carry.type].name)+' kábel. Válassz szabad portot.':'Kattints egy szabad portra a kábel felvételéhez. Foglalt portra kattintva kihúzod a kábelt.'}</p>
  <p><b>Fa0/1–8</b> gépek · <b>Gi0/1–2</b> uplink az admin switchhez · <b>CON</b> konzolkábel a laptop COM portjához</p>
  <div class="row"><button class="action ghost" data-do="close">Vissza · Q</button></div>
 </div>`
 miniStatus(id)
 for(const btn of win.querySelectorAll('[data-mini]'))btn.onclick=()=>{
  const p=btn.dataset.mini,w=wire(s,p),con=p.endsWith(':CON')
  if(w){
   if(carry)return toast('Ez a port foglalt.')
   s.cables.splice(s.cables.indexOf(w),1)
   clickSound('out');record(label(p)+' kihúzva');refresh();miniPanel(id);return
  }
  if(carry?.from===p)return close()
  const type=carry?.type||(con?'con':'lan')
  if(con!==(type==='con')||type==='ser')return toast(con?'Konzolkábel szükséges.':'UTP kábel szükséges.')
  if(!carry?.from){
   carry={type,from:p};syncCarry();clickSound('in');close()
   return toast(label(p)+' · '+(con?'Vidd a laptop COM portjához.':'Vidd a másik eszköz LAN portjához.'))
  }
  const error=patch(s,carry.from,p,type,carry.previous)
  if(error)return toast(error)
  carry=null;syncCarry();clickSound('in');record(label(p)+' csatlakoztatva');refresh();miniPanel(id)
 }
}
function openPortPlug(id,stepState=null){
 if(id.startsWith('WO:')&&!installed(s,id.slice(3)))return installWall(id.slice(3))
 open('port')
 let srvCon=id==='SRV'&&(carry?.type==='con'||stepState==='serial'),isLt=laptops.includes(id),isSrv=id==='SRV',isPc=allClients.includes(id),isWr=id==='WR1',isAp=accessPoints.includes(id),isPrt=isPrinter(id),isWo=id.startsWith('WO:'),isRiser=id==='RISER_FSZ'||id==='RISER_EM',isAdminWall=id==='ADMIN_F'||id==='ADMIN_E'
 win.className=isAdminWall?'portWin adminPortWin':'portWin'
 let wireCol=carry?types[carry.type].color:'#2563eb'
 let wireName=carry?types[carry.type].name:'UTP'
 const wrPorts=['WAN','LAN1','LAN2','LAN3','LAN4']
 let wrPort=wrPorts.find(port=>carry?.from==='WR1:'+port)||'WAN'
 const mainPort=()=>isLt?id+':COM':srvCon?'SRV:CON':isWo?id:isWr?'WR1:'+wrPort:id+':LAN'
 let upstairs=isPc&&isUpstairsPC(id)
 let title=isLt?names[id]+'  /  Oldalsó csatlakozópanel':isSrv?'SRV-01  /  Hátlapi hálózati kártya (NIC)':isPrt?names[id]+'  /  Hálózati nyomtató LAN port':isWr?'WR1  /  Wireless Router portok':isAp?id+'  /  Access Point Ethernet port':isWo?label(id)+'  /  Fali RJ45 csatlakozó':isAdminWall?(id==='ADMIN_F'?'Admin Fali Elosztó  /  A1–A8 (↔ Földszint F1–F8)':'Admin Fali Elosztó  /  A9–A16 (↔ Emelet E1–E8)'):isRiser?(id==='RISER_EM'?'Fali gerinc csatlakozó (Emelet · G1/G2)':'Fali gerinc csatlakozó (Földszint · G1/G2)'):names[id]+'  /  Hátlapi LAN csatlakozó'
 let render=()=>{
  let body='',hint='',actions=''
  if(isLt){
   let p=id+':COM',existing=wire(s,p),holdingHere=carry?.from===p
   let seated=!!(existing||holdingHere)
   let col=existing?types[existing.type].color:wireCol
   let wrong=carry&&carry.type!=='con'&&!seated
   hint=existing?'Bekötve: '+names[id]+' COM ↔ '+label(peer(s,p))+' (9600 8N1).'
    : holdingHere?'✓ A konzolkábel bedugva a(z) '+names[id]+' COM portba! Kösd a másik végét a router, a switch vagy a szerver CON portjára.'
    : wrong?'Ehhez a porthoz türkiz konzolkábel (RS-232 COM) szükséges!'
    : 'Kattints a(z) '+names[id]+' COM (RJ45) csatlakozóra a konzolkábel bedugásához!'
   body=`<div class="hwRow single"><div class="hwChassis laptop"><div class="hwHead"><span>${names[id]} · OLDALSÓ I/O</span><span>RS-232 · 9600 8N1</span></div>
    <div class="ioStrip"><div class="ioDeco"><div class="hdmiPort" title="HDMI"></div><div class="usbPort" title="USB 3.0"></div><div class="usbPort" title="USB 3.0"></div></div>
    <div class="rjWrap"><span class="rjLabel">COM / CONSOLE</span>
     <button class="rjSocket" id="sockMain" aria-label="${names[id]} COM port">
      <div class="rjLeds"><i class="rjLed ${existing?'lit':''}"></i><i class="rjLed ${holdingHere?'act':''}"></i></div>
      <div class="rjCavity"></div>
     </button>
     <div class="plugAnim"><div class="plugBody ${seated?'seated':''}" id="plugMain" style="--wire:${col}"><div class="plugNose"></div><div class="plugBoot"></div><div class="plugCord"></div></div></div>
    </div></div>
   </div></div>`
   actions=(existing?'<button class="action ghost" id="unplugMain">Kábel kihúzása</button><button class="action" data-do="lt" data-n="'+id+'">Konzol megnyitása</button>':'')
    +(holdingHere?'<button class="action" data-do="close">Tovább a konzolporthoz →</button>':'')

    +'<button class="action ghost" data-do="close">Vissza · Esc</button>'
  }else if(isSrv||isPrt||isAp||isWr||isWo){
   let p=mainPort()
   let existing=wire(s,p),holdingHere=carry?.from===p
   let seated=!!(existing||holdingHere),st=state(s,existing),eff=effectivePeer(s,p)
   let col=existing?types[existing.type].color:wireCol
   let wrong=carry&&((carry.type==='con')!==srvCon||carry.type==='ser')&&!seated
   let rackSide=isWo?'WP:'+id.slice(3):''
   let rackPeer=isWo?peer(s,rackSide):''
   let woKey=isWo?id.slice(3):''
   let woInfo=isWo?outletInfo(s,woKey):null
   let adminCode=woInfo?.admin||''
   let adminPeer=adminCode?peer(s,'WA:'+adminCode):''
   let farPeer=adminPeer||rackPeer
   let portCaption=srvCon?'CON · RS-232':isSrv?'NIC 1 · LAN':isPrt?names[id]+' · LAN':isAp?id+' · LAN':isWo?(woInfo.code+' ↔ '+adminCode):'WR1 · '+wrPort
   hint=isWo
    ? (existing?'✓ Csatlakoztatva: '+woInfo.code+' ↔ '+label(peer(s,p))+(farPeer?'  ·  Admin oldal ('+adminCode+'): '+label(farPeer)+' ✓':'  ·  ⚠ Az Admin teremben még kösd be az '+adminCode+' fali portot egy switchre/routerre!')
      : holdingHere?'✓ Kábel bedugva ('+woInfo.code+')! Vidd a másik végét a WR1, AP vagy PC portjába!'
      : wrong?'A fali hálózati csatlakozóhoz UTP kábel szükséges!'
      : woInfo.code+' ('+woInfo.room+') közvetlen fali párja az Admin teremben: '+adminCode+' ('+(farPeer?'bekötve: '+label(farPeer):'még üres')+'). Kattints az aljzatra a kábel bedugásához!')
    : (existing?'Bekötve: '+label(p)+' ↔ '+label(peer(s,p))+(eff&&eff!==peer(s,p)?' → '+label(eff):'')+' ('+st+').'
      : holdingHere?'✓ Az UTP kábel bedugva ('+label(p)+')! Vidd a másik végét egy közeli Fali portba (F1–F8 / E1–E8) vagy a Rackbe!'
      : wrong?'Ehhez a hálózati porthoz egyenes vagy kereszt UTP kábel szükséges!'
      : 'Kattints a(z) '+portCaption+' RJ45 aljzatra az UTP kábel bedugásához!')
   if(srvCon)hint=existing?'Soros kapcsolat · '+label(peer(s,p)):holdingHere?'A másik végét dugd a laptop COM-portjába.':'Kattints a CON aljzatra a soros konzol csatlakoztatásához.'
   body=`<div class="hwRow single"><div class="hwChassis ${isWo?'wall':''}"><div class="hwHead"><span>${isWo?woInfo.code+' ↔ ADMIN '+adminCode+' · '+woInfo.room.toUpperCase():(names[id]||id)+' · HÁTLAPI PANEL'}</span><span>1000BASE-T</span></div>
    <div class="ioStrip">${isWo?'':'<div class="ioDeco"><div class="psuVent"></div><div class="usbPort"></div></div>'}
    <div class="rjWrap"><span class="rjLabel">${portCaption}</span>
     <button class="rjSocket" id="sockMain" aria-label="${label(p)}">
      <div class="rjLeds"><i class="rjLed ${linkReady(s,p)?'lit':''}"></i><i class="rjLed ${holdingHere||existing?'act':''}"></i></div>
      <div class="rjCavity"></div>
     </button>
     <div class="plugAnim"><div class="plugBody ${seated?'seated':''}" id="plugMain" style="--wire:${col}"><div class="plugNose"></div><div class="plugBoot"></div><div class="plugCord"></div></div></div>
    </div></div>
   </div></div>`
   actions=(existing?'<button class="action ghost" id="unplugMain">Kábel kihúzása</button>':'')
    +(holdingHere?'<button class="action" data-do="close">Tovább a cél eszközhöz →</button>':'')
    +(isSrv?'<button class="action ghost" data-do="srv">SRV-01 kezelése</button>':isPrt?'<button class="action ghost" data-do="prtDev" data-n="'+id+'">'+names[id]+' beállításai</button>':(isWr||isAp)?'<button class="action ghost" data-do="wifiDev" data-n="'+id+'">'+id+' beállításai</button>':'')

    +'<button class="action ghost" data-do="close">Vissza · Esc</button>'
  }else if(isAdminWall){
   let isFloor1=id==='ADMIN_F'
   let aPorts=isFloor1?['A1','A2','A3','A4','A5','A6','A7','A8']:['A9','A10','A11','A12','A13','A14','A15','A16']
   let wrong=carry&&['con','ser'].includes(carry.type)
   hint=wrong?'Az Admin fali elosztóhoz UTP (egyenes vagy kereszt) kábel szükséges!'
    : carry?.from?'Kattints a cél aljzatra ('+(isFloor1?'A1–A8 ↔ F1–F8':'A9–A16 ↔ E1–E8')+') a(z) '+label(carry.from)+' bekötéséhez!'
    : carry?'Kattints egy aljzatra ('+(isFloor1?'A1–A8':'A9–A16')+'), majd vidd a kábel másik végét a Rack 01 switchébe / routerébe!'
    : 'Minden port közvetlen fali összeköttetésben áll a saját párjával ('+(isFloor1?'A1↔F1 … A8↔F8':'A9↔E1 … A16↔E8')+'). Vegyél ki egy UTP kábelt a Kábeldobozból vagy hozz egyet a Rackből (Kivitel · Q)!'
   body=`<div class="hwRow single"><div class="hwChassis wall adminPanel"><div class="hwHead"><span>ADMIN FALI ELOSZTÓ · ${isFloor1?'A1–A8 (↔ FÖLDSZINT F1–F8)':'A9–A16 (↔ EMELET E1–E8)'}</span><span>CAT 6 FALBAN</span></div>
    <div class="adminWallGrid">${aPorts.map(aid=>{
     let p='WA:'+aid,wk=wallForAdmin(aid),wo='WO:'+wk,meta=outletInfo(s,wk)
     let w=wire(s,p),wRoom=wire(s,wo),holding=carry?.from===p,seated=!!(w||holding),col=w?types[w.type].color:wireCol,eff=linkReady(s,p)
     if(!installed(s,wk))return `<div class="awCell"><div class="awTop"><strong>${aid} ↔ ${wk}</strong><small>${meta.room.split('·')[0]}</small></div><button class="action wallStart" data-work-key="${wk}">${s.wallRuns?.[wk]?'Folytatás':'Kiépítés'} →</button></div>`
     let roomTxt=wRoom?label(peer(s,wo)):'üres'
     let admTxt=w?label(peer(s,p)):holding?'kézben…':'üres'
     let cls=eff?'up':(w||wRoom||holding)?'wait':''
     return `<div class="awCell ${cls}">
      <div class="awTop"><strong>${aid} ↔ ${wk}</strong><small>${meta.room.split('·')[0].trim()}</small></div>
      <div class="rjWrap compactRj">
       <button class="rjSocket" data-riser="${p}" aria-label="${label(p)}">
        <div class="rjLeds"><i class="rjLed ${eff?'lit':''}"></i><i class="rjLed ${seated||wRoom?'act':''}"></i></div>
        <div class="rjCavity"></div>
       </button>
       <div class="plugAnim"><div class="plugBody ${seated?'seated':''}" style="--wire:${col}"><div class="plugNose"></div><div class="plugBoot"></div><div class="plugCord"></div></div></div>
      </div>
      <div class="awMeta"><span>${wk}: <b>${esc(roomTxt)}</b></span><span>${aid}: <b>${esc(admTxt)}</b></span></div>
      ${w?`<button class="awUnplug" data-unriser="${p}">Kihúzás</button>`:''}
     </div>`
    }).join('')}</div>
   </div></div>`
   if(betaWall(s))hint='Új aljzathoz nyomj B-t a teremben, vagy válassz ki egy meglévő helyet. A kész portot UTP kábellel kötheted a switchhez.'
   actions=(carry?.from&&carry.from.startsWith('WA:')?'<button class="action" data-do="close">Tovább a Rack 01-hez →</button>':'')

    +'<button class="action ghost" data-do="close">Vissza · Esc</button>'
  }else if(isRiser){
   // Dual-port Wall Riser Plate (FALI GERINC G1 / G2) — physically connects Ground Floor wall <-> 2nd Floor wall!
   let isUp=id==='RISER_EM'
   let ports=isUp?['RISER:UP1','RISER:UP2']:['RISER:DN1','RISER:DN2']
   let otherPorts=isUp?['RISER:DN1','RISER:DN2']:['RISER:UP1','RISER:UP2']
   let rackLabel=isUp?(isSite2(s)?'Rack 05 (emelet)':'Rack 02 (emelet)'):'Rack 01 (SW1 / SW2 / SRV-01)'
   let wrong=carry&&['con','ser'].includes(carry.type)
   let statusLines=ports.map((p,idx)=>{
    const key=runKey(p),other=otherPorts[idx]
    if(!installed(s,key))return key+' · '+runStatus(s,key)
    const endpoint=(port,floor)=>{
     const w=wire(s,port),status=state(s,w)
     return floor+' '+(w?label(peer(s,port))+(status==='UP'?'':' ('+status+')'):'üres')
    }
    return key+' · '+endpoint(p,isUp?'EM':'FSZ')+' ↔ '+endpoint(other,isUp?'FSZ':'EM')+(linkReady(s,p)?' ✓':'')
   })
   hint=carry&&ports.every(p=>!installed(s,runKey(p)))?'Még nincs kész gerincport. Tedd le a kábelt, majd célozz a G1 vagy a G2 jelére.'
    : wrong?'A fali gerinc csatlakozóhoz UTP (egyenes vagy kereszt) kábel szükséges!'
    : carry?.from?'Kattints a G1 vagy G2 aljzatra a(z) '+label(carry.from)+' kábelének bedugásához!'
    : carry?'Kattints a G1 vagy G2 aljzatra, majd vidd a kábel másik végét a '+rackLabel+' egyik portjába!'
    : statusLines.join('  |  ')
   body=`<div class="hwRow single"><div class="hwChassis wall"><div class="hwHead"><span>FALI GERINC · ${isUp?'EMELET ↔ FÖLDSZINT':'FÖLDSZINT ↔ EMELET'}</span><span>CAT 6 FALBAN</span></div>
    <div class="ioStrip" style="gap:34px;justify-content:center">${ports.map((p,idx)=>{
     let w=wire(s,p),holding=carry?.from===p,seated=!!(w||holding),col=w?types[w.type].color:wireCol,eff=linkReady(s,p)
     const key=runKey(p),status=betaWall(s)?`<small>${runStatus(s,key)}</small>`:''
     if(!installed(s,key))return `<div class="rjWrap"><span class="rjLabel">${key} · ${isUp?'EM':'FSZ'}</span>
      <button class="action wallStart" data-work-key="${key}" ${carry?'disabled':''}>${carry?'Q · Kábel letétele':s.wallRuns[key]?'Folytatás':'Vésés'}</button>${status}</div>`
     return `<div class="rjWrap"><span class="rjLabel">GERINC ${idx+1} (${isUp?'EM':'FSZ'})</span>
      <button class="rjSocket" data-riser="${p}" aria-label="${label(p)}">
       <div class="rjLeds"><i class="rjLed ${eff?'lit':''}"></i><i class="rjLed ${seated?'act':''}"></i></div>
       <div class="rjCavity"></div>
      </button>
      <div class="plugAnim"><div class="plugBody ${seated?'seated':''}" style="--wire:${col}"><div class="plugNose"></div><div class="plugBoot"></div><div class="plugCord"></div></div></div>
     ${status}</div>`
    }).join('')}</div>
   </div></div>`
   let unplugBtns=ports.map((p,idx)=>wire(s,p)?`<button class="action ghost" data-unriser="${p}">G${idx+1} kihúzása</button>`:'').join('')
   actions=unplugBtns
    +(carry?.from&&ports.includes(carry.from)?'<button class="action" data-do="close">Tovább a '+(isUp?'Rack 02':'Rack 01')+'-hez →</button>':'')

    +'<button class="action ghost" data-do="close">Vissza · Esc</button>'
  }else if(isPc){
   // ALL PCs (Ground Floor AND 2nd Floor): NO wall outlet — plug directly into PC rear LAN and carry straight to that floor's Rack!
   let idx=allClients.indexOf(id),pp=socket(id),rackW=wire(s,pp),st=state(s,rackW),rackName=upstairs?'Rack 02':'Rack 01'
   let holdingHere=carry?.from===pp
   let seated=!!(rackW||holdingHere)
   let col=rackW?types[rackW.type].color:wireCol
   let wrong=carry&&['con','ser'].includes(carry.type)&&!seated
   hint=rackW?'✓ Bekötve: '+names[id]+' LAN ↔ '+label(peer(s,pp))+' ('+st+').'
    : holdingHere?'✓ Az UTP kábel bedugva a(z) '+names[id]+' LAN portba! A másik végét dugd egy mini switch vagy a '+rackName+' egyik portjába.'
    : wrong?'A PC hálózati portjához UTP kábel szükséges, nem konzolkábel!'
    : 'Kattints a(z) '+names[id]+' hátlapi LAN portjára — a másik vég mehet a mini switchbe vagy a '+rackName+' switchébe.'
   body=`<div class="hwRow single"><div class="hwChassis"><div class="hwHead"><span>${names[id]} · HÁTLAPI I/O</span><span>GBE LAN (KÖZVETLEN)</span></div>
    <div class="ioStrip"><div class="ioDeco"><div class="usbPort"></div><div class="usbPort"></div><div class="audioCol"><i class="audioJack"></i><i class="audioJack pink"></i><i class="audioJack blue"></i></div></div>
     <div class="rjWrap"><span class="rjLabel">LAN · RJ45</span>
      <button class="rjSocket" id="sockDirectPc" aria-label="${names[id]} LAN port">
       <div class="rjLeds"><i class="rjLed ${st==='UP'?'lit':''}"></i><i class="rjLed ${seated?'act':''}"></i></div>
       <div class="rjCavity"></div>
      </button>
      <div class="plugAnim"><div class="plugBody ${seated?'seated':''}" id="plugPc" style="--wire:${col}"><div class="plugNose"></div><div class="plugBoot"></div><div class="plugCord"></div></div></div>
     </div>
    </div>
   </div></div>`
   actions=(rackW?'<button class="action ghost" id="unplugDirectPc">Kábel kihúzása</button>':'')
    +(holdingHere?'<button class="action" data-do="close">Tovább a '+rackName+'-hez →</button>':'')
    +'<button class="action ghost" data-do="pcid" data-n="'+id+'">'+names[id]+' megnyitása</button>'

    +'<button class="action ghost" data-do="close">Vissza · Esc</button>'
  }
  win.innerHTML=top(title,isSrv?'srv':'pc')+`<div class="portStage${carry?' withCable':''}">
   <div class="portBanner" style="--wire:${wireCol}"><div><strong>${carry?'Kézben: '+wireName+' kábel':'Csatlakozó állapota'}</strong><span>${esc(hint)}</span></div></div>
   ${isWr?'<div class="wrPorts" role="group" aria-label="WR1 csatlakozók">'+wrPorts.map(port=>{
    const p='WR1:'+port
    return '<button data-wrport="'+port+'" aria-pressed="'+(wrPort===port)+'"><b>'+port+'</b><small>'+(carry?.from===p?'Kézben':wire(s,p)?'Bekötve':'Szabad')+'</small></button>'
   }).join('')+'</div>':''}
   ${body}
   <div class="row">${actions}</div>
  </div>`
  for(let button of win.querySelectorAll('[data-work-key]'))button.onclick=()=>installWall(button.dataset.workKey)
  for(let button of win.querySelectorAll('[data-wrport]'))button.onclick=()=>{
   wrPort=button.dataset.wrport;render()
   win.querySelector('[data-wrport="'+wrPort+'"]').focus({preventScroll:true})
  }
  let bump=el=>{if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
  function seat(selector){
   render()
   win.querySelector(selector)?.closest('.rjWrap')?.querySelector('.plugBody')?.classList.add('inserting')
  }
  function unseat(selector,w){
   render()
   const plug=win.querySelector(selector)?.closest('.rjWrap')?.querySelector('.plugBody')
   if(!plug||!w||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const color=plug.style.getPropertyValue('--wire')
   plug.style.setProperty('--wire',types[w.type].color)
   plug.classList.add('removing')
   plug.addEventListener('animationend',()=>{
    plug.classList.remove('removing');plug.style.setProperty('--wire',color)
   },{once:true})
  }
  win.querySelectorAll('[data-unriser]').forEach(b=>b.onclick=()=>{
   let p=b.dataset.unriser,w=wire(s,p)
   if(w){s.cables.splice(s.cables.indexOf(w),1);clickSound('out');refresh();toast('Kábel kihúzva: '+label(p));unseat('[data-riser="'+p+'"]',w)}
  })
  win.querySelectorAll('[data-riser]').forEach(b=>b.onclick=()=>{
   let p=b.dataset.riser
   if(wire(s,p)){toast(label(p)+' már foglalt ('+label(peer(s,p))+').');return}
   if(carry?.from===p){close();return}
   if(!carry||['con','ser'].includes(carry.type)){beep(210,.09,.18);toast('UTP kábel szükséges! Vegyél ki egyet a Kábeldobozból vagy használd a Kivitel · Q gombot a Rackben.');return}
   if(!carry.from){
    carry={type:carry.type,from:p};clickSound('in');syncCarry()
    toast('✓ Bedugva: '+label(p)+' → Vidd a '+(p.includes('UP')?'Rack 02':'Rack 01')+'-hez vagy az SRV-01-hez!')
    seat(`[data-riser="${p}"]`)
   }else{
    let err=patch(s,carry.from,p,carry.type,carry.previous)
    if(err){toast(err);return}
    let doneFrom=carry.from;carry=null;clickSound('in');syncCarry();refresh()
    toast('✓ Fali csatlakozó bekötve: '+label(doneFrom)+' ↔ '+label(p)+'!')
    seat(`[data-riser="${p}"]`)
   }
  })

  if($('unplugMain'))$('unplugMain').onclick=()=>{
   let p=mainPort(),w=wire(s,p)
   if(w){s.cables.splice(s.cables.indexOf(w),1);clickSound('out');refresh();toast('Kábel kihúzva: '+label(p));unseat('#plugMain',w)}
  }
  if($('sockMain'))$('sockMain').onclick=()=>{
   let p=mainPort()
   if(wire(s,p)){toast(label(p)+' már foglalt ('+label(peer(s,p))+').');return}
   if(carry?.from===p){close();return}
   let okType=isLt||srvCon?carry?.type==='con':(carry&&carry.type!=='con'&&carry.type!=='ser')
   if(!okType){bump($('plugMain'));beep(210,.09,.18);toast(isLt?'Konzolkábel szükséges a COM porthoz!':'UTP kábel szükséges a LAN porthoz (vegyél ki egyet a Kábeldobozból)!');return}
   if(!carry.from){
    carry={type:carry.type,from:p};clickSound('in');syncCarry()
    toast('Bedugva · '+label(p)+(srvCon?' → Laptop COM':' → Vidd a célporthoz'))
    seat('#plugMain')
   }else{
    let err=patch(s,carry.from,p,carry.type,carry.previous)
    if(err){bump($('plugMain'));toast(err);return}
    let doneFrom=carry.from;carry=null;clickSound('in');syncCarry();refresh()
    toast('✓ Kábel bekötve: '+label(doneFrom)+' ↔ '+label(p)+'!')
    seat('#plugMain')
   }
  }
  if($('sockDirectPc'))$('sockDirectPc').onclick=()=>{
   let idx=allClients.indexOf(id),pp=socket(id)
   if(wire(s,pp)){toast(names[id]+' már be van kötve ('+label(peer(s,pp))+').');return}
   if(carry?.from===pp){close();return}
   if(!carry||['con','ser'].includes(carry.type)){bump($('plugPc'));beep(210,.09,.18);toast('UTP kábel szükséges a PC LAN portjához!');return}
   if(!carry.from){
    carry={type:carry.type,from:pp};clickSound('in');syncCarry();refresh()
    toast('✓ Bedugva: '+names[id]+' LAN → Vidd a '+(upstairs?'Rack 02':'Rack 01')+'-hez!')
    seat('#plugPc')
   }else{
    let err=patch(s,carry.from,pp,carry.type,carry.previous)
    if(err){bump($('plugPc'));toast(err);return}
    s.walls[idx]=true;let doneFrom=carry.from;carry=null;clickSound('in');syncCarry();refresh()
    toast('✓ '+names[id]+' bekötve: '+label(doneFrom)+'!')
    seat('#plugPc')
   }
  }
  if($('unplugDirectPc'))$('unplugDirectPc').onclick=()=>{
   let idx=allClients.indexOf(id),pp=socket(id),w=wire(s,pp)
   if(w)s.cables.splice(s.cables.indexOf(w),1)
   s.walls[idx]=false;s.verified[id]=false;clickSound('out');refresh();toast(names[id]+' kábele kihúzva.');unseat('#plugPc',w)
  }

 }
 render()
}
const marker=document.createElement('button')
marker.className='mark';marker.hidden=true
marker.onclick=()=>use(marker.dataset.target)
$('hud').append(marker)
function redrawTester(){
 const wrap=win.querySelector('.boardWrap')
 if(!wrap||wrap.contains(document.activeElement)&&document.activeElement?.matches('[data-label]'))return
 const scroll=wrap.scrollTop
 wrap.innerHTML=panel(s,esc)
 wrap.scrollTop=scroll
 win.querySelectorAll('[data-label]').forEach(field=>field.oninput=()=>{s.cables[Number(field.dataset.label)].tag=field.value;save()})
}
function openBoard(){
 open('board');win.className='office boardModal'
 win.innerHTML=top('Élő 2D Hálózati Topológia Térkép  ·  M / Esc','rack')+'<div class="boardWrap"><div class="mapScroll"><canvas id="boardCanvas"></canvas></div><div class="row"><button id="enlarge" class="action ghost">Nagyítás +</button><button class="action" data-do="monitor">Hálózati napló</button><button class="action ghost" data-do="tester">Kábelvizsgáló</button><button class="action ghost" data-do="close">Vissza a terembe · M / Esc</button></div></div>'
 const canvas=$('boardCanvas'),view=canvas.parentElement
 // This is a separate 2D surface, independent of the WebGL rendering scale.
 const height=topologyHeight(s)
 canvas.width=3600;canvas.height=2*height
 drawTopology(canvas,s)
 $('enlarge').onclick=()=>{
  const enlarged=view.classList.toggle('zoomed')
  $('enlarge').textContent=enlarged?'Teljes térkép':'Nagyítás +'
  if(!enlarged)view.scrollTo(0,0)
 }

}
function cabling(initialCarry=null,rackId=1){
 if(mode==='cable')return
 open('cable');overlay.hidden=true
 cable=cableUI(s,room,{
 takePower,power:powerAction,reboot:realtime.reboot,
 toast,click(kind){
 if(kind==='pick'){beep(540,.056,.12);return}
 clickSound(kind)
 },
 completeCarry(){carry=null;syncCarry()},
 carryOut(out){
  cable.dispose();cable=null;carry=out;syncCarry();close(true)
 },
 change(){
 for(let pc of allClients)if(terms[pc]?.t.ssh&&reach(s,terms[pc].t.destination,pc)!==terms[pc].t.id){terms[pc].log+='\nSSH: a kapcsolat megszakadt.\n';terms[pc].t={...session(),client:pc}}
 if(s.kind==='ticket'&&s.done&&!solved(s))s.done=false
 if(!s.kind&&!checks(s).every(q=>q[1]))s.done=false
 save();hud()
 },
 leave(which){
 cable.dispose();cable=null;mode=''
 if(!s.kind&&!s.done&&checks(s).every(q=>q[1])){complete();return}
 if(which==='home'&&room){close(true);return}
 station()
 }
 },initialCarry,rackId)
}
function use(expected){
 if(mode||!room||wallJob.active)return
 if(placing){confirmPlace();return}
 const q=room.target()
 if(!q||expected&&q.id!==expected)return toast('Menj közelebb, és nézz közvetlenül az eszközre.')
 if(inHand(s,playerName)){
  const bin=q.id.startsWith('bin')
  if(!bin&&!allClients.includes(q.id))return toast('Nézz egy PC asztalára vagy a papírgyűjtőre, majd nyomj E-t.')
  putSheet(s,playerName,bin?'bin':q.id)
  record(bin?'Papír a gyűjtőbe került':'Lap az asztalon · '+names[q.id])
  refresh();clickSound('in')
  return toast(bin?'A lapot kidobtad.':'A lap az asztalon van. E-vel újra felveheted.')
 }
 if(carry?.type==='mains'||q.power&&!carry)return usePower(q)
 if(!carry&&q.outlet&&!installed(s,q.outlet))return installWall(q.outlet)
 if(q.id.startsWith('bin'))return toast('Papírgyűjtő · A kinyomtatott lapot itt dobhatod ki.')
 if(!carry&&(isPrinter(q.id)||allClients.includes(q.id))&&sheetsAt(s,q.id).length)return readPaper(q.id)
 if(q.id.startsWith('rack'))return cabling(carry,Number(q.id.slice(4))||1)
 if(isMini(q.id))return miniPanel(q.id)
 if(s.devices[q.id])return cabling(carry,Number(Object.keys(rackSlots(s)).find(n=>s.rackSlots[n].includes(q.id)))||1)
 if(q.id.startsWith('box')){openCableBox();return}
 if(q.id==='shipment')return pickup()
 if(q.id==='cabinet'){openCabinet();return}
 if(carry&&q.id!=='board'&&!isPhone(q.id)){handleCarryUse(q.id);return}
 if(showDevicePower(q.id))return
 record('Használat · '+(names[q.id]||q.id))
 if(q.id==='board')openBoard()
 else if(q.id.startsWith('WO:')||q.id==='RISER_FSZ'||q.id==='RISER_EM'||q.id==='ADMIN_F'||q.id==='ADMIN_E')openPortPlug(q.id)
 else if(isPhone(q.id))phoneWin(q.id)
 else if(isPrinter(q.id))printerWin(q.id)
 else if(q.id==='SRV')serverWin()
 else if(q.id==='WR1'||accessPoints.includes(q.id))wirelessWin(q.id)
 else if(laptops.includes(q.id))launchLaptop(q.id)
 else if(allClients.includes(q.id))desktop(q.id)

}
function progress(arr){
 let count=arr.filter(x=>x[1]).length
 return '<div class="row"><div class="meter">'+arr.map(x=>'<i class="'+(x[1]?'ok':'')+'"></i>').join('')+'</div><div class="count">'+count+' / '+arr.length+'</div></div>'
}
const realtime=setupLab({online:!!online,get:()=>s,terms:()=>terms,playing:()=>playing,mode:()=>mode,launchLaptop,printerWin,desktop,phoneWin,serverWin,wirelessWin,win,save,toast,refresh,close})
function hud(timed=false){
 if(carry?.type==='mains'){
  const id=carry.source
  if(plugged(s,id)||(isStrip(id)?!s.power.strips?.[id]:isPhone(id)?s.cabinet[id]!=='cabinet':!present(s,id))){
   carry=null;syncCarry();toast('A tápkábel már nem elérhető.')
  }
 }
 if(carry?.from){
  const k=carry.from,id=dev(k)==='PP'?allClients[Number(k.slice(3))-1]:dev(k)
  if(!present(s,id)||wire(s,k)){
   carry=null;syncCarry()
   toast('A kezdőport már nem elérhető. A kábelt visszatetted.')
  }
 }
 rackSlots(s);cabinetState(s)
 if(s.kind==='sandbox')for(let [i,id] of allClients.entries())s.walls[i]=!!wire(s,socket(id))
 if(playing){
  if(!s.live)realtime.setup()
  if(!timed)advance(s)
  for(const [key,t] of Object.entries(terms))if(!supplied(s,key)||!supplied(s,t.t.id==='PC'?key:t.t.id))delete terms[key]
  if(mode==='cable')cable?.updateLights()
  if(mode==='board'&&$('boardCanvas'))drawTopology($('boardCanvas'),s)
  else if(mode==='board'&&timed&&!win.querySelector('.netWatch'))redrawTester()
 }
 const page=inHand(s,playerName)
 $('paperHint').hidden=!page
 if(page)$('paperHint').textContent=page.title+' · E asztal / papírgyűjtő · Q visszatesz'
 if(!mode)room?.status(s,playerName)
 syncPhoneHand()
}
hud()
function markers(){
 let roomIdx=frame.room??(frame.lab?1:0),subRoom=frame.subRoom??roomIdx,areaKey=(frame.site2?'T':frame.school?'S':'L')+subRoom
 if($('map').dataset.room!==areaKey){
 $('map').dataset.room=areaKey
 $('area').innerHTML=frame.site2
  ? (subRoom===9?'MECHWART · FOLYOSÓ <em>ÁTJÁRÓ</em>':subRoom===6?'UDVAR <em>MECHWART ↔ BURGUNDIA</em>':subRoom===7?'BURGUNDIA · HÁLÓZAT <em>FIÓK</em>':subRoom===8?'BURGUNDIA · IRODA <em>FIÓK</em>':roomIdx===0?'MECHWART · SZERVER <em>FSZ</em>':roomIdx===1?'MECHWART · GÉPTEREM 1 <em>FSZ</em>':roomIdx===2?'MECHWART · GÉPTEREM 2 <em>FSZ</em>':'MECHWART · EMELET <em>EM 1</em>')
  : frame.school
  ? (subRoom===0?'SZERVERTEREM <em>FSZ</em>':subRoom===1?'101 · INFÓ TEREM <em>FSZ</em>':subRoom===2?'102 · INFÓ TEREM <em>FSZ</em>':subRoom===4?'TITKÁRSÁG & IGAZG. <em>FSZ</em>':subRoom===5?'TANÁRI SZOBA <em>EM 1</em>':'201 · EMELET & KÖNYVTÁR <em>EM 1</em>')
  : (roomIdx===0?'SZERVERLABOR <em>FSZ</em>':roomIdx===1?'GÉPTEREM 01 <em>FSZ</em>':roomIdx===2?'GÉPTEREM 02 <em>FSZ</em>':'FENTI IRODA <em>EM 1</em>')
 }
 let m=marker,q=frame.target
 if(!q||placing||wallJob.active){m.hidden=true;return}
 m.hidden=false;m.dataset.target=q.id
 let isBox=q.id.startsWith('box')||q.id==='cabinet',isBig=q.id.startsWith('rack')||q.id==='SRV'||q.id==='board'||q.id==='ADMIN_F'||q.id==='ADMIN_E'||isBox
 const lift=q.id.startsWith('RISER_')?innerHeight*.16:12
 let lx=Math.max(25,Math.min(75,q.x)).toFixed(2)+'%',ly=Math.round(Math.max(Math.min(190,innerHeight*.47),Math.min(innerHeight-(carry?176:78),q.y*innerHeight/100-lift)))+'px'
 if(m._lx!==lx){m.style.left=lx;m._lx=lx}
 if(m._ly!==ly){m.style.top=ly;m._ly=ly}
 m.classList.toggle('alt',q.id.startsWith('rack')||q.id==='board'||q.id==='ADMIN_F'||q.id==='ADMIN_E')
 m.classList.toggle('smallPin',!isBig)
 m.classList.add('hot')
 const wallKey=q.id.startsWith('WO:')?q.id.slice(3):q.outlet
 let caption=q.name
 if(q.id.startsWith('RISER_')&&betaWall(s)&&!q.outlet)caption='Gerinc G1 / G2 · Portok és állapot'
 if(isRiser(wallKey)&&!installed(s,wallKey))caption='Gerinc '+wallKey+' · '+(s.wallRuns?.[wallKey]?'Szerelés folytatása':'Dobozhely kivésése')
 else if(wallKey&&!installed(s,wallKey))caption=wallKey+' ↔ '+adminForWall(wallKey)+' · '+(s.wallRuns?.[wallKey]?'Szerelés folytatása':'Fali szerelés · B áthelyezés')
 if(inHand(s,playerName))caption=q.id.startsWith('bin')?'Lap kidobása':allClients.includes(q.id)?'Lap az asztalra · '+names[q.id]:'Keress asztalt vagy papírgyűjtőt'
 else if(!carry&&sheetsAt(s,q.id).length)caption='Nyomtatott lap · '+q.name
 if(carry&&carry.type!=='mains'&&!isBox){
  if(isRiser(wallKey)&&!installed(s,wallKey))caption=wallKey+' · Előbb vésd ki a gerincet · Q a kábel letételéhez'
  else if(q.id.startsWith('rack'))caption=q.name+(carry.from?' · Bedugás ('+label(carry.from)+')':' · Kábel bedugása')
  else if((q.id.startsWith('WO:')||q.id==='RISER_FSZ'||q.id==='RISER_EM'||q.id==='ADMIN_F'||q.id==='ADMIN_E')&&carry.type!=='con')caption=q.name+' · Bedugás'
  else if((q.id==='WR1'||accessPoints.includes(q.id))&&carry.type!=='con')caption=q.name+' · UTP bekötés'
  else if(laptops.includes(q.id)&&carry.type==='con')caption=q.name+(wire(s,q.id+':COM')?' · Bekötve':' · Bedugás (COM)')
  else if(q.id==='SRV'&&carry.type!=='con')caption='SRV-01'+(wire(s,'SRV:LAN')?' · Bekötve':' · Bedugás (LAN)')
  else if(allClients.includes(q.id)&&carry.type!=='con')caption=q.name+' · LAN bekötés'
 }
 if(!inHand(s,playerName)&&s.power?.sockets){
  if(carry?.type==='mains'){
   const src=carry.source,owner=occupant(s,q.id)
   caption=q.power!=='socket'?'Keress szabad 230 V-os aljzatot':owner?'Foglalt · '+powerName(owner):
    isStrip(src)&&q.strip?'Fali konnektor szükséges':room.outlets.canReach(src,q.id)||outletName(q.id)+' · Bedugás'
  }else if(!carry&&q.power){
   const key=q.id,taken=occupant(s,key)
   if(q.power==='socket')caption=outletName(key)+(taken?' · '+powerName(taken)+' kihúzása':
    !q.strip&&s.power.breaker[localCircuit(s,key)]?' · Biztosíték visszakapcsolása':' · Szabad')
   else caption=powerName(key)+' · '+(q.power==='strip'&&plugged(s,key)?'Kapcsoló':'Tápkábel felvétele')
   if(q.strip)caption+=' · R '+(s.power.strips[q.strip]?.on?'kikapcsolás':'bekapcsolás')+' · V mozgatás · X elrakás'
  }else if(!carry&&mainsDevice(q.id)&&!s.devices[q.id]&&!sheetsAt(s,q.id).length){
   caption=q.name+' · '+powerHint(s,q.id)
  }
 }
 if(portable(q.id)&&!carry&&!q.power){
  if(isMini(q.id))caption=q.id+' · Portok · '+(!plugged(s,q.id)?'G táp · V mozgatás':powerHint(s,q.id))
  else caption='LT-05 · '+Math.ceil(battery(s,q.id)*100)+'%'+(s.power.battery[q.id]?.charging?' · Töltés':'')+' · G töltő · V mozgatás'
 }
 let ic=isBox?'box':q.id==='SRV'?'srv':'rack'
 let html='<div class="info"><kbd>E</kbd>'+esc(caption)+'</div>'+(isBig?'<div class="diamond">'+icon(ic)+'</div>':'')
 if(m._html!==html){m.innerHTML=html;m._html=html}
}
let lastRadarAt=0,lastRadarKey=''
function radar(now=0){
 let {pos,yaw,blocks,school,site2,floor}=frame
 if(now-lastRadarAt<48)return
 let rk=`${pos.x.toFixed(2)}|${pos.z.toFixed(2)}|${yaw.toFixed(2)}|${site2?2:school?1:0}|${floor}`
 if(rk===lastRadarKey&&!wallJob.active)return
 if(wallJob.active)rk+='|wall'
 lastRadarAt=now;lastRadarKey=rk
 let g=$('radar').getContext('2d')
 g.clearRect(0,0,312,312);g.save();g.translate(156,156)
 if(site2&&floor<2){g.scale(7.6,7.6);g.translate(-10.4,0)}
 else{g.scale(10.2,10.2);g.translate(-6,0)}
 g.lineWidth=.09;g.strokeStyle='#cbd5e1'
 let maxX=(site2&&floor<2)?26:18
 for(let x=-6;x<=maxX;x+=2){g.beginPath();g.moveTo(x,-6);g.lineTo(x,(!school&&!site2&&x>6)?-.68:6);g.stroke()}
 for(let z=-6;z<=6;z+=2){g.beginPath();g.moveTo(-6,z);g.lineTo((school||site2||z<-.68)?maxX:6,z);g.stroke()}
 if(site2&&floor<2){
  // Covered Mechwart hallway + sunny green courtyard + warm amber Burgundia building
  g.fillStyle='#e2e8f0';g.fillRect(6,-.58,6,6.53);g.fillRect(1.7,6,8.4,2.8)
  g.strokeStyle='#b87914';g.lineWidth=.32;g.beginPath();g.moveTo(2.8,5.2);g.lineTo(2.8,7.45);g.lineTo(9,7.45);g.lineTo(9,3.5);g.lineTo(12,3.5);g.stroke()
  g.fillStyle='#dcfce7';g.fillRect(12,-.58,6.4,6.53)
  g.fillStyle='#cbd5e1';g.fillRect(12,2.50,6.4,2.00)
  g.fillStyle='#fef3c7';g.fillRect(18.4,-.58,8.9,6.53)
 }
 g.strokeStyle='#1b3a6b';g.lineWidth=.18
 g.beginPath()
 if(site2&&floor<2){
  g.moveTo(-6,-6);g.lineTo(18,-6);g.lineTo(18,-.68);g.lineTo(12,-.68);g.lineTo(12,6);g.lineTo(10,6);g.lineTo(10,8.8);g.lineTo(1.7,8.8);g.lineTo(1.7,6);g.lineTo(-6,6);g.closePath();g.stroke()
  g.strokeStyle='#9a3412';g.lineWidth=.22;g.beginPath()
  g.rect(18.4,-.58,8.9,6.53);g.moveTo(22.6,-.58);g.lineTo(22.6,5.95);g.stroke()
 }else if(school){
  g.moveTo(-6,-6);g.lineTo(18,-6);g.lineTo(18,6);g.lineTo(-6,6);g.closePath();g.stroke()
  // Internal school room dividers
  g.strokeStyle='#64748b';g.lineWidth=.14
  g.beginPath()
  if(floor===2){g.moveTo(7.05,-6);g.lineTo(7.05,6)}
  else{g.moveTo(-6,-.68);g.lineTo(18,-.68);g.moveTo(6,-6);g.lineTo(6,6)}
  g.stroke()
 }else{
  g.moveTo(-6,-6);g.lineTo(18,-6);g.lineTo(18,-.68);g.lineTo(6,-.68);g.lineTo(6,6);g.lineTo(-6,6);g.closePath();g.stroke()
 }
 for(let b of blocks){g.save();g.translate(b.x,b.z);g.rotate(-b.a);g.fillStyle=b===blocks[0]?'#1b3a6b':b.w>4?'#94a3b8':b.w>2?'#c98a1d':'#64748b';g.fillRect(-b.w/2,-b.d/2,b.w,b.d);g.restore()}
 wallJob.radar(g,floor)
 g.translate(pos.x,pos.z);g.rotate(-yaw)
 g.fillStyle='#1b3a6b28';g.beginPath();g.moveTo(0,0);g.arc(0,0,4.5,-2.27,-.87);g.fill()
 g.fillStyle='#1b3a6b';g.beginPath();g.moveTo(0,-1.1);g.lineTo(.78,.82);g.lineTo(0,.48);g.lineTo(-.78,.82);g.fill();g.restore()
}
let step=0,lastRender=0,lastActive=false,lastAudioAt=0,lastClockTxt=''
function draw(t){
 requestAnimationFrame(draw)
 if(document.hidden){lastRender=0;lastActive=false;return}
 if(pauseMenu.open)return
 if(mode==='cable'){cable?.tick(t);return}
 if(mode||!room)return
 let active=room.peerMoving()||placing||drag||document.pointerLockElement||Object.values(keys).some(Boolean)
 if(!active&&t-lastRender<30)return
 const elapsed=lastRender?t-lastRender:0
 room.graphics.measure(active&&lastActive?elapsed:0)
 lastActive=!!active
 // Simulate ordinary slow frames in small steps, but never fast-forward a suspended tab.
 let dt=elapsed?Math.min(.2,Math.max(.001,elapsed/1000)):.016
 lastRender=t
 let old=frame&&[frame.pos.x,frame.pos.z]
 frame=room.update(dt,t*.001,keys,wallJob)
 if(carry?.type==='mains'){
  const len=room.outlets.length,max=cordLength(carry.source),field=$('cordLength')
  if(field&&field.textContent!==len.toFixed(1))field.textContent=len.toFixed(1)
  if(len>max+.25){dropHeld();toast('Elfogyott a tápkábel · Használj elosztót!')}
 }
 if(old&&Math.hypot(frame.pos.x-old[0],frame.pos.z-old[1])<1){step+=Math.hypot(frame.pos.x-old[0],frame.pos.z-old[1]);if(step>.82){beep(87,.145,.32);step=0}}
 if(t-lastAudioAt>100){lastAudioAt=t;updateServerAudio()}
 markers();radar(t)
 clock+=dt
 let clk=new Date((32400+s.index*1500+clock)*1000).toISOString().slice(11,16)
 if(clk!==lastClockTxt){lastClockTxt=clk;$('clock').textContent=clk}
}
let wantLock=false,lockPending=false,lookWithoutLock=false
function lockLook(){
 if(pauseMenu.open||mode||!room||document.pointerLockElement===canvas||lockPending)return
 if(typeof canvas.requestPointerLock!=='function')return
 try{document.activeElement?.blur?.()}catch{}
 lockPending=true
 const handle=(p,allowFallback)=>{
  if(p&&typeof p.then==='function'){
   p.then(()=>{lockPending=false;wantLock=false;drag=null},err=>{
    if(allowFallback&&err?.name==='NotSupportedError'){
     try{handle(canvas.requestPointerLock(),false);return}catch{}
    }
    lockPending=false
   })
  }else setTimeout(()=>{lockPending=false},200)
 }
 try{handle(canvas.requestPointerLock({unadjustedMovement:true}),true)}
 catch{try{handle(canvas.requestPointerLock(),false)}catch{lockPending=false}}
}
// Chrome may consume Escape itself to release the mouse.
let heldLock=false
function releaseLook(){
 lookWithoutLock=false
 // A quick E → Q can finish before the browser delivers the unlock event.
 // A programmatic release must never be treated as the player's Escape.
 heldLock=false
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
document.addEventListener('pointerlockchange',()=>{
 lockPending=false
 const locked=document.pointerLockElement===canvas
 if(locked){
  wantLock=false;drag=null;lookWithoutLock=false
  if(pauseMenu.open||mode){releaseLook();return}
 }else if(heldLock&&!mode&&!pauseMenu.open&&!document.hidden&&document.hasFocus()){
  pauseMenu.show()
 }
 heldLock=locked
})
document.addEventListener('pointerlockerror',()=>{lockPending=false})
function open(which){
 wallJob.release()
 marker.hidden=true
 $('toast').hidden=true
 mode=which;keys={};drag=null;wantLock=false;lockPending=false
 releaseLook()
 overlay.hidden=false;$('hud').hidden=true
 win.className=which==='station'?'':'compact'
 sound();beep();updateServerAudio()
}
function close(autoLock=true){
 marker.hidden=true
 if(!playing)return
 if(!room){station();return}
 mode='';lastRender=0;overlay.hidden=true;$('hud').hidden=false;win.innerHTML='';hud();beep(430)
 updateServerAudio()
 wantLock=true
 // Browsers can temporarily rate-limit pointer lock on repeated rack visits.
 // Keep looking within the window until the lock is acquired.
 lookWithoutLock=autoLock
 if(autoLock)lockLook()
}
function top(title,type='menu'){
 return '<div class="top">'+icon(type)+'<h2>'+title+'</h2><small>'+(online?esc(online.name)+' · '+esc(online.code):storage?'Helyi automatikus mentés':'Csak ebben a munkamenetben')+'</small><button class="close" title="Bezárás (Esc)" data-do="close">×</button></div>'
}
function modeName(){
 if(s.kind==='sandbox')return (s.exercise?'Ügyelet':s.market?'Gazdálkodás':'Sandbox')+' · '+(isSite2(s)?'Két telephely':isSchool(s)?'Kis iskola':'Kis labor')

 return s.kind==='ticket'?tickets[s.ticket].title:s.kind==='six'?'IPv6 az irodában':s.kind==='srv'?'Szerverszolgáltatások':info.name
}
function menu(funded=!!data.funded){
 if(playing||online)return
 open('menu');win.className='launcher'
 const list=[
  ['empty','Kis labor','16 PC, hat rack · B – fali aljzat elhelyezése.'],
  ['school','Kis iskola','Hét helyiség, két szint, 20 PC.'],
  ['site2','Két telephely','Mechwart és Burgundia, soros WAN-kapcsolattal.']
 ]
 win.innerHTML='<div class="top">'+icon('menu')+'<h2>Főmenü · Válassz pályát</h2></div>'+`<div class="hub">
 <div class="ruleTabs"><button id="ruleFree" aria-pressed="${!funded}"><b>Sandbox</b>Szabad építés</button><button id="rulePaid" aria-pressed="${funded}"><b>Gazdálkodás</b>500 000 Ft kezdőkeret</button></div>
 <p class="ruleHelp">${funded?'Rendelj az I billentyűvel. A csomagot az adminterem eszközszekrényénél veheted át.':'Minden eszköz szabadon használható. Nincs kötelező küldetés vagy vásárlás.'} A két változat külön mentést használ.</p>
 <div class="modeList">${list.map(([k,title,desc],i)=>`<button data-do="level" data-n="${k}"><b>${number(i)}</b><div><h2>${title}</h2><p>${desc}</p></div><small>${data.extra[slotKey(k,funded)]?.played?'Folytatás':'Indítás'} →</small></button>`).join('')}</div>
 ${location.protocol==='file:'?'':'<a class="action ghost" href="/">Vissza a főmenübe</a>'}</div>`
 $('ruleFree').onclick=()=>menu(false)
 $('rulePaid').onclick=()=>menu(true)
}
function startLevel(k){
 if(playing||online||mode!=='menu'||!maps.includes(k))return
 const funded=$('rulePaid')?.getAttribute('aria-pressed')==='true'
 const change=data.slot!==k||!!data.funded!==funded
 data.funded=funded
 data.slot=k
 s=data.extra[slotKey()]??=newLab(k,funded);s.played=true;info=plan(s.index);tutorial=guides(s.index)
 term='PC';terms={};hint=-1;tab=0;showCode=false;terminalFocus='LT1';chosen='PC';phoneLogs={};srvLog=''
 playing=true
 if(change)room?.jump(k==='school'?'school':0)
 close(true)
 saveTimer=1;flush()
}
function initials(t){return t.name.split(' ').map(v=>v[0]).join('')}
function specialSide(){
 let t=tickets[s.ticket],srv=serverConf(s),slots=rackSlots(s)
 $('side').innerHTML=`<div class="tag">Labor áttekintés (csak olvasás)</div><p style="font-size:12.5px;color:#64748b;margin:4px 0 10px">Az eszközök eléréséhez sétálj oda hozzájuk a 3D laborban és nyomd meg az <strong>E</strong> gombot.</p>
 <h2>Rack szekrények</h2>
 <div class="roRow"><span>Rack 01 (${isSite2(s)?'Mechwart':'Fsz'})</span><code>${slots[1].join(', ')}</code></div>
 <div class="roRow"><span>Rack 02 (${isSite2(s)?'Burgundia':'Em'})</span><code>${slots[2].join(', ')}</code></div>
 ${Object.entries(slots).filter(([n,list])=>n>2&&list.length).map(([n,list])=>`<div class="roRow"><span>${rackLabel(n)}</span><code>${esc(list.join(', '))}</code></div>`).join('')}
 <h2>Szerverlabor</h2>
 <div class="roRow"><span>SRV-01</span><code>${esc(srv.ip||'Nincs IP')}</code></div>
 ${laptops.filter(id=>present(s,id)).map(id=>`<div class="roRow"><span>${names[id]}</span><code>${consoleDevice(s,id)||'Üres'}</code></div>`).join('')}
 <h2>Munkaállomások</h2>
 ${allClients.map(id=>`<div class="roRow"><span>${names[id]} ${t?.id===id?'★':''}</span><code>${esc(client(s,id).ip||'—')}</code></div>`).join('')}
 <button class="action ghost wide" data-do="close">Teremnézet · Esc</button>`
}
function brief(w){
 let t=tickets[s.ticket],step=steps6[s.stage]
 let html=''
 if(t){
 html=`<div class="tag">Ügyelet / #DC-10${number(s.ticket)} · ${s.done?'Megoldva':'Nyitott'}</div><h1>${t.title}</h1>
 <div class="report"><b>${initials(t)}</b><div><h2>${t.name}</h2><small>${t.team} · ${names[t.id]}</small><p>${t.text}</p></div></div>
 <div class="row"><button class="action" data-do="verify">Javítás ellenőrzése</button><button class="action ghost" data-do="close">Vissza a terembe →</button></div>
 ${s.done?`<div class="box"><p class="good">✓ ${t.name} · Köszönöm, most már működik!</p><p>${s.attempts} ellenőrzés · ${s.hints} segítség</p></div>`:`${s.failed?'<div class="box">Az ellenőrzés sikertelen. '+esc(s.failed)+' Ellenőrizd a többi gépet is.</div>':''}
 <h3>Elakadtál?</h3>${s.hints<3?`<button class="action ghost" data-do="tip">Tipp kérése · ${s.hints} / 3</button>`:''}
 ${t.hints.slice(0,s.hints).map((text,i)=>`<div class="box"><small>0${i+1} / ${['Vizsgálat','Hibaforrás','Javítás'][i]}</small><p>${text}</p>${i===2&&t.fix?`<pre>${esc(t.fix)}</pre>`:''}</div>`).reverse().join('')}`}`
 }else if(s.kind==='six'){
 html=`<div class="tag">04 / IPv6 az irodában</div><h1>${step?step[0]:'Mind a négy próba sikerült'}</h1>
 <div class="sequence">${steps6.map(([name],i)=>`<span class="${i<s.stage?'good':i===s.stage?'active':''}">${i<s.stage?'✓ ':number(i)+' '}${name}</span>`).join('')}</div>
 ${step?`<p>${step[1]}</p><div class="box"><p>Az IPv4, a trunkok, a szerver és a WAN már működnek. A VLAN 30 az R1 Gi0/0.30 alinterfészén van. A routert az LT-03 konzolján éred el.</p><pre>ping -6 ${server6}
show ipv6 interface gi0/0.30
show ipv6 dhcp binding</pre></div>
 <div class="row"><button class="action" data-do="verify">Lépés ellenőrzése</button><button class="action ghost" data-do="tip">${showCode?'Minta elrejtése':'Megoldás mutatása'}</button></div>
 ${s.failed?'<br><p class="bad">'+esc(s.failed)+'</p>':''}${showCode?`<div class="box"><small>${s.stage===3?'PC-04 · IPv6':'R1 · parancsminta'}</small><pre>${step[2]}</pre></div>`:''}`:'<p class="good">✓ A címkiosztást és a forgalmat is ellenőrizted. A hálózat tovább tesztelhető.</p><br>'}`
 }else if(s.kind==='srv'){
  let st=stepsSrv[s.stage]
  html=`<div class="tag">05 / Szerverszolgáltatások</div><h1>${st?st[0]:'Minden szerverszolgáltatás üzemel'}</h1>
  <div class="sequence">${stepsSrv.map(([name],i)=>`<span class="${i<s.stage?'good':i===s.stage?'active':''}">${i<s.stage?'✓ ':number(i)+' '}${name}</span>`).join('')}</div>
  ${st?`<p>${st[1]}</p><div class="box"><p>Az alap kábelezés, a trunkok és az R1 alinterfészek (VLAN 30: 172.16.8.1/25, VLAN 40: 172.16.8.129/26) készen vannak. Az R1 helyi DHCP-készlete törölve lett — a címosztást, a DNS-t és a weboldalt az SRV-01 szerver adja külön VLAN-ból.</p><pre>show ip interface gi0/0.30
nslookup mechwart.hu
curl http://mechwart.hu</pre></div>
  <div class="row"><button class="action" data-do="verify">Lépés ellenőrzése</button><button class="action ghost" data-do="tip">${showCode?'Minta elrejtése':'Megoldás mutatása'}</button></div>
  ${s.failed?'<br><p class="bad">'+esc(s.failed)+'</p>':''}${showCode?`<div class="box"><small>Megoldási útmutató</small><pre>${esc(st[2])}</pre></div>`:''}`:'<p class="good">✓ Az SRV-01 külön VLAN-ban fut, DHCP relay (ip helper-address), DNS és belső webszerver is hibátlanul működik.</p><br><div class="row"></div>'}`
 }else html=sandboxSheet()
 w.innerHTML='<div class="content play">'+html+'</div>'
 if($('srv'))bindServer()
}
function verify(){
 if(s.kind==='six'){
 if(sixGoals(s)[s.stage]){s.stage++;s.done=s.stage===4;s.failed='';showCode=false;beep(1050)}
 else s.failed='A próba még nem sikerült. Nézd meg a PC IPv6 lapját, az A, M, O jelzőket és teszteld a szervert.'
 }else if(s.kind==='srv'){
 if(srvGoals(s)[s.stage]){s.stage++;s.done=s.stage===stepsSrv.length;s.failed='';showCode=false;beep(1050)}
 else s.failed='Ez a lépés még nincs kész. Ellenőrizd az SRV-01 beállításait, a switch VLAN-t, az R1 ip helper-address parancsát vagy a PC-k tesztjét.'
 }else{
 s.attempts++;s.done=!!solved(s)
 let offender=clients.find(id=>!diagnostics(s,id).online||reach(s,info.rows[1].host,id)!=='SRV')
 s.failed=s.done?'':offender?names[offender]+' nem ér el minden IPv4-szolgáltatást.':'A bejelentett szolgáltatás még nem működik a kért beállításokkal.'
 if(s.done)beep(1050)
 }
 refresh();changeTab(0)
}
function fields(rows){
 return `<div class="gridAddr">${rows.map(([name,caption,value,placeholder])=>`<label>${caption}<input name="${name}" autocomplete="off" spellcheck="false" value="${esc(value??'')}" placeholder="${placeholder||''}"></label>`).join('')}</div>`
}
function sandboxSheet(){
 let a=serverConf(s)
 let helperSample=`enable
configure terminal
no ip dhcp pool IRODA
interface gi0/0.30
ip helper-address ${a.ip||'172.16.8.138'}
end`
 return `<h1>Laboráttekintés</h1>
 <p>${data.slot==='wired'?'Kezdetben az iroda a 30-as, az SRV-01 szerver a 40-es, a Gépterem 2 az 50-es, a felügyelet a 90-es natív VLAN-ban van. Az eszközök eléréséhez sétálj oda hozzájuk a 3D laborban (E), a földszinti 2D Topológia táblán pedig élőben látod a kötéseket!':'Építs saját hálózatot switchekkel, routerekkel és az SRV-01 szerverrel. A Rack 01 és Rack 02 szekrényekbe tetszőleges routert és switchet szerelhetsz be, a Kábeldobozból pedig közvetlenül bekábelezheted a gépeket!'}</p>
 <div class="row"><button class="action ghost" data-do="tab" data-n="1">VLSM-tervező</button><button class="action ghost" data-do="tab" data-n="2">Topológia (2D)</button><button class="action ghost" data-do="close">Vissza a terembe</button></div>
 <div class="box"><small>ISP · IPv4 DHCP</small>
 <p>Kösd az ISP LAN portját bármelyik router szabad GigabitEthernet portjára. A példában a külső port Gi0/1.</p>
 <pre>interface Gi0/1
 ip address dhcp
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 198.51.100.1
end
show dhcp lease</pre>
 <p>A kliens átjárója a router belső címe. DNS-nek használhatod az 1.1.1.1 címet. A játék DHCP-s gyakorlata automatikus szolgáltatói címfordítást ad, amíg nem állítasz be kézi NAT-ot.</p>
 <p>Próbáld ki a <code>facebook.com</code> és a <code>cisco.com</code> szimulált oldalakat. IPv6-hoz az R1 Gi0/1 címe <code>2001:db8:ffff::2/64</code>, az átjáró <code>2001:db8:ffff::1</code>.</p></div>
 <h3>Parancsminták</h3><p>A példák a bekötött labor címzését követik. Saját tervnél módosítsd a címeket és a portokat.</p>
 ${[...tutorial.slice(2,6).flatMap(g=>g[1].map(([id,c])=>[id+' · '+c.split('\n')[2],c])),['R1 · DHCP Relay (ip helper-address → SRV-01)',helperSample],['R1 · NAT',wanGuide(1)],['R1 · DHCPv4 (helyi)',dhcpGuide(1)],['R1 · IPv6 WAN és szerver',common6],...steps6.slice(0,3).map(([name,,c])=>['R1 · '+name,c])].map(([n,c])=>`<details><summary>${esc(n)}</summary><pre>${esc(c)}</pre></details>`).join('')}`
}
function bindServer(){
 $('srv').onsubmit=e=>{
 e.preventDefault()
 let {ip,mask,gw,v6,bits,gw6}=Object.fromEntries(new FormData(e.target))
 if(!valid(ip,mask)||gw&&!ipok(gw)||!global6(v6)||!validBits(bits)||gw6&&!validGW(gw6))return toast('Hibás cím, maszk vagy prefixhossz.')
 let srv=serverConf(s)
 Object.assign(srv,{ip,mask,gw});s.server6={ip:canon(v6),bits:Number(bits),gw:canon(gw6)}
 refresh();toast('SRV-01 · címek mentve')
 }
}
function planner(w){
 w.innerHTML=`<div class="content play"><div class="tag">IPv4 / címterv</div><h1>VLSM-tervező</h1><p>Add meg a hálózatot CIDR formában és a szükséges gépszámokat vesszővel elválasztva. A tervező a legnagyobb alhálózattal kezd.</p>
 <form id="planForm">${fields([['base','Hálózat',s.base4||'172.16.8.0/24'],['sizes','Gépszámok',s.sizes||'100, 45, 20']])}<button class="action">Kiszámítás →</button></form><div id="rows"></div></div>`
 let calc=e=>{
 e?.preventDefault()
 let {base,sizes}=Object.fromEntries(new FormData($('planForm')))
 try{
 let rows=vlsm(base,sizes)
 $('rows').innerHTML=rows.map(r=>`<div class="box"><small>${r.q} gép</small><h2>${r.net}</h2><pre>Maszk       ${r.mask}
Gépek       ${r.first} – ${r.last}
Broadcast   ${r.bc}</pre></div>`).join('')
 s.base4=base;s.sizes=sizes;save()
 }catch(err){$('rows').textContent=err.message}
 }
 $('planForm').onsubmit=calc;calc()
}
function validBits(b){return /^\d{1,3}$/.test(b)&&+b>0&&+b<=128}
function validGW(g){return linklocal(g)||global6(g)}
function ipv6Panel(w,id){
 let p=client(s,id),h=status6(s,id),v=p.ipv6||{}
 w.innerHTML=`<div class="content play"><div class="tag">${names[id]} / IPv6</div><h1>${h.method}</h1>
 <p class="${h.resolve?'good':'bad'}">${!h.enabled?'Az IPv6 ki van kapcsolva.':!h.link?'Nincs fizikai kapcsolat.':h.duplicate?'Címütközés · DAD sikertelen':h.resolve?'Az IPv6-os tesztoldal elérhető.':h.internet?'Az IPv6 internet elérhető, a DNS nem válaszol.':h.gateway?'Az átjáró elérhető, külső kapcsolat nincs.':'Nincs elérhető IPv6-átjáró.'}</p>
 <div class="box"><pre>Link-local    ${h.ll||'—'}
GUA           ${h.addresses.map(a=>a+'/'+(a===h.slaac?64:h.bits)).join(', ')||'—'}
Átjáró        ${h.gw||'—'}
DNS           ${h.dns||'—'} ${h.domainName?esc(h.domainName):''}
RA            ${h.ra?'A='+Number(h.A)+'    M='+Number(h.M)+'    O='+Number(h.O):'—'}</pre>
 <p>A · automatikus címképzés &nbsp; M · cím DHCPv6-ból &nbsp; O · egyéb adatok DHCPv6-ból</p></div>
 <form id="form6"><div class="row">${[['auto','Automatikus'],['manual','Kézi'],['off','Kikapcsolva']].map(([key,title])=>`<label><input type="radio" name="mode" value="${key}" ${h.mode===key?'checked':''}> ${title}</label>`).join('')}</div>
 <div id="llform">${fields([['ll','Link-local · üresen automatikus',v.ll,h.ll]])}</div>
 <div id="edit6">${fields([['ip','Globális cím (GUA)',v.ip,'2001:db8:30::44'],['bits','Prefixhossz',v.bits||64],['gw','Átjáró',v.gw||h.gw,'fe80::1'],['dns','DNS-kiszolgáló',v.dns||h.dns,dns6]])}</div>
 <div class="row"><button class="action">IPv6 mentése</button><button type="button" class="action ghost" data-do="web6">Webpróba ↗</button><button type="button" class="action ghost" data-do="deskTab" data-n="cmd">Parancssor</button></div></form></div>`
 let form=$('form6')
 form.onchange=()=>{$('edit6').hidden=form.elements.mode.value!=='manual';$('llform').hidden=form.elements.mode.value==='off'}
 form.onchange()
 form.onsubmit=e=>{
 e.preventDefault()
 let {mode,ll,ip,bits,gw,dns}=Object.fromEntries(new FormData(form))
 if(mode!=='off'&&ll&&!linklocal(ll))return toast('A link-local cím a fe80::/10 tartományba essen.')
 if(mode==='manual'&&(!global6(ip)||!validBits(bits)||gw&&!validGW(gw)||dns&&!validGW(dns)))return toast('Érvénytelen globális cím, prefix, átjáró vagy DNS.')
 p.ipv6=mode==='manual'?{mode,ll:canon(ll),ip:canon(ip),bits:Number(bits),gw:canon(gw),dns:canon(dns)}:{mode,ll:canon(ll)}
 refresh();desktop(id,'v6');toast('IPv6-beállítások mentve')
 }
}
function complete(){
 s.done=true;save();open('done');beep(990,.32,.27,.15);beep(1320,.53,.27,.3)
 win.innerHTML=top('Sikeres műszak','check')+'<div class="dialog"><div class="tag">Küldetés '+number(s.index)+' · 13 / 13</div><h1>A hálózat üzemel</h1><p>Mind a négy PC elérte a tesztoldalt, a szerver válaszol a pingre, minden hálózati eszközt elértél SSH-n, és a konfigurációkat is elmentetted.</p><div class="box"><p>PC-01 &nbsp; → &nbsp; R1 &nbsp; → &nbsp; SRV-01</p><pre>'+s.pc.ip+'  →  '+info.rows[1].host+'</pre><p class="good">4 / 4 válasz · 0% csomagvesztés</p></div><div class="row">'+'<button class="action ghost" data-do="pc">Vissza a PC-hez</button></div></div>'
}
function station(isRack=false,to=0){
 rack=isRack;open('station')
 if(rack&&term==='PC')term='SW1'
 win.innerHTML=top(rack?'Rack 01  /  Szervizkonzol':'Műszak  /  Rendszergazda',rack?'rack':'pc')+'<div class="workspace"><main><div class="tabs" id="tabs"></div><div id="work"></div></main><aside id="side"></aside></div>'
 changeTab(to);if($('side'))side()
}
function side(){
 if(s.kind)return specialSide()
 let side=$('side'),arr=checks(s),y=side.scrollTop
 side.innerHTML='<div class="tag">Küldetés '+number(s.index)+'</div><h2>'+info.name+'</h2><p>'+info.story+'</p>'+progress(arr)+'<p>Kattints egy célra a súgóért.</p>'+[9,0,2,3,4,5,11,1,10,6,7,8,12].map(i=>[...arr[i],i]).map(([name,ok,i])=>'<button data-do="hint" data-n="'+i+'" class="goal '+(ok?'ok ':'')+(hint===i?'selected':'')+'">'+name+'</button>'+(hint===i?hintHTML(i):'')).join('')+(arr.every(x=>x[1])?'<button class="action wide" data-do="finish">Műszak lezárása →</button>':'')+''
 side.scrollTop=y
}
function hintHTML(i){
 let [desc,examples]=tutorial[i]
 return '<div class="hint" id="hint"><p>'+desc+'</p>'+(showCode?examples.map(([id,code])=>'<br><small>'+id+'</small><pre>'+esc(code)+'</pre>').join('')+(i>1&&i<9?'<p>A konzolpéldák a &gt; prompttól indulnak. Konfigurációs módból az end paranccsal lépj ki.</p>':''):'')+'<button class="action ghost wide" data-do="reveal">'+(showCode?'Elrejtés':'Megoldás mutatása')+'</button></div>'
}
function refresh(timed=false){
 if(s.kind==='ticket'&&s.done&&!solved(s))s.done=false
 hud(timed===true);save();if($('side')&&!timed)side()
 if(s.kind)return
 if(!checks(s).every(x=>x[1])){s.done=false;save()}else if(!s.done)complete()
}
function changeTab(i){
 tab=i;let tabs=['Munkalap','VLSM','Topológia (2D)']
 $('tabs').innerHTML=tabs.map((name,j)=>'<button data-do="tab" data-n="'+j+'" class="'+(i===j?'active':'')+'">'+name+'</button>').join('')
 let w=$('work'),{rows,dual,base}=info,[a,b,c]=rows
 const next=(n,title)=>'<button data-do="tab" data-n="'+n+'" class="action">'+title+' →</button>'
 if(s.kind&&i===0)return brief(w)
 if(s.kind&&i===1)return planner(w)
 if(i===0)w.innerHTML=`<div class="content workIntro"><div class="tag">Mechwart Labor / Gyakorlat ${number(s.index)}</div><h1>${info.name}</h1><p>${info.story}</p>
 <div class="box"><p><strong>Címkészlet</strong> &nbsp; <code>${base}0/24</code></p><p><strong>VLAN</strong> &nbsp; ${rows.map(r=>r.vid+' '+r.name).join(' · ')}</p><p>Natív VLAN minden trunkon &nbsp; <code>${c.vid}</code></p></div>
 <h3>01 &nbsp; Adminterem</h3><p>Vegyél ki kábelt a Kábeldobozból, és kösd be fizikailag a PC-ket, az SRV-01-et, a laptopok COM portjait és a Rack 01/02 eszközeit. Minden laptop a saját soros konzolját vezérli.</p>
 <div class="row">${next(1,'VLSM')} <button data-do="close" class="action ghost">Vissza a terembe</button></div>
 <h3>02 &nbsp; Hálózati terv</h3><p>A VLSM-tervezőben oszd ki a hálózatokat. Az átjáró mindenhol az első használható cím. SW1 és SW2 a felügyeleti hálózat második és harmadik címét kapja. A szerver címe ${b.host}. A PC 01–04 az irodai VLAN-ba kerül, a szerver a ${b.vid}-esbe.</p>
 <h3>03 &nbsp; Internet</h3><p>A DHCP-gyakorlathoz kösd az ISP-t egy szabad routerportra, és használd az <code>ip address dhcp</code>, a <code>no shutdown</code> és az <code>ip route 0.0.0.0 0.0.0.0 198.51.100.1</code> parancsot. A kézi NAT-gyakorlat mintája az R1 Gi0/1 &nbsp; <code>198.51.100.2/30</code> · átjáró <code>198.51.100.1</code>. Állíts be alapértelmezett útvonalat, NAT overloadot és igény szerint DHCP-t. A hálózat és az internet helyi szimuláció. A webteszt után nézd meg az R1-en a címfordításokat a <code>show ip nat translations</code> paranccsal.</p>
 <details><summary>R1 · WAN és címfordítás</summary><pre>${wanGuide(s.index)}</pre></details><details><summary>R1 · DHCP az irodai gépekhez</summary><pre>${dhcpGuide(s.index)}</pre></details>
 <h3>04 &nbsp; Gépterem</h3><p>Sétálj át a gépterembe, kösd be a gépek LAN kábeleit, majd a Windows asztalon a Parancssorból (<code>ipconfig /renew</code>, <code>ping</code>, <code>ssh admin@&lt;IP&gt;</code>) és a Webböngészőből ellenőrizd a hálózatot!</p></div>`
 if(i===1){
 w.innerHTML='<div class="content"><div class="tag">Címtervezés</div><h1>'+base+'0/24</h1><p>Oszd ki sorrendben a legkisebb megfelelő alhálózatokat a blokk elejétől, hézag nélkül. A gépigény az átjárót is tartalmazza. Hálózati címet és prefixet adj meg, például <code>10.0.0.0/26</code>.</p><form id="vlsm">'+rows.map((r,j)=>'<div class="vrow"><div><strong>VLAN '+r.vid+' · '+r.name+'</strong><small>'+r.hosts+' gép</small></div><input id="v'+j+'" aria-label="VLAN '+r.vid+'" placeholder="Hálózat / prefix" value="'+esc(s.answers[j])+'"><div id="res'+j+'"></div></div>').join('')+'<button class="action">Ellenőrzés</button></form><div id="feedback"></div></div>'
 $('vlsm').onsubmit=e=>{e.preventDefault();rows.forEach((r,j)=>s.answers[j]=$('v'+j).value.trim().replaceAll(' ',''));feedback();refresh()}
 function feedback(){
 rows.forEach((r,j)=>$('res'+j).innerHTML=s.answers[j]===r.cidr?'<span class="good">✓</span>':'<span class="bad">×</span>')
 let ok=checks(s)[0][1]
 $('feedback').innerHTML='<div class="box">'+(ok?rows.map(r=>'<p><strong>VLAN '+r.vid+'</strong> &nbsp; <code>'+r.mask+'</code><br>Átjáró &nbsp; '+r.gw+' &nbsp; · &nbsp; Broadcast &nbsp; '+r.bc+'</p>').join(''):'<p>Javítsd a jelölt hálózatokat. Ha elakadsz, kattints a VLSM-címterv célra.</p>')+'</div>'
 }
 if(s.answers.some(Boolean))feedback()
 }
 if(i===2){
  w.innerHTML='<div class="boardWrap"><canvas id="sheetTopo" width="1400" height="840"></canvas></div>'
  drawTopology($('sheetTopo'),s)
 }
}
let terminalFocus='LT1',chosen='PC',heldPlug='',wallDrag=false
function launchLaptop(id='LT1'){
 terminalFocus=id
 open('console')
 win.className='office pcWin'
 let device=consoleDevice(s,id)
 // Realistic single-device isolation: this laptop ONLY shows its own physical COM1 console!
 let ltRoom=id===fieldLaptop?'Hordozható laptop':id==='LT4'?(isSite2(s)?'Burgundia':'Emelet'):'Szerverlabor'
 win.innerHTML=top(ltRoom+'   /   '+names[id]+' (Soros konzol)','pc')+'<div class="fleet"><section class="consoleCard" id="card'+id+'"></section></div><div class="note">Soros kapcsolat · 9600 8N1 &nbsp; / &nbsp; Tab · kiegészítés &nbsp; / &nbsp; ↑ ↓ · előzmények &nbsp; / &nbsp; ? · súgó &nbsp; / &nbsp; Ctrl + Z · kilépés a konfigurációból</div>'
 let card=$('card'+id)
 card.innerHTML='<div class="cardHead"><b>'+names[id]+'</b> <span class="'+(device?'good':'')+'">'+(device?'●  '+device+'  ·  COM1':'○  Nincs konzolkábel bekötve')+'</span></div>'
 if(id===fieldLaptop){
  const head=card.querySelector('.cardHead')
  head.insertAdjacentHTML('beforeend','<span data-charge="LT5"></span><button class="action ghost" id="mobileCom">COM port</button>')
  $('mobileCom').onclick=()=>openPortPlug(fieldLaptop)
  showCharge()
 }
 if(!device&&wire(s,id+':COM')){
  card.insertAdjacentHTML('beforeend','<div class="idle"><h2>A konzolkábel csatlakozik</h2><p>Nincs jel. Ellenőrizd a másik eszköz tápellátását!</p></div>')
  return
 }
 if(device==='SRV')return serverWin('cmd','',id)
 if(device&&s.devices[device])attachTerminal(card,id,device)
 else card.insertAdjacentHTML('beforeend','<div class="idle"><span>'+icon('pc')+'</span><h2>Üres konzolport ('+names[id]+')</h2><p>Vegyél ki egy türkiz konzolkábelt a Kábeldobozból, dugd be ebbe a laptopba ('+names[id]+' COM), majd sétálj oda a Rack szekrényhez és csatlakoztasd egy CON portba!</p><button class="action ghost" data-do="close">Vissza a terembe · Esc</button></div>')
 $('card'+id)?.querySelector('input')?.focus()
}
function attachTerminal(parent,key,device){
 let isPC=allClients.includes(key)
 if(!terms[key]||terms[key].device!==device){
 let t=session(isPC?'PC':device)
 if(isPC)t.client=key;else t.laptop=key
 terms[key]={t,device,log:isPC?'Microsoft Windows [Version 10.0.22631]\n(c) Mechwart Labor OS  /  '+names[key]+'\n\nping -t <IP>   Ctrl+C   arp -a   copytest <IP> <MB>   ipconfig /all   ipconfig /release   ipconfig /renew   ping   nslookup   curl   ssh admin@<IP>   cls\n\n':'Cisco IOS  •  '+device+'   /   '+names[key]+'\n9600 baud, 8 data bits, no parity, 1 stop bit\n\nenable  →  configure terminal\n\n',history:[],idx:0}
 }
 let state=terms[key],{t,history}=state
 if(s.live?.boot[device])state.log+=bootText(s,device)+'\n'
 let shell=document.createElement('div')
 shell.className='cliShell'
 shell.innerHTML='<span class="log"></span><form class="line"><span></span><input aria-label="'+names[key]+' parancssor" spellcheck="false" autocomplete="off" autocapitalize="off" data-cli="'+key+'"></form>'
 parent.appendChild(shell)
 let field=shell.querySelector('input')
 function repaint(){
 shell.firstChild.textContent=state.log;shell.lastChild.firstChild.textContent=prompt(s,t);field.value='';shell.scrollTop=shell.scrollHeight
 }
 state.write=(text,asyncLog=false)=>{
  if(asyncLog&&field.value)state.log+=prompt(s,t)+field.value+'\n'
  state.log=(state.log+text).slice(-60000)
  shell.firstChild.textContent=state.log
  shell.lastChild.firstChild.textContent=prompt(s,t)
  shell.scrollTop=shell.scrollHeight
 }
 repaint();shell.onclick=()=>{if(!window.getSelection().toString())field.focus()}
 field.onfocus=()=>{if(!isPC)terminalFocus=key}
 function run(cmd){
 if(field.stopJob)return
 if(cmd.trim()==='cls'||cmd.trim()==='clear'){state.log='';return}
 if(cmd.trim())history.push(cmd)
 state.idx=history.length
 state.log+=prompt(s,t)+cmd+'\n'
 record((t.id==='PC'?key:t.id)+' › '+cmd)
 if(!s.live?.boot[t.id]&&timedCommand(s,t,cmd,field,state.write,save))return
 let output=cli(s,t,cmd)
 if(t.id==='PC'&&cmd.trim().toLowerCase()==='ipconfig /renew'){
  state.dhcp=true;output=''
 }
 if(output)state.log+=output+'\n'
 if(t.id==='PC'&&!isPC){Object.assign(t,session(device));state.log+='Serial console reconnected.\n'}
 state.log=state.log.slice(-60000)
 }
 function submit(lines){
 for(let line of lines)run(line)
 repaint();refresh();beep(540,.046,.09)
 }
 shell.lastChild.onsubmit=e=>{e.preventDefault();submit([field.value])}
 field.onkeydown=e=>{
 interrupt(e);if(field.stopJob||e.defaultPrevented)return
 if(e.key==='?'&&t.id!=='PC'&&!t.copy){
  e.preventDefault()
  const input=field.value
  state.log=(state.log+prompt(s,t)+input+'?\n'+cli(s,t,input+'?')+'\n').slice(-60000)
  repaint();field.value=input;return
 }
 if(e.key==='Tab'&&!e.shiftKey&&field.value){e.preventDefault();field.value=completion(t,field.value)}
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();state.idx=Math.max(0,Math.min(history.length,state.idx+(e.key==='ArrowUp'?-1:1)));field.value=history[state.idx]||''}
 if(e.ctrlKey&&e.key==='z'&&t.mode.includes('config')){e.preventDefault();submit(['end'])}
 if(e.ctrlKey&&e.key==='l'){e.preventDefault();submit(['clear'])}
 }
 field.onpaste=e=>{
 let str=e.clipboardData.getData('text')
 if(/[\n\r]/.test(str)){e.preventDefault();submit(str.replaceAll('\r','').split('\n').slice(0,200))}
 }
}
const desktopArt={
 cmd:'<path d="m5 7 5 5-5 5m7 0h7"/>',
 browser:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
 print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/>',
 lan:'<rect x="8" y="3" width="8" height="6" rx="1"/><path d="M12 9v4m-6 3v-3h12v3"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/>',
 wifi:'<path d="M2 8a15 15 0 0 1 20 0M5 12a10.5 10.5 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
 v6:'<path d="M12 2 21 7v10l-9 5-9-5V7zM14 7c-2 0-5 2-5 6"/><circle cx="12" cy="14" r="3"/>'
}
const appGlyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+desktopArt[k]+'</svg>'
function desktop(id,tab='home',message=''){
 chosen=id;heldPlug=''
 open('pc');win.className='office pcWin'
 if(realtime.showBoot(id))return
 const d=diagnostics(s,id),p=client(s,id),slot=allClients.indexOf(id),placed=s.sandbox?.placed?.find(q=>q.targetId===id)
 const area=placed?.room??(slot<4?1:slot<8?2:slot===12||slot===13?(isSite2(s)?5:4):3)
 const roomLabel=['Szerverlabor','Gépterem 1','Gépterem 2','Emelet','Titkárság','Burgundia'][area]||'Labor'
 const pcName=isSite2(s)&&[12,13].includes(slot)?'B-PC'+(slot-11):names[id]
 const apps=[
  ['cmd','Parancssor','ic-cmd','C:\\>','Parancssor — C:\\Windows\\System32\\cmd.exe'],
  ['browser','Böngésző','ic-web','WWW','Mechwart Webböngésző'],
  ['print','Nyomtató','ic-prt','PRT','Hálózati nyomtató — Nyomtatás'],
  ['lan','Hálózat','ic-lan','LAN','Hálózati beállítások (IPv4)'],
  ['wifi','Wi-Fi','ic-wifi','WiFi','Wi-Fi hálózatok'],
  ['v6','IPv6','ic-v6','IPv6','IPv6 beállítások']
 ]
 const activeApp=apps.find(a=>a[0]===tab)
 const nowTime=$('clock')?.textContent||'09:25'
 // Realistic single-PC Windows OS: ONLY this PC is accessible, NO switcher to other PCs or remote devices!
 win.innerHTML=top(roomLabel+'   /   '+pcName+' (Windows)','pc')+
  `<div class="winScreen">
   <div class="winDesktop ${tab==='home'?'empty':''}">
    <div class="winIcons">${apps.map(([k,name,cls,badge])=>`<button class="winIcon ${k===tab?'focus':''}" data-do="deskTab" data-n="${k}"><b class="${cls}" aria-hidden="true">${appGlyph(k)}</b><span>${name}</span></button>`).join('')}</div>
    ${activeApp?`<div class="winApp ${tab==='cmd'?'darkApp':''}"><div class="winBar"><strong>${activeApp[4]}</strong><div class="winBtns"><button data-do="deskTab" data-n="home" title="Kis méret">—</button><button class="winX" data-do="deskTab" data-n="home" title="Ablak bezárása">×</button></div></div><div id="osmain"></div></div>`:`<div class="winWater">WINDOWS LABOR OS · ${pcName}<br>${esc(p.ip||'Nincs IPv4-cím')}<br>Nyiss meg egy alkalmazást az asztalról vagy a Start menüből</div>`}
   </div>
   <div class="winStartMenu" id="winStartMenu" hidden>
    <h4>${pcName} · Alkalmazások</h4>
    ${apps.map(([k,name])=>`<button data-do="deskTab" data-n="${k}">${name}</button>`).join('')}
    <div class="winStartFoot"><button data-do="restart" data-n="${id}">Újraindítás</button><button data-do="close">Kilépés · Esc</button></div>
   </div>
   <div class="winTaskbar">
    <button class="winStart" id="winStartBtn" title="Start menü"><svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:currentColor;stroke:none"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg></button>
    <div class="winTasks">${apps.map(([k,name])=>`<button class="winTask ${k===tab?'active':''}" data-do="deskTab" data-n="${k}" title="${name}" aria-label="${name}">${appGlyph(k)}<span>${name}</span></button>`).join('')}</div>
    <div class="winTray"><button data-do="deskTab" data-n="${d.wifi?'wifi':'lan'}" title="Hálózati állapot"><i class="${d.online||d.localDns||d.gateway?'ok':''}"></i>${d.wifi?'Wi-Fi':d.link?'LAN':'Offline'} · ${esc(p.ip||'0.0.0.0')}</button><span>${nowTime}</span></div>
   </div>
  </div>`
 $('winStartBtn').onclick=e=>{
  e.stopPropagation()
  let sm=$('winStartMenu'),openNow=sm.hidden
  sm.hidden=!openNow;$('winStartBtn').classList.toggle('open',openNow)
 }
 if(tab==='home')return
 let w=$('osmain')
 if(tab==='wifi'){
  let wf=wifiConnected(s,id),nets=wifiNetworks(s,id)
  w.dataset.wifi=id
  w.innerHTML=`<div class="content"><div class="tag">${names[id]} / Wi-Fi adapter</div><h1>${wf.ok?'Csatlakozva: '+esc(wf.ssid):'Nincs Wi-Fi kapcsolat'}</h1>
   ${wf.ok?`<div class="box"><p class="good">✓ Aktív vezeték nélküli kapcsolat: <strong>${esc(wf.ssid)}</strong> (${wf.target})</p><div class="row" style="margin-top:10px"><button class="action" data-do="dhcp">DHCP-cím kérése Wi-Fi-n</button><button class="action ghost" id="wifiDisc">Leválasztás</button></div></div>`:'<p>Válassz egy elérhető Wi-Fi hálózatot (WR1 vagy Access Point). Ha jelszóval védett, add meg a WPA2 kulcsot.</p>'}
   ${wf.reason?'<p class="bad">${esc(wf.reason)}</p>':''}
   <h3>Elérhető Wi-Fi hálózatok (${nets.length})</h3>
   ${nets.map(n=>`<div class="wifiCard ${wf.ok&&wf.target===n.id&&(wf.bandKey||'')===(n.bandKey||'')?'conn':''}"><div><strong>${esc(n.ssid)}</strong> · <small>${esc(n.name)} · ${n.band} GHz · ${n.dbm} dBm · Ch ${n.channel} · ${n.rate} Mb/s · ${n.busy} zavaró adó · ${n.sec!=='open'?'WPA2':'Nyílt'} · ${n.wired?'Uplink OK':'Csak helyi / nincs uplink'}</small></div><form class="row wifiJoin" data-target="${n.id}" data-band="${n.bandKey||''}" >${n.sec!=='open'?'<input name="pass" type="password" placeholder="WPA2 jelszó" style="width:140px">':''}<button class="action ${wf.ok&&wf.target===n.id&&(wf.bandKey||'')===(n.bandKey||'')?'ghost':''}">${wf.ok&&wf.target===n.id&&(wf.bandKey||'')===(n.bandKey||'')?'Csatlakozva':'Csatlakozás'}</button></form></div>`).join('')||'<p>Nincs bekapcsolt Wi-Fi hálózat.</p>'}
  </div>`
  if($('wifiDisc'))$('wifiDisc').onclick=()=>{delete p.wifi;refresh();desktop(id,'wifi')}
  w.querySelectorAll('.wifiJoin').forEach(form=>form.onsubmit=e=>{
   e.preventDefault()
   let tgt=form.dataset.target,pass=new FormData(form).get('pass')||''
   let conf=radioSettings(s,tgt,form.dataset.band)
   if(conf.sec!=='open'&&pass!==conf.pass)return toast('A Wi-Fi hitelesítés sikertelen. Ellenőrizd a jelszót.')
   p.wifi={target:tgt,bandKey:form.dataset.band,ssid:conf.ssid,pass,ready:labNow()+1200}
   refresh();desktop(id,'wifi');toast('Hitelesítés · '+conf.ssid)
  })
  return
 }
 if(tab==='print'){
  let prt1=printerConf(s,'PRT1'),prt2=isSite2(s)?printerConf(s,'PRT2'):null
  let defTarget=prt1.ip||(prt2?.ip||'')
  let draft=window.__printDraft||{title:'Tesztoldal — '+names[id],body:'DSZC Mechwart András Hálózati Labor\nKüldő gép: '+names[id]+' ('+(p.ip||'nincs IP')+')\nDátum: '+nowTime}
  window.__printDraft=null
  w.innerHTML=`<div class="content"><div class="tag">${names[id]} / Hálózati nyomtatás</div><h1>Nyomtatás hálózati nyomtatóra</h1>
   <p>Add meg a célnyomtató (<code>PRT-01</code>${prt2?' vagy <code>PRT-02</code>':''}) IPv4-címét vagy DNS-nevét! A nyomtatás csak akkor sikerül, ha a nyomtató fizikailag be van kábelezve, konfigurálva van, és hálózaton keresztül (VLAN / routing) elérhető.</p>
   <div class="bookmarks"><span>Elérhető címek:</span>${prt1.ip?`<button type="button" data-prtgo="${esc(prt1.ip)}">PRT-01 (${esc(prt1.ip)})</button>`:'<small>PRT-01: nincs IP</small>'}${prt2?(prt2.ip?`<button type="button" data-prtgo="${esc(prt2.ip)}">PRT-02 (${esc(prt2.ip)})</button>`:'<small>PRT-02: nincs IP</small>'):''}</div>
   <form id="pcPrintForm" style="margin-top:10px">
    <div class="addr"><label>Nyomtató IP-címe vagy DNS-neve<input name="target" id="prtTargetIn" value="${esc(defTarget)}" placeholder="pl. 192.168.10.50 vagy nyomtato.mechwart.hu" autocomplete="off"></label>
    <label>Dokumentum címe<input name="title" value="${esc(draft.title)}" autocomplete="off"></label></div>
    <label style="margin-top:8px">Nyomtatandó tartalom<textarea name="body" rows="5">${esc(draft.body)}</textarea></label>
    <div class="row" style="margin-top:10px"><button class="action">🖨 Nyomtatás küldése →</button></div>
   </form>
   <div id="printRes" style="margin-top:12px"></div></div>`
  w.querySelectorAll('[data-prtgo]').forEach(b=>b.onclick=()=>{$('prtTargetIn').value=b.dataset.prtgo})
  $('pcPrintForm').onsubmit=e=>{
   e.preventDefault()
   let o=Object.fromEntries(new FormData(e.target))
   let res=printJob(s,id,o.target,o.title,o.body)
   if(res.ok){
    refresh();beep(780,.06,.16);setTimeout(()=>beep(980,.08,.14),90)
    $('printRes').innerHTML=`<div class="box"><p class="good">✓ Nyomtatás sikeres! A lap megjelent a <strong>${esc(res.printerName)}</strong> (${esc(res.ip)}) nyomtató kimeneti tálcáján.</p><pre>Dokumentum: ${esc(res.job.title)}\nKüldő:      ${esc(res.job.from)} (${esc(res.job.fromIp)})\nCél:        ${esc(res.printerName)} (${esc(res.ip)})${res.viaDns?'\nDNS:        '+esc(res.viaDns)+' → '+esc(res.ip):''}</pre></div>`
   }else{
    beep(210,.1,.18)
    $('printRes').innerHTML=`<div class="box"><p class="bad">× Nyomtatási hiba: ${esc(res.reason)}</p></div>`
   }
  }
  return
 }
 if(tab==='v6')return ipv6Panel(w,id)
 if(tab==='cmd'){
  let qbar=document.createElement('div');qbar.className='cmdQuick'
  qbar.innerHTML=['ipconfig /all','ipconfig /release','ipconfig /renew','ping mechwart.hu','ssh admin@','cls'].map(c=>'<button type="button" data-qcmd="'+c+'">'+c+'</button>').join('')
  w.appendChild(qbar)
  attachTerminal(w,id,'PC')
  let inp=w.querySelector('input')
  qbar.querySelectorAll('[data-qcmd]').forEach(b=>b.onclick=()=>{
   if(b.dataset.qcmd==='ssh admin@'){inp.value='ssh admin@';inp.focus();return}
   inp.value=b.dataset.qcmd;inp.form.requestSubmit();inp.focus()
  })
  inp.focus();return
 }
 if(tab==='browser'){
 let srv=serverConf(s),defaultUrl=s.kind==='srv'?'http://mechwart.hu':'https://'+site
 w.innerHTML='<form id="url"><input aria-label="Webcím" value="'+defaultUrl+'"><button class="action">Megnyitás →</button></form><div class="bookmarks"><span>Könyvjelzők:</span><button type="button" data-go="http://mechwart.hu">mechwart.hu</button>'+(srv.ip?'<button type="button" data-go="http://'+esc(srv.ip)+'">SRV-01 ('+esc(srv.ip)+')</button>':'')+'<button type="button" data-go="https://'+site+'">'+site+'</button><button type="button" data-go="https://facebook.com">facebook.com</button><button type="button" data-go="https://cisco.com">cisco.com</button><button type="button" data-go="https://v6.netshift.test">v6.netshift.test</button></div><div class="content" id="web"><div class="tag">Szimulált böngésző</div><h1>Hálózati és belső webteszt</h1><p>Nyisd meg a helyi szerver oldalát (<code>http://mechwart.hu</code> vagy az SRV-01 IP-címe), illetve a külső <code>www.netshift.test</code> és <code>v6.netshift.test</code> tesztoldalakat.</p></div>'
 w.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{$('url').querySelector('input').value=b.dataset.go;$('url').requestSubmit()})
 $('url').onsubmit=e=>{
 e.preventDefault()
 let raw=$('url').querySelector('input').value.trim()
 let addr=raw.toLowerCase().replace(/^https?:\/\//,'').split('/')[0]
 if(addr==='v6.netshift.test'||addr==='['+web6+']'||addr===web6){
 let h=status6(s,id),ok=addr==='v6.netshift.test'?h.resolve:h.internet
 $('web').innerHTML='<div class="tag">Mechwart Labor / IPv6</div>'+(ok?'<h1>A weboldal betöltődött</h1><div class="box"><pre>HTTP/1.1 200 OK · IPv6<br>'+h.gua+' → '+web6+'</pre></div>':'<h1>Ez az oldal nem érhető el</h1><p>'+(h.internet?'DNS-időtúllépés':'Nincs IPv6-kapcsolat')+'</p>')+'<br><button data-do="deskTab" data-n="v6" class="action ghost">IPv6-beállítások</button>'
 return
 }
 let res=httpRequest(s,id,raw)
 if(res.ok&&res.kind==='local'){
  $('web').innerHTML='<div class="webPage"><div class="webBanner"><strong>'+esc(res.page.title)+'</strong><span>HTTP/1.1 200 OK · SRV-01 ('+esc(res.ip)+')</span></div><div class="webBody"><h1>'+esc(res.page.heading)+'</h1><p>'+esc(res.page.body).replaceAll('\n','<br>')+'</p><div class="box"><pre>Kliens:  '+names[id]+' ('+esc(p.ip)+')\nSzerver: SRV-01 ('+esc(res.ip)+':80)'+(res.dnsServer?'\nDNS:     '+esc(res.dnsServer)+' ('+esc(res.host)+' → '+esc(res.ip)+')':'\nCímzés:  közvetlen IP')+'</pre></div><div class="row" style="margin-top:8px"><button type="button" class="action ghost" id="webPrintBtn">🖨 Oldal nyomtatása</button></div></div></div>'
  $('webPrintBtn').onclick=()=>{window.__printDraft={title:res.page.title,body:res.page.heading+'\n\n'+res.page.body};desktop(id,'print')}
  refresh();beep(970);return
 }
 if(res.ok&&res.kind==='external'){
  $('web').innerHTML='<div class="webPage"><div class="webBanner"><strong>'+esc(res.page.title)+'</strong><span>'+res.protocol+' · 200 OK · Szimulált oldal</span></div><div class="webBody"><h1>'+esc(res.host)+'</h1><p>'+esc(res.page.description)+' · A weboldal betöltődött.</p><div class="box"><pre>'+esc(names[id])+'    '+esc(p.ip)+'\nÁtjáró   '+esc(p.gw)+'\nWAN      '+esc(res.router+' '+res.port)+' · 198.51.100.2/30\nISP      198.51.100.1\nCél      '+esc(res.ip)+(res.dnsServer?'\nDNS      '+esc(res.dnsServer):'')+'</pre></div><p>A kapcsolatot a NetShift helyben szimulálja.</p></div></div>'
  refresh();beep(970)
  return
 }
 $('web').innerHTML='<div class="tag">Hálózati hiba'+(res.code?' · '+res.code:'')+'</div><h1>Ez az oldal nem érhető el</h1><p>'+esc(res.reason||'A webhely nem érhető el. Ellenőrizd a kapcsolatot a Parancssorban (ping / nslookup).')+'</p><br><div class="row"><button data-do="deskTab" data-n="cmd" class="action">Parancssor megnyitása</button></div>'
 }
 return
 }
 let pp=socket(id),rackW=wire(s,pp),linkPeer=rackW?label(peer(s,pp)):''
 w.innerHTML='<div class="content"><div class="tag">'+names[id]+' / Ethernet adapter</div><h1>'+(d.wifi?'Wi-Fi adapter csatlakoztatva':d.link?'Ethernet kapcsolat aktív':'Nincs fizikai hálózati kapcsolat')+'</h1><div class="box"><p><strong>Hálózati kapcsolat:</strong> '+(d.wifi?'Wi-Fi ('+esc(p.wifi?.ssid||'Aktív')+')':rackW?names[id]+' LAN ↔ <code>'+esc(linkPeer)+'</code> · <strong class="'+(d.link?'good':'bad')+'">'+(d.link?'LINK UP':'LINK DOWN')+'</strong>':'Nincs UTP kábel bedugva (vegyél ki egy kábelt a Kábeldobozból és kösd a gépet a rackbe!)')+'</p></div><div class="row lease"><div><h3>IPv4 · '+(p.dhcp?'DHCP':'Kézi beállítás')+'</h3>'+(p.dhcp&&p.dhcpServer?'<small>DHCP-szerver: '+esc(p.dhcpServer)+(p.viaRelay?' · Relay: '+esc(p.viaRelay):' · Helyi VLAN')+'</small>':'')+'</div><button data-do="dhcp" class="action ghost">DHCP-cím kérése</button></div><form id="manual"><div class="addr">'+['IP-cím','Alhálózati maszk','Átjáró','DNS-kiszolgáló'].map((l,i)=>'<label>'+l+'<input autocomplete="off" name="'+['ip','mask','gw','dns'][i]+'" value="'+esc(p[['ip','mask','gw','dns'][i]]||'')+'" placeholder="0.0.0.0"></label>').join('')+'</div><div class="row"><button class="action">Kézi cím mentése</button><button type="button" class="action ghost" data-do="deskTab" data-n="cmd">Parancssor (ping) →</button><button type="button" class="action ghost" data-do="deskTab" data-n="browser">Böngésző →</button></div></form><p class="feedback">'+esc(message||'')+'</p></div>'
 const lease=document.createElement('p')
 lease.dataset.lease=id;lease.textContent=p.leaseMsg||''
 $('manual').before(lease)
 $('manual').onsubmit=e=>{
 e.preventDefault()
 let obj=Object.fromEntries(new FormData(e.target))
 if(!obj.ip||!obj.mask||Object.values(obj).some(v=>v&&(!/^\d{1,3}(\.\d{1,3}){3}$/.test(v)||v.split('.').some(a=>+a>255))))return toast('Hibás IPv4-formátum.')
 clearLease(p);Object.assign(p,obj,{dhcp:false});s.verified[id]=false
 refresh();desktop(id,'lan','A kézi beállításokat mentettem.')
 }
}
function renew(){
 realtime.renew(chosen)
 desktop(chosen,'lan')
}
let phoneLogs={}
function phoneWin(id,screen='home',note=''){
 if(!battery(s,id))return toast('Lemerült telefon · A szekrényben tudod feltölteni.')
 if(room&&heldPhone()===id){
  const {x,y,z}=room.position()
  s.phonePos[id]={x,y,z,room:frame?.room??0,ry:0}
  save()
 }
 open('phone');win.className='iosModal';win.dataset.phone=id
 let p=client(s,id),wf=wifiConnected(s,id),nets=wifiNetworks(s,id),nowTime=$('clock')?.textContent||'09:25'
 let wifiOn=p.wifiOff!==true
 let wifiSvg=wf.ok?'<svg viewBox="0 0 24 24" class="iosSig on"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>':'<svg viewBox="0 0 24 24" class="iosSig"><path d="M5 12.55a11 11 0 0 1 14.08 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>'
 let inner=''
 if(screen==='home'){
  let cab=cabinetState(s),isHand=cab[id]==='hand'
  inner=`<div class="iosHome">
   <div class="iosClock"><strong>${nowTime}</strong><span>${names[id]} · ${wf.ok?'Wi-Fi: '+esc(wf.ssid):'Nincs Wi-Fi'}</span></div>
   <div class="iosGrid">
    <button class="iosIcon" id="goWifi"><b style="background:linear-gradient(145deg,#64748b,#334155)">⚙</b><span>Beállítások</span></button>
    <button class="iosIcon" id="goSafari"><b style="background:linear-gradient(145deg,#38bdf8,#1d4ed8)">🧭</b><span>Safari</span></button>
    <button class="iosIcon" id="goStore"><b style="background:#156753">Ft</b><span>Webshop</span></button>
    <button class="iosIcon" id="goJobs"><b style="background:#b36b10">J</b><span>Ügyelet</span></button>
    <button class="iosIcon" id="goTerm"><b style="background:linear-gradient(145deg,#1e293b,#0f172a)">&gt;_</b><span>Terminál</span></button>
   </div>
   <div class="iosCarryRow">
    ${isHand?'<button id="iosPlaceBtn">Lerakás a szobában (3D)</button>':'<button id="iosTakeBtn">Kézbe vétel (magaddal viszed)</button>'}
   </div>
   <div class="iosDock">
    <button class="iosIcon" id="dockWifi"><b style="background:linear-gradient(145deg,#64748b,#334155)">⚙</b></button>
    <button class="iosIcon" id="dockSafari"><b style="background:linear-gradient(145deg,#38bdf8,#1d4ed8)">🧭</b></button>
    <button class="iosIcon" id="dockTerm"><b style="background:linear-gradient(145deg,#1e293b,#0f172a)">&gt;_</b></button>
   </div>
  </div>`
 }else if(screen==='wifi'){
  inner=`<div class="iosApp">
   <div class="iosNav"><button id="iosBack">‹ Kezdőlap</button><strong>Wi-Fi</strong><span></span></div>
   <div class="iosBody">
    <div class="iosCard">
     <div class="iosRow"><span>Wi-Fi</span><button id="toggleWifi" class="iosSwitch ${wifiOn?'on':''}"><i></i></button></div>
     ${wifiOn&&wf.ok?`<div class="iosRow activeNet"><div><strong>✓ ${esc(wf.ssid)}</strong><small>${wf.target} · ${esc(p.ip||'Nincs IPv4')}</small></div><button id="forgetWifi" class="iosLink bad">Elfelejtés</button></div>`:''}
    </div>
    ${wifiOn&&wf.ok?`<div class="iosSec">IPv4 CÍMZÉS (DHCP)</div><div class="iosCard">
     <div class="iosRow"><span>IP-cím</span><code>${esc(p.ip||'0.0.0.0')}</code></div>
     <div class="iosRow"><span>Alhálózati maszk</span><code>${esc(p.mask||'0.0.0.0')}</code></div>
     <div class="iosRow"><span>Router / Átjáró</span><code>${esc(p.gw||'—')}</code></div>
     <div class="iosRow"><span>DNS</span><code>${esc(p.dns||'—')}</code></div>
     <div class="iosRow"><button id="iosRenew" class="iosLink">DHCP bérlet megújítása</button></div>
    </div>`:''}
    ${wifiOn?`<div class="iosSec">ELÉRHETŐ HÁLÓZATOK</div><div class="iosCard">
     ${nets.length?nets.map(n=>`<div class="iosNet">
      <div class="iosRow"><div><strong>${esc(n.ssid)}</strong><small>${esc(n.name)} · ${n.band} GHz · ${n.dbm} dBm · Ch ${n.channel} · ${n.rate} Mb/s · ${n.busy} zavaró adó · ${n.sec!=='open'?'🔒 WPA2':'Nyílt'}</small></div><span class="iosBadge ${n.wired?'ok':''}">${n.wired?'Uplink OK':'Helyi'}</span></div>
      ${!(wf.ok&&wf.target===n.id&&(wf.bandKey||'')===(n.bandKey||''))?`<form class="iosJoin" data-target="${n.id}" data-band="${n.bandKey||''}" >${n.sec!=='open'?'<input name="pass" type="password" placeholder="WPA2 jelszó">':''}<button>Csatlakozás</button></form>`:''}
     </div>`).join(''):'<div class="iosRow"><small>Nincs Wi-Fi hálózat hatótávon belül.</small></div>'}
    </div>`:'<div class="iosCard"><div class="iosRow"><small>Kapcsold be a Wi-Fi-t a hálózatok kereséséhez.</small></div></div>'}
    ${note?'<p class="iosNote">'+esc(note)+'</p>':''}
   </div>
  </div>`
 }else if(screen==='safari'){
  let srv=serverConf(s)
  inner=`<div class="iosApp">
   <div class="iosNav"><button id="iosBack">‹ Kezdőlap</button><strong>Safari</strong><span></span></div>
   <div class="iosSafariBar"><form id="iosUrl"><input value="http://mechwart.hu" aria-label="Safari URL"><button>Ugrás</button></form>
    <div class="iosMarks"><button data-u="http://mechwart.hu">mechwart.hu</button>${srv.ip?'<button data-u="http://'+esc(srv.ip)+'">'+esc(srv.ip)+'</button>':''}<button data-u="https://${site}">${site}</button></div>
   </div>
   <div class="iosBody" id="iosWeb"><div class="iosCard"><div style="padding:14px"><h3>Safari · ${names[id]}</h3><p style="font-size:13px;color:#475569;margin-top:6px">Írj be egy címet (pl. <code>http://mechwart.hu</code> vagy <code>https://www.netshift.test</code>) a Wi-Fi kapcsolat teszteléséhez!</p></div></div></div>
  </div>`
 }else if(screen==='term'){
  phoneLogs[id]??='NetTerm  ·  '+names[id]+'\nping <IP/domain>   nslookup <domain>   ipconfig   curl <url>   cls\n\n'
  inner=`<div class="iosApp dark">
   <div class="iosNav dark"><button id="iosBack">‹ Kezdőlap</button><strong>Terminál</strong><span></span></div>
   <div class="iosQuick"><button data-c="ipconfig">ipconfig</button><button data-c="ping mechwart.hu">ping mechwart</button><button data-c="ping 1.1.1.1">ping 1.1.1.1</button><button data-c="cls">cls</button></div>
   <div class="iosTermLog" id="iosLog">${esc(phoneLogs[id])}</div>
   <form class="iosTermIn" id="iosCmd"><span>${names[id]}$</span><input autocomplete="off" spellcheck="false" placeholder="ping 172.16.8.138"></form>
  </div>`
 }
 win.innerHTML=`<div class="iosBezel">
  <div class="iosStatus"><span>${nowTime}</span><div class="iosIsland"></div><div class="iosStatR">${wifiSvg}<span data-charge="${id}">${Math.ceil(battery(s,id)*100)}%</span><button class="iosClose" data-do="close" title="Telefon eltétele (Esc)">×</button></div></div>
  ${inner}
  <button class="iosHomeBar" id="iosHomeBtn" title="Kezdőképernyő"></button>
 </div>`
 if($('iosHomeBtn'))$('iosHomeBtn').onclick=()=>phoneWin(id,'home')
 if($('iosPlaceBtn'))$('iosPlaceBtn').onclick=()=>{placing=id==='PH1'?'place_ph1':'place_ph2';placeRot=0;close();room?.setPlaceGhost(id==='PH1'?'ph1':'ph2',0);syncPlaceBar()}
 if($('iosTakeBtn'))$('iosTakeBtn').onclick=()=>{let cab=cabinetState(s);for(let o of ['PH1','PH2'])if(o!==id&&cab[o]==='hand')cab[o]='cabinet';cab[id]='hand';clickSound('in');save();hud();syncPhoneHand();toast('✓ '+names[id]+' a kezedben! Nyomd meg a T gombot bárhol!');phoneWin(id,'home')}
 if($('iosBack'))$('iosBack').onclick=()=>phoneWin(id,'home')
 if($('goWifi'))$('goWifi').onclick=()=>phoneWin(id,'wifi')
 if($('dockWifi'))$('dockWifi').onclick=()=>phoneWin(id,'wifi')
 if($('goSafari'))$('goSafari').onclick=()=>phoneWin(id,'safari')
 if($('dockSafari'))$('dockSafari').onclick=()=>phoneWin(id,'safari')
 if($('goStore'))$('goStore').onclick=()=>supplies.show()
 if($('goJobs'))$('goJobs').onclick=desk.show
 if($('goTerm'))$('goTerm').onclick=()=>phoneWin(id,'term')
 if($('dockTerm'))$('dockTerm').onclick=()=>phoneWin(id,'term')
 if($('toggleWifi'))$('toggleWifi').onclick=()=>{p.wifiOff=wifiOn;if(p.wifiOff)delete p.wifi;refresh();phoneWin(id,'wifi')}
 if($('forgetWifi'))$('forgetWifi').onclick=()=>{delete p.wifi;Object.assign(p,{ip:'',mask:'',gw:'',dns:'',dhcp:false});refresh();phoneWin(id,'wifi','Hálózat elfelejtve.')}
 if($('iosRenew'))$('iosRenew').onclick=()=>{
  realtime.renew(id)
  phoneWin(id,'wifi',p.leaseMsg)
 }
 win.querySelectorAll('.iosJoin').forEach(form=>form.onsubmit=e=>{
  e.preventDefault()
  let tgt=form.dataset.target,pass=new FormData(form).get('pass')||'',conf=radioSettings(s,tgt,form.dataset.band)
  if(conf.sec!=='open'&&pass!==conf.pass)return toast('A Wi-Fi hitelesítés sikertelen. Ellenőrizd a jelszót.')
  p.wifiOff=false;p.wifi={target:tgt,bandKey:form.dataset.band,ssid:conf.ssid,pass,ready:labNow()+1200}
  refresh();phoneWin(id,'wifi','Hitelesítés folyamatban…')
 })
 if($('iosUrl')){
  win.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{$('iosUrl').querySelector('input').value=b.dataset.u;$('iosUrl').requestSubmit()})
  $('iosUrl').onsubmit=e=>{
   e.preventDefault()
   let url=$('iosUrl').querySelector('input').value.trim(),res=httpRequest(s,id,url)
   if(res.ok&&res.kind==='local'){
    $('iosWeb').innerHTML=`<div class="iosCard"><div style="background:#1b3a6b;color:#fff;padding:12px 14px;border-radius:12px 12px 0 0"><strong style="color:#fff">${esc(res.page.title)}</strong><div style="font-size:11px;opacity:.88;margin-top:2px">HTTP 200 OK · ${esc(res.ip)}</div></div><div style="padding:14px"><h3 style="margin:0 0 8px">${esc(res.page.heading)}</h3><p style="font-size:13px;line-height:1.5;color:#334155">${esc(res.page.body).replaceAll('\n','<br>')}</p></div></div>`
    refresh();beep(970)
   }else if(res.ok&&res.kind==='external'){
    $('iosWeb').innerHTML=`<div class="iosCard"><div style="padding:14px"><h3 style="color:#15803d">✓ ${esc(res.page.title)} · Szimulált oldal</h3><p style="font-size:13px;color:#334155;margin-top:6px">HTTP/1.1 200 OK · ${esc(res.host)} (${esc(res.ip)})</p><p style="font-size:12px;color:#64748b;margin-top:6px">Kliens: ${names[id]} (${esc(p.ip)}) · Wi-Fi: ${esc(wf.ssid)}</p></div></div>`
    refresh();beep(970)
   }else{
    $('iosWeb').innerHTML=`<div class="iosCard"><div style="padding:14px"><h3 style="color:#b91c1c">A Safari nem tudja megnyitni az oldalt</h3><p style="font-size:13px;color:#475569;margin-top:6px">${esc(res.reason||'Nincs internetkapcsolat.')}</p></div></div>`
   }
  }
 }
 if($('iosCmd')){
  let inp=$('iosCmd').querySelector('input'),logEl=$('iosLog')
  logEl.scrollTop=logEl.scrollHeight;inp.focus()
  let runC=cmd=>{
   if(cmd.trim()==='cls'||cmd.trim()==='clear'){phoneLogs[id]='';logEl.textContent='';return}
   let t={...session(),client:id}
   record(id+' › '+cmd)
   if(inp.stopJob)return
   if(/^ping\s/i.test(cmd.trim())){
    phoneLogs[id]+=names[id]+'$ '+cmd+'\n'
    if(timedCommand(s,t,cmd,inp,line=>{
     phoneLogs[id]=(phoneLogs[id]+line).slice(-25000)
     logEl.textContent=phoneLogs[id];logEl.scrollTop=logEl.scrollHeight
    },save))return
   }
   let out=cli(s,t,cmd)
   phoneLogs[id]=(phoneLogs[id]+names[id]+'$ '+cmd+'\n'+(out?out+'\n':'')).slice(-25000)
   logEl.textContent=phoneLogs[id];logEl.scrollTop=logEl.scrollHeight;refresh();beep(540,.04,.08)
  }
  win.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{runC(b.dataset.c);inp.focus()})
  $('iosCmd').onsubmit=e=>{e.preventDefault();if(inp.value.trim())runC(inp.value);inp.value=''}
 }
}
let srvLog='Mechwart Server OS  /  SRV-01\n\nipconfig   services   netstat   leases   ping <IP>   cls\n\n'
let serialVia=''
function serverWin(srvTab='',message='',from=''){
 if(!present(s,'SRV'))return toast('A szerver nincs a laborban.')
 if(mode!=='server')serialVia=from
 if(serialVia&&consoleDevice(s,serialVia)!=='SRV'){close();return toast('A soros kapcsolat megszakadt.')}
 open('server')
 if(realtime.showBoot('SRV'))return
 if(srvTab)resetPTServerTab(srvTab)
 if(message)toast(message)
 renderPTServer(win,s,{
  serialVia,srvLog,setSrvLog:v=>{srvLog=v},refresh,toast,beep,record,close,openPortPlug
 })
}
win.onclick=e=>{
 let btn=e.target.closest('[data-do]');if(!btn)return
 let op=btn.dataset.do,n=Number(btn.dataset.n)
 beep(620,.045,.155)
 if(op==='restart'){realtime.reboot(btn.dataset.n);return}
 if(op==='close')close(true)
 if(op==='level')startLevel(btn.dataset.n)
 if(op==='verify')verify()
 if(op==='tip'){
 if(s.kind==='six'||s.kind==='srv')showCode=!showCode
 else s.hints=Math.min(3,s.hints+1)
 save();changeTab(0);$('work').querySelector(s.kind==='ticket'?'.play .box:has(small)':'.box:last-child')?.scrollIntoView({block:'nearest'})
 }
 if(['srv','wifiDev','lt','pcid'].includes(op)){
  let id=op==='srv'?'SRV':btn.dataset.n
  if(room?.target()?.id!==id)return toast('Menj oda az eszközhöz.')
 }
 if(op==='srv')serverWin()
 if(op==='srvCom'&&!serialVia&&room?.target()?.id==='SRV')openPortPlug('SRV','serial')
 if(op==='map5')openBoard()
 if(op==='tester')redrawTester()
 if(op==='monitor')monitor(s,win.querySelector('.boardWrap'),esc)
 if(op==='strip')return beginStrip()
 if(op==='pickCable'){
  const missing=shortage(s,cableKind(btn.dataset.n))
  if(missing)return toast(missing)
  carry={type:btn.dataset.n,from:''}
  close();syncCarry();beep(660,.06,.16)
  toast('Kivettél egy '+types[carry.type].name.toLowerCase()+' kábelt a dobozból!')
 }
 if(op==='dropCable'){carry=null;close();syncCarry();toast('Kábel visszatéve a dobozba.')}
 if(op==='srvTab')serverWin(btn.dataset.n)
 if(op==='srvToggle'){
  let srv=serverConf(s),k=btn.dataset.n
  if(k==='dhcp')srv.services.dhcp.enabled=!srv.services.dhcp.enabled
  if(k==='dns')srv.services.dns.enabled=!srv.services.dns.enabled
  if(k==='fwd')srv.services.dns.forward=!srv.services.dns.forward
  if(k==='http')srv.services.http.enabled=!srv.services.http.enabled
  refresh();serverWin(k==='fwd'?'dns':k)
 }
 if(op==='delPool'){serverConf(s).services.dhcp.pools.splice(n,1);refresh();serverWin('dhcp','Készlet törölve.')}
 if(op==='delDns'){serverConf(s).services.dns.records.splice(n,1);refresh();serverWin('dns','DNS-rekord törölve.')}
 if(op==='httpPreset'){
  let h=serverConf(s).services.http
  if(n===0){h.title='DSZC Mechwart András — Hálózati Labor';h.heading='Üdvözöl a Mechwart belső webszervere!';h.body='DSZC Mechwart András Gépipari és Informatikai Technikum · Debrecen\n\nHálózati ismeretek gyakorlati labor — VLAN, DHCP Relay, DNS és HTTP tesztoldal.'}
  else{h.title='Mechwart — 204-es Hálózati Labor';h.heading='Hálózati labor · Napi beosztás';h.body='08:00–09:40  Cisco VLAN és Trunking gyakorlat\n10:00–11:40  DHCP Relay (ip helper-address) és DNS szerver\n12:00–13:40  IPv6 SLAAC / DHCPv6 és hibakeresés'}
  refresh();serverWin('http','Sablon betöltve.')
 }
 if(op==='web6'){desktop(chosen,'browser');$('url').querySelector('input').value='https://v6.netshift.test';$('url').requestSubmit()}

 if(op==='wifiDev')wirelessWin(btn.dataset.n)
 if(op==='prtDev')printerWin(btn.dataset.n)
 if(op==='tab')changeTab(n)

 if(op==='sheet')station()
 if(op==='lt'){
  const id=btn.dataset.n
  if(!supplied(s,id))return toast('Az eszköz nem kap áramot.')
  if(s.live?.boot[id]){open('boot');realtime.showBoot(id);return}
  launchLaptop(id)
 }

 if(op==='pcid')desktop(btn.dataset.n)
 if(op==='deskTab')desktop(chosen,btn.dataset.n)
 if(op==='dhcp')renew()
 if(op==='finish')complete()
 if(op==='hint'||op==='reveal'){
 if(op==='hint'){hint=n===hint?-1:n;showCode=false}else showCode=!showCode
 side()
 if(hint!==-1)$('side').scrollTop=$('side').scrollTop+document.querySelector('.selected').getBoundingClientRect().top-$('side').getBoundingClientRect().top-9
 }
}
const walkLockKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR','KeyQ','KeyX'])
let drag=null,moved=false
canvas.onmousedown=e=>{
 sound()
 if(mode||!room)return
 if(wallJob.active&&e.button===0){
  if(document.pointerLockElement!==canvas)lockLook()
  wallJob.press('Mouse');return
 }
 if(placing&&e.button===0){
  confirmPlace()
  if(document.pointerLockElement!==canvas)lockLook()
  return
 }
 if(e.button===0&&document.pointerLockElement!==canvas){
  lockLook()
 }
 drag=[e.clientX,e.clientY];moved=false
}
window.addEventListener('mouseup',()=>{drag=null;wallJob.release()})
canvas.addEventListener('wheel',e=>{
 if(wallJob.active&&!mode&&!pauseMenu.open&&e.deltaY){
  e.preventDefault();wallJob.choose(Math.sign(e.deltaY))
 }
},{passive:false})
document.addEventListener('mousemove',e=>{
 if(pauseMenu.open||mode||!room)return
 if(document.pointerLockElement===canvas||lookWithoutLock&&wantLock&&!drag)room.look(e.movementX*.00235,e.movementY*.00235)
 else if(drag){room.look((e.clientX-drag[0])*.004,(e.clientY-drag[1])*.004);moved=true;drag=[e.clientX,e.clientY]}
})
async function purchase(action,items,version){
 if(!s.market)return 'Nincs aktív keret.'
 const order={action,items,version}
 if(online){
  try{
   const r=await fetch('/market',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...order,token:online.token,resetId:s.resetId||0}),signal:AbortSignal.timeout(8000)})
   if(!r.ok)return (await r.json()).error||'Sikertelen rendelés.'
  }catch{return 'A szerver nem érhető el. Ellenőrizd a bizonylatokat.'}
 }else{
  const error=transact(s,order,labNow(),'Én')
  if(error)return error
  refresh()
 }
 clickSound('in')
 return ''
}
async function pickup(){
 if(carry||placing||inHand(s,playerName))return toast('Előbb szabadítsd fel a kezed.')
 const error=await purchase('receive',{},s.market?.version)
 if(error)return toast(error)
 if(mode==='cabinet')close(true)
 toast('Csomag kibontva · A készlet elérhető. I – Raktár')
}
const supplies=supplyDesk({get:()=>s,win,top,open,esc,act:purchase,
 toolChange(text){record(text);refresh()},
 trace(w){
  if(!room?.traceWire(w))return false
  close(true);toast('Sárga jelölés · 20 másodperc');return true
 }
})
function openSupplies(tab){
 if(mode||placing||carry||wallJob.active)return toast('Előbb zárd be a nézetet, és tedd le a kézben lévő eszközt.')
 supplies.show(tab)
}
$('menuSupplies').onclick=()=>{pauseMenu.dismiss();openSupplies('shop')}
let announcedParcel=null
setInterval(()=>{
 if(!playing)return
 if(mode==='supply')supplies.tick()
 const pkg=s.market?.parcel
 if(pkg&&labNow()>=pkg.ready&&announcedParcel!==pkg.ready){
  announcedParcel=pkg.ready
  beep(660);toast('Megérkezett a csomag · Az adminterem eszközszekrényénél vedd át az E gombbal.')
 }
},500)

const desk=dispatch({
 win,online,esc,top,open,get:()=>s,bests:()=>data.bests||{},
 launch(code,minutes){
  if(online||s.exercise)return
  const next=startShift(s,code,minutes)
  data.reserve??={};data.reserve[slotKey()]=s
  swapPractice(next,'Új hibajegyek érkeztek · J az ügyelethez')
 },
 back(){
  const previous=data.reserve?.[slotKey()]
  if(online||!previous)return
  delete data.reserve[slotKey()]
  swapPractice(previous,'A saját laborod visszaállt.')
 },
 async send(action,value){
  const m=s.exercise
  if(!m)return false
  if(online){
   try{
    const r=await fetch('/exercise',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:online.token,action,value,start:m.start})})
    if(!r.ok)throw Error('Elutasítva')
   }catch{toast('Az üzenet vagy a választás nem fogadható el.');return false}
  }else{
   if(!message(m,action,value,'Saját jegyzet',labNow()))return false
   evaluate(s);save();desk.paint()
  }
  return true
 }
})
function swapPractice(next,note){
 s=data.extra[slotKey()]=next
 resetView(note);save();flush()
}
function openDesk(){
 if(mode||placing||carry||wallJob.active||inHand(s,playerName))return toast('Előbb zárd be a nézetet, és tedd le a kézben lévő tárgyat.')
 desk.show()
}
$('shiftBadge').onclick=openDesk
$('menuDispatch').onclick=()=>{pauseMenu.dismiss();openDesk()}
let lastDispatch='',lastCheck=0
setInterval(()=>{
 const m=s.exercise,badge=$('shiftBadge')
 badge.hidden=!m||!playing
 if(!playing||!m){lastDispatch='';return}
 const now=labNow()
 if(!online&&!m.end&&(now-lastCheck>=900||now>=m.deadline)){
  lastCheck=now
  const before=m.points
  evaluate(s,now)
  if(m.success){
   data.bests??={}
   data.bests[m.code]=Math.max(m.points,data.bests[m.code]||0)
  }
  if(m.end||m.points!==before)save()
 }
 const note=m.end?m.success?'Teljesítve':'Lejárt':remaining(m,now)
 const caption='J · Ügyelet   '+note+'   /   '+m.points+' pont'
 if(badge.textContent!==caption)badge.textContent=caption
 const key=[m.start,m.jobs.length,m.end,m.notes[0]?.time].join('/')
 if(key!==lastDispatch){
  if(mode!=='dispatch'&&(lastDispatch||online))toast(m.end?note+' · '+m.points+' pont':m.notes.length?'Ügyeleti frissítés · J':'Új hibajegy érkezett · J')
  lastDispatch=key;beep(820,.08,.15)
 }
 if(mode==='dispatch')desk.paint()
},350)

window.addEventListener('keydown',e=>{
 if(pauseMenu.open){
  if(e.key==='Escape'){e.preventDefault();if(!e.repeat)pauseMenu.dismiss()}
  return
 }
 if(mode==='menu')return
 if(['KeyI','KeyK'].includes(e.code)&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(!mode||mode==='supply'&&e.target.tagName!=='INPUT')){
  e.preventDefault()
  const tab=e.code==='KeyK'?'tools':'shop'
  if(!mode)openSupplies(tab)
  else if(win.querySelector('.supTabs .current')?.dataset.section===tab)close(true)
  else supplies.show(tab)
  return
 }
 if(e.code==='KeyJ'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&(!mode||mode==='dispatch'&&e.target.tagName!=='INPUT')){
  e.preventDefault();if(mode)close(true);else openDesk();return
 }
 if(e.repeat&&e.key==='Escape'){e.preventDefault();return}
 if(e.key==='Escape'&&(!mode||mode==='cable'||!room)){
  e.preventDefault();pauseMenu.show();return
 }
 if(mode==='cable'){cable?.key(e);return}
 if(['port','box','cabinet','board','paper'].includes(mode)&&e.code==='KeyQ'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  e.preventDefault();close(true);return
 }
 if(e.key==='Escape'&&mode){e.preventDefault();if(!e.repeat)close(false);return}
 if(e.code==='KeyM'&&mode==='board'&&e.target.tagName!=='INPUT'){e.preventDefault();close(true);return}
 if(e.code==='KeyM'&&mode==='station'&&e.target.tagName!=='INPUT'){openBoard();return}
 if(mode==='cabinet'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  if(e.code==='KeyN')return beginPortable(miniSwitches.find(id=>!s.devices[id]))
  if(e.code==='KeyH')return beginPortable(fieldLaptop)
 }
 if(mode==='box'&&e.code==='KeyL'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)return beginStrip()
 if(mode==='box'&&e.code.startsWith('Digit')&&['1','2','3','4'].includes(e.key)){
  const type=['lan','cross','con','ser'][+e.key-1]
  if(shortage(s,cableKind(type)))return toast(shortage(s,cableKind(type)))
  carry={type,from:''};close(true);syncCarry();beep(660,.06,.16)
  toast('Kivettél egy '+types[carry.type].name.toLowerCase()+' kábelt a dobozból!');return
 }
 if(mode||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.repeat&&e.code==='KeyQ')return
 sound();keys[e.code]=true
 if(wantLock&&walkLockKeys.has(e.code)&&document.pointerLockElement!==canvas)lockLook()
 if(e.repeat)return
 if(e.code==='KeyB'&&!wallJob.active&&betaWall(s)&&frame){
  if(placing||carry||inHand(s,playerName))return toast('Előbb tedd el a kézben lévő tárgyat a Q gombbal.')
  const q=room.target()
  wallJob.moveOutlet(frame.room,q?.id.startsWith('WO:')?q.id.slice(3):null)
  if(wallJob.active){wantLock=true;lookWithoutLock=true;lockLook()}
  return
 }
 if(wallJob.active&&e.code!=='KeyM'&&e.code!=='Space'){
  wallJob.press(e.code);return
 }
 if(e.code==='KeyN')return beginPortable(miniSwitches.find(id=>!s.devices[id]))
 if(e.code==='KeyH')return beginPortable(fieldLaptop)
 if(e.code==='KeyL'&&!placing)return beginStrip()
 if(e.code==='KeyV'&&!placing){
  const q=room?.target()
  if(portable(q?.id))return beginPortable(q.id)
  return q?.strip?beginStrip(q.strip):toast('Nézz egy elosztóra, mini switchre vagy hordozható laptopra.')
 }
 if(e.code==='KeyR'&&placing&&!placing.startsWith('move_ap')){placeRot=(placeRot+Math.PI/2)%(Math.PI*2);room?.setPlaceGhost(placing==='move_wr'?'wr':placing==='place_ph1'?'ph1':placing==='place_ph2'?'ph2':placing,placeRot);return}
 if(e.code==='KeyQ'){dropHeld();return}
 if(!placing&&!carry&&!inHand(s,playerName)&&['KeyG','KeyR','KeyX'].includes(e.code)){
  const q=room?.target()
  if(q?.strip){
   if(e.code==='KeyR')return switchStrip(q.strip)
   if(e.code==='KeyX')return packStrip(q.strip)
   return takePower(q.strip)
  }
  if(e.code==='KeyG'){
   if(q?.power==='socket')return toast('A konnektort az E gombbal használhatod. A tápkábelt az eszköznél vedd fel!')
   if(q&&(mainsDevice(q.id)||q.power==='lead'))return takePower(q.id)
   return toast('Nézz egy eszközre. A rackben válaszd ki a tápkábelt.')
  }
 }
 if(e.code==='KeyE')use()
 if(e.code==='KeyT'&&carry?.type!=='mains'){let ph=heldPhone();if(ph)phoneWin(ph)}
 if(e.code==='Space'){e.preventDefault();room?.leap()}
 if(e.code==='KeyX'&&carry?.type==='mains')return dropHeld()
 if(e.code==='KeyX'&&carry){carry=null;syncCarry();beep(320,.05,.12);toast('Kábel eltéve.')}
 if(e.code==='KeyM')openBoard()
 if(e.code==='KeyF')station()
})
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyE')wallJob.release()})
window.addEventListener('blur',()=>{wallJob.release();keys={};drag=null;lookWithoutLock=false})
try{
 room=world(canvas)
 hud()
 if(data.view&&!online)room.restore(data.view)
 else if(isSchool(s))room.jump('school')
 requestAnimationFrame(draw)
 if(playing){
  wantLock=true
  if(!online){s.played=true;save()}
 }else{
  room.update(0,0,{})
  menu()
 }
}catch(e){
 console.error(e)
 if(playing)station()
 else menu()
 toast('A 3D nézethez WebGL 2 szükséges. A hálózati labor elérhető.')
}
$('loading').hidden=true

const leaveLab=connect(()=>s,snapshot,()=>room?.pose(),()=>pauseMenu.open?'Játékmenü':mode==='cable'?'Rack · kábelezés':mode?win.querySelector('.top h2')?.textContent||mode:['Adminterem','Gépterem 1','Gépterem 2','Emelet'][frame?.room||0],(passive,previous)=>{
 if(mode==='supply'&&previous.resetId===s.resetId&&win.querySelector('.kit')&&JSON.stringify(previous.cables)!==JSON.stringify(s.cables)){
  close(false);toast('A kábelezés megváltozott. Nyisd meg újra a szerszámosládát.')
 }
 if(previous.resetId!==s.resetId){resetView(s.exercise?'Gyakorlat indult · J az ügyelethez':previous.exercise?'A saját labor visszaállt.':'');return}
 if(movingStrip&&!s.power.strips?.[movingStrip]){
  placing=null;syncPlaceBar();toast('A társad elrakta az elosztót.')
 }
 if(previous.drilling!==s.drilling){
  if(wallJob.active)wallJob.stop()
  if(mode==='port')close(false)
  toast(s.drilling?'Tanári beállítás · A fali kábeleket neked kell kiépítened.':'Tanári beállítás · A fali portok használatra készek.')
 }
 const device=win.querySelector('#bootPhase')?.dataset.boot||({console:terminalFocus,pc:chosen,server:'SRV',wireless:win.dataset.radio,printer:win.dataset.printer,phone:win.dataset.phone})[mode]
 const lost=device&&!supplied(s,device)
 const serialLost=mode==='console'&&consoleDevice(previous,terminalFocus)!==consoleDevice(s,terminalFocus)
 if(lost||serialLost||mode==='server'&&serialVia&&consoleDevice(s,serialVia)!=='SRV'){
  close(false);toast('Az áramellátás vagy a konzolkapcsolat megszakadt.')
 }
 realtime.sync(previous)
 if(passive||mode==='board'&&win.querySelector('.netWatch')){hud(true);return}
 let old=mode
 if(['cable','server','pc','wireless','board','port','console','printer','paper'].includes(old)){
  if(old==='cable'){const pending=cable?.pending();cable?.dispose(true);cable=null;if(pending){carry=pending;syncCarry()}}
  if(old==='pc'&&win.querySelector('[data-cli]')&& !s.live?.boot[chosen]&&supplied(s,chosen))hud()
  else if(old==='console'&&consoleDevice(s,terminalFocus)===terms[terminalFocus]?.device)hud()
  else{close(false);toast('A társad módosította a labort. A nézet frissült.')}
 }else hud()
},toast,p=>room?.peerView(p))
