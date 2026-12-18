import {work,newRun,wireMap,standard} from './wall.js'
import {wallMeta} from './physical.js'

const colors=['fehér–narancs','narancs','fehér–zöld','kék','fehér–kék','zöld','fehér–barna','barna']
const paint=['#ea7514','#ea7514','#169457','#2768d4','#2768d4','#169457','#85432b','#85432b']
const swatch=i=>`<i style="--wire:${paint[i]}" class="${colors[i].startsWith('fehér')?'stripe':''}"></i>`
const steps=[
 ['Nyomvonal kijelölése','Jelöld ki a két végpontot összekötő függőleges és vízszintes szakaszokat. A szimulátorban a kijelölt sáv szabad.','mark','Nyomvonal megjelölése'],
 ['Szerelvénydoboz a teremben','Kattints a bal oldali jelölésre. A körkivágó elkészíti a doboz helyét.','drill0','Teremoldali kivágás'],
 ['Szerelvénydoboz az adminban','Készítsd el az adminoldali doboz helyét a jobb oldalon.','drill1','Adminoldali kivágás'],
 ['Horonyvésés · felvezetés','A falnézetben vésd ki a bal oldali függőleges szakaszt.','chase0','Bal szakasz kivésése'],
 ['Horonyvésés · összekötés','Folytasd a kijelölt felső sávban. Az emeleti útvonal a felszállón is átvezet.','chase1','Felső szakasz kivésése'],
 ['Horonyvésés · levezetés','Vésd ki az utolsó szakaszt a jobb oldali dobozig.','chase2','Jobb szakasz kivésése'],
 ['Dobozok és védőcső','Rögzítsd a két dobozt és a csövet a horonyban. A sarkokban ív vezeti a kábelt.','tube','Dobozok és cső rögzítése'],
 ['Kábelbehúzás','Húzz be egy folytonos, tömör rézerű Cat 6 U/UTP kábelt. Mindkét végén maradjon szerelési tartalék.','pull','Cat 6 kábel behúzása'],
 ['Teremoldali aljzat','Válaszd ki sorban a nyolc eret. A beütőszerszám az aktuális érintkezőbe rögzíti a kiválasztott eret.'],
 ['Adminoldali aljzat','A másik végén is a B jelölést kövesd. A számozás az érintkezők sorrendjét mutatja.'],
 ['Értérkép mérése','Csatlakoztasd a főegységet és a távoli egységet. Ellenőrizd a nyolc ér folytonosságát és a színkódot.','test','Kábelteszt indítása'],
 ['Szerelés befejezése','A nyolc ér sorrendje helyes. Rögzítsd az aljzatokat, zárd vissza a falat és tedd fel a fedlapokat.','finish','Fedlapok és fal helyreállítása'],
 ['A fali szakasz elkészült','Kösd a gépet a terem aljzatához, az adminoldali aljzatot pedig egy switchporthoz. Az M térképen ellenőrizheted a kapcsolatot.']
]
function cutaway(run,key,admin){
 const n=run.step,y=key[0]==='E'?126:184
 const lines=[`M90 ${y} V88 Q90 66 112 66`,'M112 66 H508','M508 66 Q530 66 530 88 V184']
 const route=lines.join(' ')
 const path=(d,c,w,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${attrs}/>`
 const reveal=active=>active?'pathLength="1" class="cutStroke"':''
 const target=(action,x,y)=>`<g data-work="${action}" class="toolTarget" transform="translate(${x} ${y})"><circle r="19" fill="#ffbf47" stroke="#713e0e" stroke-width="2"/><path d="M-8 0H8M0 -8V8" stroke="#2c1a08" stroke-width="3"/></g>`
 return `<svg class="wallView" viewBox="0 0 620 248">
 <defs><pattern id="brick" width="108" height="56" patternUnits="userSpaceOnUse"><rect width="108" height="56" fill="#e1e7ef"/><path d="M0 0H108M0 28H108M54 0V28M0 28V56" stroke="white" stroke-width="3"/></pattern></defs>
 <rect width="620" height="248" fill="${n===12?'#e7edf5':'url(#brick)'}"/>
 <text x="310" y="29" text-anchor="middle" fill="#364b67">${key[0]==='E'?'EMELET  /  FELSZÁLLÓ  /  ADMIN':'TEREM  /  FALMETSZET  /  ADMIN'}</text>
 ${n<12?path(route,'#72859a',2,'stroke-dasharray="6 6"')+lines.map((l,i)=>n>=4+i?path(l,'#998170',33,reveal(n===4+i))+path(l,'#53463f',24,reveal(n===4+i)):'').join(''):''}
 ${n>=7&&n<12?path(route,'#bbc7d7',17)+path(route,'#4e6378',11):''}
 ${n>=8&&n<12?path(route,'#51b7ff',6,reveal(n===8&&!run.ends[0]&&!run.ends[1])):''}
 ${[key,admin].map((label,i)=>{
  const x=i?530:90,h=i?184:y
  return `<g transform="translate(${x} ${h})"><circle r="26" fill="${n>=2+i?'#554740':'#fbfdff'}" stroke="#52647a" stroke-dasharray="5 3"/>
  ${n>=7?'<rect x="-24" y="-24" width="48" height="48" rx="4" fill="#f8fafc" stroke="#8195aa" stroke-width="3"/><rect x="-13" y="-10" width="26" height="20" fill="#17283c"/>':''}
  ${n>=9+i?'<path d="M-10 -5H10" stroke="#e9b245" stroke-width="7" stroke-dasharray="1.5 1"/>':''}
  <text y="47" fill="#152f51" text-anchor="middle">${label}</text></g>`
 }).join('')}
 ${n>=1&&n<=5?target(steps[n][2],...[null,[90,y],[530,184],[90,(y+66)/2],[310,66],[530,125]][n]):''}
 <text x="310" y="158" fill="#1b3a6b" text-anchor="middle">${n<7?'':n<8?'VÉDŐCSŐ':n<11?'CAT 6   •   4 ÉRPÁR':'✓   8 / 8   •   T568B'}</text></svg>`
}
export function wallWorkshop(win,s,key,top,change,back){
 const adm=wallMeta[key].admin
 const run=s.wallRuns[key]??newRun()
 function draw(){
  const n=run.step,[title,desc,action,cta]=steps[n]
  const end=run.ends[n-8],terminating=n===8||n===9
  const tested=n>=11||run.fault
  win.className='wallWorkshop'
  win.innerHTML=top('Fali szerelés · '+key+' ↔ '+adm+'  /  BÉTA','rack')+`<div class="wallBody">
    <div class="wallProgress">${['Tervezés','Vésés','Csövezés','Bekötés','Mérés','Átadás'].map((t,i)=>`<span class="${n>=[0,1,6,8,10,11][i]?'done':''}">${t}</span>`).join('')}</div>
    <div class="wallGrid"><div>${cutaway(run,key,adm)}
    <div class="termination">${run.ends.map((side,j)=>`<div><b>${j?adm:key}</b>${[...standard].map((_,i)=>`<span class="${n===8+j&&i===side.length?'nextPin':''}">${i+1}${side[i]?swatch(+side[i]):'<i></i>'}</span>`).join('')}</div>`).join('')}</div>
    </div><section>
    <small>${n===12?'KÉSZ':(n+1)+' / 12'} · ${wallMeta[key].room}</small>
    <h2>${title}</h2><p>${desc}</p>
    ${terminating?`<b>${n===8?key:adm} · ${end.length+1}. érintkező</b><div class="wirePick">${[3,1,5,6,2,7,0,4].map(i=>`<button data-work="${i}" ${end.includes(String(i))?'disabled':''}>${swatch(i)}${colors[i]}</button>`).join('')}</div>`:''}
    ${tested?`<div class="wireTest ${run.fault?'bad':''}">${run.fault?'Hibás T568B bekötés':'Sikeres mérés'}<br>${key}　1 2 3 4 5 6 7 8<br>${adm}　${wireMap(run).join(' ')}${run.fault?'<br>Javítsd a jelzett véget, majd mérj újra.':''}</div>`:''}
    ${run.fault?run.ends.map((side,i)=>side!==standard?`<button class="action ghost" data-work="redo${i}">${i?adm:key} újrakötése</button>`:'').join(''):''}
    ${action&&!run.fault?`<button class="action" data-work="${action}">${cta}</button>`:''}
    ${terminating&&(end||n===9)?'<button class="action ghost" data-work="undo">Utolsó ér kioldása</button>':''}
    <button class="action ${n<12?'ghost':''}" data-work="back">${n<12?'Folytatás később':'Vissza az aljzathoz'}</button>
    </section></div>
    <div class="pinLegend"><b>T568B</b>${colors.map((c,i)=>`<span>${swatch(i)}${i+1} · ${c}</span>`).join('')}</div>
   </div>`
  for(const btn of win.querySelectorAll('[data-work]'))btn.onclick=()=>{
   const op=btn.dataset.work
   if(op==='back')return back()
   if(!work(run,op))return
   s.wallRuns[key]=run
   change(n===10?(run.tested?'Mérés rendben':'Hibás érsorrend'):title)
   draw()
  }
 }
 draw()
}
