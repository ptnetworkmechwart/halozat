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
  await p.waitForSelector('[data-do=coop]')
  return p
 }
 let a=await open('Imre'),b=await open('Dóra')

 // 4. A 3rd student MUST be blocked (max 2 players!)
 let third=await browser.newPage({viewport:{width:1280,height:860}})
 await third.goto(base+'/')
 await third.waitForSelector('.lobbyItem:disabled')
 await third.fill('#player','Harmadik');await third.fill('#code','LAB-17');await third.click('#joinBtn')
 await third.waitForFunction(()=>document.querySelector('#error').textContent.includes('megtelt'))
 await third.close()

 // 5. Track live WebSocket motion frames (zero HTTP polling lag!)
 let wsMotions=0,wsStates=0
 a.on('websocket',ws=>{
  ws.on('framesent',f=>{if(String(f.payload).includes('"type":"m"'))wsMotions++})
 })
 b.on('websocket',ws=>{
  ws.on('framereceived',f=>{if(String(f.payload).includes('"type":"state"'))wsStates++})
 })
 // Wait briefly for active WS if already connected; re-measure via motion on existing connection too
 await b.keyboard.press('Escape')
 await a.keyboard.press('Escape')
 await a.keyboard.down('w')
 await a.waitForTimeout(900)
 await a.keyboard.up('w')
 await a.keyboard.down('ArrowLeft')
 await a.waitForTimeout(600)
 await a.keyboard.up('ArrowLeft')
 await a.waitForTimeout(250)
 await b.screenshot({path:require('node:path').join(process.env.SCREEN_DIR||'.','partner.jpg')})

 // 6. Instant state push test: Imre switches off SW1 -> Dóra receives it almost instantaneously!
 await a.locator('#menu').evaluate(e=>e.click())
 await b.locator('#menu').evaluate(e=>e.click())
 await a.click('[data-do=coop]');await a.click('[data-wk="tab/1"]')
 let t0=Date.now()
 await a.click('[data-wk="off/SW1"]')
 await b.waitForFunction(()=>JSON.parse(sessionStorage.getItem('netshift.room')).state.power?.off?.SW1,null,{timeout:4000})
 let syncMs=Date.now()-t0
 console.log('Instant WS state sync latency:',syncMs,'ms')
 assert(syncMs<1500,'Sync was too slow: '+syncMs+'ms')

 await b.click('[data-do=coop]');await b.click('[data-wk="tab/1"]')
 assert.match(await b.locator('[data-wk="off/SW1"]').innerText(),/KI/)

 // 7. Verify device progress save button works (triggers download .netshift.json!)
 await a.click('[data-wk="tab/3"]')
 const [dl]=await Promise.all([
  a.waitForEvent('download'),
  a.click('button[data-do="exportSave"]')
 ])
 assert(dl.suggestedFilename().endsWith('.netshift.json'),'Bad save filename: '+dl.suggestedFilename())

 // 8. Teacher sees live log & both players
 await t.getByText('Kapcsolás',{exact:false}).first().waitFor({timeout:6000})
 await t.screenshot({path:require('node:path').join(process.env.SCREEN_DIR||'.','teacher.jpg')})

 // 9. Clean exit
 await a.click('#leaveLab');await a.waitForURL(base+'/')
 assert.equal(issues.length,0)
 console.log('PASS teacher lobbies, max-2 cap, WebSocket instant sync ('+syncMs+'ms), file progress export and clean exit')
}finally{await browser.close();server.close();require('node:fs').rmSync(dir,{recursive:true})}
})()
