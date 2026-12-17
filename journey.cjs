const assert=require('node:assert/strict')
const {plan}=await import('./sim.js'),{guides,wanGuide,dhcpGuide}=await import('./guides.js')
const {targets,clients,laptops}=await import('./physical.js')
let click=async selector=>page.locator(selector).first().click({timeout:5000})
let btn=async (op,n)=>click('[data-do="'+op+'"][data-n="'+n+'"]')
let jack=async id=>click('[data-jack="'+id+'"]')
const press=k=>page.keyboard.press(k)
async function paste(key,lines){
 await page.locator('[data-cli="'+key+'"]').evaluate((field,lines)=>{
 let clipboardData=new DataTransfer()
 clipboardData.setData('text',lines+'\n')
 field.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}))
 },lines,{timeout:3500})
}
await press('Escape')
for(let i=0;i<3;i++){
 let ds=i?['SW1','SW2','R1']:['SW1','R1']
 await press('c')
 if(i===2){
 await jack('SW2:Fa0/6');await jack('SW2:Fa0/3')
 }else{
 for(let {a,b,type} of targets({index:i})){
 await click('[data-type="'+type+'"]');await jack(a);await jack(b)
 }
 await click('[data-type="con"]')
 for(let j=0;j<ds.length;j++){
 await jack(laptops[j]+':COM');await jack(ds[j]+':CON')
 }
 }
 console.log('patched',i,await page.innerText('.pairtitle'))
 await click('[data-op="sheet"]')
 await btn('tab',1)
 for(let [j,r] of plan(i).rows.entries())await page.fill('#v'+j,r.cidr)
 await click('#vlsm button')
 await btn('tab',3)
 let g=guides(i)
 for(let [,examples] of g.slice(2,6))for(let [id,lines] of examples)await paste(laptops[ds.indexOf(id)],lines)
 await paste(laptops[ds.indexOf('R1')],wanGuide(i))
 await paste(laptops[ds.indexOf('R1')],dhcpGuide(i))
 for(let [id,lines] of g[8][1])await paste(laptops[ds.indexOf(id)],lines)
 if(i===1){
 for(let lt of laptops)await paste(lt,lt==='LT3'?'show ip route':'show interfaces trunk')
 await shot('three')
 }
 await press('Escape')
 await press('1')
 for(let id of clients){
 await btn('pcid',id)
 if(i!==2){await click('[data-end="pc"]');await click('[data-end="wall"]')}
 await click('[data-do="dhcp"]')
 assert((await page.locator('#osmain h1').innerText()).includes('Van IPv4-internet'),id+' '+await page.locator('#osmain').innerText())
 if(id==='PC'){
 await btn('deskTab','cmd')
 await paste('PC',g[6][1][0][1]+'\n'+g[7][1][0][1])
 if(i===1){await paste('PC','ipconfig /all\nnslookup www.netshift.test\ntracert www.netshift.test');await shot('cmd3')}
 }
 await btn('deskTab','test')
 if(i===1&&id==='PC2')await shot('test3')
 await btn('deskTab','browser')
 await click('#url button')
 }
 console.log('mission',i,await page.locator('#window h1').innerText())
 if(!await page.locator('#window').innerText().then(x=>x.includes('A hálózat üzemel'))){await shot('failed');throw Error('mission incomplete')}
 if(i===1){
 await press('Escape')
 await press('c')
 await page.mouse.move(90,40)
 await page.waitForTimeout(380)
 await shot('finalrack')
 await press('Escape')
 await page.waitForTimeout(430)
 await shot('finalroom')
 await press('g');await page.waitForTimeout(450);await shot('finallab')
 await press('g');await page.waitForTimeout(350)
 await press('m');await btn('level',i+1)
 }else if(i<2)await btn('level',i+1)
}
await shot('success')
await page.reload()
await page.waitForTimeout(500)
console.log(await page.locator('#task').innerText())
