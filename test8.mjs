import assert from 'node:assert/strict'
import {selectTarget,reach} from './proximity.js'
import {poseTrack} from './motion.js'
import {makeServer} from './coop.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const eye={x:0,y:1.55,z:0},dir={x:0,y:0,z:-1}
const center={id:'LT1',room:0,x:0,y:1.55,z:-reach}
const select=(...list)=>selectTarget(list,eye,dir,0,st=>!st.hidden)
assert.equal(select({...center,z:-reach-.001}),null)
assert.equal(select({...center,x:0,z:-1,y:2.4}),null)
assert.equal(select({...center,room:1}),null)
assert.equal(select({...center,hidden:true}),null)
assert.equal(select({...center,z:1}),null)
assert.equal(select({...center,x:.22,z:-1},center),center)
const t=poseTrack()
let p={x:0,y:0,z:0,pitch:0,yaw:3.1,t:10}
t.push(p,20)
t.push({...p,x:.2,t:50,yaw:-3.1},69)
let half=t.read(115)
assert(Math.abs(half.x-.1)<.01)
assert(Math.abs(Math.abs(half.yaw)-Math.PI)<.01)
assert.equal(t.read(190).x,.2)
t.push({...p,x:.4,t:800},820)
assert.equal(t.read(902).x,.4)
assert(!t.moving())
console.log('PASS reach, focus, jitter interpolation, wrapped yaw and idle')
const dirpath=mkdtempSync(join(tmpdir(),'ns-motion-'))
const {server,teacher}=makeServer(dirpath)
await new Promise(r=>server.listen(0,'127.0.0.1',r))
let addr='http://127.0.0.1:'+server.address().port
const post=(path,data)=>fetch(addr+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)})
const enter=async(name,code='ROOM1')=>(await post('/join',{name,code})).json()
try{
 // 1. Strict teacher-only lobbies: joining a non-existent lobby MUST fail with 404!
 let nope=await post('/join',{name:'Hacker',code:'NONEXISTENT'})
 assert.equal(nope.status,404)

 // 2. Teacher creates ROOM1 and ROOM2
 assert.equal((await post('/teacher/lobby/create',{secret:teacher,code:'ROOM1',label:'11.B 1. pár'})).status,200)
 assert.equal((await post('/teacher/lobby/create',{secret:teacher,code:'ROOM2',label:'11.B 2. pár'})).status,200)

 // 3. Lock/unlock enforcement
 assert.equal((await post('/teacher/lobby/toggle',{secret:teacher,code:'ROOM1'})).status,200)
 assert.equal((await post('/join',{name:'A',code:'ROOM1'})).status,403)
 assert.equal((await post('/teacher/lobby/toggle',{secret:teacher,code:'ROOM1'})).status,200)

 // 4. Max 4 players per lobby enforcement
 let a=await enter('A'),b=await enter('B'),c=await enter('C','ROOM2')
 const more=[await enter('Third'),await enter('Fourth')]
 assert.equal((await post('/join',{name:'Fifth',code:'ROOM1'})).status,409)
 for(const {token} of more)await post('/leave',{token})

 // 5. Public lobby list exposes counts accurately
 let pub=await (await fetch(addr+'/lobbies')).json()
 assert.equal(pub.find(x=>x.code==='ROOM1').players,2)
 assert.equal(pub.find(x=>x.code==='ROOM2').players,1)

 let follow=(await post('/follow',{token:b.token})).body.pipeThrough(new TextDecoderStream()).getReader()
 let pending=''
 async function line(){
  while(!pending.includes('\n')){
   let {value,done}=await follow.read()
   assert(!done)
   pending+=value
  }
  let end=pending.indexOf('\n'),out=JSON.parse(pending.slice(0,end));pending=pending.slice(end+1);return out
 }
 assert.equal(await line(),null)
 let move=async(player,t)=>assert.equal((await post('/motion',{token:player.token,pos:{...p,t}})).status,204)
 await move(c,10)
 await move(a,20)
 let first=await line()
 assert.equal(first.name,'A')
 assert.equal(first.pos.t,20)
 await move(a,15)
 await move(a,40)
 assert.equal((await line()).pos.t,40)
 let status=await (await post('/sync',{token:b.token,rev:b.rev})).json()
 assert.equal(status.rev,b.rev)
 assert.equal(status.state,undefined)
 await post('/leave',{token:a.token})
 assert.equal(await line(),null)
 await follow.cancel()
 console.log('PASS teacher lobbies, max-4 cap, lock, streamed positions, isolation, ordering and disconnect')
}finally{
 server.closeAllConnections();server.close()
 rmSync(dirpath,{recursive:true})
}
