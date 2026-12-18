import {roomNames} from './wallPath.js'
import {newRun,installed,isRiser,stroke,punch,repair,wireMap,punching,tracing,standard} from './wall.js'
import {wallMeta} from './physical.js'
const colors=['fehér–narancs','narancs','fehér–zöld','kék','fehér–kék','zöld','fehér–barna','barna']
const paint=['#f4841c','#f4841c','#2ec479','#328deb','#328deb','#2ec479','#b57857','#b57857']
const order=[3,1,5,6,2,7,0,4]
const stages={
 0:['Dobozhely fúrása','Célozz az aljzatra. B · hely módosítása fúrás előtt'],
 1:['Horonyvésés','Vésd ki a falat a teljes vonalon az adminpanelig.'],
 2:['Védőcső','Fektesd a csövet a paneltől vissza az aljzathoz.'],
 3:['Cat 6 kábel','Vezesd végig a kábelt egészen az adminpanelig.'],
 4:['Faljavítás','Simítsd el a teljes hornyot az aljzatig.'],
 5:['T568B bekötés',''],
 9:['Admin · T568B',''],
 10:['Kábelteszt','Tartsd a tesztert a kijelölt adminporton.'],
 11:['Fedlap','Pattintsd a helyére a fedlapot az adminpanelen.']
}
const backbone={
 ...stages,
 0:['Első dobozhely','Vésd ki a kijelölt gerincport helyét.'],
 1:['Horonyvésés','Kövesd a nyomvonalat a lépcsőházon át a másik szintig.'],
 6:['Második dobozhely','Vésd ki a másik véget is a kijelölt portnál.'],
 2:['Védőcső','Fektesd a csövet a horonyba a kezdőpontig.'],
 3:['Cat 6 kábel','Húzd át a kábelt a két szint között.'],
 9:['T568B bekötés',''],
 10:['Kábelteszt','Tartsd a tesztert a gerincporton.'],
 11:['Fedlap','Pattintsd a helyére a gerincport fedlapját.']
}
const backboneSteps=[0,1,6,2,3,4,5,9,10,11]
const free=(s,id)=>!isRiser(id)&&!installed(s,id)&&!s.wallRuns[id]?.step&&!s.wallRuns[id]?.progress
export function installation({view,state,save,hud,record,clickSound,toast,beep}){
 const el=document.createElement('aside')
 el.id='wallJob';el.hidden=true
 const overlay=document.getElementById('hud')
 overlay.append(el)
 el.innerHTML='<div class="jobLine"><b></b><small></small></div><strong></strong><div class="wireSet"></div><p></p><div class="wallTrack"><i></i></div><div class="jobKeys"></div>'
 const find=q=>el.querySelector(q),heading=find('b'),status=find('small'),title=find('strong'),hint=find('p'),bar=find('i'),palette=find('.wireSet'),keys=find('.jobKeys')
 const text=(node,str)=>{if(node.textContent!==str)node.textContent=str}
 let key='',held=false,pendingPin=false,choice=0,lastSave=0,lastSound=0,previous='',dirty=false
 let moving=false,confirm=false,guide=null
 const current=()=>state().wallRuns?.[key]
 function moveOutlet(room,preferred){
  const s=state(),prefix=room===3?'E':'F'
  if(!key){
   key=preferred&&free(s,preferred)?preferred:Object.keys(wallMeta).find(id=>id.startsWith(prefix)&&free(s,id))||''
   if(!key)return toast('Ezen a szinten már nincs szabad aljzat.')
  }
  if(!free(s,key))return toast('A megkezdett nyomvonal aljzata rögzítve van.')
  guide=null;moving=true;confirm=false;previous='';release()
  el.hidden=false;overlay.classList.add('installing')
 }
 function release(){
  held=false
  if(dirty){save();dirty=false}
 }
 function stop(){
  if(!key)return
  release();guide=null;pendingPin=false;moving=confirm=false;view().stop();key=''
  el.hidden=true;overlay.classList.remove('installing','onWall')
  hud()
 }
 function begin(id,room){
  const s=state()
  if(installed(s,id)||(!wallMeta[id]&&!isRiser(id)))return
  key=id;previous='';choice=0
  const run=s.wallRuns[id]??=newRun()
  if(isRiser(id)&&!run.step&&!run.progress)run.startDown=room===0
  el.hidden=false;overlay.classList.add('installing')
  save()
 }
 function choose(delta){
  const r=current()
  if(moving){
   for(let i=1;i<=8;i++){
    const id=key[0]+((+key[1]-1+i*delta+8)%8+1)
    if(free(state(),id)){key=id;break}
   }
   return
  }
  if(r&&punching(r.step)){
   const end=r.ends[+(r.step===9)]
   do{choice=(choice+8+delta)%8}while(end.includes(order[choice])&&end.length<8)
  }
 }
 function press(code){
  if(code==='KeyQ'){
   const cancel=moving
   stop();toast(cancel?'Elhelyezés megszakítva.':'Félretéve · E az aljzatnál vagy a panelnél a folytatáshoz');return
  }
  if(moving){
   if(code==='KeyE'||code==='Mouse')confirm=true
   return
  }
  const r=current()
  if(!r)return
  if(code==='KeyB'||code==='KeyR'&&r.step===0){moveOutlet();return}
  if(code==='KeyR'){
   if(!repair(r))return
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
  if(moving){
   if(!free(state(),key)){stop();toast('Ez az aljzat időközben foglalt lett.');return}
   const correct=(key[0]==='E')===(room===3)
   const pos=view().place(key,correct?room:-1)
   text(heading,key+' ↔ '+wallMeta[key].admin)
   text(status,pos?(pos.y-(room===3?4.1:0)).toFixed(2)+' m':'')
   text(title,'Fali aljzat elhelyezése')
   text(hint,!correct?'Menj vissza az aljzat szintjére.':pos?roomNames[room]+' · Kijelölhető hely':'Célozz közelről egy szabad, tömör falra.')
   text(keys,'Görgő · aljzatváltás　 Bal gomb / E · rögzítés　 Q · mégse')
   palette.hidden=true;bar.style.width='0%'
   overlay.classList.toggle('onWall',!!pos)
   if(confirm&&pos){
    state().wallRuns[key]={...newRun(),outlet:pos}
    moving=false;held=false;clickSound('in');record(key+' · Aljzat helye kijelölve');save();hud()
   }
   confirm=false;return
  }
  const r=current()
  if(!r||installed(state(),key)){stop();return}
  const n=r.step,riser=isRiser(key),second=n>=6
  const firstId=riser?key+(r.startDown?' FSZ':' EM'):key
  const lastId=riser?key+(r.startDown?' EM':' FSZ'):wallMeta[key].admin
  const id=second?lastId:firstId,stage=(riser?backbone:stages)[n]
  const hit=view().aim(key,r,room),pins=punching(n),end=r.ends[+second]
  const valid=hit.valid&&!r.fault,dist=hit.distance
  const aim=hit.local,angle=Math.atan2(aim.x,-aim.z)
  const direction=Math.abs(angle)>2.35?'Fordulj meg':Math.abs(angle)>.23?(angle>0?'Jobbra →':'← Balra'):Math.abs(aim.y)>.25?(aim.y>0?'Nézz fel ↑':'Nézz le ↓'):'Előre'
  const goal=hit.goal,trace=tracing(n)
  guide={goal,path:hit.path}
  const targetRoom=roomNames[goal.room]
  const progress=riser?(backboneSteps.indexOf(n)+1)+' / 10':(n>5?n-2:n+1)+' / 9'
  text(heading,firstId+' ↔ '+lastId+'   /   '+progress)
  text(status,trace?(hit.path.length*r.progress).toFixed(1)+' / '+hit.path.length.toFixed(1)+' m':targetRoom+' · '+dist.toFixed(1)+' m')
  text(title,(r.fault?'Hibás bekötés':stage[0])+'  ·  '+id)
  const selected=order[choice]
  const signature=[key,n,choice,end,r.fault].join()
  if(signature!==previous){
   previous=signature
   palette.hidden=!pins&&!r.fault
   if(pins)palette.innerHTML=order.map((c,i)=>`<span class="${choice===i?'picked':''} ${end.includes(c)?'used':''}"><i style="--c:${paint[c]}" class="${colors[c].startsWith('fehér')?'striped':''}"></i>${i+1}</span>`).join('')
   else palette.textContent=r.fault?'1 2 3 4 5 6 7 8  →  '+wireMap(r).join(' '):''
  }
  const action=r.fault?'R · '+(r.ends[0]!==standard?firstId:lastId)+' újrakötése':
   pins?'1–8 / görgő · választás　Bal gomb / E · beütés　R · vissza':
   tracing(n)?'Bal gomb / E nyomva · kövesd a gyűrűt':'Bal gomb / E nyomva'
  const note=r.fault?'A két végen a T568B sorrendet kell követni.':
   !hit.near?(goal.room!==room&&goal.room!==4?'Menj át ide · ':'Közelíts · ')+targetRoom+'　'+direction+'  '+dist.toFixed(1)+' m':
   pins?(end.length+1)+'. ér · '+colors[end.length]+'　Kijelölve · '+colors[selected]:
   goal.bore?['','Fúrd át a válaszfalat.','Told át a csövet a falon.','Húzd át a kábelt a falon.','Zárd le az áttörést.'][n]:
   stage[1]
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
  if(t-lastSound>([0,1].includes(n)?.092:.28)&&!pins&&n!==10){
   clickSound([0,1,6].includes(n)?'out':'in');lastSound=t
  }
  if(n!==r.step||r.fault){
   held=false;dirty=false
   record(key+' · '+(r.fault?'Hibás bekötés':stage[0]));save()
   beep(r.fault?180:750,.09,.13)
   if(r.step===9)toast('Következő bekötés · '+lastId)
   if(r.step===11)toast('Sikeres mérés · 1 2 3 4 5 6 7 8 · T568B')
   if(r.step===12){
    stop()
    toast(firstId+' ↔ '+lastId+' kész · '+(riser?'Kösd be a két szint switchét.':'Most csatlakoztasd a PC-t és a switchet.'))
   }
  }else if(!pins){
   dirty=true
   if(t-lastSave>.26){lastSave=t;save();dirty=false}
  }
 }
 function radar(g,floor){
  if(!guide)return
  const {path,goal}=guide
  g.save()
  g.lineWidth=.31;g.lineCap='round';g.strokeStyle='#087ce6'
  g.beginPath()
  for(const seg of path.segments){
   if(seg.room!==4&&(seg.room===3)!==(floor===2))continue
   g.moveTo(seg.from.x,seg.from.z);g.lineTo(seg.end.x,seg.end.z)
  }
  g.stroke()
  const t=goal.point
  g.beginPath();g.arc(t.x,t.z,.53,0,Math.PI*2)
  g.fillStyle='#ffae27';g.fill();g.strokeStyle='#132a4f';g.lineWidth=.15;g.stroke()
  g.restore()
 }
 return {get active(){return !!key},radar,begin,moveOutlet,stop,press,release,choose,tick}
}
