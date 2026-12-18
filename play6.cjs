// Test-only camera placements. The shipped game has no teleport test hooks.
const assert=require('node:assert/strict')
const fs=require('node:fs'),url=page.url()
let testCode=(await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'test-camera',
 setup(build){build.onLoad({filter:/world\.js$/},args=>({contents:"import {route,rayHit,riserRoute} from './wallPath.js'\n"+fs.readFileSync(args.path,'utf8').replace('return {position,pose,',`
 window.testLab={position,restore,stations,available,collide,checkRoutes(){
   let saved=position(),fail=[],count=0
   function reachable(goal){
    const t=goal.point,yaw=goal.yaw,room=goal.room
    for(const d of [1.12,.77,1.52,2.1,.47])for(const offset of [0,.45,-.45,.95,-.95,1.65,-1.65]){
     const x=t.x+Math.sin(yaw)*d+Math.cos(yaw)*offset,z=t.z+Math.cos(yaw)*d-Math.sin(yaw)*offset
     const stair=z>=4.52&&z<=5.68&&x>=-5.66&&x<=-.45
     const y=stair?Math.min(1,Math.max(0,(-.60-x)/4.3))*4.1:room===3?4.1:0
     const region=y>=2.05?3:z>=wallZ?0:x>=5.95?2:1
     const eye=new V(x,y+1.57,z),dir=t.clone().sub(eye).normalize()
     if(Math.abs(Math.asin(dir.y))>1.37||!rayHit(goal,eye,dir,region))continue
     restore({x,y,z,yaw,pitch:0})
     if(Math.abs(pos.x-x)<.001&&Math.abs(pos.z-z)<.001)return true
    }
    return false
   }
   for(const wo of [...wallOutletDefs,{id:'G1'},{id:'G2'}]){
    const path=wo.id[0]==='G'?riserRoute(wo.id):route(wo,adminWallDefs[+(wo.room===3)])
    for(const seg of path.segments){
     for(const step of [1,2])for(let n=0;n<Math.ceil(seg.len/.25);n++){
      const d=seg.start+seg.len*(n+.5)/Math.ceil(seg.len/.25)
      const goal=path.goal({step,progress:step===1?d/path.length:1-d/path.length})
      count++
      if(!reachable(goal))fail.push([wo.id,step,goal.room,...goal.point.toArray()])
     }
    }
   }
   restore(saved)
   return {count,fail}
  },check(st){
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
// The serial console exercise starts after POST on the laptop and server.
await page.addInitScript(async seed=>localStorage.setItem('netshift.hu.v1',JSON.stringify({states:[seed,seed,seed],extra:{empty:seed}})),
 {...(await import('./scenarios.js')).createSlot('empty'),power:{sockets:{LT1:true,SRV:true},breaker:{},battery:{}}})
await page.reload();await page.click('[data-do=level][data-n=empty]')
const click=q=>page.locator(q).first().click({timeout:4500}),key=k=>page.keyboard.press(k)
let views=await page.evaluate(()=>Object.fromEntries(testLab.stations.filter(testLab.available).map(st=>[st.id,testLab.check(st)])))
let unreachable=Object.keys(views).filter(k=>!views[k])
console.log('Available stations',Object.keys(views).length,'unreachable',unreachable)
assert.deepEqual(unreachable,[])
const routes=await page.evaluate(()=>testLab.checkRoutes())
console.log('Wall targets',routes.count,'unreachable',routes.fail.slice(0,15))
assert.equal(routes.fail.length,0)
let mark=async text=>{
 let id={'KÁBELDOBOZ':'box0','LT-01':'LT1','SRV-01':'SRV'}[text]
 await page.evaluate(p=>testLab.restore(p),views[id])
 await page.locator('.mark:visible[data-target="'+id+'"]').first().evaluate(el=>el.click(),undefined,{timeout:3500})
}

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
await key('m');await click('[data-do=tester]')
console.log('PASS physical cable box, server serial, services, unplug, topology')
