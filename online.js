import {liveMotion,sampleMs} from './motion.js'
import {combine,same,updateObject} from './shared.js'

export const online=location.protocol.startsWith('http')&&location.pathname==='/labor'?JSON.parse(sessionStorage.getItem('netshift.room')):null
if(location.pathname==='/labor'&&!online)location.replace('/')

let events=[],remote=null,leaving=false,wsOpen=false,httpOpen=false,rttMs=null,pushTrigger=null,lastBackupAt=0,backupPending=null

function saveRoomBackup(state){
 if(!online||!state)return
 let now=Date.now()
 if(now-lastBackupAt<2500)return
 lastBackupAt=now
 backupPending=state
 const write=()=>{
  let st=backupPending;backupPending=null
  if(!st)return
  try{
   localStorage.setItem('netshift.backup.'+online.code,JSON.stringify({
    app:'NetShift',version:2,code:online.code,name:online.name,savedAt:new Date().toISOString(),state:st
   }))
  }catch{}
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(write,{timeout:800})
 else setTimeout(write,0)
}

export function record(text){
 if(!online||!text)return
 let clean=/password|secret|passphrase|security.key|<|>|wpa/i.test(text)?'Védett beállítás':text.slice(0,160)
 events.push(clean)
 pushTrigger?.(false)
}

export function notifyChange(force=false){
 if(!online)return
 pushTrigger?.(force)
}

export function sessionEnding(){return leaving}

export function info(esc){
 let saveButtons='<div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="action" data-do="exportSave">💾 Haladás mentése saját eszközre (.json)</button><button class="action ghost" data-do="importSave">📂 Mentés betöltése fájlból</button></div>'
 if(!online){
  let isWeb=location.protocol.startsWith('http')
  let base=isWeb?'':'http://127.0.0.1:8787'
  let coopHref=base+'/',teacherHref=base+'/tanar'
  return `<h2>Kétszemélyes labor &amp; Saját mentés</h2>
  <p>A közös laborban párosan (lobbinként legfeljebb 2 fő) dolgozhattok együtt élő szinkronizációval. A haladásodat bármikor elmentheted fájlba a saját eszközödre, majd később vagy egy másik gépen visszatöltheted.</p>
  <p><a href="${coopHref}"${isWeb?' data-do="home"':' target="_blank" rel="noopener"'}>${isWeb?'Közös labor (Co-op) belépés →':'Helyi belépés ↗'}</a> &nbsp; · &nbsp; <a href="${teacherHref}"${isWeb?'':' target="_blank" rel="noopener"'}>Tanári nézet ${isWeb?'→':'↗'}</a></p>
  ${saveButtons}`
 }
 let connBadge=wsOpen?(rttMs!==null?`● Élő kapcsolat · ${rttMs} ms`:'● Élő kapcsolat (WebSocket)'):httpOpen?'● Tartalék kapcsolat (HTTP)':'◌ Újracsatlakozás…'
 return `<h2>${esc(online.code)}${online.label?' · '+esc(online.label):''} &nbsp; · &nbsp; ${remote?'2':'1'} / 2</h2>
 <p><strong>${connBadge}</strong> &nbsp; · &nbsp; ${esc(online.name)} &nbsp; · &nbsp; ${remote?'Társad: '+esc(remote.name)+' ('+esc(remote.activity)+')':'A második hely szabad.'}</p>
 <p>Minden változtatás azonnal szinkronizálódik a társaddal, a mentés pedig a szerveren és helyben is eltárolható.</p>
 ${saveButtons}
 <div class="row" style="margin-top:10px"><button id="leaveLab" data-do="home">Vissza a főmenübe</button></div>`
}

export function connect(get,snapshot,position,activity,refresh,notify,peerView){
 if(!online)return
 let token=online.token,ws=null,lost=false,syncing=false,syncTimer=0,localDirty=false,pendingForce=false,seq=0,pendingAck=null
 let lastSentPose=null,confirmStop=false,lastAct='',reconnectDelay=500,retryTimer=0,ackTimer=0,lastPong=0,fallbackMotion=null,fallbackSyncTimer=0

 const persistSession=()=>{try{sessionStorage.setItem('netshift.room',JSON.stringify(online))}catch{}}

 const post=async(path,data)=>{
  let body=JSON.stringify({token,...data})
  let r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<28000,signal:AbortSignal.timeout(8000)})
  if(r.status===401){leaving=true;sessionStorage.removeItem('netshift.room');location.replace('/')}
  if(!r.ok)throw Error('Hálózati hiba')
  return r.json()
 }

 function applyIncomingState(rev,incoming,conflict='',sentBase=null){
  if(incoming){
   let current=JSON.parse(JSON.stringify(snapshot())),next
   if(sentBase){
    try{next=combine(sentBase,current,incoming)}
    catch{next=incoming;conflict=conflict||'Egyidejű módosítás, ellenőrizd a közös állapotot.'}
   }else{
    try{next=combine(online.state,current,incoming)}
    catch{next=incoming}
   }
   online.state=incoming;online.rev=rev
   persistSession();saveRoomBackup(incoming)
   if(!same(current,next)){updateObject(get(),structuredClone(next));refresh()}
  }else if(rev&&rev>online.rev){
   online.rev=rev;persistSession()
  }
  if(conflict)notify(conflict)
 }

 function handlePeerUpdate(nextPeer){
  let changed=remote?.name!==nextPeer?.name
  if(changed){
   notify(nextPeer?nextPeer.name+' csatlakozott a lobbiba.':'A társad kilépett.')
  }
  remote=nextPeer
  if(!remote)peerView(null)
  if(changed)document.querySelector('.wkTabs .chosen[data-wk="tab/3"]')?.click()
 }

 function sendSyncNow(force=false){
  if(leaving)return
  if(force){pendingForce=true;localDirty=true}
  if(syncing)return // the acknowledgement drains pending edits
  let act=activity()
  let batch=events.slice()
  if(!localDirty&&!pendingForce&&!batch.length&&act===lastAct&&wsOpen)return
  let sent=localDirty||pendingForce?JSON.parse(JSON.stringify(snapshot())):null
  let changed=pendingForce||(sent!==null&&!same(sent,online.state))
  let doForce=pendingForce
  pendingForce=false
  localDirty=false
  lastAct=act

  if(wsOpen&&ws?.readyState===1){
   if(!changed&&!batch.length){
    try{ws.send(JSON.stringify({type:'act',activity:act}))}catch{}
    return
   }
   syncing=true
   events.splice(0,batch.length)
   let id=++seq
   pendingAck={id,sent:sent||online.state,batch,doForce}
   try{
    ws.send(JSON.stringify({type:'sync',id,compactAck:true,rev:online.rev,force:doForce||undefined,state:changed?sent:undefined,pos:position(),activity:act,events:batch}))
    ackTimer=setTimeout(()=>{if(pendingAck?.id===id)disconnect(ws)},6000)
   }catch{disconnect(ws)}
   return
  }

  // HTTP fallback if WebSocket is currently reconnecting
  syncing=true
  const base=sent||online.state
  post('/sync',{rev:online.rev,force:doForce||undefined,state:changed?sent:undefined,pos:position(),activity:act,events:batch})
   .then(res=>{
    events.splice(0,batch.length)
    if(wsOpen&&res.rev<=online.rev)return
    applyIncomingState(res.rev,res.state,res.conflict,base)
    if(wsOpen)return
    httpOpen=true
    handlePeerUpdate(res.peer||null)
    if(!fallbackMotion?.streaming())peerView(remote)
    if(lost){notify('A közös labor újra elérhető.');lost=false}
   })
   .catch(()=>{localDirty=true;pendingForce||=doForce;httpOpen=false;if(!lost){notify('A közös mentés szünetel, újracsatlakozás…');lost=true}})
   .finally(()=>{syncing=false;if(wsOpen&&(localDirty||events.length))sendSyncNow()})
 }

 let queued=false
 pushTrigger=(force=false)=>{
  localDirty=true
  if(force){clearTimeout(syncTimer);syncTimer=0;sendSyncNow(true);return}
  if(wsOpen){
   if(!queued&&!syncing){
    queued=true
    queueMicrotask(()=>{queued=false;if(localDirty&&!syncing&&!leaving)sendSyncNow(false)})
   }
  }else if(!syncTimer)syncTimer=setTimeout(()=>{syncTimer=0;sendSyncNow(false)},12)
 }

 // Sample the latest pose only. One final identical sample cancels prediction on stop.
 const r3=n=>Math.round(n*1000)/1000
 function sendMotion(){
  if(leaving||document.hidden||!wsOpen||!ws||ws.readyState!==1||ws.bufferedAmount>512)return
  let pose=position()
  if(!pose)return
  let x=r3(pose.x),y=r3(pose.y),z=r3(pose.z),yaw=r3(pose.yaw),pitch=r3(pose.pitch)
  const still=lastSentPose&&x===lastSentPose.x&&y===lastSentPose.y&&z===lastSentPose.z&&yaw===lastSentPose.yaw&&pitch===lastSentPose.pitch
  if(still&&!confirmStop)return
  confirmStop=!!lastSentPose&&!still
  lastSentPose={x,y,z,yaw,pitch}
  try{ws.send('{"type":"m","p":['+x+','+y+','+z+','+yaw+','+pitch+','+Math.round(performance.timeOrigin+performance.now())+']}')}catch{}
 }

 function sendActivityAndPing(){
  if(leaving||!wsOpen||ws?.readyState!==1)return
  if(performance.now()-lastPong>12000&&!document.hidden){disconnect(ws);return}
  let act=activity()
  if(act!==lastAct){lastAct=act;try{ws.send(JSON.stringify({type:'act',activity:act}))}catch{}}
  try{ws.send(JSON.stringify({type:'ping',t:performance.now()}))}catch{}
 }

 function scheduleRetry(){
  if(leaving||retryTimer)return
  startHttpFallback()
  retryTimer=setTimeout(()=>{retryTimer=0;openSocket()},reconnectDelay)
  reconnectDelay=Math.min(15000,reconnectDelay*2)
 }

 function disconnect(sock){
  if(ws!==sock)return
  ws=null;wsOpen=false;rttMs=null
  clearTimeout(ackTimer)
  if(pendingAck){
   events.unshift(...pendingAck.batch)
   localDirty=true;pendingForce||=pendingAck.doForce
   pendingAck=null;syncing=false
  }
  try{sock.close()}catch{}
  scheduleRetry()
 }

 function openSocket(){
  if(leaving||ws)return
  let proto=location.protocol==='https:'?'wss:':'ws:'
  let sock
  try{sock=new WebSocket(proto+'//'+location.host+'/ws?token='+encodeURIComponent(token))}
  catch{scheduleRetry();return}
  ws=sock
  // Some proxies accept the connection but never complete the upgrade.
  const handshake=setTimeout(()=>disconnect(sock),4000)
  sock.onmessage=e=>{
   if(ws!==sock||leaving)return
   let msg
   try{msg=JSON.parse(e.data)}catch{return}
   if(msg.type==='pong'){lastPong=performance.now();rttMs=Math.max(1,Math.round(performance.now()-msg.t));return}
   if(msg.type==='m'){
    if(Array.isArray(msg.p))peerView({name:msg.n,pos:{x:msg.p[0],y:msg.p[1],z:msg.p[2],yaw:msg.p[3],pitch:msg.p[4],t:msg.p[5]}})
    else peerView(msg.peer)
    return
   }
   if(msg.type==='peer'){handlePeerUpdate(msg.peer);return}
   if(msg.type==='hello'){
    clearTimeout(handshake)
    wsOpen=true;httpOpen=false;reconnectDelay=500;lastSentPose=null;lastPong=performance.now()
    fallbackMotion?.stop();fallbackMotion=null
    clearInterval(fallbackSyncTimer);fallbackSyncTimer=0
    if(lost){notify('A közös labor újra elérhető.');lost=false}
    applyIncomingState(msg.rev,msg.state,'')
    remote=msg.peer||null
    if(msg.motion)peerView(msg.motion)
    else if(!remote)peerView(null)
    sendMotion();sendActivityAndPing()
    if(localDirty||events.length)sendSyncNow()
    return
   }
   if(msg.type==='state'){
    applyIncomingState(msg.rev,msg.state,'')
    return
   }
   if(msg.type==='ack'){
    if(pendingAck?.id!==msg.id)return
    const base=pendingAck.sent
    clearTimeout(ackTimer);pendingAck=null;syncing=false
    applyIncomingState(msg.rev,msg.accepted?base:msg.state,msg.conflict,base)
    if(msg.peer!==undefined)handlePeerUpdate(msg.peer)
    if(localDirty||events.length)sendSyncNow(false)
    return
   }
   if(msg.type==='kicked'){
    leaving=true
    notify(msg.reason||'A lobbi lezárult.')
    sessionStorage.removeItem('netshift.room')
    setTimeout(()=>location.replace('/'),1200)
   }
  }
  sock.onclose=ev=>{
   clearTimeout(handshake)
   if(ws!==sock)return
   if(ev.code===4001){leaving=true;sessionStorage.removeItem('netshift.room');location.replace('/')}
   disconnect(sock)
  }
  sock.onerror=()=>{clearTimeout(handshake);disconnect(sock)}
 }

 function startHttpFallback(){
  if(fallbackMotion)return
  fallbackMotion=liveMotion(token,position,peerView)
  fallbackSyncTimer=setInterval(()=>{if(!leaving&&!wsOpen)sendSyncNow(false)},500)
  sendSyncNow()
 }

 let motionTimer=setInterval(sendMotion,sampleMs)
 let pingTimer=setInterval(sendActivityAndPing,2500)
 // Zero-allocation safety check: only serializes if localDirty or queued events exist!
 let dirtyTimer=setInterval(()=>{if(!leaving&&!syncing&&(localDirty||events.length))sendSyncNow(false)},1200)

 openSocket()

 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastPong=performance.now();sendActivityAndPing()}})
 window.addEventListener('pagehide',()=>{
  if(leaving)return
  leaving=true
  clearTimeout(retryTimer);fallbackMotion?.stop()
  saveRoomBackup(snapshot())
  // Flush pending state reliably via keepalive fetch on tab close
  let sent=snapshot()
  if(!same(sent,online.state)||events.length){
   try{
    fetch('/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,rev:online.rev,state:sent,activity:activity(),events}),keepalive:true})
   }catch{}
  }
 })

 return async function leaveLab(){
  leaving=true
  saveRoomBackup(snapshot())
  try{
   let sent=snapshot()
   if(!same(sent,online.state)||events.length){
    await post('/sync',{rev:online.rev,state:sent,pos:position(),activity:'Kilépés',events})
   }
   await post('/leave',{})
  }catch{
   leaving=false
   if(!ws)openSocket()
   throw Error('A lobbi nem érhető el.')
  }
  clearInterval(motionTimer);clearInterval(pingTimer);clearInterval(dirtyTimer);clearInterval(fallbackSyncTimer)
  clearTimeout(syncTimer);clearTimeout(retryTimer);clearTimeout(ackTimer)
  try{ws?.close()}catch{}
  fallbackMotion?.stop()
  sessionStorage.removeItem('netshift.room')
 }
}
