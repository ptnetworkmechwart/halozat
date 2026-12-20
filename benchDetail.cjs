// W=1280 H=800 node preview.cjs benchDetail.cjs
// Each result is [FPS, mean draw calls, mean triangles] across all passes.
// Freeze the game loop, then render the same camera sweep at each position.
const fs=require('fs'),url=page.url()
const {outputFiles}=await require('esbuild').build({bundle:true,entryPoints:['app.js'],write:false,plugins:[{
 name:'visual-test',setup(b){
 b.onLoad({filter:/app\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8')+'\nwindow.lab={room}'}))
 }
}]})
const html=fs.readFileSync(require('node:url').fileURLToPath(url),'utf8').replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}))
await page.addInitScript(m=>localStorage.setItem('netshift.graphics',m),process.env.MODE||'detail')
await page.reload({timeout:90000})
await page.click('[data-do=level][data-n='+(process.env.MAP||'empty')+']',{timeout:90000})
const views={start:[],pc:[-2.95,-2.8,-.25,-.25],angle:[-3.9,1.81,-.96,-.17,4.1],row:[.42,4.12,-.89,-.116]}
await page.keyboard.press('Escape')
console.log(await page.evaluate(async views=>{
 const r=lab.room,info=r.graphics.renderer.info
 info.autoReset=false
 const out={}
 for(const loc of Object.keys(views)){
  const [x=.62,z=5.08,yaw=.043,pitch=-.131,y=0]=views[loc]
  r.restore({x,z,yaw,pitch,y})
  const data=[]
  for(let i=0;i<54;i++){
   const t=await new Promise(requestAnimationFrame)
   info.reset()
   r.look(Math.sin(i*.153)*.015,0)
   r.update(.017,t*.001,{})
   if(i>=12)data.push([t,info.render.calls,info.render.triangles])
  }
  out[loc]=[Math.round(41000/(data.at(-1)[0]-data[0][0])),... [1,2].map(n=>Math.round(data.reduce((s,p)=>s+p[n],0)/data.length))]
 }
 return out
},views))
