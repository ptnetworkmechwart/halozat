import {lineReport} from './tester.js'
import {label,types,powerName,loads,circuitName,localCircuit,plugged,occupant} from './physical.js'
import {wallPower} from './mains.js'

const colors=['fehér–narancs','narancs','fehér–zöld','kék','fehér–kék','zöld','fehér–barna','barna']
const shades=['#d56911','#d56911','#15834c','#2367bd','#2367bd','#15834c','#79422c','#79422c']
const B=[0,1,2,3,4,5,6,7],A=[2,5,0,3,4,1,6,7]
export function crimpType(pins){
 if(pins.length!==8)return ''
 return [B,A].map(p=>p.every((v,i)=>v===pins[i])).map((ok,i)=>ok?['lan','cross'][i]:'').join('')
}
export function toolsView({s,root,esc,toolChange,trace}){
 let tool='test',wireIndex=0,probe='',pins=[],feedback=''
 const tools={test:'Kábelteszter',trace:'Kábelkereső',crimp:'Krimpelőfogó',tag:'Címkenyomtató',meter:'Multiméter'}
 const find=q=>root.querySelector(q)
 function draw(){
  root.innerHTML=`<div class="kit"><nav>${Object.entries(tools).map(([id,title],i)=>`<button data-tool="${id}" class="${tool===id?'current':''}">0${i+1} &nbsp; ${title}</button>`).join('')}</nav><section><h2>${tools[tool]}</h2><div id="bench"></div></section></div>`
  for(const b of root.querySelectorAll('[data-tool]'))b.onclick=()=>{tool=b.dataset.tool;pins=[];feedback='';draw()}
  const bench=find('#bench')
  if(tool==='meter'){
   const sockets=[...wallPower(s).map(q=>q.id),...Object.keys(s.power?.strips||{}).flatMap(id=>[1,2,3,4].map(n=>id+'.'+n))]
   if(!sockets.includes(probe))probe=sockets[0]
   const c=localCircuit(s,probe.split('.')[0]),strip=probe.includes('.')?probe.split('.')[0]:null
   const on=!s.power.breaker[c]&&(!strip||plugged(s,strip)&&s.power.strips[strip].on)
   const {load,cap}=loads(s,false),who=occupant(s,probe)
   bench.innerHTML=`<p>Válassz aljzatot a szimulált váltófeszültség méréséhez.</p>
    <select id="probe" aria-label="Mérési pont">${sockets.map(id=>`<option ${probe===id?'selected':''}>${esc(id)}</option>`).join('')}</select>
    <div class="lcdRead"><small>V ~ &nbsp; / &nbsp; ${circuitName(c)}</small><b>${on?'230':'0'} V</b>${who?esc(powerName(who)):'Szabad aljzat'}</div>
    <p>Áramkör terhelése · ${s.power.breaker[c]?0:load[c]} / ${cap} W</p>
    <p>${s.power.breaker[c]?'A megszakító leoldott.':on?'Az aljzat feszültség alatt van.':'Ellenőrizd az elosztó kapcsolóját és tápkábelét.'}</p>`
   find('#probe').onchange=e=>{probe=e.target.value;draw()}
   return
  }
  if(!s.cables.length){
   bench.innerHTML='<p>Még nincs bekötött kábel. Kösd össze két eszköz portjait, majd nyisd meg újra a szerszámosládát a K billentyűvel.</p>';return
  }
  const wire=s.cables[wireIndex]||s.cables[wireIndex=0]
  const utp=wire.type==='lan'||wire.type==='cross',report=lineReport(s,wire)
  let html=`<label>Bekötött kábel<select id="wireList">${s.cables.map((w,i)=>`<option value="${i}" ${w===wire?'selected':''}>${esc((w.tag?w.tag+' · ':'')+label(w.a)+' ↔ '+label(w.b))}</option>`).join('')}</select></label>`
  if(tool==='test'){
   const seq=wire.type==='cross'?A:B
   html+=`<div class="lcdRead"><small>${types[wire.type].note}</small>
   ${utp?[B,seq].map((row,j)=>`<div class="pinRow">${j?'B':'A'} ${row.map((n,i)=>`<b style="--step:${i}">${n+1}</b>`).join('')}</div>`).join(''):''}
   ${esc(report.status)} · ${esc(report.failure||report.warn||'A kapcsolat működik.')}</div>
   <p>${utp?'A két sor az összetartozó érintkezők számait mutatja. Az érkiosztást a kábel típusa adja. ':''}${esc(report.settings.join(' / '))}</p><button id="repeatTest" class="action">Új mérés</button>`
  }else if(tool==='trace'){
   html+=`<p>A jel útja a fali átvezetésekkel együtt</p><ol>${report.path.map(n=>`<li>${esc(n)}</li>`).join('')}</ol>
    <p>${esc(report.failure||report.warn||'')}</p><button id="traceWire" class="action">Padlókábel kiemelése · 20 mp</button><p id="traceNote"></p>`
  }else if(tool==='tag'){
   html+=`<p>A felirat az M topológián is megjelenik. Üres szöveggel törölheted.</p><form id="tagForm"><input maxlength="18" aria-label="Kábelcímke" placeholder="pl. TANÁRI-01"><button class="action">Címke mentése</button></form><p id="tagNote"></p>`
  }else if(!utp)html+='<p>Válassz egy egyenes vagy kereszt UTP-kábelt.</p>'
  else{
   html+=`<p>Az egyik vég T568B. Válaszd ki a másik dugó nyolc erét az 1-es érintkezőtől. Egyeneshez T568B, kereszthez T568A kell.</p>
    <div class="pinSlots">${B.map(i=>`<div>${i+1}${pins[i]!=null?stripe(pins[i]):''}</div>`).join('')}</div>
    <div class="wireColors">${[5,4,0,7,1,6,3,2].map(n=>`<button data-pin="${n}" ${pins.includes(n)?'disabled':''}>${stripe(n)}${colors[n]}</button>`).join('')}</div>
    <button id="crimpNow" class="action" ${pins.length!==8?'disabled':''}>Krimpelés</button> <button class="action ghost" id="undoPin">Vissza egy érrel</button><p role="status">${feedback}</p>`
  }
  bench.innerHTML=html
  find('#wireList').onchange=e=>{wireIndex=+e.target.value;pins=[];feedback='';draw()}
  if(find('#repeatTest'))find('#repeatTest').onclick=draw
  if(find('#traceWire'))find('#traceWire').onclick=()=>{if(!trace(wire))find('#traceNote').textContent='Ehhez a szakaszhoz nincs külön padlókábel. A fenti útvonalat kövesd.'}
  if(find('#tagForm')){
   find('#tagForm input').value=wire.tag||''
   find('#tagForm').onsubmit=e=>{
    e.preventDefault()
    const tag=find('#tagForm input').value.trim().replace(/[<>]/g,'').slice(0,18)
    if(tag)wire.tag=tag;else delete wire.tag
    toolChange('Kábelcímke · '+label(wire.a));draw()
    find('#tagNote').textContent=tag?'Címke felhelyezve.':'Címke eltávolítva.'
   }
  }
  for(const b of root.querySelectorAll('[data-pin]'))b.onclick=()=>{pins.push(+b.dataset.pin);feedback='';draw()}
  if(find('#undoPin'))find('#undoPin').onclick=()=>{pins.pop();feedback='';draw()}
  if(find('#crimpNow'))find('#crimpNow').onclick=()=>{
   const type=crimpType(pins)
   if(!type)feedback='Hibás sorrend. A fogó nem zárt, a régi vég megmaradt.'
   else{
    wire.type=type;pins=[]
    toolChange('Újrakrimpelés · '+label(wire.a))
    feedback='Kész · '+types[type].note+' · Ellenőrizd a kábelteszterrel.'
   }
   draw()
  }
 }
 function stripe(n){
  const c=shades[n],pattern=[0,2,4,6].includes(n)?'repeating-linear-gradient(45deg,white 0 4px,'+c+' 4px 8px)':c
  return `<i style="background:${pattern}"></i>`
 }
 draw()
}
