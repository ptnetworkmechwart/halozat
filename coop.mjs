import {enableBudget,transact,validMarket} from './market.js'
import {startShift,planShift,evaluate,message,inject,jobs,scenarios} from './shift.js'
import {enableLive,advance,due} from './live.js'
import {inHand,putSheet,releaseSheets} from './paper.js'
import {initPower,validPower} from './physical.js'
import {rackSlots,cabinetState} from './sim.js'
import {initRuns} from './wall.js'
import http from 'node:http'
import {gzipSync} from 'node:zlib'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,rmSync} from 'node:fs'
import {writeFile,rename} from 'node:fs/promises'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {createSlot} from './scenarios.js'
import {combine,same} from './shared.js'

const dir=fileURLToPath(new URL('.',import.meta.url))
const game=[resolve(dir,'dist/NetShift.html'),resolve(dir,'../outputs/NetShift.html'),resolve(dir,'../NetShift.html')].find(existsSync)
const rand=()=>randomBytes(20).toString('hex')
const MAX_PLAYERS=4
const WS_GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

const need=(ok,msg='Érvénytelen kérés',status=400)=>{if(!ok)throw Object.assign(Error(msg),{status})}
const validate=(key,v)=>{
 need(!['__proto__','constructor','prototype'].includes(key)&&!/[<>]/.test(key))
 if(typeof v==='string'){
  if(key==='content')need(!/<script\b|javascript:/i.test(v))
  else need(!/<[a-z!/]/i.test(v))
 }
 return v
}
const cleanCode=raw=>String(raw||'').trim().toUpperCase()
const validCode=code=>/^[A-Z0-9-]{3,24}$/.test(code)
const validName=name=>typeof name==='string'&&/^[\p{L}\d ._-]{1,24}$/u.test(name)

// Minimal, RFC 6455 compliant zero-dependency WebSocket helper for ultra-low-latency multiplayer
function wsEncode(payload,opcode=1){
 let data=Buffer.isBuffer(payload)?payload:Buffer.from(String(payload))
 let len=data.length,head
 if(len<126){head=Buffer.allocUnsafe(2);head[0]=0x80|opcode;head[1]=len}
 else if(len<65536){head=Buffer.allocUnsafe(4);head[0]=0x80|opcode;head[1]=126;head.writeUInt16BE(len,2)}
 else{head=Buffer.allocUnsafe(10);head[0]=0x80|opcode;head[1]=127;head.writeBigUInt64BE(BigInt(len),2)}
 return Buffer.concat([head,data])
}

function attachWebSocket(socket,onMessage,onClose){
 socket.setNoDelay(true)
 let buf=Buffer.alloc(0),closed=false,fragments=[],fragOp=0
 const send=(obj)=>{
  if(closed||socket.destroyed||!socket.writable)return false
  try{socket.write(wsEncode(typeof obj==='string'?obj:JSON.stringify(obj),1));return true}catch{return false}
 }
 // Motion is replaceable. While the TCP buffer drains keep just the latest
 // sample, including the final position. Saves still use ordered delivery.
 const pendingMotion=new Map()
 const motion=(name,payload)=>{
  if(socket.writableNeedDrain)pendingMotion.set(name,payload)
  else send(payload)
 }
 socket.on('drain',()=>{
  for(const value of pendingMotion.values())send(value)
  pendingMotion.clear()
 })
 const close=(code=1000)=>{
  if(closed)return
  closed=true
  try{let b=Buffer.alloc(2);b.writeUInt16BE(code,0);socket.end(wsEncode(b,8))}catch{try{socket.destroy()}catch{}}
  onClose()
 }
 const ping=()=>{if(!closed&&!socket.destroyed&&socket.writable)try{socket.write(wsEncode(Buffer.alloc(0),9))}catch{}}
 socket.on('data',chunk=>{
  buf=Buffer.concat([buf,chunk])
  if(buf.length>1024*1024){close(1009);return}
  while(buf.length>=2){
   let b0=buf[0],b1=buf[1],fin=!!(b0&0x80),op=b0&0x0f,masked=!!(b1&0x80),len=b1&0x7f,off=2
   if(len===126){if(buf.length<4)break;len=buf.readUInt16BE(2);off=4}
   else if(len===127){if(buf.length<10)break;len=Number(buf.readBigUInt64BE(2));off=10}
   let total=off+(masked?4:0)+len
   if(len>600000){close(1009);return}
   if(buf.length<total)break
   let payload=Buffer.allocUnsafe(len)
   if(masked){
    let m0=buf[off],m1=buf[off+1],m2=buf[off+2],m3=buf[off+3],p0=off+4
    for(let i=0;i<len;i++)payload[i]=buf[p0+i]^(i%4===0?m0:i%4===1?m1:i%4===2?m2:m3)
   }else buf.copy(payload,0,off,off+len)
   buf=buf.subarray(total)
   if(op===8){close(1000);return}
   if(op===9){if(!closed&&socket.writable)try{socket.write(wsEncode(payload,10))}catch{};continue}
   if(op===10)continue
   if(op===0||op===1||op===2){
    if(op!==0){fragments=[payload];fragOp=op}else fragments.push(payload)
    if(fin){
     let full=fragments.length===1?fragments[0]:Buffer.concat(fragments)
     fragments=[]
     if(fragOp===1)try{onMessage(full.toString('utf8'))}catch{}
    }
   }
  }
 })
 socket.on('close',()=>{if(!closed){closed=true;onClose()}})
 socket.on('error',()=>{if(!closed){closed=true;try{socket.destroy()}catch{};onClose()}})
 return {send,motion,close,ping}
}

export function makeServer(folder=process.env.ROOMS_DIR||join(dir,process.env.RENDER?'.netshift-rooms':'../.netshift-rooms'),teacher=process.env.TEACHER_KEY||'dori123'){
 mkdirSync(folder,{recursive:true,mode:0o700})
 const lobbyFile=join(folder,'_lobbies.json')
 const rooms=new Map(),players=new Map()
 const lobbyHtml=readFileSync(join(dir,'lobby.html'),'utf8'),html=game&&readFileSync(game)

 // The self-contained game is identical for every student. Compress once.
 const compressed=html&&gzipSync(html)

 function saveLobbiesMeta(){
  let list=[...rooms.values()].map(r=>({code:r.code,label:r.label,funded:r.funded,variant:r.variant||'lab',drilling:r.drilling,locked:!!r.locked,createdAt:r.createdAt}))
  try{writeFileSync(lobbyFile+'.tmp',JSON.stringify(list),{mode:0o600});renameSync(lobbyFile+'.tmp',lobbyFile)}catch{}
 }
 function loadRoom(meta){
  let code=cleanCode(meta.code),variant=['school','site2'].includes(meta.variant)?meta.variant:'lab'
  let file=join(folder,code+'.json')
  let state=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):createSlot(variant==='lab'?'empty':variant)
  if(!state.variant)state.variant=variant
  const drilling=typeof meta.drilling==='boolean'?meta.drilling:variant==='lab'
  const reserve=state._reserve;delete state._reserve
  state.drilling=state.exercise?false:drilling
  if(!drilling){state.wallRuns??={};state.riserVersion=1}
  cabinetState(state);rackSlots(state)
  initPower(state,!!(state.live||state.cables.length))
  initRuns(state)
  releaseSheets(state)
  enableLive(state)
  if(meta.funded&&!state.exercise&&!state.market)enableBudget(state)
  let r={code,drilling,reserve,funded:!!meta.funded,label:String(meta.label||'').slice(0,60),variant:state.variant,locked:!!meta.locked,createdAt:meta.createdAt||Date.now(),file,state,rev:1,events:[],history:new Map([[1,state]]),members:new Set(),writing:false,dirtyDisk:false}
  rooms.set(code,r)
  return r
 }
 if(existsSync(lobbyFile)){
  try{
   let saved=JSON.parse(readFileSync(lobbyFile,'utf8'))
   if(Array.isArray(saved))for(let meta of saved)if(validCode(cleanCode(meta.code)))loadRoom(meta)
  }catch{}
 }

 // Non-blocking coalesced disk persistence so file I/O NEVER stalls live multiplayer packets!
 function flushRoomDisk(room){
  if(room.writing||!room.dirtyDisk)return
  room.writing=true;room.dirtyDisk=false
  let payload=JSON.stringify(room.reserve?{...room.state,_reserve:room.reserve}:room.state)
  writeFile(room.file+'.tmp',payload,{mode:0o600})
   .then(()=>rename(room.file+'.tmp',room.file))
   .catch(()=>{})
   .finally(()=>{room.writing=false;if(room.dirtyDisk)flushRoomDisk(room)})
 }

 function createLobby(rawCode,rawLabel='',rawVariant='lab',drilling,funded=false){
  let code=cleanCode(rawCode),variant=['school','site2'].includes(rawVariant)?rawVariant:'lab'
  need(validCode(code),'3–24 karakteres szobakód szükséges (A–Z, 0–9, -).')
  need(!rooms.has(code),'Ez a lobbi már létezik: '+code,409)
  let file=join(folder,code+'.json')
  try{if(existsSync(file))rmSync(file)}catch{}
  let r=loadRoom({code,drilling,funded,label:String(rawLabel||'').trim().slice(0,60),variant,locked:false,createdAt:Date.now()})
  r.dirtyDisk=true;flushRoomDisk(r)
  saveLobbiesMeta()
  return r
 }

 function resetRoom(r,name){
  need(!r.state.exercise,'Előbb a tanár zárja le a gyakorlatot.',409)
  const next=createSlot(r.variant==='lab'?'empty':r.variant)
  if(r.funded){cabinetState(next);rackSlots(next);initPower(next);enableBudget(next)}
  next.resetId=(r.state.resetId||0)+1
  commit(r,next)
  log(r,name,'Labor visszaállítva üres állapotba')
  pushStateToOthers(r,null)
 }

 function commit(room,state,tick=false){
  need(state.variant===room.variant)
  if(!tick){
   // combine() may share branches with the revision history.
   state=structuredClone(state)
   // The lobby owns this switch, including on imports and stale client merges.
   state.drilling=state.exercise?false:room.drilling
   state.wallRuns??={}
   state.riserVersion=1
   initRuns(state)
   cabinetState(state);rackSlots(state);initPower(state)
   need(validMarket(state),'A készlet megváltozott, nincs elég eszköz.',409)
   need(validPower(state),`Foglalt vagy hibás konnektor.`)
   enableLive(state);advance(state)
  }
  if(state.exercise)evaluate(state)
  room.state=state;room.history.set(++room.rev,state)
  if(room.history.size>60)room.history.delete(room.rev-60)
  room.dirtyDisk=true
  flushRoomDisk(room)
 }

 function log(room,name,msg){
  room.events.unshift({round:room.state.exercise?.start,time:new Date().toLocaleTimeString('hu-HU'),name,msg:String(msg).slice(0,160)})
  room.events.length=Math.min(120,room.events.length)
 }

 const inRoom=r=>[...r.members]
 const info=p=>({name:p.name,pos:p.pos,activity:p.activity})
 function peerInfo(p){
  const others=inRoom(p.room).filter(q=>q!==p)
  return others.length?{...info(others[0]),roster:others.map(q=>q.name),group:others.map(info)}:null
 }
 // Send only the moving player's pose on the high frequency path.
 function pushMotion(target,peer){
  const pos=peer?.pos
  if(target.ws){
   if(pos)target.ws.motion(peer.name,JSON.stringify({type:'m',n:peer.name,p:[pos.x,pos.y,pos.z,pos.yaw,pos.pitch,pos.t]}))
   else target.ws.send({type:'m',peer:peerInfo(target)})
  }
  const out=target.stream
  if(out&&!out.destroyed&&!out.writableEnded&&!out.writableNeedDrain)out.write(JSON.stringify(pos?{name:peer.name,pos}:inRoom(target.room).some(q=>q!==target&&q.pos)?peerInfo(target):null)+'\n')
 }
 function pushPeerStatus(room){
  for(const q of room.members){
   if(q.ws)q.ws.send({type:'peer',peer:peerInfo(q)})
   pushMotion(q)
  }
 }
 function pushStateToOthers(room,sender,tick=false){
  for(let q of room.members){
   if(q===sender)continue
   if(q.ws)q.ws.send({type:'state',rev:room.rev,state:room.state,tick,clock:Date.now()})
  }
 }

 function leave(key,p,reason='Kilépett'){
  if(!players.has(key))return
  players.delete(key)
  let r=p.room
  r.members.delete(p)
  const assigned=r.state.exercise?.roles['@'+p.name]&&!r.state.exercise.end
  if(inHand(r.state,p.name)||assigned){
   const next=structuredClone(r.state)
   if(assigned)delete next.exercise.roles['@'+p.name]
   if(inHand(next,p.name))putSheet(next,p.name)
   commit(r,next)
   pushStateToOthers(r,p)
  }
  if(p.ws){let w=p.ws;p.ws=null;w.close()}
  p.stream?.end()
  log(r,p.name,reason)
  pushPeerStatus(r)
 }

 function applySync(p,data){
  let r=p.room,conflict=''
  if(data.state){
   let base=r.history.get(data.rev)
   try{
    // A delayed edit or file import must never repopulate a restarted lab.
    if((data.state.resetId||0)!==(r.state.resetId||0))throw Error('Újraindított labor')
    // Round clock, evidence, hints and points are server-owned.
    if(!same(data.state.exercise,r.state.exercise))data.compactAck=false
    if(!same(data.state.market,r.state.market))data.compactAck=false
    delete data.state.market
    const market=data.force?r.state.market:base?.market
    if(market)data.state.market=market
    delete data.state._reserve
    delete data.state.exercise
    if(r.state.exercise){
     if(data.force||!base?.exercise)throw Error('Érvénytelen betöltés')
     data.state.exercise=base.exercise
    }
    if(data.force&&data.state?.kind==='sandbox'){
     // Explicit user progress file import (validated!)
     let imp=data.state
     need(imp.devices&&imp.sandbox&&Array.isArray(imp.cables))
     let ends=imp.cables.flatMap(w=>[w.a,w.b])
     need(ends.every(k=>typeof k==='string'&&/^[\w]+:[\w/]+$/.test(k))&&new Set(ends).size===ends.length)
     commit(r,imp)
     log(r,p.name,'Mentés betöltve fájlból ('+imp.cables.length+' kábel)')
     pushStateToOthers(r,p)
    }else{
     if(!base)throw Error('Régi verzió')
     let next=combine(base,data.state,r.state)
     need(next.kind==='sandbox'&&next.devices&&next.sandbox&&Array.isArray(next.cables))
     let ends=next.cables.flatMap(w=>[w.a,w.b])
     need(ends.every(k=>typeof k==='string'&&/^[\w]+:[\w/]+$/.test(k))&&new Set(ends).size===ends.length)
     if(!same(next,r.state)){
      let delta=next.cables.length-r.state.cables.length
      let [more,less]=delta>0?[next,r.state]:[r.state,next]
      let wire=more.cables.find(w=>!less.cables.some(q=>q.a===w.a&&q.b===w.b))
      let action=delta?(delta>0?'Bekötés':'Kihúzás')+' · '+(wire?wire.a+' ↔ '+wire.b+' · ':'')+next.cables.length+' kábel':!same(next.cables,r.state.cables)?'Kábel módosítása':!same(next.sandbox,r.state.sandbox)?'Terem átalakítása':!same(next.server,r.state.server)?'Szerver módosítása':!same(next.wireless,r.state.wireless)?'Wi-Fi módosítása':!same(next.pc,r.state.pc)||!same(next.clients,r.state.clients)?'Kliens beállítása':'Labor mentése'
      commit(r,next)
      if(delta||!data.events?.length)log(r,p.name,action)
      pushStateToOthers(r,p)
     }
    }
   }catch(err){
    if(err.code)throw err
    conflict='Ütközés, a közös állapot visszatöltve. Ismételd meg a módosítást.'
   }
  }
  for(let e of (data.events||[]).slice(-20))log(r,p.name,e)
  if(!p.pos?.t&&data.pos&&['x','y','z','yaw'].every(k=>Number.isFinite(data.pos[k])))p.pos=data.pos
  if(data.activity!==undefined){
   let act=String(data.activity||'Terem').slice(0,80)
   if(act!==p.activity){
    p.activity=act
    pushPeerStatus(r)
   }
  }
  // Only elide the echo when the authoritative result exactly matches
  // the submitted state. Concurrent merges and conflicts still send it.
  const accepted=data.compactAck&&data.state&&!conflict&&(r.state===data.state||same(r.state,data.state))
  return {clock:Date.now(),rev:r.rev,accepted:accepted||undefined,state:!accepted&&(conflict||data.rev!==r.rev)?r.state:undefined,conflict,peer:peerInfo(p)}
 }

 function sweepIdle(){
  let now=Date.now()
  for(let [key,p] of players){
   if(now-p.seen>60000)leave(key,p,'Kapcsolat megszakadt')
   else if(p.ws)p.ws.ping()
  }
 }
 // The server advances pending events once per room, even with both
 // students in a menu or waiting in a background tab.
 const labTimer=setInterval(()=>{
  const now=Date.now()
  for(const room of rooms.values()){
   const m=room.state.exercise
   if(m&&!m.end&&now>=m.deadline){
    commit(room,structuredClone(room.state),true)
    pushStateToOthers(room,null,true);continue
   }
   if(!room.members.size||!due(room.state,now))continue
   const next=structuredClone(room.state)
   advance(next,now)
   if(same(next,room.state))continue
   commit(room,next,true)
   pushStateToOthers(room,null,true)
  }
 },250)
 labTimer.unref()
 let sweepTimer=setInterval(sweepIdle,15000)
 sweepTimer.unref?.()

 const publicLobbies=()=>[...rooms.values()].map(r=>({
  code:r.code,label:r.label,funded:r.funded,variant:r.variant||'lab',drilling:r.state.drilling,locked:!!r.locked,players:inRoom(r).length,maxPlayers:MAX_PLAYERS
 }))
 const teacherLobbies=()=>[...rooms.values()].map(r=>({
  code:r.code,label:r.label,funded:r.funded,variant:r.variant||'lab',drilling:r.state.drilling,locked:!!r.locked,maxPlayers:MAX_PLAYERS,
  balance:r.state.market?.balance,now:Date.now(),exercise:r.state.exercise,players:inRoom(r).map(info),events:r.events,devices:Object.keys(r.state.devices),cables:r.state.cables.length,rev:r.rev
 }))

 let server=http.createServer(async(req,res)=>{
  function send(data,status=200,mime='application/json'){
   if(data===html&&html){
    res.setHeader('Vary','Accept-Encoding')
    if(/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'')){
     res.setHeader('Content-Encoding','gzip')
     data=compressed
    }
   }
   res.writeHead(status,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
   res.end(req.method==='HEAD'?undefined:(mime==='application/json'?JSON.stringify(data):data))
  }
  try{
   let url=req.url.split('?')[0]
   if(req.method==='GET'||req.method==='HEAD'){
    if(url==='/healthz')return send({ok:true})
    if(['/', '/tanar'].includes(url))return send(lobbyHtml,200,'text/html')
    if(['/labor','/single','/egyedul','/play'].includes(url)&&html)return send(html,200,'text/html')
    if(url==='/lobbies')return send(publicLobbies())
    return send({},404)
   }
   need(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json')&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host||req.headers.origin==='https://'+req.headers.host))
   let body='';req.setEncoding('utf8')
   for await(let chunk of req){body+=chunk;need(body.length<600000)}
   let data=JSON.parse(body,validate)

   // Teacher endpoints (authenticated with secret key)
   if(url.startsWith('/teacher')){
    need(data.secret===teacher,'Hibás tanári kulcs.',403)
    if(url==='/teacher')return send(teacherLobbies())
    if(url==='/teacher/exercise'){
     const now=Date.now(),action=data.action,key=data.key
     need(Array.isArray(data.codes)&&data.codes.length>0)
     const targets=[...new Set(data.codes.map(cleanCode))].map(code=>rooms.get(code))
     need(targets.every(Boolean),'Ismeretlen lobbi.')
     if(action==='start'){
      need(Number.isInteger(data.minutes)&&data.minutes>=1&&data.minutes<=60,'Az időkeret 1–60 perc.')
      need(targets.every(r=>!r.state.exercise&&!r.reserve),'Az egyik csapat már gyakorol.',409)
      need(key==='random'||Object.hasOwn(scenarios,key)||Object.hasOwn(jobs,key))
      const faults=planShift(key)
      const states=targets.map(r=>startShift(r.state,key,data.minutes,now,faults))
      targets.forEach((r,i)=>{
       r.reserve=structuredClone(r.state);releaseSheets(r.reserve)
       commit(r,states[i])
       log(r,'Tanár','Gyakorlat indult · '+data.minutes+' perc')
       pushStateToOthers(r,null)
      })
     }else if(action==='return'){
      need(targets.every(r=>r.state.exercise&&r.reserve),'Nincs visszaállítható labor.')
      for(const r of targets){
       const state={...r.reserve,resetId:r.state.resetId+1}
       log(r,'Tanár','Gyakorlat vége · '+r.state.exercise.points+' pont')
       const reserve=r.reserve
       r.reserve=null
       try{commit(r,state)}catch(e){r.reserve=reserve;throw e}
       pushStateToOthers(r,null)
      }
     }else if(action==='fault'){
      const states=targets.map(r=>{
       const next=structuredClone(r.state)
       need(next.exercise&&inject(next,key,now),'A hiba már aktív, ütközik egy másik jeggyel, vagy a kör véget ért.')
       return next
      })
      targets.forEach((r,i)=>{commit(r,states[i]);log(r,'Tanár','Új hibajegy');pushStateToOthers(r,null)})
     }else need(false)
     return send({ok:true,lobbies:teacherLobbies()})
    }
    if(url==='/teacher/lobby/create'){
     if(Array.isArray(data.codes)){
      for(let item of data.codes.slice(0,30)){
       let code=cleanCode(typeof item==='string'?item:item.code)
       let v=typeof item==='object'&&item.variant?item.variant:(data.variant||'lab')
       if(validCode(code)&&!rooms.has(code))createLobby(code,typeof item==='object'?item.label:'',v,data.drilling,data.funded===true)
      }
      return send({ok:true,lobbies:teacherLobbies()})
     }
     let r=createLobby(data.code,data.label,data.variant,data.drilling,data.funded===true)
     return send({ok:true,code:r.code,lobbies:teacherLobbies()})
    }
    if(url==='/teacher/lobby/walls'){
     const r=rooms.get(cleanCode(data.code));need(r,'A lobbi nem található.',404)
     need(!r.state.exercise,'A gyakorlóhálózat előre szerelt.',409)
     need(typeof data.drilling==='boolean')
     if(r.drilling!==data.drilling){
      const previous=r.drilling
      r.drilling=data.drilling
      try{commit(r,r.state)}catch(error){r.drilling=previous;throw error}
      saveLobbiesMeta()
      log(r,'Tanár',r.drilling?'Fali kábelezés a diákok feladata':'Előre kiépített fali hálózat')
      pushStateToOthers(r,null)
     }
     return send({ok:true,lobbies:teacherLobbies()})
    }
    if(url==='/teacher/lobby/toggle'){
     let r=rooms.get(cleanCode(data.code));need(r,'A lobbi nem található.',404)
     r.locked=!r.locked;saveLobbiesMeta()
     log(r,'Tanár',r.locked?'Lobbi lezárva':'Lobbi megnyitva')
     return send({ok:true,lobbies:teacherLobbies()})
    }
    if(url==='/teacher/lobby/reset'){
     let r=rooms.get(cleanCode(data.code));need(r,'A lobbi nem található.',404)
     resetRoom(r,'Tanár')
     return send({ok:true,lobbies:teacherLobbies()})
    }
    if(url==='/teacher/lobby/export'){
     let r=rooms.get(cleanCode(data.code));need(r,'A lobbi nem található.',404)
     return send({app:'NetShift',version:2,code:r.code,label:r.label,exportedAt:new Date().toISOString(),state:r.state})
    }
    if(url==='/teacher/lobby/delete'){
     let code=cleanCode(data.code),r=rooms.get(code);need(r,'A lobbi nem található.',404)
     for(let [k,p] of [...players.entries()])if(p.room===r){
      if(p.ws)p.ws.send({type:'kicked',reason:'A tanár bezárta ezt a lobbit.'})
      leave(k,p,'Lobbi törölve')
     }
     rooms.delete(code);saveLobbiesMeta()
     try{if(existsSync(r.file))rmSync(r.file)}catch{}
     return send({ok:true,lobbies:teacherLobbies()})
    }
    return send({error:'Ismeretlen tanári művelet.'},404)
   }

   if(url==='/join'){
    need(html,'Először készítsd el a játékot az npm run build paranccsal.')
    let name=String(data.name||'').trim(),code=cleanCode(data.code)
    need(validCode(code)&&validName(name),'3–24 karakteres szobakód és 1–24 karakteres név szükséges.')
    let r=rooms.get(code)
    need(r,'Ez a lobbi nem létezik. Csak a tanár által létrehozott lobbikba lehet csatlakozni!',404)
    need(!r.locked,'Ez a lobbi jelenleg le van zárva a tanár által.',403)
    need(inRoom(r).length<MAX_PLAYERS,'A lobbi megtelt (4/4). Egy lobbiban legfeljebb 4 játékos lehet.',409)
    need(!inRoom(r).some(p=>p.name.toLowerCase()===name.toLowerCase()),'Foglalt név ebben a lobbiban.',409)
    let token=rand(),p={name,room:r,seen:Date.now(),activity:'Belépés',ws:null}
    players.set(token,p);r.members.add(p);log(r,name,'Belépett')
    pushPeerStatus(r)
    return send({token,name,code,label:r.label,variant:r.variant||'lab',state:r.state,rev:r.rev})
   }

   let p=players.get(data.token)
   need(p,'A munkamenet lejárt. Lépj be újra.',401)
   let r=p.room;p.seen=Date.now()

   if(url==='/market'){
    need(r.state.market&&data.resetId===(r.state.resetId||0),'A pálya már megváltozott.',409)
    const next=structuredClone(r.state)
    if(data.action==='receive')need(p.pos&&Math.hypot(p.pos.x-4.61,p.pos.z-4.65)<1.9&&p.pos.y<2,'Menj az admintermi eszközszekrényhez.',409)
    const error=transact(next,data,Date.now(),p.name)
    need(!error,error,409)
    commit(r,next)
    log(r,p.name,'Raktár · '+({buy:'rendelés',receive:'átvétel',refund:'visszáru',cancel:'lemondás'})[data.action]+' · '+next.market.balance+' Ft maradt')
    pushStateToOthers(r,null,true)
    return send({ok:true})
   }
   if(url==='/exercise'){
    const next=structuredClone(r.state)
    need(data.start===next.exercise?.start&&message(next.exercise,data.action,data.value,p.name,Date.now()),'A kör lezárult vagy a választás már foglalt.')
    commit(r,next)
    log(r,p.name,data.action==='role'?'Szerepkör · '+data.value:data.action==='hint'?'Segítséget kért':'Csapatüzenet')
    pushStateToOthers(r,null,true)
    return send({ok:true})
   }
   if(url==='/restart'){
    if((data.resetId||0)===(r.state.resetId||0))resetRoom(r,p.name)
    return send({rev:r.rev,state:r.state})
   }
   if(url==='/leave'){leave(data.token,p,'Kilépett');return send({})}
   if(url==='/follow'){
    p.stream?.end()
    p.stream=res
    res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff'})
    res.socket.setNoDelay(true)
    res.on('close',()=>{if(p.stream===res)delete p.stream})
    pushMotion(p)
    return
   }
   if(url==='/motion'){
    let pos=data.pos
    need(pos&&['x','y','z','yaw','pitch','t'].every(k=>Number.isFinite(pos[k])))
    if(!p.pos?.t||pos.t>p.pos.t){
     let {x,y,z,yaw,pitch,t}=pos
     p.pos={x,y,z,yaw,pitch,t}
     for(let q of inRoom(r))if(q!==p)pushMotion(q,p)
    }
    res.writeHead(204);return res.end()
   }
   need(url==='/sync')
   return send(applySync(p,data))
  }catch(e){send({error:e.status?e.message:'A kérés nem sikerült.'},e.status||500)}
 })

 // Ultra-low-latency WebSocket upgrade handler (/ws?token=...)
 server.on('upgrade',(req,socket)=>{
  try{
   let u=new URL(req.url,'http://'+req.headers.host)
   if(u.pathname!=='/ws'){socket.destroy();return}
   let token=u.searchParams.get('token')||''
   let p=players.get(token)
   let key=req.headers['sec-websocket-key']
   if(!p||!key){socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');socket.destroy();return}
   let accept=createHash('sha1').update(key+WS_GUID).digest('base64')
   socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n')
   if(p.ws){let old=p.ws;p.ws=null;old.close()}
   let r=p.room
   p.seen=Date.now()
   let ws=attachWebSocket(socket,raw=>{
    p.seen=Date.now()
    // Ultra-fast hot path for high-frequency motion & ping packets (zero regex validation overhead!)
    if(raw.startsWith('{"type":"m"')){
     let msg=JSON.parse(raw),a=msg.p,pos=msg.pos
     let x,y,z,yaw,pitch,t
     if(Array.isArray(a)&&a.length===6){[x,y,z,yaw,pitch,t]=a}
     else if(pos){({x,y,z,yaw,pitch,t}=pos)}
     else return
     if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)&&Number.isFinite(yaw)&&Number.isFinite(pitch)&&Number.isFinite(t)){
      if(!p.pos?.t||t>p.pos.t){
       p.pos={x,y,z,yaw,pitch,t}
       for(const q of r.members)if(q!==p)pushMotion(q,p)
      }
     }
     return
    }
    if(raw.startsWith('{"type":"ping"')){
     let msg=JSON.parse(raw)
     if(Number.isFinite(msg.t))ws.send(JSON.stringify({type:'pong',t:msg.t,clock:Date.now()}))
     return
    }
    let msg=JSON.parse(raw,validate)
    if(msg.type==='act'){
     let act=String(msg.activity||'Terem').slice(0,80)
     if(act!==p.activity){
      p.activity=act
      pushPeerStatus(r)
     }
     return
    }
    if(msg.type==='ev'&&Array.isArray(msg.events)){
     for(let e of msg.events.slice(-20))log(r,p.name,e)
     return
    }
    if(msg.type==='sync'){
     let out=applySync(p,msg)
     ws.send({type:'ack',id:msg.id,...out})
     return
    }
   },()=>{
    if(p.ws===ws)p.ws=null
   })
   p.ws=ws
   // Immediately send authoritative snapshot + peer info upon connect/reconnect!
   ws.send({type:'hello',clock:Date.now(),rev:r.rev,state:r.state,peer:peerInfo(p),motion:peerInfo(p)})
   pushPeerStatus(r)
  }catch{try{socket.destroy()}catch{}}
 })

 server.on('close',()=>{clearInterval(labTimer);clearInterval(sweepTimer)})
 return {server,teacher,createLobby,lobbyCount:()=>rooms.size,hasLobbyFile:()=>existsSync(lobbyFile)}
}

if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url)){
 let {server,teacher,createLobby,lobbyCount,hasLobbyFile}=makeServer()
 if(process.env.DEFAULT_LOBBIES&&!hasLobbyFile()&&lobbyCount()===0){
  for(let entry of process.env.DEFAULT_LOBBIES.split(',')){
   let [code,variant,label]=entry.split(':').map(s=>String(s||'').trim())
   if(validCode(cleanCode(code)))try{createLobby(code,label||'',variant||'lab')}catch{}
  }
 }
 let lan=process.argv.includes('--lan')||!!process.env.RENDER||!!process.env.PORT
 let host=process.env.HOST||(lan?'0.0.0.0':'127.0.0.1'),port=Number(process.env.PORT||8787)
 server.listen(port,host,()=>{
  let baseUrl=process.env.RENDER_EXTERNAL_URL||('http://127.0.0.1:'+port)
  console.log('NetShift · '+baseUrl+'/\nEgyjátékos mód · '+baseUrl+'/single\nTanári nézet · '+baseUrl+'/tanar\nTanári kulcs · '+teacher)
  if(lan&&!process.env.RENDER)for(let nic of Object.values(networkInterfaces()).flat())if(!nic.internal&&nic.family==='IPv4')console.log('Helyi hálózat · http://'+nic.address+':'+port+'/')
 })
}
