import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {makeServer} from './coop.mjs'
import {dhcp} from './sim.js'

const folder=mkdtempSync(join(tmpdir(),'ns-exercise-'))
const secret='local-test',code='TEST-02'
let server
async function start(){
 const instance=makeServer(folder,secret)
 server=instance.server
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
}
async function stop(){
 server.closeAllConnections()
 await new Promise(resolve=>server.close(resolve))
}
async function request(path,data,status=200){
 const result=await fetch('http://127.0.0.1:'+server.address().port+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 assert.equal(result.status,status,path)
 return result.json()
}
async function persisted(id){
 for(let i=0;i<100;i++){
  try{
   const saved=JSON.parse(readFileSync(join(folder,code+'.json')))
   if(saved.resetId===id&&(id!==1||saved.exercise?.success))return
  }catch{}
  await wait(15)
 }
 assert.fail('state not persisted')
}
try{
 await start()
 await request('teacher/lobby/create',{secret,code,drilling:true})
 const a=await request('join',{code,name:'Player'})
 const params={secret,codes:[code],action:'start',key:'dns',minutes:10}
 await request('teacher/exercise',{...params,secret:'wrong'},403)
 a.state.pc.ip='10.1.2.3'
 await request('sync',a)
 await request('teacher/exercise',params)
 const current=await request('sync',a)
 assert(current.conflict)
 assert.equal(current.state.drilling,false)
 assert(!current.state._reserve)
 const {state,rev}=current
 const {token}=a
 state.exercise.points=999999;state.exercise.success=true;state.exercise.end=Date.now()
 const conflict=await request('sync',{state,token,rev,compactAck:true})
 assert(!conflict.state.exercise.end)
 assert.equal(conflict.state.exercise.points,640)
 await request('restart',{token,resetId:state.resetId},409)
 await request('exercise',{token,start:state.exercise.start,action:'hint',value:'dns'})
 assert(dhcp(state,'PC2'))
 const done=await request('sync',{token,rev,state})
 assert(done.state.exercise.success)
 assert(done.state.exercise.points<=960&&done.state.exercise.points>900)
 assert.equal(done.state.exercise.hints.length,1)
 await persisted(1)
 await stop()
 await start()
 const rejoined=await request('join',{code,name:'Player'})
 assert(rejoined.state.exercise.success)
 await request('teacher/exercise',{...params,action:'return'})
 const back=await request('sync',rejoined)
 assert.equal(back.state.pc.ip,'10.1.2.3')
 assert.equal(back.state.drilling,true)
 assert(!back.state.exercise&&!back.state._reserve)
 await persisted(2)
 console.log('PASS teacher authentication, protected scores, concurrent hint, real DHCP repair, saved round and restored classroom')
}finally{
 if(server?.listening)await stop()
 rmSync(folder,{recursive:true})
}
