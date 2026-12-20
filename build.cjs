const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
let css='',licenses=read('node_modules/three/LICENSE')
for(let [name,family,weights] of [['Barlow','barlow',[400,600]],['Cond','barlow-condensed',[600,700]],['Mono','ibm-plex-mono',[400]]]){
 let root='node_modules/@fontsource/'+family+'/'
 licenses+='\n'+read(root+'LICENSE')
 for(let w of weights)for(let lang of ['latin','latin-ext']){
 let file=fs.readFileSync(root+'files/'+family+'-'+lang+'-'+w+'-normal.woff2')
 css+='@font-face{font-family:'+name+';font-weight:'+w+';src:url(data:font/woff2;base64,'+file.toString('base64')+');unicode-range:'+(lang==='latin'?'U+0000-00FF,U+2000-206F':'U+0100-024F')+'}'
 }}
let code=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,minify:true,write:false,target:'es2020'}).outputFiles[0].text
const path=require('path'),outHtml=read('page.html').replace('/*STYLE*/',()=>css+read('style.css')+read('cable.css')+read('modes.css')+read('shift.css')+read('shop.css')).replace('/*GAME*/',()=>code.replace(/<\/script/gi,'<\\/script'))+'\n<!--'+licenses.replaceAll('--','—')+'-->'
const distDir=path.resolve('dist')
fs.mkdirSync(distDir,{recursive:true})
fs.writeFileSync(path.join(distDir,'NetShift.html'),outHtml)
try{
 const outDir=path.basename(path.resolve('..'))==='outputs'?path.resolve('..'):path.resolve('../outputs')
 fs.mkdirSync(outDir,{recursive:true})
 fs.writeFileSync(path.join(outDir,'NetShift.html'),outHtml)
}catch{}
