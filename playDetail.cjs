// Run after npm run build with node preview.cjs playDetail.cjs
const assert=require('node:assert/strict')
const issues=[]
page.on('console',e=>{
 if(e.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|context lost|shader error/i.test(e.text()))issues.push(e.text().slice(0,400))
})
const key=k=>page.keyboard.press(k)
const preset=async mode=>{
 await key('Escape')
 await page.selectOption('#graphicMode',mode)
 assert.equal(await page.evaluate(()=>localStorage.getItem('netshift.graphics')),mode)
 await page.click('#resumeGame')
}
const settle=async()=>page.evaluate(async()=>{
 for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)
})
// Sample the rendered room without the HUD. A shader failing to compile can
// produce a blank canvas without throwing any JavaScript exception.
async function pixels(){
 await settle()
 const {width:w,height:h}=page.viewportSize()
 const buf=await page.screenshot({clip:{x:w*.15,y:h*.2,width:w*.7,height:h*.55}})
 return page.evaluate(async data=>{
  const image=new Image()
  image.src='data:image/png;base64,'+data
  await image.decode()
  const c=document.createElement('canvas').getContext('2d')
  c.drawImage(image,0,0,44,28)
  return Array.from(c.getImageData(0,0,44,28).data).filter((_,i)=>i%4!==3)
 },buf.toString('base64'))
}
const delta=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length
await page.setViewportSize({width:1000,height:640})
await page.click('[data-do=level][data-n=empty]')
await preset('fast')
const fast=await pixels()
await preset('detail')
const high=await pixels()
assert(Math.max(...high)-Math.min(...high)>70)
assert(delta(fast,high)>4,'detail must change the 3D rendering')
await shot('detail-room')
await preset('auto')
await settle()
await preset('fast')
assert(delta(fast,await pixels())<3,'fast preset must restore the original scene')
await preset('detail')
assert(delta(high,await pixels())<3,'detail must survive repeated switches')
await page.setViewportSize({width:1151,height:713})
await settle()
await key('m')
await page.click('#enlarge')
assert.equal(await page.locator('#boardCanvas').evaluate(c=>c.width),3600)
await key('m')
for(const map of ['school','site2']){
 await key('Escape')
 await page.click('#returnHome')
 await page.click('#skipSave')
 await page.click('[data-do=level][data-n='+map+']')
 const scene=await pixels()
 assert(Math.max(...scene)-Math.min(...scene)>70,map)
 await shot('detail-'+map)
}
assert.deepEqual(issues,[])
console.log('PASS detailed rendering, mode restoration, resize, topology and all three maps')
