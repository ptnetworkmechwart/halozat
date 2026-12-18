// The dialog is independent of the current game view. Resuming must not
// recreate a rack, cancel a loose wire, or disconnect a co-op session.
export function gameMenu({online,description,pause,resume,save,leave,inGame}){
 const $=id=>document.getElementById(id)
 const dialog=$('gameMenu')
 let busy=false,confirmed=false,fromPause=false,afterClose=0
 function status(message,error=false){
  $('menuStatus').textContent=message
  $('menuStatus').classList.toggle('error',error)
 }
 function show(confirm=false){
  if(busy)return
  fromPause=confirm&&dialog.open&&!$('pauseActions').hidden
  if(!dialog.open){
   pause()
   dialog.showModal()
  }
  $('sessionLabel').textContent=online?'Co-op · '+online.code:'Egyjátékos mód'
  $('gameMenuTitle').textContent=confirm?'Szeretnéd menteni a játékot?':'Játékmenü'
  $('menuContext').textContent=confirm
   ?'A mentést fájlként töltheted le a gépedre. '+(online?'A közös laborban végzett módosítások kilépés után is megmaradnak.':'A korábbi automatikus mentéseid megmaradnak.')
   :description()+(online?' · A társad közben tovább játszhat.':'')
  $('pauseActions').hidden=confirm
  $('exitActions').hidden=!confirm
  $('menuExit').hidden=confirm
  status('')
  $(confirm?'saveExit':'resumeGame').focus()
 }
 function dismiss(){
  if(busy)return
  if(!$('exitActions').hidden&&fromPause){show();return}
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
  busy=true
  for(const button of dialog.querySelectorAll('button'))button.disabled=true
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
   busy=false
   for(const button of dialog.querySelectorAll('button'))button.disabled=false
  }
 }
 $('resumeGame').onclick=$('cancelExit').onclick=dismiss
 $('menuSave').onclick=download
 $('returnHome').onclick=$('menuExit').onclick=()=>show(true)
 $('saveExit').onclick=()=>finish(true)
 $('skipSave').onclick=()=>finish(false)
 $('pauseGame').onclick=()=>show()
 $('exitGame').onclick=()=>show(true)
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
