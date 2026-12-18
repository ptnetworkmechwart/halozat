import {labNow} from './labClock.js'
import {connectedSupply,stripOutage,loads,circuitName,circuit,plugged,powered,supplied,isSite2,watts,dev} from './physical.js'

const labels={NEG:'Egyeztetés',LIS:'Listening',LRN:'Learning',BLK:'Blocking',DISC:'Discarding',FWD:'Forwarding',ERR:'Err-disabled',DOWN:'Nincs link',LACP:'LACP',PAgP:'PAgP'}
const stamp=t=>new Date(t).toLocaleTimeString('hu-HU',{hour12:false})
export function monitor(s,root,esc){
 root.innerHTML=`<section class="netWatch">
 <div class="watchHead"><div><small>NETSHIFT　/　ÉLŐ NÉZET</small><h2>Hálózati napló</h2></div>
 <div><label>Eszköz <select aria-label="Eszközszűrő"><option value="">Mind</option></select></label>
 <button class="action ghost" id="watchPause">Nézet megállítása</button></div></div>
 <div id="watchAlert" hidden></div>
 <div class="watchPane"><section><h3>Tápellátás és portok</h3><div id="watchPorts"></div></section>
 <section><h3>Legutóbbi események</h3><div id="watchLog"></div></section></div>
 <div class="row"><button class="action" data-do="map5">Vissza a topológiához</button><button class="action ghost" data-do="close">Teremnézet · M / Esc</button></div>
 </section>`
 const select=root.querySelector('select'),pause=root.querySelector('#watchPause')
 const alert=root.querySelector('#watchAlert'),ports=root.querySelector('#watchPorts'),events=root.querySelector('#watchLog')
 let paused=false,options=''
 const paint=(el,html)=>{if(el._content!==html){el._content=html;el.innerHTML=html}}
 function draw(){
  if(!root.contains(events)||!root.isConnected){clearInterval(timer);return}
  if(paused)return
  const l=s.live,now=labNow()
  const keys=[...new Set([...Object.keys(l.ports),...Object.keys(l.err)])].filter(k=>s.devices[dev(k)])
  const energy=s.power?.sockets?loads(s,false):null
  const ids=[...new Set([...(energy?.list||[]),...Object.keys(s.devices),...(l.events||[]).map(e=>e.id)])].sort()
  if(ids.join()!==options){
   options=ids.join()
   const value=select.value
   select.length=1
   for(const id of ids)select.add(new Option(id,id))
   if(ids.includes(value))select.value=value
  }
  const filter=select.value
  const lines=keys.filter(k=>!filter||dev(k)===filter).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>{
   const p=l.ports[k],stage=l.err[k]?'ERR':l.blocked[k]||p?.phase
   const c=l.stats[k],time=p?.next>now?Math.ceil((p.next-now)/1000)+' s':''
   const detail=p?p.speed+' Mb/s · '+p.duplex+(p.mismatch?' · duplex mismatch':''):'BPDU Guard'
   return `<article><div><b>${esc(k)}</b><span class="${stage==='FWD'&&!p?.mismatch?'ok':stage==='ERR'?'bad':'pending'}">${esc(labels[stage]||stage)} ${time}</span></div>
   <div><small>${esc(detail)}</small><small>RX ${Number(c?.rx||0)}　TX ${Number(c?.tx||0)}　CRC ${Number(c?.crc||0)}</small></div></article>`
  })
  let summary=''
  if(energy){
   const {load,cap,list}=energy
   if(filter&&list.includes(filter)){
    const state=!plugged(s,filter)?'Kihúzva':!connectedSupply(s,filter)?stripOutage(s,filter):!supplied(s,filter)?'Biztosíték leoldott':powered(s,filter)?'Üzemel':'Rendszerindítás'
    summary=`<article><div><b>${esc(filter)} · ${circuitName(circuit(s,filter))}</b><span>${state} · ${supplied(s,filter)?watts(filter):0} W</span></div></article>`
   }else if(!filter)summary=[1,2,...(isSite2(s)?[3]:[])].map(c=>{
    const cut=s.power.breaker[c]
    return `<article><div><b>230 V · ${circuitName(c)}</b><span class="${cut?'bad':'ok'}">${cut?'Leoldott · ':''}${load[c]} / ${cap} W</span></div></article>`
   }).join('')
  }
  paint(ports,summary+(lines.join('')||'<p>Nincs aktív port.</p>'))
  paint(events,(l.events||[]).filter(e=>!filter||e.id===filter).map(e=>
   `<article><small>${stamp(e.time)}　<b>${esc(e.id)}</b></small><div>${esc(e.text)}</div></article>`
  ).join('')||'<p>Még nincs esemény. Kapcsolj fel egy portot vagy kérj DHCP-címet.</p>')
  const loops=l.storm.filter(x=>x.includes('@'))
  alert.hidden=!loops.length
  alert.textContent='Broadcast storm · '+loops.join(', ')
 }
 select.onchange=draw
 pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Nézet folytatása':'Nézet megállítása';draw()}
 const timer=setInterval(draw,500)
 draw()
}
