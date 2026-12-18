// Test-only hooks, injected by Playwright. No camera or state hooks ship.
const assert=require('node:assert/strict'),fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'lab-ui-test',
 setup(b){b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 window.testLab={probe:()=>({pos:position(),placeKind,ghostPos}),position,restore,stations,available,placement,animCables,liveTrail,hand,renderer,move,collide,deskPages,handPage,prtSheets}
 return {position,pose,`)}))}
}]})
const html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
const key=k=>page.keyboard.press(k),click=q=>page.locator(q).first().click({timeout:4200})
const jack=p=>click('[data-jack="'+p+'"]')
async function aim(id){
 await page.evaluate(id=>{
  const st=testLab.stations.find(t=>t.id===id&&testLab.available(t)),y=st.room===3?4.1:0
  for(let dist of [1.19,1.31,1,.75])for(let i=0;i<32;i++){
   let yaw=i*Math.PI/16,x=st.x+dist*Math.sin(yaw),z=st.z+dist*Math.cos(yaw)
   testLab.restore({x,z,y,yaw,pitch:Math.atan2(st.y-y-1.57,dist)})
   let p=testLab.position()
   if(Math.hypot(p.x-x,p.z-z)<.001)return
  }
  throw Error('unreachable '+id)
 },id)
 await page.waitForSelector('.mark:visible[data-target="'+id+'"]',{timeout:4400})
 await key('e')
}
// Seed after navigation, so the departing page's autosave cannot overwrite the fixture.
await page.addInitScript(()=>{
 const seed=sessionStorage.getItem('lab-seed')
 if(seed){localStorage.setItem('netshift.hu.v1',seed);sessionStorage.removeItem('lab-seed')}
})
async function load(slot,wr=false){
 const {createSlot}=await import('./scenarios.js')
 const lab=createSlot(slot)
 if(slot==='empty')(await import('./paper.js')).issueSheet(lab,'PRT1',{id:1,title:'tesztlap',body:'Hálózati nyomtatás',from:'PC-01'})
 if(wr)lab.cabinet={WR1:'placed',PH1:'cabinet',PH2:'cabinet',AP1:'placed',AP2:'placed'}
 await page.evaluate(({lab,slot})=>sessionStorage.setItem('lab-seed',JSON.stringify({states:[lab,lab,lab],slot,extra:{[slot]:lab}})),{lab,slot})
 await page.reload();await click('[data-do=level][data-n='+slot+']')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('netshift.hu.v1')).slot),slot)
}
const flush=()=>page.evaluate(()=>{
 window.dispatchEvent(new Event('pagehide'))
 const d=JSON.parse(localStorage.getItem('netshift.hu.v1'))
 return d.extra[d.slot]
})
await load('site2')
const walk=await page.evaluate(()=>{
 const {restore,move,position}=testLab,walk=(key,t)=>{
  for(let i=0;i<t;i++)move(.02,{[key]:true})
  return position()
 }
 restore({x:2.8,z:4.7,y:0,yaw:0,pitch:0})
 const route=[walk('KeyS',55),walk('KeyD',122),walk('KeyW',77),walk('KeyD',205)]
 restore({x:5.22,z:3.5,y:0,yaw:0,pitch:0})
 return {route,wall:walk('KeyD',65)}
})
console.log('Route',walk.route.map(({x,z})=>[x,z]),'east wall',walk.wall.x)
assert(walk.route[3].x>18.8&&walk.wall.x<5.95)
await page.evaluate(()=>testLab.restore({x:1.55,y:0,z:3.42,yaw:3.58,pitch:-.08}))
await page.waitForTimeout(300);await shot('exit')
for(const id of ['rack3','rack4','rack10','rack11','rack5','rack2']){
 await aim(id)
 await click('#rackOptions')
 await click('[data-adddev=router]')
 await click('[data-adddev=switch]')
 await key('q')
 assert.equal((await flush()).rackSlots[id.slice(4)].length,id==='rack2'?5:2)
}
await aim('PC20');await key('Escape')
await key('Escape');await page.selectOption('#graphicMode','fast');await click('#resumeGame')
await key('m');await click('#enlarge')
assert.equal(await page.locator('#boardCanvas').evaluate(c=>c.width),3600)
await shot('topo-zoom');await key('m')
for(const [id,x,z,yaw] of [['AP3',12,-2.03,Math.PI],['AP4',21.32,1.88,-Math.PI/2]]){
 await aim('cabinet');await click('[data-cab="placeDev"][data-id="'+id+'"]')
 await page.evaluate(({x,z,yaw})=>testLab.restore({x,z,yaw,y:0,pitch:.53}),{x,z,yaw})
 await page.waitForFunction(()=>testLab.probe().ghostPos!==null,null,{timeout:4500})
 await key('e')
 assert.equal((await flush()).cabinet[id],'placed')
 await page.waitForSelector('.mark:visible[data-target="'+id+'"]',{timeout:4400})
 await key('e')
 assert.equal(await page.inputValue('#apRange',{timeout:3600}),'10')
 await key('Escape')
}
await load('empty')
await aim('WO:F2')
const work=op=>click('[data-work="'+op+'"]')
await work('mark');await work('back')
assert.equal((await flush()).wallRuns.F2.step,1)
await aim('WO:F2')
for(const step of ['drill0','drill1','chase0','chase1','chase2','tube','pull'])await work(step)
await shot('wall-install')
for(const pin of '0123456701234576')await work(pin)
await work('test')
assert(await page.locator('.wireTest.bad').isVisible())
await work('redo1')
for(const pin of '01234567')await work(pin)
await work('test');await work('finish');await shot('wall-success')
await work('back');await key('Escape')
assert.equal((await flush()).wallRuns.F2.step,12)
await aim('ADMIN_F');assert(await page.locator('[data-riser="WA:A2"]').isVisible())
await key('Escape')
await aim('PRT1')
assert.match(await page.locator('.paperViewer').innerText(),/tesztlap/)
await click('#takeSheet')
assert(await page.evaluate(()=>testLab.handPage.visible&&!testLab.prtSheets.PRT1.visible))
await shot('holding')
await aim('PC17')
assert(await page.evaluate(()=>testLab.deskPages[16].visible))
await shot('desk')
await aim('PC17');await click('#takeSheet');await aim('bin3')
assert.deepEqual((await flush()).sheets,{})
console.log('PASS walk through south door, 6 rack expansions, AP3 and AP4, high-res topology, installation and physical prints')
