import {plugged,loads,circuitName,circuit,localCircuit,chargePhone,isPhone,isStrip,stripOf,powerName,occupant,connectedSupply,stripOutage,validPower} from './physical.js'
import {labNow} from './labClock.js'

export function powerHint(s,id){
 if(!plugged(s,id))return 'Tápkábel felvétele'
 if(!connectedSupply(s,id))return stripOutage(s,id)
 if(s.power.breaker[circuit(s,id)])return 'Leoldott a biztosíték'
 const ms=(s.live?.boot[id]||0)-labNow()
 return ms>0?'Indul · '+Math.ceil(ms/1000)+' s':'Csatlakoztatva'
}
export function changePlug(s,id,reset,notify,target){
 const p=s.power,c=reset?localCircuit(s,id):circuit(s,id)
 const on=plugged(s,id)
 if(reset){
  const {load,cap}=loads(s,false)
  if(load[c]>cap)return notify(false,circuitName(c)+' · '+load[c]+' / '+cap+' W · Húzz ki még egy eszközt!')
  delete p.breaker[c]
  return notify(true,circuitName(c)+' · Biztosíték visszakapcsolva')
 }
 if(on)delete p.sockets[id]
 else{
  if(!target||occupant(s,target))return 'Válassz szabad konnektort!'
  if(isStrip(id)&&stripOf(target))return 'Az elosztó dugóját közvetlenül egy fix konnektorba tedd!'
  p.sockets[id]=target===id?true:target
  if(!validPower(s)){delete p.sockets[id];return 'Az aljzat nem használható.'}
 }
 const line=on?c:circuit(s,id),{load,cap}=loads(s)
 if(isPhone(id)){
  const dest=p.sockets[id]
  chargePhone(s,id,!on&&connectedSupply(s,id)&&!p.breaker[line])
  if(dest)p.sockets[id]=dest
 }
 const text=powerName(id)+(on?' · Kihúzva':' · Bedugva')+' · '+circuitName(line)+' · '+load[line]+' / '+cap+' W'
 notify(!on,p.breaker[line]?text+' · Leoldott a biztosíték!':text)
}
export function renderStrip(s,root,ids){
 if(!ids.length||!s.power?.sockets){root.hidden=true;return}
 root.hidden=false
 const c=localCircuit(s,ids[0]),{load,cap}=loads(s,false),trip=s.power.breaker[c]
 const html=`<section><b>230 V</b><small>${circuitName(c)}</small><span>${load[c]} / ${cap} W</span>
 <meter min="0" max="${cap}" value="${load[c]}"></meter></section>`+
 ids.map(id=>{
  const on=plugged(s,id),hint=powerHint(s,id),ms=(s.live?.boot[id]||0)-labNow()
  return `<button type="button" class="${on?'inserted':''} ${trip?'trip':ms>0?'starting':''}" data-mains="${id}" title="${id} · ${hint}" aria-label="${id} · ${hint}" aria-pressed="${on}">
 <i></i><div><b>${id}</b><small>${on&&ms>0?Math.ceil(ms/1000)+' s':on?'Bekötve':'Felvétel'}</small></div></button>`
 }).join('')+(trip?`<button class="trip" data-reset="${ids[0]}">Visszakapcsolás</button>`:'')
 if(root._strip!==html){root.innerHTML=html;root._strip=html}
}
