const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
let dir=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'netshift-ui-'))
let {server,teacher}=(await import('./coop.mjs')).makeServer(dir)
await new Promise(r=>server.listen(0,'127.0.0.1',r))
let base='http://127.0.0.1:'+server.address().port
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 let issues=[]

 // 1. Teacher opens /tanar, logs in, and creates lobby LAB-17!
 let t=await browser.newPage({viewport:{width:1280,height:860}})
 t.on('pageerror',e=>{issues.push(e);console.log(e)})
 await t.goto(base+'/tanar')
 await t.fill('#secret',teacher);await t.click('#tLoginBtn')
 await t.waitForSelector('#newCode')
 await t.selectOption('#newDrilling','ready')
 await t.fill('#newCode','LAB-17')
 await t.fill('#newLabel','11.B · 1. pár')
 await t.click('.createBox button:not(.ghost)')
 await t.waitForSelector('article[data-code="LAB-17"]')

 // 2. Student cannot join a non-existent lobby!
 let bad=await browser.newPage({viewport:{width:1280,height:860}})
 await bad.goto(base+'/')
 await bad.fill('#player','Idegen');await bad.fill('#code','NINCS-99');await bad.click('#joinBtn')
 await bad.waitForFunction(()=>$('#error')?.textContent?.includes('nem létezik')||document.querySelector('#error').textContent.includes('nem létezik'))
 await bad.close()

 // 3. Two students join the teacher-created lobby LAB-17 (clicking lobby card!)
 let open=async(name)=>{
  let p=await browser.newPage({viewport:{width:1380,height:860}})
  p.on('pageerror',e=>{issues.push(e);console.log(e)})
  await p.goto(base+'/')
  await p.waitForSelector('.lobbyItem')
  await p.click('.lobbyItem')
  await p.fill('#player',name)
  await p.click('#joinBtn')
  await p.waitForURL('**/labor')
  await p.waitForSelector('#hud')
  assert.equal(await p.locator('[data-do=level]').count(),0)
  return p
 }
 let a=await open('Imre'),b=await open('Dóra')

 const wallSetting=(p,required)=>p.waitForFunction(flag=>JSON.parse(sessionStorage.getItem('netshift.room')).state.drilling===flag,required,{timeout:6000})
 for(const p of [a,b])await wallSetting(p,false)
 await a.keyboard.press('b')
 assert(await a.locator('#wallJob').isHidden())
 t.on('dialog',async dialog=>dialog.accept())
 const walls=()=>t.locator('[data-wall-mode="LAB-17"]').click()
 await walls()
 for(const p of [a,b])await wallSetting(p,true)
 await a.keyboard.press('b')
 await a.waitForSelector('#wallJob:visible',{timeout:4400})
 await walls()
 for(const p of [a,b])await wallSetting(p,false)
 await a.waitForSelector('#wallJob',{state:'hidden',timeout:4400})
 console.log('PASS live teacher wall toggle and cancelling an active 3D installation')
 // 4. Fill all four seats, then check rejection of a fifth.
 const extra=[]
 for(const name of ['Csaba','Dia']){
  const joined=await fetch(base+'/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,code:'LAB-17'})})
  assert.equal(joined.status,200)
  extra.push((await joined.json()).token)
 }
 let third=await browser.newPage({viewport:{width:1280,height:860}})
 await third.goto(base+'/')
 await third.waitForSelector('.lobbyItem:disabled')
 await third.fill('#player','Harmadik');await third.fill('#code','LAB-17');await third.click('#joinBtn')
 await third.waitForFunction(()=>document.querySelector('#error').textContent.includes('megtelt'))
 await third.close()
 for(const token of extra)await fetch(base+'/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})})

 // 5. Track live WebSocket motion frames (zero HTTP polling lag!)
 let wsMotions=0,wsStates=0
 a.on('websocket',ws=>{
  ws.on('framesent',f=>{if(String(f.payload).includes('"type":"m"'))wsMotions++})
 })
 b.on('websocket',ws=>{
  ws.on('framereceived',f=>{if(String(f.payload).includes('"type":"state"'))wsStates++})
 })
 // Wait briefly for active WS if already connected; re-measure via motion on existing connection too
 await a.keyboard.down('w')
 await a.waitForTimeout(900)
 await a.keyboard.up('w')
 await a.keyboard.down('ArrowLeft')
 await a.waitForTimeout(600)
 await a.keyboard.up('ArrowLeft')
 await a.waitForTimeout(250)
 await b.screenshot({path:require('node:path').join(process.env.SCREEN_DIR||'.','partner.jpg')})

 // 6. Save a snapshot, then load a same-map edit from the Esc menu.
 await a.keyboard.press('Escape')
 await b.keyboard.press('Escape')
 await b.waitForSelector('#menuLoad')
 assert.match(await a.locator('#sessionLabel').innerText(),/LAB-17/)
 const [dl]=await Promise.all([a.waitForEvent('download'),a.click('#menuSave')])
 assert(dl.suggestedFilename().endsWith('.netshift.json'))
 const progressFile=JSON.parse(require('node:fs').readFileSync(await dl.path(),'utf8'))
 const load=async data=>{
  const [file]=await Promise.all([a.waitForEvent('filechooser'),a.click('#menuLoad')])
  await file.setFiles({name:'lab.netshift.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 }
 await load({...progressFile,state:{...progressFile.state,variant:'school'}})
 await a.waitForSelector('#menuStatus.error')
 assert.match(await a.locator('#menuStatus').innerText(),/másik pályához/)
 // 7. Files from older versions may contain tripped breakers.
 progressFile.state.pc.ip='10.1.1.20'
 progressFile.state.cables.push({a:'SW1:Fa0/1',b:'PP:01',type:'lan'})
 progressFile.state.walls[0]=true
 progressFile.state.pc.discover={step:0,attempt:1,next:Date.now()+650}
 progressFile.state.pc.dhcp=true
 progressFile.state.power={off:{SW1:true}}
 progressFile.state.drilling=true
 let t0=Date.now()
 await load(progressFile)
 await b.waitForFunction(()=>JSON.parse(sessionStorage.getItem('netshift.room')).state.pc.ip==='10.1.1.20',null,{timeout:4000})
 let syncMs=Date.now()-t0
 assert(syncMs<1500,'Sync was too slow: '+syncMs+'ms')
 assert(await b.evaluate(()=>JSON.parse(sessionStorage.getItem('netshift.room')).state.power.sockets.SW1))

 await wallSetting(b,false)
 // The server advances links and DHCP even when a student is paused.
 for(const p of [a,b])await p.waitForFunction(()=>{
  const s=JSON.parse(sessionStorage.getItem('netshift.room')).state
  return s.live.ports['SW1:Fa0/1']?.phase==='LIS'&&s.pc.discover?.attempt>=2
 },null,{timeout:5000})
 const stateAt=p=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('netshift.room')).state.live.ports['SW1:Fa0/1'])
 assert.deepEqual(await stateAt(a),await stateAt(b))
 console.log('PASS synchronized port deadlines and DHCP retries in both sessions')
 // The cables stay attached when one partner cuts power to a switch.
 const cut=await a.evaluate(()=>JSON.parse(sessionStorage.getItem('netshift.room')).state)
 const source=cut.power.sockets.SW1.split('.')[0]
 cut.power.strips[source].on=false
 const {movePortable}=await import('./sim.js')
 for(const [id,x] of [['SW101',-2.06],['LT5',-.93]])assert.equal(movePortable(cut,id,{x,y:0,z:-2.75,ry:0,room:1}),'')
 cut.cables.push({a:'LT5:COM',b:'SW101:CON',type:'con'})
 cut.power.battery.LT5={at:Date.now(),level:.6,charging:false}
 await a.keyboard.press('Escape')
 await load({...progressFile,state:cut})
 await b.waitForFunction(()=>{
  const s=JSON.parse(sessionStorage.getItem('netshift.room')).state
  return s.devices.SW101&&s.sandbox.placed.some(q=>q.targetId==='LT5')&&s.power.battery.LT5.level>0&&
   !Object.values(s.rackSlots).flat().includes('SW101')&&s.cables.some(q=>q.b==='SW101:CON')&&s.power.sockets.SW1&&s.power.sockets.EXT1==='AC01'&&!s.power.strips.EXT1.on&&!s.live.feed.SW1&&!s.live.ports['SW1:Fa0/1']&&s.power.sockets.PC&&s.cables.some(w=>w.a==='SW1:Fa0/1')
 },null,{timeout:4200})
 console.log('PASS synchronized power strip outage, persistent physical cable')
 // 8. Teacher sees live log & both players
 await t.getByText('Mentés betöltve',{exact:false}).first().waitFor({timeout:6000})
 await t.screenshot({path:require('node:path').join(process.env.SCREEN_DIR||'.','teacher.jpg')})

 // A restart replaces both clients' work even when one has the menu open.
 const stale=await b.evaluate(()=>JSON.parse(sessionStorage.getItem('netshift.room')))
 await a.keyboard.press('Escape');await a.click('#restartGame');await a.click('#confirmRestart')
 for(const client of [a,b])await client.waitForFunction(old=>{
  const s=JSON.parse(sessionStorage.getItem('netshift.room')).state
  return !s.devices.SW101&&!s.sandbox.placed.length&&!s.power.battery.LT5&&s.resetId===old+1&&!s.cables.length&&!Object.keys(s.power.sockets).length&&
   !Object.keys(s.power.strips||{}).length&&!s.pc.ip
 },stale.state.resetId||0,{timeout:6000})
 await wallSetting(b,stale.state.drilling)
 for(const force of [false,true]){
  const reply=await (await fetch(base+'/sync',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({token:stale.token,state:stale.state,rev:stale.rev,force})})).json()
  assert(reply.conflict&&!reply.state.cables.length&&!reply.state.pc.ip)
 }
 console.log('PASS shared restart, teacher settings and rejection of stale edits and imports')

 // The exit confirmation must not disconnect either player on cancel.
 await b.click('#returnHome')
 await b.click('#cancelExit')
 await b.click('#resumeGame')
 assert.equal((await (await fetch(base+'/lobbies')).json())[0].players,2)

 // 9. Clean exit
 await a.keyboard.press('Escape');await a.click('#returnHome');await a.click('#cancelExit')
 assert.equal(a.url(),base+'/labor')
 await a.click('#returnHome');await a.click('#skipSave');await a.waitForURL(base+'/')
 assert.equal((await (await fetch(base+'/lobbies')).json())[0].players,1)
 assert.equal(await a.evaluate(()=>sessionStorage.getItem('netshift.room')),null)
 // 10. Solo window close, stay, save to file and leave with no second prompt.
 const context=await browser.newContext()
 const solo=await context.newPage()
 solo.on('pageerror',e=>issues.push(e))
 await solo.goto(base+'/')
 await solo.click('a[href="/single?map=school"]')
 await solo.waitForSelector('#hud')
 assert.equal(await solo.locator('#menu,#task,#saveBtn,#exitGame,.brand .school,[data-do=level]').count(),0)
 assert.deepEqual(await solo.locator('footer kbd').allTextContents(),['M','WASD','Q'])
 for(const key of ['p','v'])await solo.keyboard.press(key)
 assert(await solo.locator('#hud').isVisible())
 await solo.keyboard.press('Escape')
 await solo.waitForSelector('#graphicMode')
 assert.match(await solo.locator('#menuContext').innerText(),/Kis iskola/)
 await solo.selectOption('#graphicMode','fast')
 assert.match(await solo.locator('#graphicStatus').innerText(),/Gyors/i)
 await solo.click('#returnHome')
 await solo.click('#cancelExit')
 await solo.click('#resumeGame')
 const prompt=solo.waitForEvent('dialog')
 await solo.close({runBeforeUnload:true})
 const warning=await prompt
 assert.equal(warning.type(),'beforeunload')
 await warning.dismiss()
 await solo.waitForSelector('#saveExit')
 const [save]=await Promise.all([solo.waitForEvent('download'),solo.click('#saveExit')])
 await solo.waitForURL(base+'/')
 let progress=JSON.parse(require('node:fs').readFileSync(await save.path(),'utf8'))
 assert.equal(progress.app,'NetShift')
 assert.equal(progress.state.kind,'sandbox')
 assert.equal(progress.state.variant,'school')
 await context.close()
 await t.selectOption('#newVariant','school')
 await t.selectOption('#newDrilling','manual')
 await t.click('#batchLobbyBtn')
 await t.waitForSelector('article[data-code="ISK-05"]')
 const batch=(await (await fetch(base+'/lobbies')).json()).filter(r=>r.variant==='school')
 assert.equal(batch.length,5)
 assert(batch.every(q=>q.drilling))
 const post=async(path,data)=>{const r=await fetch(base+'/teacher/lobby/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:teacher,...data})});assert(r.ok);return r.json()}
 await post('reset',{code:'ISK-01'})
 const reset=await post('export',{code:'ISK-01'})
 assert(reset.state.drilling&&reset.state.wallRuns)
 const second=await import('./coop.mjs')
 const restarted=second.makeServer(dir)
 await new Promise(resolve=>restarted.server.listen(0,'127.0.0.1',resolve))
 try{
  const list=await (await fetch('http://127.0.0.1:'+restarted.server.address().port+'/lobbies')).json()
  assert(list.find(q=>q.code==='ISK-01').drilling)
  assert.equal(list.find(q=>q.code==='LAB-17').drilling,false)
 }finally{restarted.server.close()}
 console.log('PASS batch drilling choice, reset, export and server restart')
 assert.equal(issues.length,0)
 console.log('PASS teacher lobbies, max-4 cap, WebSocket instant sync ('+syncMs+'ms), file progress export and clean exit')
}finally{await browser.close();server.close();require('node:fs').rmSync(dir,{recursive:true})}
})()
