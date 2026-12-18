import {newRun,installed,stroke,punch,repair,wireMap,punching,tracing,standard} from './wall.js'
import {wallMeta} from './physical.js'
const colors=['fehér–narancs','narancs','fehér–zöld','kék','fehér–kék','zöld','fehér–barna','barna']
const paint=['#f4841c','#f4841c','#2ec479','#328deb','#328deb','#2ec479','#b57857','#b57857']
const order=[3,1,5,6,2,7,0,4]
const stages=[
 ['Dobozhely fúrása','Célozz az aljzatra. R irányváltás · görgő magasság'],
 ['Horonyvésés','Vésd ki a nyomvonalat alulról a kötődobozig.'],
 ['Védőcső','Fektesd a csövet a kötődoboztól az aljzatig.'],
 ['Cat 6 kábel','Vezesd végig a kábelt felfelé, a kötődobozig.'],
 ['Faljavítás','Simítsd vissza a vakolatot az aljzat felé.'],
 ['T568B bekötés',''],
 ['Admin · horonyvésés','Vésd ki a falat a panel felett a behúzódobozig.'],
 ['Admin · védőcső','Rögzítsd a csövet a panel felé haladva.'],
 ['Kábelbehúzás','Húzd át a kábelt a közös csőből a panelig.'],
 ['Admin · T568B',''],
 ['Kábelteszt','Tartsd a tesztert a kijelölt adminporton.'],
 ['Faljavítás és fedlap','Simítsd el a hornyot a panel felé haladva.']
]
export function installation({view,state,save,hud,record,clickSound,toast,beep}){
 const el=document.createElement('aside')
 el.id='wallJob';el.hidden=true
 const overlay=document.getElementById('hud')
 overlay.append(el)
 el.innerHTML='<div class="jobLine"><b></b><small></small></div><strong></strong><div class="wireSet"></div><p></p><div class="wallTrack"><i></i></div><div class="jobKeys"></div>'
 const find=q=>el.querySelector(q),heading=find('b'),status=find('small'),title=find('strong'),hint=find('p'),bar=find('i'),palette=find('.wireSet'),keys=find('.jobKeys')
 const text=(node,str)=>{if(node.textContent!==str)node.textContent=str}
 let key='',held=false,pendingPin=false,choice=0,lastSave=0,lastSound=0,previous='',dirty=false
 const current=()=>state().wallRuns?.[key]
 function release(){
  held=false
  if(dirty){save();dirty=false}
 }
 function stop(){
  if(!key)return
  release();pendingPin=false;view().stop();key=''
  el.hidden=true;overlay.classList.remove('installing','onWall')
  hud()
 }
 function begin(id){
  const s=state()
  if(installed(s,id)||!wallMeta[id])return
  key=id;previous='';choice=0
  s.wallRuns[id]??=newRun()
  el.hidden=false;overlay.classList.add('installing')
  save()
 }
 function choose(delta){
  const r=current()
  if(!r)return
  if(!r.step&&!r.progress){
   r.level=Math.min(1.94,Math.max(1.52,r.level-.07*delta));save()
  }else if(punching(r.step)){
   const end=r.ends[+(r.step===9)]
   do{choice=(choice+8+delta)%8}while(end.includes(order[choice])&&end.length<8)
  }
 }
 function press(code){
  const r=current()
  if(!r)return
  if(code==='KeyQ'){stop();toast('Szerelés félretéve · E az aljzatnál a folytatáshoz');return}
  if(code==='KeyR'){
   if(!r.step&&!r.progress)r.offset*=-1
   else if(!repair(r))return
   choice=0;release();save();clickSound('out')
  }
  if(/^Digit[1-8]$/.test(code)&&punching(r.step))choice=Number(code.at(-1))-1
  if(code==='KeyE'||code==='Mouse'){
   if(punching(r.step))pendingPin=true
   else held=true
  }
 }
 function tick(dt,t,room){
  if(!key)return
  const r=current()
  if(!r||installed(state(),key)){stop();return}
  const n=r.step,meta=wallMeta[key],second=n>=6,id=second?meta.admin:key
  const hit=view().aim(key,r,room),pins=punching(n),end=r.ends[+second]
  const valid=hit.valid&&!r.fault,dist=hit.distance
  const aim=hit.local,angle=Math.atan2(aim.x,-aim.z)
  const direction=Math.abs(angle)>2.35?'Fordulj meg':Math.abs(angle)>.23?(angle>0?'Jobbra →':'← Balra'):Math.abs(aim.y)>.25?(aim.y>0?'Nézz fel ↑':'Nézz le ↓'):'Előre'
  text(heading,key+' ↔ '+meta.admin+'   /   '+(n+1)+' / 12')
  text(status,(hit.near?'':second?'ADMIN · ':meta.room.split(' · ')[0]+' · ')+dist.toFixed(1)+' m')
  text(title,(r.fault?'Hibás bekötés':stages[n][0])+'  ·  '+id)
  const selected=order[choice]
  const signature=[key,n,choice,end,r.fault].join()
  if(signature!==previous){
   previous=signature
   palette.hidden=!pins&&!r.fault
   if(pins)palette.innerHTML=order.map((c,i)=>`<span class="${choice===i?'picked':''} ${end.includes(c)?'used':''}"><i style="--c:${paint[c]}" class="${colors[c].startsWith('fehér')?'striped':''}"></i>${i+1}</span>`).join('')
   else palette.textContent=r.fault?'1 2 3 4 5 6 7 8  →  '+wireMap(r).join(' '):''
  }
  const action=r.fault?'R · '+(r.ends[0]!==standard?key:meta.admin)+' újrakötése':
   pins?'1–8 / görgő · választás　Bal gomb / E · beütés　R · vissza':
   tracing(n)?'Bal gomb / E nyomva · kövesd a gyűrűt':'Bal gomb / E nyomva'
  const note=r.fault?'A két végen a T568B sorrendet kell követni.':
   !hit.near?(second?'Menj az adminpanelhez a szerverterembe.':meta.room+' · '+key)+'　'+direction:
   pins?(end.length+1)+'. ér · '+colors[end.length]+'　Kijelölve · '+colors[selected]:
   !n?stages[n][1]+' · '+r.level.toFixed(2)+' m':stages[n][1]
  text(hint,note)
  text(keys,(valid||r.fault?action:hit.near?direction+' · célozz a sárga gyűrűre':'WASD · mozgás')+'　 Q · félretesz')
  overlay.classList.toggle('onWall',valid)
  bar.style.width=Math.round(100*(pins?end.length/8:r.progress))+'%'
  let working=false
  const apply=pins?pendingPin:held
  pendingPin=false
  if(apply&&valid){
   if(pins){
    held=false
    if(punch(r,selected)){working=true;clickSound('in');choice=0;save()}
    else toast('Ez az ér már be van kötve.')
   }else working=stroke(r,dt,hit.path,hit.hit)
  }
  hit.draw(working,t)
  if(!working){
   if(apply&&valid&&tracing(n))text(keys,'Mozgasd a célkeresztet a gyűrű után.　 Q · félretesz')
   return
  }
  if(t-lastSound>([0,1,6].includes(n)?.092:.28)&&!pins&&n!==10){
   clickSound([0,1,6].includes(n)?'out':'in');lastSound=t
  }
  if(n!==r.step||r.fault){
   held=false;dirty=false
   record(key+' · '+(r.fault?'Hibás bekötés':stages[n][0]));save()
   beep(r.fault?180:750,.09,.13)
   if(r.step===6)toast('A terem kész. Menj az adminszobába a(z) '+meta.admin+' porthoz.')
   if(r.step===11)toast('Sikeres mérés · 1 2 3 4 5 6 7 8 · T568B')
   if(r.step===12){stop();toast(key+' ↔ '+meta.admin+' kész · Most csatlakoztasd a PC-t és a switchet.')}
  }else if(!pins){
   dirty=true
   if(t-lastSave>.26){lastSave=t;save();dirty=false}
  }
 }
 return {get active(){return !!key},begin,stop,press,release,choose,tick}
}
