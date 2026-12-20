import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {makeServer} from './coop.mjs'
import {createSlot} from './scenarios.js'
import {addRackDevice,removeRackDevice,cabinetState,rackSlots,movePortable} from './sim.js'
import {patch,initPower} from './physical.js'
import {availableUnits,enableBudget,transact,validMarket,budget} from './market.js'
import {crimpType} from './toolsUI.js'

for(const slot of ['empty','school','site2']){
 const s=createSlot(slot)
 cabinetState(s);rackSlots(s);initPower(s)
 assert.equal(availableUnits(s,'router'),Infinity)
 const free=structuredClone(s)
 assert(addRackDevice(free,1,'router').ok)
 enableBudget(s)
 const act=(action,items={},time=0)=>transact(s,{action,items,version:s.market.version},time,'Alice')
 assert(validMarket(s))
 assert(!addRackDevice(s,1,'switch').ok)
 assert(movePortable(s,'SW101',{x:0,z:0}))
 for(const items of [{router:6},{mini:-1},{bad:10},{strip:21},{strip:1.5}]){
  assert(act('buy',items));assert.equal(s.market.balance,budget)
 }
 assert.equal(act('buy',{router:1,switch:1,mini:1}),'')
 assert.equal(s.market.balance,338000)
 assert(act('buy',{strip:1}));assert(act('receive',{},4999))
 assert.equal(act('receive',{},5000),'')
 const sw=addRackDevice(s,1,'switch')
 assert(sw.ok)
 assert(act('refund',{switch:1}))
 assert(removeRackDevice(s,1,sw.id).ok)
 assert.equal(act('refund',{switch:1}),'')
 assert.equal(s.market.balance,403000)
 assert.equal(movePortable(s,'SW101',{x:0,z:0}),'')
 assert.equal(movePortable(s,'SW101',{x:4,z:0}),'')
 assert.equal(availableUnits(s,'mini'),0)
 for(let i=1;i<=8;i++)assert.equal(patch(s,'SW1:Fa0/'+i,'SW2:Fa0/'+i,'lan'),'')
 assert.match(patch(s,'SW1:Fa0/9','SW2:Fa0/9','cross'),/Elfogyott/)
 s.cables.pop()
 assert.equal(patch(s,'SW1:Fa0/9','SW2:Fa0/9','cross'),'')
 assert(validMarket(s))
}
assert.equal(crimpType([0,1,2,3,4,5,6,7]),'lan')
assert.equal(crimpType([2,5,0,3,4,1,6,7]),'cross')
assert.equal(crimpType([1,0,2,3,4,5,6,7]),'')
console.log('PASS three maps, free sandbox, purchases, deliveries, refunds, re-use, stock limits and crimp standards')

const folder=mkdtempSync(join(tmpdir(),'ns-market-'))
const {server}=makeServer(folder,'test')
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const post=(path,data)=>fetch('http://127.0.0.1:'+server.address().port+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const code='SHOP-1',secret='test'
try{
 assert.equal((await post('teacher/lobby/create',{code,secret,funded:true})).status,200)
 const joinRoom=async name=>(await post('join',{code,name})).json()
 const a=await joinRoom('Alice'),b=await joinRoom('Bob')
 const order=(p,action='buy',version=0)=>post('market',{token:p.token,version,action,resetId:0,items:{mini:1}})
 const two=await Promise.all([order(a),order(b)])
 assert.deepEqual(two.map(r=>r.status).sort(),[200,409])
 const sync=async p=>(await post('sync',p)).json()
 a.state.market.balance=999999
 const later=await sync(a)
 assert.equal(later.state.market.balance,488000)
 assert.equal((await order(b,'receive',1)).status,409)
 await post('motion',{token:b.token,pos:{x:3.5,z:4.65,y:0,yaw:0,pitch:0,t:1}})
 await wait(Math.max(0,later.state.market.parcel.ready-Date.now()+30))
 assert.equal((await order(b,'receive',1)).status,200)
 assert.equal((await order(a,'receive',1)).status,409)
 assert.equal((await sync(a)).state.market.stock.mini,1)
 for(const action of ['start','return']){
  assert.equal((await post('teacher/exercise',{codes:[code],secret,action,key:'exam',minutes:30})).status,200)
 }
 const restored=await sync(b)
 assert.equal(restored.state.market.balance,488000)
 assert.equal(restored.state.market.stock.mini,1)
 const reset=await post('restart',{token:b.token,resetId:restored.state.resetId})
 assert.equal((await reset.json()).state.market.balance,budget)
 console.log('PASS concurrent team orders, shared cabinet, score round restore, protected balance and restart')
}finally{
 server.closeAllConnections();server.close()
 await wait(60)
 rmSync(folder,{recursive:true})
}
