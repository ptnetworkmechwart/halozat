// Run with node preview.cjs playEquipment.cjs. Only the test bundle exposes the scene.
const assert=require('node:assert/strict'),issues=[]
page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|context lost|shader error/i.test(e.text()))issues.push(e.text())})
const fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'visual-test',setup(b){
 b.onLoad({filter:/app\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8')+'\nwindow.lab={room,refresh,get s(){return s}}'}))
 b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,','return {notebooks,monitors,prtGroups,prtSheets,handPage,pcGroups,position,pose,')}))
 }
}]})
const html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
await page.addInitScript(m=>localStorage.setItem('netshift.graphics',m),'detail')
const {createSlot}=await import('./scenarios.js')
const {initPower,patch}=await import('./physical.js')
const {rackSlots,cabinetState,printerConf}=await import('./sim.js')
const state=createSlot('empty')
rackSlots(state);cabinetState(state);initPower(state,true)
assert.equal(patch(state,'LT2:COM','SW1:CON','con'),'')
printerConf(state,'PRT1').paper=17
;(await import('./paper.js')).issueSheet(state,'PRT1',{id:1,title:'Tesztoldal',body:'Hálózati nyomtatás',from:'PC-01'})
await page.addInitScript(s=>localStorage.setItem('netshift.hu.v1',JSON.stringify({states:[s,s,s],slot:'empty',extra:{empty:s}})),state)
await page.reload({timeout:90000})
await page.click('[data-do=level][data-n=empty]',{timeout:90000})
await page.waitForFunction(()=>lab.room.monitors.find(m=>m.id==='PC').desktop)
const status=()=>page.evaluate(()=>{
 const r=lab.room,screen=id=>r.monitors.find(m=>m.id===id),pc=screen('PC')
 const p=r.prtGroups.PRT1.userData
 return [pc.lcd.emissiveMap===pc.desktop,!!r.pcGroups[0].userData.running,screen('LT2').info.line,
  p.lcd,p.remaining,r.notebooks[0].caps.visible]
})
assert.deepEqual(await status(),[true,true,'COM1  →  SW1','paper',17,false])
for(const mode of ['fast','auto','detail']){
 await page.keyboard.press('Escape')
 await page.selectOption('#graphicMode',mode)
 await page.click('#resumeGame')
 await page.waitForTimeout(300)
 assert.equal((await status()).at(-1),mode!=='detail')
}
await page.evaluate(()=>lab.room.restore({x:-3.87,z:-2.14,yaw:1.35,pitch:-.546,y:0}))
await page.waitForSelector('.mark:visible[data-target="PRT1"]',{timeout:4400})
await page.keyboard.press('e')
await page.click('#takeSheet',{timeout:5000})
await page.waitForFunction(()=>lab.room.handPage.visible&&!lab.room.prtSheets.PRT1.visible)
assert.equal((await status())[3],'offline')
await page.evaluate(()=>{lab.s.clients.PRT1.paper=0;lab.refresh()})
assert.deepEqual((await status()).slice(3,5),['empty',0])
await page.evaluate(()=>{
 delete lab.s.power.sockets.PC
 delete lab.s.power.sockets.PRT1
 lab.refresh()
})
await page.waitForFunction(()=>lab.room.monitors.find(m=>m.id==='PC').drawn==='off',null,{timeout:4000})
assert.deepEqual((await status()).slice(0,4),[false,false,'COM1  →  SW1','off'])
assert.deepEqual(issues,[])
console.log('PASS detailed screens, keyboard mode changes, live printer tray and paper count')
