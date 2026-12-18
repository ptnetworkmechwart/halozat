import {plugged,watts,loads,circuitName,circuit,names,chargePhone,isPhone} from './physical.js'
import {labNow} from './labClock.js'

export function powerHint(s,id){
 const on=plugged(s,id),tripped=s.power.breaker[circuit(s,id)]
 if(tripped)return on?'Kihúzás · leoldott a biztosíték':'Biztosíték visszakapcsolása'
 if(!on)return 'Bedugás · '+watts(id)+' W'
 const ms=(s.live?.boot[id]||0)-labNow()
 return (ms>0?'Indul · '+Math.ceil(ms/1000)+' s · ':'')+'Kihúzás'
}
export function changePlug(s,id,reset,notify){
 const p=s.power,c=circuit(s,id)
 const on=plugged(s,id),tripped=p.breaker[c]
 if(reset||tripped&&!on){
  const {load,cap}=loads(s,false)
  if(load[c]>cap)return notify(false,circuitName(c)+' · '+load[c]+' / '+cap+' W · Húzz ki még egy eszközt!')
  delete p.breaker[c]
  return notify(true,circuitName(c)+' · Biztosíték visszakapcsolva')
 }
 if(isPhone(id))chargePhone(s,id,!on)
 else if(on)delete p.sockets[id]
 else p.sockets[id]=true
 const {load,cap}=loads(s)
 const text=names[id]+(on?' · Kihúzva':' · Bedugva')+' · '+circuitName(c)+' · '+load[c]+' / '+cap+' W'
 notify(!on,p.breaker[c]?text+' · Leoldott a biztosíték!':text)
}
export function renderStrip(s,root,ids){
 if(!ids.length||!s.power?.sockets){root.hidden=true;return}
 root.hidden=false
 const c=circuit(s,ids[0]),{load,cap}=loads(s,false),trip=s.power.breaker[c]
 const html=`<section><b>230 V</b><small>${circuitName(c)}</small><span>${load[c]} / ${cap} W</span>
 <meter min="0" max="${cap}" value="${load[c]}"></meter></section>`+
 ids.map(id=>{
  const on=plugged(s,id),hint=powerHint(s,id),ms=(s.live?.boot[id]||0)-labNow()
  return `<button type="button" class="${on?'inserted':''} ${trip?'trip':ms>0?'starting':''}" data-mains="${id}" title="${id} · ${hint}" aria-label="${id} · ${hint}" aria-pressed="${on}">
 <i></i><div><b>${id}</b><small>${on&&ms>0?Math.ceil(ms/1000)+' s':on?'Kihúzás':'Bedugás'}</small></div></button>`
 }).join('')+(trip?`<button class="trip" data-reset="${ids[0]}">Visszakapcsolás</button>`:'')
 if(root._strip!==html){root.innerHTML=html;root._strip=html}
}
