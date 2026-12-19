// Test-only hooks, injected by Playwright. No camera or state hooks ship.
const assert=require('node:assert/strict'),fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'lab-ui-test',
 setup(b){
 b.onLoad({filter:/outlets3d\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {add,rack,sync,hit,','return {targets,add,rack,sync,hit,')}))
 b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 const aimWall=buildWall.aim
 buildWall.aim=(key,r,room)=>{
  const aim=aimWall(key,r,room)
  window.wallRun=r
  window.targetInfo=aim
  return aim
 }
 window.testLab={target,outlets,probe:()=>({pos:position(),placeKind,ghostPos}),position,restore,stations,available,placement,animCables,liveTrail,hand,renderer,move,collide,deskPages,handPage,prtSheets}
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
await aim('PC20');await key('q')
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
 await page.evaluate(id=>{
  const q=testLab.outlets.targets.get(id==='AP3'?'AC22':'AC52')
  testLab.restore({x:q.pos.x+Math.sin(q.ry)*1.06,z:q.pos.z+Math.cos(q.ry)*1.06,y:0,yaw:q.ry,pitch:Math.atan2(q.pos.y-1.57,1.06)})
 },id)
 await page.waitForFunction(()=>testLab.target()?.power==='socket',null,{timeout:3500})
 await key('e')
 assert((await flush()).power.sockets[id],id+' cable')
 await page.evaluate(({x,z,yaw})=>testLab.restore({x,z,yaw,y:0,pitch:.53}),{x,z,yaw})
 await page.waitForFunction(id=>testLab.target()?.id===id&&!testLab.target().power,id,{timeout:3500})
 await key('e')
 await page.waitForSelector('#bootPhase',{timeout:3500})
 assert.equal(await page.inputValue('#apRange',{timeout:25000}),'10')
 await page.selectOption('#apBand','5')
 assert.equal(await page.inputValue('#apCh'),'36')
 await key('Escape')
}
await load('empty')
const origin={x:2.27,z:-2.05,y:0,yaw:Math.PI,pitch:-.42}
await page.evaluate(p=>testLab.restore(p),origin)
await page.waitForTimeout(300)
await key('b')
await page.waitForSelector('#wallJob:visible',{timeout:3400})
await page.mouse.wheel(0,90)
await page.waitForFunction(()=>document.querySelector('#wallJob').innerText.includes('F2'),null,{timeout:3500})
await shot('place')
await key('e')
await page.waitForFunction(()=>window.wallRun?.outlet?.room===1,null,{timeout:3500})
assert(await page.locator('#overlay').isHidden())
assert.equal((await flush()).wallRuns.F2.outlet.x,origin.x)
await page.evaluate(()=>{
 window.follow=false
 function aimAtRing(){
  if(window.follow&&window.targetInfo){
   const {position,restore}=testLab
   const goal=targetInfo.path.goal(wallRun)
   const t=goal.point
   // Follow the wall along both faces. Keep the camera inside a walkable
   // part of the current room, including around the rack and the doorway.
   const x=goal.room===1?t.x:Math.max(t.x,3.10),z=goal.room===1?-2.05:.45
   const dx=t.x-x,dz=t.z-z
   restore({x,z,y:0,yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(t.y-1.57,Math.hypot(dx,dz))})
  }
  requestAnimationFrame(aimAtRing)
 }
 aimAtRing()
})
const follow=v=>page.evaluate(v=>window.follow=v,v)
const hold=async(step,condition='done')=>{
 await page.waitForFunction(()=>targetInfo.valid,null,{timeout:4200})
 await page.mouse.down()
 try{
  await page.waitForFunction(({step,condition})=>condition==='part'?wallRun.progress>.36:wallRun.step!==step||wallRun.fault,{step,condition},{timeout:19000}).catch(async e=>{
   console.log(await page.evaluate(()=>[wallRun,testLab.position(),targetInfo.goal,document.querySelector('#wallJob').innerText]))
   await shot('stuck')
   throw e
  })
  if(step===1&&condition==='part')await shot('cutting')
  console.log('stage',step,condition,await page.evaluate(()=>[wallRun.step,wallRun.progress,targetInfo.goal.room]))
 }finally{await page.mouse.up()}
}
await follow(true)
await hold(0)
await follow(false)
await page.mouse.down();await page.waitForTimeout(600);await page.mouse.up()
assert(await page.evaluate(()=>wallRun.step===1&&wallRun.progress<.22))
await follow(true)
await hold(1,'part');await shot('chisel')
await follow(false);await key('q')
const partial=(await flush()).wallRuns.F2
assert(partial.step===1&&partial.progress>.3)
await page.evaluate(p=>testLab.restore(p),origin)
await page.waitForSelector('.mark:visible[data-target="WO:F2"]',{timeout:2600})
await key('e');await follow(true)
await hold(1);await shot('to-panel');await hold(2);await hold(3,'part');await shot('cable')
await hold(3);await hold(4)
const pins=async order=>{
 for(const k of order){
  await page.waitForFunction(()=>targetInfo.valid,null,{timeout:3200})
  await key(k);await page.mouse.click(700,400)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 }
}
await shot('pins')
await pins('72518346')
await follow(false)
assert.equal(await page.evaluate(()=>wallRun.step),9)
await page.waitForTimeout(250);await page.mouse.down();await page.waitForTimeout(300);await page.mouse.up()
assert.equal(await page.evaluate(()=>wallRun.progress),0)
await page.evaluate(()=>testLab.restore({x:4.19,z:.65,y:0,yaw:0,pitch:0}))
// Resume by aiming directly at A2 in the room, without opening the panel window.
await key('q')
await page.evaluate(()=>testLab.restore({x:4.26,z:.65,y:0,yaw:0,pitch:-.17}))
await page.waitForFunction(()=>document.querySelector('.mark')?.innerText.includes('A2'),null,{timeout:3500})
await key('e')
await page.waitForSelector('#wallJob:visible',{timeout:3500})
assert(await page.locator('#overlay').isHidden())
await follow(true)

await pins('72518364')
await hold(10)
assert(await page.evaluate(()=>wallRun.fault))
await page.waitForFunction(()=>document.querySelector('#wallJob').innerText.includes('újrakötése'),null,{timeout:3500})
await shot('tester')
await key('r')
await pins('72518346')
await hold(10);await hold(11)
await follow(false)
assert.equal((await flush()).wallRuns.F2.step,12)
await page.evaluate(p=>testLab.restore(p),origin)
await page.waitForSelector('.mark:visible[data-target="WO:F2"]',{timeout:3500})
await key('e')
await page.waitForSelector('#sockMain',{timeout:3500})
await key('Escape')
assert(await page.locator('#wallJob').isHidden())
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
// Aim at the two different plugs on opposite floors and pause each job.
await load('empty')
for(const [target,keyName,p] of [
 ['RISER_EM','G1',{x:10.72,y:4.1,z:.565,yaw:-Math.PI/2,pitch:Math.atan2(-.61,1.02)}],
 ['RISER_FSZ','G2',{x:3.635,y:0,z:.60,yaw:0,pitch:Math.atan2(-.61,1.04)}]
]){
 await page.evaluate(p=>testLab.restore(p),p)
 await page.waitForSelector('.mark:visible[data-target="'+target+'"]',{timeout:4400})
 await shot('aim-'+keyName)
 assert.match(await page.locator('.mark:visible').first().innerText(),new RegExp(keyName+' ·','i'))
 await key('e')
 await page.waitForFunction(()=>window.targetInfo?.valid&&wallRun.step===0,null,{timeout:4200})
 assert(await page.locator('#overlay').isHidden())
 await page.mouse.down()
 await page.waitForFunction(()=>wallRun.step===1,null,{timeout:6000})
 await page.mouse.up()
 await shot('cut-'+keyName)
 await key('q')
 const progress=(await flush()).wallRuns
 assert.equal(progress[keyName].startDown,target==='RISER_FSZ')
 assert.equal(progress[keyName].step,1)
 if(keyName==='G1')assert(!progress.G2)
 else assert.equal(progress.G1.step,1)
}
console.log('PASS 3D selection of G1 upstairs and G2 downstairs, independent saved progress')
