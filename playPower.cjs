// Camera placement is exposed only in this test build.
const assert=require('node:assert/strict'),fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'power-check',
 setup(b){
 b.onLoad({filter:/outlets3d\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {add,rack,sync,hit,', 'return {units,targets,sources,motion,add,rack,sync,hit,')}))
 b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 window.sceneTest={position,restore,stations,available,target,outlets,placementPoint:()=>ghostPos,check(){
  const initial=position(),miss=[]
  for(const u of outlets.targets.values()){
   let found=false
   const y=u.room===3?4.1:0
   for(const d of [1.12,1.33,.91,.72,.51])for(let i=0;i<32&&!found;i++){
    const yaw=(u.ry||0)+i*Math.PI/16,x=u.pos.x+d*Math.sin(yaw),z=u.pos.z+d*Math.cos(yaw)
    const region=y?3:z>=wallZ?(site2Mode&&x>=18.2?5:schoolMode&&x>=5.95?4:0):x>=5.95?2:1
    if(region!==u.room||Math.abs(Math.atan2(u.pos.y-1.57-y,d))>1.37)continue
    restore({x,z,y,yaw,pitch:0})
    if(Math.hypot(pos.x-x,pos.z-z)>.001)continue
    const eye=new V(x,y+1.57,z)
    const hit=outlets.hit(eye,u.pos.clone().sub(eye).normalize(),region);found=hit?.id===u.id&&hit.power==='socket'
   }
   if(!found)miss.push([u.id,u.pos.toArray()])
  }
  restore(initial)
  return miss
 }}
 return {position,pose,`)}))}
}]})
const html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
const key=k=>page.keyboard.press(k),click=q=>page.locator(q).first().click({timeout:4200})
const saveState=()=>page.evaluate(()=>{
 window.dispatchEvent(new Event('pagehide'))
 return JSON.parse(localStorage.getItem('netshift.hu.v1')).extra.empty
})
async function look(x,z,yaw,pitch,id){
 await page.evaluate(p=>sceneTest.restore(p),{x,z,yaw,pitch,y:0})
 await page.waitForSelector('.mark:visible[data-target="'+id+'"]',{timeout:4400})
 await page.waitForTimeout(300)
}
async function aim(id,kind='socket'){
 const p=await page.evaluate(([id,kind])=>{
  const t=sceneTest
  const obj=kind==='device'?t.stations.find(s=>s.id===id):kind==='socket'?t.outlets.targets.get(id):t.outlets.sources.get(id)
  const pt=kind==='device'?obj:obj.pos,y=obj.room===3?4.1:0
  for(const d of [1.2,1.08,.88,.68,1.31])for(let i=0;i<32;i++){
   const yaw=(obj.ry||0)+i*Math.PI/16,x=pt.x+Math.sin(yaw)*d,z=pt.z+Math.cos(yaw)*d
   const pitch=Math.atan2(pt.y-1.57-y,d)
   t.restore({x,z,y,yaw,pitch})
   if(Math.hypot(t.position().x-x,t.position().z-z)<.001)return t.position()
  }
  throw Error('Unreachable '+id)
 },[id,kind])
 await page.waitForTimeout(300)
 const q=await page.evaluate(()=>sceneTest.target())
 if(q?.id!==id||kind!=='device'&&q?.power!==kind)console.log('aim failed',id,p,q)
 assert.equal(q?.id,id)
 if(kind!=='device')assert.equal(q.power,kind)
}
const hand=()=>page.evaluate(()=>sceneTest.outlets.motion.held)
await page.reload();await click('[data-do=level][data-n=empty]')
assert.deepEqual((await saveState()).power.sockets,{})
assert.deepEqual(await page.evaluate(()=>sceneTest.check()),[])
await aim('AC11')
await shot('power-off')
await key('g')
assert.equal(await hand(),null)
assert.equal(await page.evaluate(()=>sceneTest.target()?.power),'socket')
await key('e')
assert(!(await saveState()).power.sockets.PC2)
assert.deepEqual(await page.evaluate(()=>[...sceneTest.outlets.targets.values()].filter(q=>q.room===1).map(q=>q.id)),['AC11','AC12'])
await aim('PC2','device');await shot('desk-no-outlet')
await key('g');await key('e')
assert.equal(await hand(),'PC2')
assert(!(await saveState()).power.sockets.PC2)
await key('q')
await aim('PRT1','device');await key('g')
assert.equal(await hand(),'PRT1')
await page.waitForTimeout(530);await shot('cord-held')
const len=await page.evaluate(()=>sceneTest.outlets.length)
await aim('AC11')
assert(Math.abs(len-await page.evaluate(()=>sceneTest.outlets.length))>.02)
await shot('cord-ready');await key('e')
let s=await saveState()
assert(s.power.sockets.PRT1==='AC11'&&s.live.boot.PRT1)
await page.waitForTimeout(550);await shot('power-in')
await key('e');assert.equal(await hand(),'PRT1')
await key('q');assert(!(await saveState()).power.sockets.PRT1)
console.log('PASS isolated pickup, moving cable, physical insertion, disconnection and Q')
await look(1.99,3.12,0,0,'rack')
await key('e');await click('[data-mains=R1]')
assert.equal(await hand(),'R1')
assert(!(await saveState()).power.sockets.R1)
await page.waitForTimeout(450);await shot('rack-grip')
await aim('AC01');await shot('rack-outlets');await key('e')
assert((await saveState()).live.boot.R1)
console.log('PASS rack device to 3D outlet')
await look(-.86,4.23,0,-.55,'box0');await key('e')
await click('[data-do=strip]')
await page.evaluate(()=>sceneTest.restore({x:-2.06,y:0,z:-1.64,yaw:0,pitch:-.92}))
await page.waitForTimeout(420)
assert(await page.evaluate(()=>sceneTest.placementPoint()))
await key('e')
assert((await saveState()).power.strips.EXT1)
await aim('EXT1','strip');await key('g')
assert.equal(await hand(),'EXT1')
await page.waitForTimeout(460);await shot('strip-lead')
await aim('EXT1.3');await key('e');assert.equal(await hand(),'EXT1')
await aim('AC11');await shot('strip-wall');await key('e')
assert.equal((await saveState()).power.sockets.EXT1,'AC11')
for(const [id,n] of [['PC2',1],['PC',2]]){
 await aim(id,'device');await key('g')
 assert.equal(await hand(),id)
 if(n===2){await aim('EXT1.1');await key('e');assert.equal(await hand(),id)}
 await aim('EXT1.'+n);await shot('strip-aim');await key('e')
 assert((await saveState()).live.boot[id])
}
await page.waitForTimeout(500);await shot('strip-on')
await key('r')
s=await saveState()
assert(!s.live.boot.PC&&!s.live.boot.PC2&&!s.power.strips.EXT1.on&&s.live.boot.R1)
await key('r');assert((await saveState()).live.boot.PC2)
const floorAt=async(x,z=-1.64)=>{
 await page.evaluate(p=>sceneTest.restore(p),{x,z,y:0,yaw:0,pitch:-.92})
 await page.waitForTimeout(430)
}
const beforeMove=(await saveState()).power
await aim('EXT1','strip');await key('v')
await floorAt(3.8)
await key('e')
assert.deepEqual((await saveState()).power,beforeMove)
assert.match(await page.textContent('#toast'),/rövid/)
await floorAt(-1.85)
await key('q')
assert.deepEqual((await saveState()).power,beforeMove)
await aim('EXT1','strip');await key('v');await key('r')
await floorAt(-1.85)
await shot('strip-move')
await key('e')
const moved=await saveState()
assert.equal(moved.power.strips.EXT1.x,-1.85)
assert.equal(moved.power.strips.EXT1.ry,Math.PI/2)
assert(moved.power.strips.EXT1.on&&moved.live.feed.PC&&moved.live.feed.PC2)
assert.deepEqual(moved.power.sockets,beforeMove.sockets)
console.log('PASS connected strip move, reach limit, cancel and rotation')
await page.reload();await click('[data-do=level][data-n=empty]')
s=await saveState()
assert.equal(s.power.sockets.PC,'EXT1.2')
await aim('AC11');await key('e')
s=await saveState()
assert(!s.power.sockets.EXT1&&!s.live.feed.PC2&&!s.live.feed.PC)
await key('q')
await aim('EXT1','strip');await key('x')
assert((await saveState()).power.strips.EXT1)
for(const keyName of ['EXT1.1','EXT1.2']){
 await aim(keyName);await key('e');await key('q')
}
await aim('EXT1','strip');await key('x')
assert(!(await saveState()).power.strips.EXT1)
await aim('PC2','device');await key('g')
await page.waitForTimeout(420)
assert.equal(await hand(),'PC2')
await page.evaluate(()=>sceneTest.restore({x:4,y:0,z:-2.3,yaw:0,pitch:0}))
await page.waitForFunction(()=>!sceneTest.outlets.motion.held,null,{timeout:3500})
assert(!(await saveState()).power.sockets.PC2)
console.log('PASS strip packing and cable length limit')
console.log('PASS strip placement, occupied socket, no chaining, simultaneous outage, switch and reload')
await look(3.43,4.65,-Math.PI/2,-.11,'cabinet')
await key('e');await click('[data-cab="charge"][data-id="PH1"]')
assert.equal(await hand(),'PH1')
await aim('AC04');await key('e')
await look(3.43,4.65,-Math.PI/2,-.11,'cabinet')
await key('e')
await page.waitForFunction(()=>parseInt(document.querySelector('[data-charge="PH1"]').innerText)>1,null,{timeout:3500})
await click('[data-cab="takePh"][data-id="PH1"]')
await key('t')
await page.waitForSelector('.iosStatus',{timeout:3500})
assert(!(await saveState()).power.sockets.PH1)
await key('Escape');await key('q')
console.log('PASS cabinet charger, unplugging and portable phone use')
await key('l');await floorAt(-2.06);await key('e')
assert((await saveState()).power.strips.EXT1)
await look(1.99,3.12,0,0,'rack')
await key('e');await key('Escape');await shot('menu-restart')
await click('#restartGame');await key('Escape')
assert(await page.isVisible('#pauseActions'))
assert((await saveState()).power.sockets.R1)
await click('#restartGame');await shot('menu-confirm')
await click('#confirmRestart')
await page.waitForSelector('#gameMenu',{state:'hidden',timeout:4500})
s=await saveState()
assert.deepEqual(s.power.sockets,{})
assert.deepEqual(s.power.strips||{},{})
assert.deepEqual(s.cables,[])
assert(!s.live.feed.R1&&!s.live.boot.R1)
assert(await page.isVisible('#hud'))
assert(!(await page.isVisible('#placeBar')))
assert(!(await page.isVisible('#carryBar')))
assert.equal(await page.evaluate(()=>sceneTest.position().x),.62)
await aim('PC2','device');await key('g')
assert.equal(await hand(),'PC2')
await key('Escape');await click('#restartGame');await click('#confirmRestart')
assert.equal(await hand(),null)
assert.equal(await page.evaluate(()=>sceneTest.outlets.moving),undefined)
assert(await page.isHidden('#carryBar'))
assert.deepEqual((await saveState()).power.sockets,{})
console.log('PASS L placement, cancel restart from rack, reset with loose plug and full reset')
for(const slot of ['school','site2']){
 await key('Escape');await click('#returnHome');await click('#skipSave')
 await click('[data-do=level][data-n='+slot+']')
 assert.deepEqual(await page.evaluate(()=>sceneTest.check()),[])
}
console.log('PASS outlet reach on all three maps')

const {createSlot}=await import('./scenarios.js')
const {initPower}=await import('./physical.js')
const {rackSlots,cabinetState}=await import('./sim.js')
await page.addInitScript(()=>{
 const seed=sessionStorage.getItem('lab-seed')
 if(seed)localStorage.setItem('netshift.hu.v1',seed)
})
for(const slot of ['empty','school','site2']){
 const lab=createSlot(slot)
 rackSlots(lab);cabinetState(lab);initPower(lab,true)
 await page.evaluate(({lab,slot})=>sessionStorage.setItem('lab-seed',JSON.stringify({states:[lab,lab,lab],slot,extra:{[slot]:lab}})),{lab,slot})
 await page.reload();await click('[data-do=level][data-n='+slot+']')
 const faults=await page.evaluate(links=>{
  const {outlets}=sceneTest
  return Object.entries(links).flatMap(([id,plug])=>{
   const error=outlets.canReach(id,plug)
   return error?[[id,plug,error]]:[]
  })
 },lab.power.sockets)
 assert.deepEqual(faults,[],slot+' saved cable reach')
 await key('l');await key('Escape');await click('#restartGame');await click('#confirmRestart')
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('netshift.hu.v1')))
 assert.deepEqual(after.extra[slot].power.sockets,{})
 assert.equal(after.extra[slot].variant,lab.variant)
 assert(!(await page.isVisible('#placeBar')))
}
console.log('PASS migrated fixed outlets and cable lengths on all three maps')
