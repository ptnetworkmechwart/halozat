const assert=require('node:assert/strict')
let key=k=>page.keyboard.press(k),click=q=>page.locator(q).first().click({timeout:8000})
const {createSlot}=await import('./scenarios.js'),{patch}=await import('./physical.js')
let lab=createSlot('empty')
patch(lab,'PP:01','SW1:Fa0/1','lan')
patch(lab,'PP:02','SW1:Fa0/2','lan')
await page.evaluate(lab=>localStorage.setItem('netshift.hu.v1',JSON.stringify({states:[lab,lab,lab],extra:{empty:lab}})),lab)
await page.reload();await page.waitForTimeout(1000)
await key('Escape');await page.waitForTimeout(400);await shot('school')
await key('v')
let wk=k=>click('[data-wk="'+k+'"]')
await shot('tray')
let {adj}=await import('./trays.js')
for(let i of [0,1]){
 await page.selectOption('#wkWire',String(i))
 let [a,b]=await page.locator('.wkPlan g:has(>circle)').evaluateAll(els=>['1','2'].map(n=>{
 let el=els.find(e=>e.textContent.includes(n));return el.getAttribute('transform')
 }))
 let coords=await page.locator('.wkPlan g:has(>circle)').evaluateAll(els=>els.map(e=>e.getAttribute('transform')))
 let keys=Object.keys(adj)
 let paths=[[keys[coords.indexOf(a)]]],seen=new Set(),goal=keys[coords.indexOf(b)]
 for(let p of paths){
  let k=p.at(-1);if(seen.has(k))continue
  if(k===goal){for(let j of p)await wk('node/'+j);break}
  seen.add(k);for(let n of adj[k])paths.push([...p,n])
 }
 await page.selectOption('#wkLength','30');await wk('apply')
}
await wk('tie');await shot('bundle')
await wk('tab/1');await wk('cut/1');await shot('power')
await wk('tab/2');await shot('net')
await key('Escape')
await page.keyboard.down('Shift');await page.keyboard.down('w');await key('Space');await page.waitForTimeout(450);await page.keyboard.up('w');await page.keyboard.up('Shift')
await page.waitForTimeout(500)
await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
let d=await page.evaluate(()=>JSON.parse(localStorage.getItem('netshift.hu.v1')))
assert(Object.values(d.extra.empty.ties).some(Boolean))
assert(d.extra.empty.power.breaker[1]);assert(d.view.z<5.08)
console.log('PASS route, ties, switchboard, position save',d.view)
