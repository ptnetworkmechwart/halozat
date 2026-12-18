// Test-only hooks, injected by Playwright. No camera or state hooks ship.
const assert=require('node:assert/strict'),fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'lab-ui-test',
 setup(b){b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 window.testLab={position,restore,stations,available,placement,animCables,liveTrail,hand,renderer}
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
 ;(await import('./physical.js')).initPower(lab,true)
 if(slot==='empty')lab.wallRuns.F1=(await import('./wall.js')).finishedRun()
 if(wr)lab.cabinet={WR1:'placed',PH1:'cabinet',PH2:'cabinet',AP1:'placed',AP2:'placed'}
 await page.evaluate(({lab,slot})=>sessionStorage.setItem('lab-seed',JSON.stringify({states:[lab,lab,lab],slot,extra:{[slot]:lab}})),{lab,slot})
 await page.reload();await click('[data-do=level][data-n='+slot+']')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('netshift.hu.v1')).slot),slot)
}
async function carried(source){
 await page.waitForFunction(source=>testLab.liveTrail.visible&&testLab.hand.visible&&document.getElementById('carryBar').textContent.includes(source)&&document.getElementById('cabinet').hidden,source,{timeout:3400})
}
async function connected(a,b){
 await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
 assert(await page.evaluate(([a,b])=>{
  const d=JSON.parse(localStorage.getItem('netshift.hu.v1'))
  return d.extra[d.slot].cables.some(w=>w.a===a&&w.b===b||w.b===a&&w.a===b)&&!testLab.hand.visible
 },[a,b]))
}
await load('empty')
await aim('rack');await key('q')
await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('world'),null,{timeout:2200})
const before=await page.evaluate(()=>testLab.position().yaw)
await page.mouse.move(555,330,{steps:3})
await page.waitForFunction(before=>testLab.position().yaw!==before,before,{timeout:2000})
await aim('rack');await jack('SW1:Fa0/4')
await key('Escape');await page.waitForSelector('#resumeGame')
await click('#returnHome');await click('#cancelExit');await click('#resumeGame')
assert(await page.locator('#cabinet').isVisible())
await key('q');await carried('SW1 Fa0/4')
await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('world'),null,{timeout:2200})
await aim('rack');await key('q');await carried('SW1 Fa0/4')
await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('world'),null,{timeout:2200})
await aim('PC');await click('#sockDirectPc');await key('Escape')
await connected('PP:01','SW1:Fa0/4')
await aim('rack');await jack('SW1:Fa0/4');await click('#cancel');await key('q')
await connected('PP:01','SW1:Fa0/4')
await aim('rack');await jack('SW1:Fa0/4');await click('#leaveRack');await carried('PC-01')
await aim('rack');await jack('SW1:Fa0/5');await key('q')
await connected('PP:01','SW1:Fa0/5')
await aim('rack');await key('3');await jack('R1:CON');await key('q');await carried('R1 CON')
await aim('LT1');await click('#sockMain');await key('Escape');await connected('R1:CON','LT1:COM')
await aim('LT1');let cli=page.locator('[data-cli=LT1]')
for(let cmd of ['en','conf t','int g0/0','ip add 10.77.0.1 255.255.255.0','no shut','do sh ip int br']){
 await cli.fill(cmd);await key('Enter')
}
assert.match(await page.locator('.cliShell').innerText(),/Gi0\/0 +10.77.0.1/)
await key('Escape')
await aim('rack2');await jack('SW3:Fa0/1');await key('q');await carried('SW3 Fa0/1')
await key('q');assert(await page.locator('#carryBar').isHidden())
await aim('rack');await jack('SW1:Fa0/10');await key('q');await carried('SW1 Fa0/10')
await aim('ADMIN_F');await click('[data-riser="WA:A1"]');await shot('admin-ports')
assert(await page.evaluate(()=>{
 const cell=document.querySelector('[data-riser="WA:A1"]').closest('.awCell')
 const bounds=q=>cell.querySelector(q).getBoundingClientRect()
 return cell.classList.contains('wait')&&!cell.querySelector('.lit')&&bounds('.plugBody').top>=bounds('.rjSocket').top&&bounds('.plugBody').bottom<=bounds('.awMeta').top
}))
await click('[data-unriser="WA:A1"]');await key('Escape')
await aim('PC')
for(let [width,height] of [[1440,900],[1280,720],[1024,600],[800,480],[640,420],[390,640],[844,390]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(210)
 let state=await page.evaluate(()=>{
  let box=s=>document.querySelector(s).getBoundingClientRect()
  let d=box('.winDesktop'),t=box('.winTaskbar'),icons=[...document.querySelectorAll('.winIcon')].map(e=>e.getBoundingClientRect())
  return [icons.length,icons.every(i=>i.left>=d.left&&i.top>=d.top&&i.right<=d.right&&i.bottom<=t.top&&i.width>0),new Set(icons.map(i=>i.y)).size]
 })
 assert.deepEqual(state,[6,true,width>615?1:2])
 for(let tab of ['cmd','browser','print','lan','wifi','v6']){
  await click('.winTask[data-n='+tab+']')
  const fits=await page.evaluate(()=>{
   let r=document.querySelector('.winApp').getBoundingClientRect(),t=document.querySelector('.winTaskbar').getBoundingClientRect()
   return r.right<=innerWidth&&r.left>=0&&r.top>0&&r.bottom<=t.top&&r.height>0
  })
  assert(fits,tab+' '+width)
 }
 await click('.winX')
}
await page.setViewportSize({width:1152,height:720})
await page.emulateMedia({reducedMotion:'reduce'})
await load('empty',true)
await aim('rack');await jack('SW1:Fa0/13');await key('q');await carried('SW1 Fa0/13')
await aim('WR1');assert.equal(await page.locator('[data-wrport]').count(),5)
await click('[data-wrport=LAN3]');await click('#sockMain');await key('Escape')
await connected('SW1:Fa0/13','WR1:LAN3')
await aim('WR1');await click('#wrPorts');await click('[data-wrport=LAN3]');await shot('wr-ports')
await click('#unplugMain');assert(await page.locator('#unplugMain').isHidden())
await key('Escape')
await page.emulateMedia({reducedMotion:'no-preference'})
await load('site2')
await aim('rack');await key('4');await jack('R1:Se0/0/0');await key('q');await carried('R1 Se0/0/0')
await page.evaluate(()=>testLab.restore({x:15,y:0,z:3.85,pitch:-.72,yaw:1.55}))
await page.waitForTimeout(500);await shot('yard-carry')
await aim('rack2');await jack('R2:Se0/0/0');await key('q')
await connected('R1:Se0/0/0','R2:Se0/0/0')
await page.evaluate(()=>testLab.restore({x:15,y:0,z:3.95,pitch:-.71,yaw:1.55}))
await page.waitForTimeout(650);await shot('yard-fixed')
await key('m');await shot('site-map');await key('Escape')
// The browser may refuse to lock after many switches. Q must still allow looking.
await aim('rack')
await page.evaluate(()=>{document.getElementById('world').requestPointerLock=()=>Promise.reject(new DOMException('Rate limit','NotAllowedError'))})
await key('q')
const unlockedYaw=await page.evaluate(()=>testLab.position().yaw)
await page.mouse.move(410,290,{steps:3})
await page.waitForFunction(yaw=>testLab.position().yaw!==yaw,unlockedYaw,{timeout:2000})
console.log('PASS rack Esc menu, cancel, Q, back, reconnect, explicit cancel, PC, COM, IOS, upstairs, Q, admin outlets, WR1 LAN, reduced motion, serial WAN, 7 desktop sizes and all 6 apps')
