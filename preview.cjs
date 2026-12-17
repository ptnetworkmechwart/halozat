const {chromium}=require('playwright-core')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:+process.env.W||1440,height:+process.env.H||900}})
page.on('pageerror',e=>{console.error(e);process.exitCode=1});page.on('console',e=>console.log(e.text().slice(0,600)))
const path=require('path'),outDir=path.basename(path.resolve('..'))==='outputs'?path.resolve('..'):path.resolve('../outputs')
await page.goto('file://'+path.join(outDir,'NetShift.html'))
await page.waitForTimeout(1250)
let shot=async n=>{
 await page.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<=500).map(a=>a.finished)))
 return page.screenshot({path:path.join(process.env.SCREEN_DIR||'.',n+'.jpg'),quality:90})
}
await shot("view")
if(process.argv[2])await eval('(async()=>{'+require('fs').readFileSync(process.argv[2],'utf8')+'})()')
}finally{await browser.close()}
})()
