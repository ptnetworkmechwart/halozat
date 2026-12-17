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
let act=k=>click('[data-do="'+k+'"]'), has=async text=>assert((await page.locator('#window').innerText()).toLowerCase().includes(text.toLowerCase()),text)
let {tickets,steps6}=await import('./scenarios.js')
let field=(name,v)=>page.locator('[name="'+name+'"]').fill(v,{timeout:2500})
await btn('group',2);await btn('level','t0')
await shot('helpdesk')
for(let [n,t] of tickets.entries()){
 if(n)await btn('level','t'+n)
 await act('verify');await has('sikertelen')
 for(let j=0;j<3;j++)await act('tip')
 if(t.fix){
 let l={SW1:'LT1',SW2:'LT2',R1:'LT3'}[t.device]
 await btn('lt',l);await paste(l,t.fix);await act('sheet')
 }
 if(n===0||n===8){await btn('pcid',t.id);await act('dhcp');await act('sheet')}
 if(n===1){await btn('pcid',t.id);await click('[data-end=pc]');await click('[data-end=wall]');await act('sheet')}
 await act('verify');await has('Köszönöm');console.log('Ticket ok',n)
}
await act('menu');await btn('group',1);await btn('level','six')
for(let j=0;j<3;j++){
 await act('tip');await btn('lt','LT3')
 await paste('LT3',steps6[j][2]);await act('sheet')
 await btn('pcid','PC');await btn('deskTab','v6')
 await has(steps6[j][0]);await shot('step'+j)
 if(j===1){await act('web6');await has('200 OK')}
 await act('sheet');await act('verify')
}
await btn('pcid','PC4');await btn('deskTab','v6')
await click('input[value=manual]')
await field('ll','fe80::44');await field('ip','2001:db8:30::44')
await click('#form6 button');await has('Kézi címzés')
await act('web6');await has('200 OK');await act('sheet');await act('verify');await has('Mind a négy próba sikerült')
console.log('IPv6 mission ok')
await act('menu');await btn('group',0);await btn('level','empty')
await btn('tab',1);await field('base','10.200.0.0/22');await field('sizes','500,200,30');await click('#planForm button');await has('10.200.3.0/27')
await act('wire');await click('[data-type=cross]');await jack('PP:01');await jack('PP:02')
assert((await page.locator('#pairs').innerText()).includes('PP 02'))
await press('Escape');await page.waitForTimeout(300)
if(!await page.locator('#side').count())await press('f')
await act('menu');await btn('level','wired');await shot('sandbox')
await btn('pcid','PC2');await btn('deskTab','v6');await act('web6');await has('200 OK')
await page.reload();await page.waitForTimeout(1700);await btn('group',2);await btn('level','t0');await has('Köszönöm')
console.log('Sandbox, VLSM, save ok')
