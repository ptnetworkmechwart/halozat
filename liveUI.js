import {labNow} from './labClock.js'
import {parseProbe,stream} from './traffic.js'
import {enableLive,advance,bootText,bootSeconds,listen,due,restart,remoteLinks} from './live.js'
import {supplied,powered,client} from './physical.js'
import {ask} from './leases.js'

// Keep the terminal editable when unsolicited IOS messages arrive.
export function timedCommand(s,t,cmd,input,write,save){
 if(input.stopJob)return true
 if(!s.live||s.live.boot[t.id]||t.confirm||t.copy)return false
 const job=parseProbe(s,t,cmd)
 if(!job||!powered(s,job.id||t.id))return false
 if(job.error){write(job.error+'\n');return true}
 const live=s.live
 input.readOnly=true
 input.value=''
 const finish=()=>{input.readOnly=false;input.stopJob=null;if(s.live===live)save()}
 input.stopJob=stream(s,job,write,finish,()=>input.isConnected&&s.live===live&&powered(s,job.id))
 input.onkeydown??=interrupt
 return true
}
export function interrupt(e){
 if(e.ctrlKey&&e.key.toLowerCase()==='c'&&e.currentTarget.stopJob){
  e.preventDefault();e.currentTarget.stopJob()
 }
}
export function setupLab({online,get,terms,playing,refresh,save,toast,close,mode,launchLaptop,printerWin,desktop,phoneWin,serverWin,wirelessWin,win}){
 let booting='',lastStorm='',lastState
 const leases=new Map()
 function setup(){
  const s=get()
  listen(s,(id,line)=>{
   for(const term of Object.values(terms())){
    if(term.t.id!==id||!term.write)continue
    term.write(line+'\n',!s.devices[id]?.loggingSync)
   }
  })
  enableLive(s)
  booting=lastStorm='';lastState=s;leases.clear()
 }
 function showBoot(id){
  const s=get()
  if(!s.live?.boot[id])return false
  booting=id
  win.innerHTML='<div class="top"><h2>Rendszerindítás</h2><button class="action ghost" data-do="close">Bezárás · Esc</button></div><div class="dialog"><pre id="bootPhase"></pre><progress id="bootProgress" max="1"></progress></div>'
  win.querySelector('#bootPhase').dataset.boot=id
  paintBoot(s)
  return true
 }
 function paintBoot(s){
  const line=win.querySelector('#bootPhase')
  if(!line){booting='';return}
  line.textContent=bootText(s,booting)
  win.querySelector('#bootProgress').value=1-Math.max(0,(s.live.boot[booting]-labNow())/(bootSeconds(booting)*1000))
 }
 function reboot(id){
  const s=get()
  if(!s.live||!id||s.live.boot[id])return
  if(!supplied(s,id))return toast(id+' · Előbb csatlakoztasd a tápkábelt!')
  if(!confirm(id+' újraindítása?'+(s.devices[id]?' A nem mentett beállítások elvesznek.':'')))return
  restart(s,id)
  refresh()
  if(mode()!=='cable')showBoot(id)
  else toast(bootText(s,id))
 }
 function renew(id){
  const s=get()
  ask(s,id);leases.delete(id)
  refresh()
 }
 function paintLease(s,id){
  const p=client(s,id)
  if(!p?.leaseMsg)return
  const label=id+' · '+p.leaseMsg
  if(leases.get(id)===label)return
  leases.set(id,label)
  const term=terms()[id]
  if(term?.dhcp){
   term.write(p.leaseMsg+'\n')
   if(!p.discover)term.dhcp=false
  }
  const msg=win.querySelector('[data-lease="'+id+'"]')
  if(msg){
   msg.textContent=p.leaseMsg
   if(!p.discover){
    const inputs=win.querySelectorAll('#manual input')
    if(![...inputs].some(x=>x===document.activeElement))for(const x of inputs)x.value=p[x.name]||''
   }
  }
  if(mode()==='phone'&&win.dataset.phone===id&&win.querySelector('#iosRenew')){
   phoneWin(id,'wifi',p.leaseMsg)
  }
  if(!p.discover&&mode()==='printer'&&win.dataset.printer===id)toast(p.leaseMsg)
 }
 function changed(s,pending,joining){
  for(const id of pending)if(!s.live.boot[id]&&supplied(s,id)){
   for(const term of Object.values(terms()))if(term.t.id===id)term.write?.('System ready.\n')
   if(booting===id&&win.querySelector('#bootPhase')){
    booting=''
    if(id==='SRV')serverWin()
    else if(id.startsWith('PC'))desktop(id)
    else if(id.startsWith('LT'))launchLaptop(id)
    else if(id.startsWith('PRT'))printerWin(id)
    else wirelessWin(id)
   }
  }
  for(const id of joining)if(!client(s,id)?.wifi?.ready){
   if(mode()==='pc'&&win.querySelector('#osmain')?.dataset.wifi===id)desktop(id,'wifi')
   if(mode()==='phone'&&win.dataset.phone===id)phoneWin(id,'wifi')
  }
 }
 const joining=s=>['PC',...Object.keys(s.clients)].filter(id=>client(s,id)?.wifi?.ready)
 function sync(previous){
  const s=get()
  if(!s.live)setup()
  remoteLinks(s,previous.live?.ports||{})
  changed(s,Object.keys(previous.live?.boot||{}),joining(previous))
 }
 setInterval(()=>{
  if(!playing())return
  const s=get()
  if(!s.live||lastState!==s)setup()
  const l=s.live,now=labNow()
  if(!online&&due(s,now)){
   const pending=Object.keys(l.boot),wifi=joining(s)
   advance(s,now)
   changed(s,pending,wifi)
   refresh(true)
  }
  if(booting)paintBoot(s)
  for(const term of Object.values(terms())){
   const id=term.t.id
   if(!l.boot[id]){delete term.stage;continue}
   const stage=bootText(s,id).split(' · ').slice(0,-1).join(' · ')
   if(stage!==term.stage){term.stage=stage;term.write?.(stage+'\n')}
  }
  for(const [id,p] of [['PC',s.pc],...Object.entries(s.clients)]){
   if(p?.leaseMsg)paintLease(s,id)
   else leases.delete(id)
  }
  const storm=l.storm.filter(x=>x.includes('@')).join(', ')
  if(storm!==lastStorm){
   lastStorm=storm;toast(storm?'Broadcast storm · '+storm:'A hálózati hurok megszűnt.')
  }
 },250)
 return {setup,showBoot,reboot,renew,sync}
}
