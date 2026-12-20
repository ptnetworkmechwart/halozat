import {jobs,scenarios,remaining,roles} from './shift.js'
import {labNow} from './labClock.js'

const lessons=[
 ['entry','Első munkanap','Javítsd meg egy munkaállomás kapcsolatát, és nyomtass tesztoldalt.',12],
 ['campus','Iskolai ügyelet','Derítsd ki, miért csak a terem egy részén működik a hálózat.',20],
 ['outage','Leállt a külső kapcsolat','Állítsd helyre a gépterem és az internet közötti kapcsolatot.',25],
 ['exam','Érettségi előtt 30 perccel','Négy hibajegy érkezett a vizsga előtt. Ellenőrizd a nyomtatót is!',30],
 ['random','Meglepetés','Egy véletlenszerű hiba a nyolcból. A panasz alapján indulj el.',10]
]
export function dispatch({win,online,esc,top,open,get,bests,launch,back,send}){
 const find=q=>win.querySelector(q)
 let stamp=''
 function show(){
  open('dispatch');win.className='dispatch'
  win.innerHTML=top('Ügyelet')+'<section id="shiftBody"></section>'
  stamp='';paint()
 }
 function paint(){
  const root=find('#shiftBody')
  if(!root)return
  const m=get().exercise,now=labNow()
  if(!m){
   if(stamp==='home')return
   stamp='home'
   const records=bests(),xp=Object.values(records).reduce((a,b)=>a+b,0)
   const rank=xp>=3200?'Hálózati mérnök':xp>=1600?'Rendszergazda':xp>=600?'Technikus':'Gyakornok'
   root.innerHTML=`<div class="dispatchHero"><div><small>NETSHIFT &nbsp; / &nbsp; ${online?'SZERVIZ':rank.toUpperCase()}</small><h2>Ügyeleti központ</h2></div>
    <strong>${online?esc(online.code):xp+' XP'}</strong></div>
    <p>${online?'A tanár a vezérlőpulton indíthat közös kört. A beérkező hibajegyeket a J billentyűvel vagy a telefon Ügyelet ikonjával nyithatod meg.':
     'A gyakorlat külön hálózaton indul. A saját laborodat innen bármikor visszakaphatod. Az óra a menüben is jár. Feladatonként a legjobb eredményed számít. A rangok 600, 1600 és 3200 XP-nél változnak.'}</p>
    ${online?'':lessons.map(([k,title,desc,t],i)=>`<button class="lesson" data-job="${k}"><b>0${i+1}</b><span><strong>${title}</strong>${desc}</span><em>${records[k]?records[k]+' XP · ':''}${t} perc →</em></button>`).join('')}`
   for(const b of root.querySelectorAll('[data-job]'))b.onclick=()=>launch(b.dataset.job,lessons.find(x=>x[0]===b.dataset.job)[3])
   return
  }
  const time=m.end?m.success?'Teljesítve':'Lejárt':remaining(m,now)
  const key=JSON.stringify(m)
  if(stamp===key){find('#shiftTime').textContent=time;return}
  stamp=key
  const draft=find('#shiftNote'),value=draft?.value,focus=document.activeElement===draft,scroll=root.scrollTop
  const names=['PC-01','PC-02','PC-03','PC-04','PRT-01']
  const roleOwner=r=>Object.keys(m.roles).find(k=>m.roles[k]===r)?.slice(1)
  root.innerHTML=`<div class="dispatchHero"><div><small>101 · GÉPTEREM &nbsp; / &nbsp; ${m.points} PONT</small><h2>${scenarios[m.code]?.[0]||'Hibabejelentés'}</h2></div><strong id="shiftTime">${time}</strong></div>
  <div class="shiftChecks">${names.map((n,i)=>`<b class="${m.checks[i]?'pass':''}">${m.checks[i]?'✓':'!'} &nbsp;${n}</b>`).join('')}</div>
  <p>${m.end?(m.success?'Minden ellenőrzés sikerült.':'Az időkeret lejárt. A pontszámod már nem változik.')+' Eltelt idő '+Math.ceil((m.end-m.start)/1000)+' mp.':'A négy gépről legyen elérhető az internet név alapján és a belső szerver. A nyomtató címe 172.16.8.119. A rendszer automatikusan ellenőriz.'}</p>
  <div class="dispatchCols"><div><h3>Beérkezett hibajegyek</h3>
  ${m.jobs.map((k,i)=>`<article><small>0${i+1} &nbsp; / &nbsp; ${jobs[k][0]}</small><p>${jobs[k][1]}</p>
    ${m.hints.includes(k)?`<p class="jobHint">${jobs[k][2]}</p>`:m.end?'':`<button class="jobAction" data-tip="${k}">Tipp kérése · −40 pont</button>`}</article>`).join('')}</div>
  <div><h3>${online?'Csapat':'Munkanapló'}</h3>
  ${online?roles.map(r=>`<button class="jobRole" data-role="${r}" ${m.end||roleOwner(r)?'disabled':''}>${esc(r)}<b>${esc(roleOwner(r)||'+')}</b></button>`).join(''):''}
  ${m.end?'':'<form id="jobForm"><input id="shiftNote" placeholder="Mérési eredmény vagy üzenet" aria-label="Munkanapló" required maxlength="150"><button class="action">Küldés</button></form>'}
  ${m.notes.map(n=>`<p class="jobMemo"><b>${esc(n.author)} · ${new Date(n.time).toLocaleTimeString('hu-HU')}</b><br>${esc(n.text)}</p>`).join('')}
  <p>5 × 160 pont az ellenőrzésekért. Teljes megoldásnál a hátralévő idő arányában legfeljebb 200 bónuszpont.</p>
  ${online?'':'<button id="leaveJob" class="action ghost">Vissza a saját laborba</button>'}
  </div></div>`
  for(const b of root.querySelectorAll('[data-tip]'))b.onclick=()=>send('hint',b.dataset.tip)
  for(const b of root.querySelectorAll('[data-role]'))b.onclick=()=>send('role',b.dataset.role)
  if(find('#leaveJob'))find('#leaveJob').onclick=()=>{if(m.end||confirm('Befejezed a gyakorlatot? A korábbi laborod visszaáll.'))back()}
  const input=find('#shiftNote')
  if(input){
   input.value=value||''
   if(focus)input.focus()
   find('#jobForm').onsubmit=async e=>{
    e.preventDefault()
    if(await send('note',input.value))if(find('#shiftNote'))find('#shiftNote').value=''
   }
  }
  root.scrollTop=scroll
 }
 return {show,paint}
}
