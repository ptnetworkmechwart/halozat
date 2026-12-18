import {renderStrip} from './powerUI.js'
import {portInfo,bootText} from './live.js'
import {rackLabel} from './physical.js'
import {names,types,dev,label,portname,wire,other,state,patch,dceEnd} from './physical.js'
import {rackSlots,addRackDevice,removeRackDevice} from './sim.js'
const $=id=>document.getElementById(id)
function plug(color){
 return `<svg viewBox="0 0 62 44" class="plug" style="color:${color}"><path stroke-width="8" d="M-1 35C9 35 14 22 22 22"/><path fill="currentColor" d="M15 16h11l6-6h10v24H32l-6-6H15z"/><path stroke="#e4f6ff" stroke-width="1" fill="#9eaeba" d="M42 11h17v22H42z"/><path stroke-width="2.6" stroke="#fdd895" d="M52 15h6m-6 4h6m-6 5h6m-6 5h6"/><path stroke="#061929" stroke-width="2" d="M20 17v11m4-11v11m4-13v15m4-18v19"/><path stroke-width="3" stroke="#c7d7e6" d="m35 5 17 4v3"/></svg>`
}
export function cableUI(s,room,handlers,initialCarry=null,rackId=1){
 let type=initialCarry?.type||'lan',held=initialCarry?.from||'',hover='',undo=[],x=0,y=0,z=1,ax=-.068,ay=.068,px=0,py=0,drag=null,dirty=true,last=0,orig=null,moved=false,down=null
 let activeRack=rackId
 room?.wiring(s,activeRack)
 let root=$('cabinet');root.hidden=false
 document.body.classList.add('patching')
 // Realistic isolation: each physical rack cabinet ONLY shows itself (no remote Rack switcher, no Laptop/Worksheet jumps!)
 root.innerHTML=`<div id="rackhead"><button id="leaveRack" title="Vissza a terembe a kábellel (Q)">‹ <span>Vissza · Q</span></button><div class="row"><small id="rackTag">${rackLabel(activeRack)} · ${activeRack===2&&s.variant==='site2'?'BURGUNDIA':activeRack===2||activeRack===5?'EMELET':'ADMIN'}</small><h2>Kábelezés</h2></div><div class="rackTools"><button id="undo" data-op="undo" title="Visszavonás">↶ Visszavonás</button><button id="cancel" data-op="cancel">Mégse</button><button id="removeWire" data-op="remove" hidden>Kihúzás</button><button id="carryOut" data-op="carryOut" hidden>Kivitel · Q</button><button id="rackOptions" data-op="options" aria-expanded="false" aria-controls="rackSettings">Eszközök ▾</button></div><div class="zoom"><button data-op="minus" aria-label="Kicsinyítés">−</button><button data-op="center" title="Alaphelyzet" id="scale">100%</button><button data-op="plus" aria-label="Nagyítás">+</button></div></div>
 <div id="field"><div id="pins"></div><div id="hover" hidden></div></div>
 <div id="tray">${Object.entries(types).map(([k,v],i)=>`<button data-type="${k}" style="--wire:${v.color}">${plug(v.color)}<div><b>${v.name}</b><span>${v.note}</span></div><kbd>${i+1}</kbd></button>`).join('')}</div>
 <aside id="rackPower" aria-label="Rack tápcsatlakozók" hidden></aside>
 <section id="rackSettings" hidden><div id="rackMount"></div><button data-op="auto" class="mdi">Auto-MDIX <b id="autoState"></b></button></section>`
 const settings=$('rackSettings')
 function showOptions(on){
  settings.hidden=!on;$('rackOptions').setAttribute('aria-expanded',String(on))
 }
 let field=$('field'),pins=$('pins'),tip=$('hover'),historyKey=()=>JSON.stringify([s.cables,s.autoMDIX])
 function defaults(){z=1;px=py=0;ax=-.068;ay=.068;dirty=true}
 let stripTime=0
 function powerStrip(){renderStrip(s,$('rackPower'),s.rackSlots[activeRack]||[])}
 function refresh(){
 powerStrip()
 dirty=true
 for(let b of root.querySelectorAll('[data-type]'))b.classList.toggle('sel',b.dataset.type===type)
 $('undo').disabled=!undo.length&&!held
 $('cancel').disabled=!held; $('removeWire').hidden=!orig
 $('carryOut').hidden=!held
 $('autoState').textContent=s.autoMDIX?'BE':'KI'
 // Mount / Remove Routers & Switches directly inside THIS Rack Cabinet!
 let mounted=rackSlots(s)[activeRack]||[]
 $('rackMount').innerHTML=`<div class="pairtitle">${rackLabel(activeRack)} eszközei <em>${mounted.length} / 5</em></div>
  <div class="rackChips">${mounted.map(id=>{
   let locked=id==='WR1'||id==='R1'||id==='SW1'||(!s.kind&&id==='SW2'&&s.index>0)
   return `<span class="rackChip"><b title="${bootText(s,id)}">${id}</b><button data-restart="${id}" title="Újraindítás">↻</button>${locked?'':'<button data-rmdev="'+id+'" title="'+id+' kiszerelése">×</button>'}</span>`
  }).join('')}</div>
  <div class="rackAddRow"><button data-adddev="router" ${mounted.length>=5?'disabled':''}>+ Router beépítése</button><button data-adddev="switch" ${mounted.length>=5?'disabled':''}>+ Switch beépítése</button></div>`
 }
 function save(before){
 if(before!==historyKey()){undo.push(before);if(undo.length>48)undo.shift()}
 room?.wiring(s,activeRack);handlers.change()
 refresh()
 }
 function mark(){
 for(let b of pins.children){
 let name=b.dataset.jack
 b.classList.toggle('start',held===name)
 b.classList.toggle('used',!!wire(s,name))
 }
 }
 function restore(str){[s.cables,s.autoMDIX]=JSON.parse(str);room?.wiring(s,activeRack)}
 function cancel(){
 if(orig)restore(orig)
 held='';orig=null
 room?.ghost('');refresh();mark()
 }
 function detachCarry(){
 if(initialCarry){initialCarry=null;handlers.completeCarry?.()}
 }
 function leave(){
 if(!held){handlers.leave('home');return}
 // A moved connector is provisional until it leaves the rack or is reconnected.
 let previous=orig?JSON.parse(orig)[0].find(w=>w.a===held||w.b===held):initialCarry?.previous
 let out={type,from:held,previous}
 if(orig){orig=null;handlers.change()}
 held='';room?.ghost('');handlers.carryOut(out)
 }
 function select(k){
 if(type===k&&held)return
 cancel();detachCarry();type=k;handlers.click('pick');refresh()
 }
 function disconnect(p,all=false){
 let w=wire(s,p);if(!w)return
 let before=historyKey()
 s.cables.splice(s.cables.indexOf(w),1)
 handlers.click('out')
 if(all){held='';orig=null;save(before);mark();return}
 orig=before;held=other(w,p);type=w.type;room?.wiring(s,activeRack);refresh();mark()
 }
 function choose(p){
 if(!p)return
 let w=wire(s,p)
 if(!held){
 if(w){disconnect(p);return}
 let isSerial=['COM','CON'].includes(portname(p))
 let isWanSer=/^Se\d/.test(portname(p))||dev(p)==='WAN'
 if(isSerial!==(type==='con')){handlers.toast(isSerial?'Ehhez a porthoz a türkiz konzolkábel kell.':'Ethernet/Serial porthoz válassz megfelelő kábelt.');return}
 if(isWanSer!==(type==='ser')){handlers.toast(isWanSer?'Soros WAN porthoz (Se0/0/0, Se0/0/1, WAN-S1/S2) a piros Serial (WAN) kábelt válaszd!':'A piros Serial (WAN) kábel csak soros WAN portokhoz csatlakoztatható.');return}
 held=p;handlers.click('pick');refresh();mark();return
 }
 if(held===p){cancel();detachCarry();return}
 let before=orig||historyKey()
 let previous=orig?JSON.parse(orig)[0].find(q=>q.a===held||q.b===held):initialCarry?.previous
 let error=patch(s,held,p,type,previous)
 if(error){handlers.toast(error);return}
  if(s.kind==='sandbox')for(let k of [held,p])if(dev(k)==='PP')s.walls[Number(portname(k))-1]=true
 let wasCarry=!!(initialCarry?.from&&initialCarry.from===held)
 let now=state(s,wire(s,p))
 handlers.click('in')
 if(now==='WALL')handlers.toast('A rack bekötve. A gépteremben csatlakoztasd a PC-t a falhoz.')
 else if(now==='CLOCK'){let dce=dceEnd(s,wire(s,p));handlers.toast('Serial kábel bekötve (DCE ⏱: '+label(dce)+') · Állíts be clock rate 64000 parancsot a DCE oldalon!')}
 else if(now==='DOWN'){let wNow=wire(s,p),dce=dceEnd(s,wNow);handlers.toast(wNow?.type==='ser'&&dce?'Serial kábel bekötve · DCE ⏱: '+label(dce)+' (no shutdown + clock rate 64000 kell)':'Kábel a helyén. A port le van tiltva, ellenőrizd a „no shutdown” parancsot.')}
 else if(now==='MDI-X')handlers.toast('Nincs link. Ellenőrizd a kábeltípust vagy az Auto-MDIX beállítást.')
 else if(wasCarry)handlers.toast('✓ Kábel bedugva: '+label(held)+' ↔ '+label(p)+'  (Q · vissza a terembe)')
 if(initialCarry){initialCarry=null;handlers.completeCarry?.()}
 held='';orig=null;room?.ghost('');save(before);mark()
 }
 function scale(n,cx=0,cy=0){
 let r=field.getBoundingClientRect(),old=z,unit=Math.max(1820/r.width,1325/r.height)
 z=Math.min(2.9,Math.max(1,z*n));px+=cx*unit*(1/old-1/z);py-=cy*unit*(1/old-1/z)
 if(z===1){px=py=0}dirty=true
 }
 function act(op){
 if(op==='remove'&&orig){let before=orig;orig=null;held='';room?.ghost('');save(before);mark()}
 if(op==='undo'){
 if(orig||held){cancel();detachCarry()}
 else if(undo.length){restore(undo.pop());handlers.change();refresh();mark()}
 }
 if(op==='auto'){if(orig)cancel();let before=historyKey();s.autoMDIX=!s.autoMDIX;save(before)}
 if(op==='center')defaults()
 if(op==='plus'||op==='minus')scale(op==='plus'?1.32:1/1.32)
 if(op==='cancel'){cancel();detachCarry()}
 if(op==='carryOut'&&held)leave()
 }
 root.onclick=e=>{
  const reboot=e.target.closest('[data-restart]')
  if(reboot){handlers.reboot(reboot.dataset.restart);return}
 let b=e.target.closest('button');if(!b)return
 if(b.id==='leaveRack'){leave();return}
 let d=b.dataset
 if(d.mains||d.reset){
  if(held||initialCarry){handlers.toast('Előbb tedd el a hálózati kábelt!');return}
  if(d.mains){handlers.takePower(d.mains);return}
  handlers.power(d.reset,true)
  dirty=true;refresh();return
 }
 if(d.adddev){
  if(orig)cancel();undo=[]
  let res=addRackDevice(s,activeRack,d.adddev)
  if(!res.ok){handlers.toast(res.reason);return}
  pins.innerHTML='';room?.wiring(s,activeRack);handlers.change();dirty=true;refresh()
  handlers.toast('✓ '+res.id+' beépítve a '+rackLabel(activeRack)+' szekrénybe! Vedd fel a tápkábelét a bal oldalon.')
  return
 }
 if(d.rmdev){
  if(held&&dev(held)===d.rmdev)return handlers.toast('Előbb fejezd be vagy vond vissza a kábelezést.')
  if(orig)cancel();undo=[]
  let res=removeRackDevice(s,activeRack,d.rmdev)
  if(!res.ok){handlers.toast(res.reason);return}
  pins.innerHTML='';room?.wiring(s,activeRack);handlers.change();dirty=true;refresh()
  handlers.toast(d.rmdev+' kiszerelve a '+rackLabel(activeRack)+' szekrényből.')
  return
 }
 if(d.op==='options'){showOptions(settings.hidden);return}
 if(d.op!=='auto')showOptions(false)
 if(d.op)act(d.op)
 if(d.type)select(d.type)
 if(d.jack&&e.detail===0)choose(d.jack)
 }
 field.onwheel=e=>{
 e.preventDefault();let r=field.getBoundingClientRect()
 scale(Math.exp(-e.deltaY*.002),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 }
 field.oncontextmenu=e=>e.preventDefault()
 function point(e){
 x=e.clientX;y=e.clientY
 let b=document.elementFromPoint(x,y)?.closest('[data-jack]'),p=b?.dataset.jack||''
 let changed=hover!==p||tip.hidden
 hover=p
 tip.hidden=!p
 if(p){
 let r=field.getBoundingClientRect()
 if(changed||dirty){
 let w=wire(s,p),dce=dceEnd(s,w),extra=''
 if(w){
  extra=' ↔ '+label(other(w,p))
  if(w.type==='ser')extra+=dce===p?'  [DCE ⏱ · clock rate]':'  [DTE]'
  if(state(s,w)==='CLOCK')extra+='  ⚠ Nincs clock rate!'
 }
 const info=portInfo(s,p)
 tip.dataset.base=label(p)+extra
 tip.textContent=tip.dataset.base+(info?' · '+info:'')
 }
 tip.style.left=Math.max(6,Math.min(x-r.left+21,r.width-tip.offsetWidth-5))+'px'
 tip.style.top=Math.max(6,y-r.top-48)+'px'
 }
 if(held)dirty=true
 return p
 }
 field.onpointerdown=e=>{
 if(!settings.hidden){showOptions(false);return}
 if(e.button>2)return
 let p=point(e);down={p,x,y,button:e.button};moved=false
 if(e.button===0&&p&&!held){choose(p);down.consumed=true}
 else if(e.button!==0||!p)drag={x,y,px,py,ax,ay}
 field.setPointerCapture(e.pointerId)
 }
 field.onpointermove=e=>{
 point(e)
 if(down&&Math.hypot(x-down.x,y-down.y)>5)moved=true
 if(drag&&moved){
 if(down.button===2){ax=Math.max(-.55,Math.min(.55,drag.ax+(x-drag.x)*.003));ay=Math.max(-.42,Math.min(.42,drag.ay+(y-drag.y)*.003))}
 else{let u=Math.max(1820/field.clientWidth,1325/field.clientHeight)/z;px=drag.px-(x-drag.x)*u;py=drag.py+(y-drag.y)*u}
 dirty=true
 }
 }
 field.onpointerup=e=>{
 let p=point(e)
 if(!down)return
 if(down.button===2&&!moved){if(held){cancel();detachCarry()}else if(p)disconnect(p,true)}
 else if(down.button===0&&p&&(!down.consumed&&!moved||moved&&down.p&&p!==down.p))choose(p)
 down=drag=null
 }
 field.onpointercancel=()=>{down=drag=null}
 field.onpointerleave=()=>{tip.hidden=true;hover=''}
 function key(e){
 if(e.repeat)return
 if(e.code==='KeyQ'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();leave();return}
 if(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey)){e.preventDefault();act('undo')}
 if(e.code.startsWith('Digit')&&['1','2','3','4'].includes(e.key))select(Object.keys(types)[Number(e.key)-1])
 if(e.key==='Delete'||e.key==='Backspace'){
 if(held&&orig){let before=orig;orig=null;held='';room?.ghost('');save(before);mark()}
 else if(!held&&hover)disconnect(hover,true)
 else {cancel();detachCarry()}
 }
 }
 function fallback(){
 let mounted=rackSlots(s)[activeRack]||[]
 let devices=activeRack>2?mounted:activeRack===2?[...mounted,'WP']:[...mounted,'WP','ISP']
 pins.className='simple'
 pins.innerHTML=devices.map(id=>{
 let ports=id==='WP'?(activeRack===2?['E1','E2','E3','E4']:['F1','F2','F3','F4']):s.devices[id]?['CON',...Object.keys(s.devices[id].ports).filter(p=>!p.includes('.')&&!p.startsWith('Vlan'))]:['LAN']
 return '<h3>'+(names[id]||id)+'</h3>'+ports.map(n=>'<button data-jack="'+id+':'+n+'">'+n+'</button>').join('')
 }).join('')
 mark()
 }
 let lastWidth=0,lastHeight=0
 function tick(t){
 if(!room)return
 let resized=field.clientWidth!==lastWidth||field.clientHeight!==lastHeight
 if(!dirty&&!resized&&t-last<125)return
 lastWidth=field.clientWidth;lastHeight=field.clientHeight
 if(dirty||t-stripTime>450){powerStrip();stripTime=t}
 last=t;dirty=false
 if(hover&&!tip.hidden&&tip.dataset.base){
  const info=portInfo(s,hover)
  const text=tip.dataset.base+(info?' · '+info:'')
  if(tip.textContent!==text)tip.textContent=text
 }
 let r=field.getBoundingClientRect()
 px=Math.max(-750,Math.min(750,px));py=Math.max(-556,Math.min(556,py))
 $('scale').textContent=Math.round(z*100)+'%'
 let locations=room.closeup(r,z,ax,ay,px,py,t/1000,[held,type,x||innerWidth/2,y||innerHeight/2,hover&&hover!==held?hover:''])
 if(!pins.children.length){
 pins.innerHTML=locations.map(({id})=>'<button class="socket" data-jack="'+id+'" aria-label="'+label(id)+'"></button>').join('')
 mark()
 }
 locations.forEach(({x,y,w,h},i)=>{
 let el=pins.children[i]
 let css='width:'+w+'px;height:'+h+'px;left:'+(x-r.left)+'px;top:'+(y-r.top)+'px'
 if(el._layout!==css){el._layout=css;el.style.cssText=css}
 })
 }
 refresh();if(room)tick(performance.now());else fallback()
 return {tick,key,updateLights(){room?.wiring(s,activeRack);dirty=true},pending:()=>held&&!orig?{type,from:held,previous:initialCarry?.previous}:null,committed:()=>orig?JSON.parse(orig)[0]:s.cables,dispose(remote=false){if(remote)orig=null;cancel();document.body.classList.remove('patching');root.hidden=true;root.innerHTML='';root.onclick=null}}
}
