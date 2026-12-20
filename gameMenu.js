// The dialog is independent of the current game view. Resuming must not
// recreate a rack, cancel a loose wire, or disconnect a co-op session.
export function gameMenu({online,description,pause,resume,save,load,restart,graphics,leave,inGame,exercise}){
 const $=id=>document.getElementById(id)
 const dialog=$('gameMenu')
 let busy=false,confirmed=false,fromPause=false,afterClose=0
 function setBusy(value){
  busy=value
  for(const control of dialog.querySelectorAll('button,select,input'))control.disabled=value
 }
 function status(message,error=false){
  $('menuStatus').textContent=message
  $('menuStatus').classList.toggle('error',error)
 }
 const select=$('graphicMode'),file=$('progressFile')
 function updateGraphics(){
  const gfx=graphics()
  select.parentElement.hidden=!gfx
  if(!gfx)return
  select.value=gfx.mode
  $('graphicStatus').textContent=[gfx.fast?'Gyors':gfx.mode==='detail'?'Részletes':'Normál',gfx.fps?gfx.fps+' FPS':''].filter(Boolean).join(' · ')
 }
 select.onchange=()=>{graphics().select(select.value);updateGraphics();select.blur()}
 function show(confirm=false){
  if(busy||!inGame())return
  updateGraphics()
  fromPause=confirm&&dialog.open&&!$('pauseActions').hidden
  if(!dialog.open){
   pause()
   dialog.showModal()
  }
  $('restartGame').disabled=$('menuLoad').disabled=exercise()
  $('sessionLabel').textContent=online?'Co-op · '+online.code:'Egyjátékos mód'
  $('gameMenuTitle').textContent=confirm?'Szeretnéd menteni a játékot?':'Játékmenü'
  $('menuContext').textContent=confirm
   ?'A mentést fájlként töltheted le a gépedre. '+(online?'A közös laborban végzett módosítások kilépés után is megmaradnak.':'A korábbi automatikus mentéseid megmaradnak.')
   :description()+(online?' · A többiek közben tovább játszhatnak.':'')
  $('restartActions').hidden=true
  $('pauseActions').hidden=confirm
  $('exitActions').hidden=!confirm
  $('menuExit').hidden=confirm
  status('')
  $(confirm?'saveExit':'resumeGame').focus()
 }
 function dismiss(){
  if(busy)return
  if(!$('restartActions').hidden||(!$('exitActions').hidden&&fromPause)){show();return}
  dialog.close()
  resume()
 }
 function download(){
  const ok=save()
  status(ok?'A mentési fájl letöltése elindult.':'A mentés nem sikerült. Próbáld újra.',!ok)
  return ok
 }
 async function finish(withSave){
  if(busy||confirmed)return
  if(withSave&&!download())return
  setBusy(true)
  try{
   if(online)status('Kilépés a közös laborból…')
   await leave()
   if(location.protocol==='file:'){
    dialog.close()
   }else{
    confirmed=true
    location.replace('/')
   }
  }catch{
   confirmed=false
   status('Nem sikerült kilépni. Ellenőrizd a kapcsolatot és próbáld újra.',true)
  }finally{
   setBusy(false)
  }
 }
 $('resumeGame').onclick=$('cancelExit').onclick=dismiss
 $('menuSave').onclick=download
 $('menuLoad').onclick=()=>{file.value='';file.click()}
 file.onchange=async()=>{
  if(!file.files.length||busy||!dialog.open)return
  setBusy(true)
  try{
   status('Betöltés…')
   const error=await load(file.files[0])
   if(error){status(error,true);return}
  }catch{
   status('Nem sikerült beolvasni a mentési fájlt.',true)
   return
  }finally{
   setBusy(false)
  }
  dismiss()
 }
 $('restartGame').onclick=()=>{
  $('pauseActions').hidden=$('menuExit').hidden=true
  $('restartActions').hidden=false
  $('gameMenuTitle').textContent=online?'Újrakezditek a közös pályát?':'Újrakezded a pályát?'
  $('menuContext').textContent=(online?'A változás az egész csapatot érint. ':'')+
   'Minden eszköz kikapcsol. A kábelek, az elosztók és a saját beállítások törlődnek. Az automatikus mentést felülírjuk. A fájlba mentett játékok megmaradnak.'
  status('')
  $('cancelRestart').focus()
 }
 $('cancelRestart').onclick=dismiss
 $('confirmRestart').onclick=async()=>{
  if(busy)return
  setBusy(true)
  try{
   if(online)status('A közös pálya újraindítása…')
   await restart()
  }catch{
   status('Nem sikerült újrakezdeni a pályát. Próbáld újra.',true)
   return
  }finally{setBusy(false)}
  dialog.close()
  resume()
 }
 $('returnHome').onclick=$('menuExit').onclick=()=>show(true)
 $('saveExit').onclick=()=>finish(true)
 $('skipSave').onclick=()=>finish(false)
 $('pauseGame').onclick=()=>show()
 dialog.oncancel=e=>{e.preventDefault();dismiss()}

 // The browser owns the close-tab prompt. If the player stays, offer
 // the same file export as the in-game exit button.
 window.addEventListener('beforeunload',e=>{
  if(confirmed||!inGame())return
  e.preventDefault()
  e.returnValue=true
  clearTimeout(afterClose)
  afterClose=setTimeout(()=>show(true),0)
 })
 window.addEventListener('pagehide',()=>clearTimeout(afterClose))
 return {get open(){return dialog.open},show,dismiss}
}
