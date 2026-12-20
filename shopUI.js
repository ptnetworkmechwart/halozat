import {goods,budget,ft,availableUnits,installedCount,total} from './market.js'
import {labNow} from './labClock.js'
import {toolsView} from './toolsUI.js'

const receipt={buy:'Megrendelve',receive:'Átvéve',cancel:'Visszavonva',refund:'Visszáru'}
const list=items=>Object.entries(items).map(([id,n])=>n+' × '+goods[id][0]).join(' · ')
const icons={
 router:'M3 8h18v9H3z M6 13h3m6 0h1m2 0h1M5 5h14',
 switch:'M2 7h20v10H2z M5 10v4m3-4v4m3-4v4m3-4v4m4-4v4',
 mini:'M4 10h16v7H4z M7 13h1m2 0h1m2 0h1m2 0h1',
 ap:'M2 8q10-9 20 0M5 12q7-6 14 0M8 16q4-3 8 0M12 19v1',
 wifi:'M3 13h18v6H3z M5 13V4m14 9V4M6 16h1m3 0h1m3 0h1',
 laptop:'M4 5h16v12H4z M2 20h20',
 strip:'M2 9h20v8H2z M5 13h1m3 0h1m3 0h1m3 0h2M4 9V5h6',
 utp:'M3 3h7v8H3zM5 3V1m3 2V1M6 11v5a5 5 0 0 0 10 0V9h5v5h-5',
 con:'M3 5h7v7H3zM6 12v4a5 5 0 0 0 10 0v-5M13 11h7V6h-7z',
 ser:'M2 6h20l-3 12H5zM7 10h1m3 0h1m3 0h1M9 14h1m3 0h1'
}
export function supplyDesk({get,win,top,open,esc,act,toolChange,trace}){
 let cart={},pending=false,version=-1,notice='',selected='shop',session=null
 const find=q=>win.querySelector(q)
 function show(tab='shop'){
  if(session!==get()){cart={};session=get()}
  selected=tab;notice=''
  open('supply');win.className='supply'
  win.innerHTML=top('Műhely és beszerzés','box')+`<div class="supTabs">
   <button data-section="shop">Webshop · I</button><button data-section="tools">Szerszámosláda · K</button>
   <button data-section="history">Bizonylatok</button></div><div id="supBody"></div>`
  for(const b of win.querySelectorAll('[data-section]'))b.onclick=()=>show(b.dataset.section)
  find('[data-section="'+tab+'"]').classList.add('current')
  paint()
 }
 function paint(){
  const s=get(),m=s.market,used=installedCount(s),root=find('#supBody')
  if(!root)return
  version=m?.version
  const scroll=root.scrollTop
  if(selected==='tools')return toolsView({s,root,esc,toolChange,trace})
  const sum=total(cart),pkg=m?.parcel
  let body=`<div class="supHeader"><div><small>${m?'GAZDÁLKODÁS':'SANDBOX'}</small><h2>${selected==='shop'?'Eszközkészlet':'Beszerzési napló'}</h2></div>
    <div><small>${m?'MARADVÁNYKERET':'SZABAD ÉPÍTÉS'}</small><b>${m?ft(m.balance):'Díjmentes'}</b></div></div>`
  if(selected==='history'){
   body+=m?`<p>Induló keret <b>${ft(budget)}</b> · Felhasználva <b>${ft(budget-m.balance)}</b> · Az utolsó 25 művelet</p>`:''
   body+=m?.ledger.length?m.ledger.map(e=>`<div class="receipt"><span>${new Date(e.at).toLocaleString('hu-HU')} · ${esc(e.author)}<br><b>${receipt[e.action]}</b> · ${esc(list(e.items))}</span><b>${e.action==='receive'?'Raktáron':(e.action==='buy'?'−':'+')+ft(e.sum)}</b></div>`).join(''):'<p>Még nincs vásárlás ezen a pályán.</p>'
   root.innerHTML=body;return
  }
  if(!m)body+=`<p>${s.exercise?'Ügyeleti gyakorlat. A saját készletedet félretettük.':'A Sandboxban nincs idő- vagy pénzkeret.'} Az eszközök a lent jelzett helyen érhetők el a pálya fizikai korlátain belül.</p>`
  if(pkg)body+=`<div class="delivery"><div><b id="eta"></b><br>${esc(list(pkg.items))}</div><button id="cancelOrder" class="action ghost">Lemondás</button></div>`
  body+=`<div class="supGrid">${Object.entries(goods).map(([id,[title,price,hint,max]])=>{
   const n=cart[id]||0,stock=m?.stock[id]||0,free=availableUnits(s,id,used)
   return `<article class="product"><div class="productIcon"><svg viewBox="0 0 24 24"><path d="${icons[id]}"/></svg></div>
   <div><strong>${title}</strong><small>${hint}</small><span>Használatban ${used[id]}${m?' · Szabad '+free:''}</span></div>
   ${m?`<div class="amount"><b>${ft(price)}</b><div><button aria-label="${title} csökkentése" data-sub="${id}" ${!n||pkg?'disabled':''}>−</button><output>${n}</output><button aria-label="${title} hozzáadása" data-add="${id}" ${n+stock+m.included[id]>=max||pkg?'disabled':''}>+</button></div>
   ${free>0&&stock>0?`<button data-refund="${id}">1 db vissza</button>`:''}</div>`:''}</article>`
  }).join('')}</div>`
  if(m)body+=`<div class="orderBar"><span id="orderStatus" role="status">${esc(notice)||(pkg?'Átvétel az adminterem eszközszekrényénél · E':sum>m.balance?'Túllépés · '+ft(sum-m.balance):'Rendelés után '+ft(m.balance-sum))}</span>
   <button class="action" id="order" ${pkg||!sum||sum>m.balance||pending?'disabled':''}>Rendelés · ${ft(sum)}</button></div>`
  root.innerHTML=body;root.scrollTop=scroll
  root.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b||pending)return
   const {add,sub,refund}=b.dataset
   notice=''
   if(add||sub){
    const id=add||sub
    cart[id]=(cart[id]||0)+(add?1:-1)
    if(!cart[id])delete cart[id]
   }else{
    pending=true;b.disabled=true
    const action=refund?'refund':b.id==='cancelOrder'?'cancel':'buy'
    try{
     const error=await act(action,refund?{[refund]:1}:{...cart},version)
     if(!error)cart={}
     notice=error||receipt[action]
    }finally{pending=false}
   }
   if(root.isConnected)paint()
  }
  tick()
 }
 function tick(){
  const m=get().market
  if(!find('#supBody')||selected==='tools')return
  if(!pending&&version!==m?.version){cart={};paint();return}
  const eta=find('#eta')
  if(eta&&m?.parcel){
   const left=Math.ceil((m.parcel.ready-labNow())/1000)
   eta.textContent=left>0?'Szállítás · '+left+' mp':'Megérkezett · Adminterem, eszközszekrény'
  }
 }
 return {show,tick}
}
