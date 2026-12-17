import {loads,circuit,watts,powered,label,names,state,types} from './physical.js'
import {recalc,nodes,adj,edges,measure,nearest,occupancy,spans,edgeId} from './trays.js'
import {reports} from './switching.js'
import {network} from './sim.js'
export function workshop(s,win,top,anchor,esc,onChange,coop){
 // Observe each failover even when power is restored before closing the panel.
 function changed(msg){if(s.activeHSRP)network(s);onChange(msg)}
 let tab=0,selected=0,path=[],length=10,note='',target
 let btn=(k,title,active=false,disabled=false)=>`<button data-wk="${k}" class="${active?'chosen':''}" ${disabled?'disabled':''}>${title}</button>`
 function select(i){
  selected=i;target=s.cables[i];path=target?.via?.slice()||[];length=target?.metres||10
 }
 select(0)
 function power(){
  let {list,load,cap}=loads(s)
  let amps=Math.round(cap/230)
  return `<div class="wkGrid">${[1,2].map(c=>{
   let cut=s.power?.breaker?.[c]
   return `<article class="wkBoard"><small>QF0${c} &nbsp; / &nbsp; 230 V · ${amps} A</small><h2>${c===1?'Földszint':'Emelet'} &nbsp; ${cut==='trip'?'TÚLTERHELÉS':cut?'KIKAPCSOLVA':'ÜZEMBEN'}</h2><meter value="${load[c]}" min="0" max="${cap}" high="${cap-200}" optimum="0"></meter><p>Igény &nbsp; ${load[c]} / ${cap} W &nbsp; · &nbsp; Áram &nbsp; ${cut?'0':(load[c]/230).toFixed(1)} A</p>${btn('cut/'+c,cut?'Visszakapcsolás':'Megszakító le',!!cut)} </article>`
  }).join('')}</div>
  <p>Válassz aljzatot, majd kapcsold be a készüléket. Túlterhelés után csökkentsd a fogyasztást és kapcsold vissza a megszakítót.</p>
  <div class="wkLoads">${list.map(id=>`<div><b>${names[id]||esc(id)}</b><span>${watts(id)} W</span><select aria-label="${esc(id)} tápkábel" data-feed="${esc(id)}">${['Kihúzva','QF01 · Földszint','QF02 · Emelet'].map((l,i)=>`<option value="${i}" ${circuit(s,id)===i?'selected':''}>${l}</option>`).join('')}</select>${btn('off/'+id,s.power?.off?.[id]?'○ KI':powered(s,id)?'● BE':'NINCS ÁRAM',powered(s,id))}</div>`).join('')}</div>`
 }
 function routing(){
  if(!target)return '<h2>A csatornák üresek</h2><p>Vegyél fel egy kábelt a kábeldoboznál, és csatlakoztasd mindkét végét. Itt megtervezheted az útvonalát, kiválaszthatod a hosszát és összekötheted a közös szakaszokat.</p>'+plan()
  let a=anchor(target.a),b=anchor(target.b),start=nearest(a),finish=nearest(b),complete=path.at(-1)===finish&&path[0]===start
  let m=complete&&measure(path,a,b),usage=occupancy(s,target)
  let shared=spans(target.via||[]).filter(k=>usage[k]?.length)
  let tied=shared.length&&shared.every(k=>s.ties?.[k])
  return `<div class="wkSplit"><div><div class="wkLegend"><b>① Indulás</b><b>② Érkezés</b><span>● Elérhető pont</span><span>╫ Kötegelő</span></div>${plan(a,b,start,finish)}</div><aside>
  <small>BEKÖTÖTT KÁBELEK &nbsp; / &nbsp; ${s.cables.length}</small>
  <select id="wkWire">${s.cables.map((w,i)=>`<option ${i===selected?'selected':''} value="${i}">${i+1} · ${esc(w.tag||label(w.a)+' → '+label(w.b))}</option>`).join('')}</select>
  <h3>${esc(label(target.a))} → ${esc(label(target.b))}</h3>
  <p>${types[target.type].name} · ${target.via?'Csatornában':'Szabadon'} · ${state(s,target)}</p>
  <p>${complete?'A nyomvonal kész. A mért hossz 40 cm szerelési tartalékot tartalmaz.':path.length?'Haladj a kék pontokon a ② jelig. A két szintet a felszálló köti össze.':'Kattints az ① jelű pontra, majd válaszd ki sorban a csatorna csomópontjait.'}</p>
  <div>${btn('undo','Vissza',false,!path.length)} ${btn('clear','Újratervezés')}</div>
  <p>Szükséges &nbsp; <b>${m?m.required+' m':'—'}</b></p>
  <select id="wkLength" aria-label="Kábelhossz">${[1,2,3,5,10,15,20,25,30,50,75,100].map(l=>`<option ${length===l?'selected':''} value="${l}">${l} m${m&&m.required>l?' · rövid':''}</option>`).join('')}</select>
  ${btn('apply','Elvezetés',true,!complete)} ${btn('remove','Kiemelés',false,!target.via)}
  <p>${shared.length} közös szakasz · legfeljebb 8 kábel</p>
  ${btn('tie',tied?'Kötegelők bontása':'Közös szakaszok kötegelése',false,!shared.length)}
  </aside></div>`
 }
 function plan(a,b,start,finish){
  let usage=occupancy(s),active=spans(path)
  function xy([x,y,z]){return [25+(x+6)*24,(y>=4.1?365:44)+(z+6)*22]}
  function line(a,b,color,width,dash=''){
   let [x,y]=xy(a),[u,v]=xy(b)
   return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
  }
  let svg=[0,1].map(f=>`<g transform="translate(25 ${f?365:44})"><text y="-15">${f?'02   EMELET':'01   FÖLDSZINT'}</text><path d="${f?'M0 0H432V264H0Z':'M0 0H576V117H288V264H0Z'}" fill="#eaf0f6" stroke="#9eb1c5" stroke-width="2"/>${f?'<text x="134" y="143" text-anchor="middle">EMELETI LABOR</text>':'<path d="M0 117H288V0" fill="none" stroke="#9eb1c5" stroke-width="3"/><text x="133" y="56" text-anchor="middle">GÉPTEREM 1</text><text x="382" y="56" text-anchor="middle">GÉPTEREM 2</text><text x="132" y="145" text-anchor="middle">ADMINTEREM</text>'}</g>`).join('')
  for(let [i,j] of edges){
   let k=edgeId(i,j),p=nodes[i],q=nodes[j],num=usage[k]?.length||0,c=active.includes(k)?'#1869cc':num>=8?'#be3d25':num?'#168174':'#b8c7d7'
   if(i[0]!==j[0]){
    svg+=`<path d="M295 151H621V473H295" stroke="${c}" stroke-width="5" stroke-dasharray="6 4" fill="none"/><text x="487" y="322">FELSZÁLLÓ</text>`
   }else svg+=line(p,q,c,5)
   if(s.ties?.[k]){
    let [x,y]=xy(p),[u,v]=xy(q)
    svg+=`<text x="${i[0]!==j[0]?615:(x+u)/2-5}" y="${(y+v)/2+5}">╫</text>`
   }
  }
  if(a)svg+=line(a,nodes[start],'#2a63bd',2,'3 3')+line(b,nodes[finish],'#c68826',2,'3 3')
  for(let [k,p] of Object.entries(nodes)){
   let [x,y]=xy(p),can=target&&path.at(-1)!==finish&&(path.length?adj[path.at(-1)].includes(k)&&!path.includes(k):start===k)
   let label=k===start?k===finish?'1·2':'1':k===finish?'2':''
   svg+=`<g transform="translate(${x} ${y})" ${can?'data-wk="node/'+k+'" style="cursor:pointer"':''}><circle r="${label?13:can?9:6}" stroke="white" stroke-width="2" fill="${k===finish&&k!==start?'#bf7916':can?'#1675df':path.includes(k)?'#183f79':'#879bb1'}"/><text text-anchor="middle" y="5" style="fill:white;stroke:none">${label}</text></g>`
  }
  return `<svg class="wkPlan" viewBox="0 0 640 650">${svg}</svg>`
 }
 function draw(){
  let scroll=win.querySelector('.wkBody')?.scrollTop||0
  win.innerHTML=top('Műszaki műhely','rack')+`<div class="wkTabs">${['Kábelcsatornák','Áramellátás','Hálózati állapot','Közös labor'].map((l,i)=>btn('tab/'+i,l,i===tab)).join('')}</div><div class="wkBody">${note?'<div class="wkNote">'+esc(note)+'</div>':''}${tab===0?routing():tab===1?power():tab===2?monitor():coop()}</div>`
  let body=win.querySelector('.wkBody')
  body.scrollTop=note?0:scroll
  body.onchange=e=>{
   let el=e.target
   if(el.id==='wkWire')select(+el.value)
   if(el.id==='wkLength')length=+el.value
   if(el.dataset.feed){s.power??={};(s.power.plug??={})[el.dataset.feed]=+el.value;changed('Tápkábel · '+el.dataset.feed)}
   note='';draw()
  }
  for(let el of win.querySelectorAll('[data-wk]'))el.onclick=()=>{
   let [k,v]=el.dataset.wk.split('/');note=''
   if(k==='tab')tab=+v
   if(k==='cut'||k==='off'){
    s.power??={};let flags=s.power[k==='cut'?'breaker':'off']??={}
    flags[v]=!flags[v];changed('Kapcsolás · '+(k==='cut'?'QF0':'')+v)
    if(flags[v]==='trip')note='A túlterhelés még fennáll.'
   }
   if(k==='node')path.push(v)
   if(k==='undo')path.pop()
   if(k==='clear')path=[]
   if(k==='apply'){
    let usage=occupancy(s,target)
    if(spans(path).some(j=>usage[j]?.length>=8))note='Megtelt a csatorna. Válassz másik útvonalat.'
    else{
     target.via=path.slice();target.metres=length;recalc(s,anchor)
     changed('Kábelvezetés · '+target.a+' → '+target.b)
     if(length<target.required)note='A kábel túl rövid, a kapcsolat megszakadt. Válassz hosszabb kábelt.'
    }
   }
   if(k==='remove'){delete target.via;delete target.metres;delete target.required;path=[];recalc(s,anchor);changed('Kábel kiemelése · '+target.a)}
   if(k==='tie'){
    let usage=occupancy(s,target),common=spans(target.via).filter(j=>usage[j]?.length)
    s.ties??={};let value=!common.every(j=>s.ties[j])
    common.forEach(j=>s.ties[j]=value);changed('Kötegelés · '+target.a)
   }
   draw()
  }
 }
 function monitor(){
  let net=network(s)
  return '<p>Az állapot a bekötés és a konfiguráció alapján frissül. A parancsokat a laptop konzolján is kiadhatod.</p>'+['spanning-tree','etherchannel summary','standby brief'].map(q=>'<h3>show '+q+'</h3><pre>'+esc(reports(net,null,q))+'</pre>').join('')
 }
 draw()
}
