// Test-only camera placements. The shipped game has no teleport test hooks.
const assert=require('node:assert/strict')
const fs=require('node:fs'),url=page.url()
let testCode=(await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'test-camera',
 setup(build){build.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 window.testLab={position,restore,stations,available,collide,check(st){
   let saved=position(),y=st.room===3?4.1:0
   for(let r of [1.12,1.31,.84,.59,.42])for(let i=0;i<32;i++){
    let yaw=i*Math.PI/16,x=st.x+r*Math.sin(yaw),z=st.z+r*Math.cos(yaw)
    restore({x,y,z,yaw,pitch:Math.atan2(st.y-y-1.57,r)})
    let region=y?3:z>=wallZ?0:x>=5.95?2:1
    if(region===st.room&&Math.abs(pos.x-x)<.001&&Math.abs(pos.z-z)<.001){
     let view=position()
     restore(saved)
     return view
    }
   }
   restore(saved)
 }}
 return {position,pose,`)}))}
}]})).outputFiles[0].text
let html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+testCode.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
await page.reload();await page.waitForSelector('[data-do=coop]')
const click=q=>page.locator(q).first().click({timeout:4500}),key=k=>page.keyboard.press(k)
let views=await page.evaluate(()=>Object.fromEntries(testLab.stations.filter(testLab.available).map(st=>[st.id,testLab.check(st)])))
let unreachable=Object.keys(views).filter(k=>!views[k])
console.log('Available stations',Object.keys(views).length,'unreachable',unreachable)
assert.deepEqual(unreachable,[])
let mark=async text=>{
 let id={'KÁBELDOBOZ':'box0','LT-01':'LT1','SRV-01':'SRV'}[text]
 await page.evaluate(p=>testLab.restore(p),views[id])
 await page.locator('.mark:visible[data-target="'+id+'"]').first().evaluate(el=>el.click(),undefined,{timeout:3500})
}

await key('Escape')
await page.waitForTimeout(500)
await mark('KÁBELDOBOZ')
await click('[data-n=con]')
await mark('LT-01')
await click('#sockMain')
await key('Escape')
await mark('SRV-01')
await click('#sockMain')
await key('Escape')
await mark('LT-01')
assert.match(await page.locator('.ptWinTitle').innerText(),/SRV-01/)
let field=page.locator('input[aria-label="SRV-01 parancssor"]')
await field.fill('services',{timeout:2500});await key('Enter')
assert.match(await page.locator('#ptSrvCli').innerText(),/HTTP/)
await shot('serial6')
await click('[data-pttop=Config]')
assert(!await page.locator('#ptSrvCom').isVisible())
await key('Escape')
await mark('SRV-01')
await click('#ptSrvCom')
await click('#unplugMain')
await key('Escape')
await mark('LT-01')
assert.match(await page.locator('#window').innerText(),/Nincs konzolkábel/)
await key('Escape')
await page.evaluate(()=>testLab.restore({x:.62,y:0,z:5.08,yaw:.043,pitch:-.131}))
await key('p');await click('[data-place=router]')
await page.waitForTimeout(650)
await key('e')
await page.waitForTimeout(400)
await key('p')
assert.equal(await page.locator('[data-rmplace]').count(),1)
await shot('builder6')
await key('Escape')
await key('m');await click('[data-do=tester]')
console.log('PASS physical cable box, server serial, services, unplug, builder')
