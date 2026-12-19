const assert=require('node:assert/strict')
const key=k=>page.keyboard.press(k),click=q=>page.locator(q).click({timeout:5000})
const saveState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('netshift.hu.v1')))
await page.setViewportSize({width:900,height:600})
await key('Escape')
assert.equal(await page.locator('[data-do=level]').count(),3)
for(const [slot,name] of [['school','Kis iskola'],['site2','Két telephely'],['empty','Kis labor']]){
 await click('[data-do=level][data-n='+slot+']')
 assert.equal((await saveState()).slot,slot)
 assert.equal(await page.locator('[data-do=level]').count(),0)
 assert.equal(await page.locator('footer kbd:visible').count(),3)
 await key('Escape')
 await page.waitForSelector('#menuLoad',{timeout:3500})
 assert((await page.locator('#menuContext').textContent()).includes(name))
 if(slot==='school'){
  await shot('menu-school')
  await page.setInputFiles('#progressFile',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await page.waitForSelector('#menuStatus.error')
  assert.equal((await saveState()).slot,slot)
  const {createSlot}=await import('./scenarios.js')
  const state=createSlot('school')
  state.power={breaker:{1:'trip'}}
  state.pc.ip='10.1.1.2'
  await page.setInputFiles('#progressFile',{name:'school.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({state}))})
  await page.waitForSelector('#gameMenu',{state:'hidden',timeout:3500})
  assert.equal((await saveState()).extra.school.pc.ip,state.pc.ip)
  assert.deepEqual((await saveState()).extra.school.power,{sockets:{},breaker:{},battery:{}})
  await key('Escape')
 }
 if(slot==='empty'){
  await click('#restartGame')
  await click('#confirmRestart')
  await page.waitForSelector('#gameMenu',{state:'hidden',timeout:3500})
  assert.equal((await saveState()).extra.school.pc.ip,'10.1.1.2')
  await key('Escape')
 }
 await click('#returnHome')
 await click('#skipSave')
 await page.waitForSelector('[data-do=level]')
}
assert.equal((await saveState()).extra.school.pc.ip,'10.1.1.2')
console.log('PASS offline start, all maps, small screen, file loading and separate saves')
