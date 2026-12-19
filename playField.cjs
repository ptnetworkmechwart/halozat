// Camera and simulated time controls are only added to this test bundle.
const assert=require('node:assert/strict'),fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'field-test',setup(b){
  b.onLoad({filter:/app\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8')+
   '\nwindow.lab={room,get s(){return s},tick(ms){const before=Date.now();Date.now=()=>before+ms;refresh()}}'}))
  b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,','return {stations,position,pose,')}))
  b.onLoad({filter:/outlets3d\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {add,rack,sync,hit,','return {targets,sources,add,rack,sync,hit,')}))
 }
}]})
const html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
const key=k=>page.keyboard.press(k),click=q=>page.locator(q).first().click({timeout:4200})
const get=()=>page.evaluate(()=>lab.s)
async function place(keyName,x,z=-1.52){
 await key(keyName)
 await page.evaluate(p=>lab.room.restore(p),{x,z,y:0,yaw:0,pitch:keyName==='l'?-.92:-.57})
 await page.waitForTimeout(540)
 const point=await page.evaluate(()=>lab.room.placementPoint())
 if(!point)await shot('field-fail')
 assert(point,'placement '+x)
 await key('e')
}
async function aim(id){
 await page.evaluate(id=>{
  const r=lab.room,pt=r.stations.find(t=>t.id===id)||r.outlets.targets.get(id)?.pos||r.outlets.sources.get(id)?.pos
  for(const d of [1.12,.92,.72,1.3])for(let i=0;i<32;i++){
   const yaw=(r.outlets.targets.get(id)?.ry||0)+i*Math.PI/16,x=pt.x+Math.sin(yaw)*d,z=pt.z+Math.cos(yaw)*d
   r.restore({x,z,y:0,yaw,pitch:Math.atan2(pt.y-1.57,d)})
   if(Math.hypot(r.position().x-x,r.position().z-z)<.001)return
  }
  throw Error('Cannot reach '+id)
 },id)
 await page.waitForTimeout(420)
 const got=await page.evaluate(()=>lab.room.target()?.id)
 if(got!==id)await shot('field-fail')
 assert.equal(got,id)
}
await page.reload();await click('[data-do=level][data-n=empty]')
await key('n');await key('q')
assert(!(await get()).devices.SW101)
await place('n',-2.06)
await place('h',-.93)
await aim('SW101');await shot('mini-model')
assert(!(await get()).live.feed.SW101)
assert(!(await get()).live.feed.LT5)
await key('e');await shot('mini-front')
assert.equal(await page.locator('[data-mini]').count(),11)
await key('q')
await aim('SW101');await key('g');await aim('AC11');await key('e')
assert((await get()).live.boot.SW101)
await place('l',1.45,-1.62)
await aim('EXT1');await key('g');await aim('AC12');await key('e')
await aim('LT5');await key('g');await aim('EXT1.2');await key('e')
assert((await get()).power.battery.LT5.charging)
await page.evaluate(()=>{lab.tick(350);lab.tick(45000)})
await aim('EXT1.2');await key('e');await key('q')
await aim('SW101');await key('e');await click('[data-mini="SW101:CON"]')
await aim('LT5');await key('e');await click('#sockMain');await key('q')
await aim('LT5');await key('e')
assert(!(await get()).power.sockets.LT5)
assert.equal((await get()).power.battery.LT5.charging,false)
const term=page.locator('input[data-cli]')
for(const cmd of ['en','conf t','vlan 20','exit','int fa0/1','switchport mode access','switchport access vlan 20','end','show vlan brief']){
 await term.fill(cmd,{timeout:3500});await term.press('Enter')
}
await shot('mini-console')
assert.equal((await get()).devices.SW101.ports['Fa0/1'].access,20)
await key('Escape')
await aim('SW101');await key('e');await click('[data-mini="SW101:Fa0/1"]')
await aim('PC');await key('e');await click('#sockDirectPc');await key('q')
assert((await get()).cables.some(w=>w.a==='SW101:Fa0/1'&&w.b==='PP:01'))
await aim('SW101');await shot('mini-connected');await key('e');await shot('mini-wired');await key('q')
await key('m');await shot('mini-board');await key('q')
await aim('LT5');await key('v')
assert(await page.isHidden('#placeBar'))
await key('e');await click('#mobileCom');await click('#unplugMain');await key('q')
await aim('LT5');await place('v',9.94)
assert.equal((await get()).sandbox.placed.find(q=>q.targetId==='LT5').x,9.94)
await page.reload();await click('[data-do=level][data-n=empty]')
assert.equal((await get()).devices.SW101.ports['Fa0/1'].access,20)
assert.equal((await get()).sandbox.placed.find(q=>q.targetId==='LT5').room,2)
await key('Escape');await click('#restartGame');await click('#confirmRestart')
assert(!(await get()).devices.SW101)
assert.deepEqual((await get()).sandbox.placed,[])
assert.deepEqual((await get()).power.battery,{})
console.log('PASS 3D field kit placement, charge, console, VLAN, PC, topology and transport')
