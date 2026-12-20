// Start the real lobby and four independent browser sessions.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'class-'))
 const {server,teacher,createLobby}= (await import('./coop.mjs')).makeServer(folder)
 createLobby('LAB-01');createLobby('LAB-02','Második csapat','school')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const base='http://127.0.0.1:'+server.address().port
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 async function visit(url){
  const p=await b.newPage({viewport:{width:1366,height:850}})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>{errors.push(e);console.log(String(e).slice(0,200))})
  p.on('dialog',d=>d.accept())
  await p.goto(base+url)
  return p
 }
 async function picture(p,name){
  if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,name+'.jpg'),quality:92})
 }
 try{
  const t=await visit('/tanar')
  await t.fill('#secret',teacher);await t.click('#tLoginBtn')
  await t.waitForSelector('#teams input')
  for(const node of await t.locator('#teams input').all())await node.check()
  const group=[]
  for(const name of ['Anna','Bence','Csilla','Dávid']){
   const p=await visit('/')
   await p.fill('#player',name);await p.fill('#code','LAB-01');await p.click('#joinBtn')
   await p.waitForURL('**/labor');await p.waitForSelector('#hud')
   group.push(p)
  }
  await t.click('#beginRound')
  await t.waitForFunction(()=>document.querySelector('#roundError').innerText||document.querySelectorAll('#ranking>div').length===2)
  assert.equal(await t.innerText('#roundError'),'')
  for(const p of group){
   await p.waitForSelector('#shiftBadge')
   await p.keyboard.press('j');await p.waitForSelector('[data-tip=power]')
   await p.locator('[data-role]').nth(group.indexOf(p)).click()
   await p.waitForFunction(()=>document.querySelectorAll('[data-role]:disabled').length>0)
  }
  const [a,z]=group
  await a.waitForFunction(()=>document.querySelectorAll('[data-role]:disabled').length===4)
  await a.fill('#shiftNote','Megnézem a nyomtatót.');await a.press('#shiftNote','Enter')
  await z.waitForSelector('.jobMemo')
  await z.click('[data-tip=power]')
  await a.waitForSelector('.jobHint')
  await a.locator('#shiftBody').evaluate(o=>o.scrollTop=0)
  await picture(a,'team')
  await t.selectOption('#fault','wan');await t.click('#sendFault')
  await a.waitForSelector('[data-tip=wan]',{state:'attached'})
  await t.locator('#roundPanel').evaluate(o=>o.scrollIntoView({block:'center'}))
  await picture(t,'ranking')
  const download=t.waitForEvent('download')
  await t.click('#report')
  const report=fs.readFileSync(await (await download).path(),'utf8')
  assert(report.includes('Megnézem a nyomtatót.')&&report.includes('LAB-02'))
  await t.click('#endRound')
  for(const p of group)await p.waitForSelector('#shiftBadge',{state:'hidden'})
  assert.deepEqual(errors,[])
  console.log('PASS four players, two teams, simultaneous start, roles, hint, live fault, report and restore')
 }finally{await b.close();server.closeAllConnections();server.close()}
})()
