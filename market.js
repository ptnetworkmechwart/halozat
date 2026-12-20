// Prices are fictional. The installed count is derived from the scene, so
// moving an item or disconnecting a cable never consumes it twice.
export const budget=500000
export const goods={
 router:['Rackrouter',85000,'Rack → Eszközök',32],
 switch:['Rack switch',65000,'Rack → Eszközök',32],
 mini:['Mini switch',12000,'N · Lerakás',4],
 ap:['Access point',28000,'Eszközszekrény',4],
 wifi:['Wi-Fi-router',32000,'Eszközszekrény',1],
 laptop:['Konzollaptop',110000,'H · Lerakás',1],
 strip:['Négyes elosztó',5000,'L · Lerakás',20],
 utp:['Cat 6 UTP',900,'Egyenes vagy kereszt',256],
 con:['Konzolkábel',2500,'Kábeldoboz · 3',32],
 ser:['Soros WAN-kábel',4500,'Kábeldoboz · 4',16]
}
export const ft=n=>n.toLocaleString('hu-HU')+' Ft'
export const cableKind=type=>type==='cross'||type==='lan'?'utp':type
export function installedCount(s){
 const used=Object.fromEntries(Object.keys(goods).map(k=>[k,0]))
 for(const id of Object.keys(s.devices)){
  if(/^SW10[1-4]$/.test(id))used.mini++
  else if(/^SW\d+$/.test(id))used.switch++
  else if(/^R\d+$/.test(id))used.router++
 }
 used.strip=Object.keys(s.power?.strips||{}).length
 used.laptop=(s.sandbox?.placed||[]).filter(o=>o.targetId==='LT5').length
 for(const [id,where] of Object.entries(s.cabinet||{}))if(where==='placed'){
  if(id==='WR1')used.wifi++
  if(/^AP\d+$/.test(id))used.ap++
 }
 for(const w of s.cables)if(Object.hasOwn(goods,cableKind(w.type)))used[cableKind(w.type)]++
 return used
}
export function enableBudget(s){
 const included=installedCount(s)
 included.utp+=8;included.con+=2
 s.market={included,stock:{},balance:budget,parcel:null,ledger:[],version:0}
 return s
}
export function availableUnits(s,key,used=installedCount(s)){
 return s.market?s.market.included[key]+(s.market.stock[key]||0)-used[key]:Infinity
}
export function shortage(s,key){
 return s.market&&availableUnits(s,key)<=0?'Elfogyott · '+goods[key][0]+' · I – Webshop':''
}
const count=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
export function total(items){
 return Object.entries(items).reduce((sum,[id,n])=>sum+goods[id][1]*n,0)
}
export function validMarket(s){
 if(!s.market)return true
 const m=s.market,p=m.parcel,used=installedCount(s)
 if(!m.stock||!m.included||!Array.isArray(m.ledger)||m.ledger.length>25||!Number.isSafeInteger(m.version))return false
 for(const e of m.ledger){
  if(!['buy','refund','cancel','receive'].includes(e?.action)||!Number.isFinite(e.at)||!e.items)return false
  if(!Object.entries(e.items).every(([k,n])=>Object.hasOwn(goods,k)&&count(n,goods[k][3]))||e.sum!==total(e.items))return false
 }
 if(p&&(!Number.isFinite(p.ready)||!p.items))return false
 for(const [key,[,,,cap]] of Object.entries(goods)){
  const base=m.included[key],stock=m.stock[key]??0,waiting=p?.items[key]??0
  if(!count(base,cap)||!count(stock,cap-base)||!count(waiting,cap-base-stock)||availableUnits(s,key,used)<0)return false
 }
 for(const bag of [m.stock,p?.items||{}])if(!Object.keys(bag).every(k=>Object.hasOwn(goods,k)))return false
 return m.balance===budget-total(m.stock)-total(p?.items||{})&&m.balance>=0
}
export function transact(s,{action,items={},version},now,author){
 const m=s.market
 if(!m||m.version!==version)return 'A készlet megváltozott. Ellenőrizd újra!'
 let sum=0
 if(action==='buy'||action==='refund'){
  if(!items||typeof items!=='object'||Array.isArray(items)||!Object.keys(items).length)return 'Üres kosár.'
  if(action==='buy'&&m.parcel)return 'Előbb vedd át az előző csomagot.'
  const used=installedCount(s)
  for(const [key,n] of Object.entries(items)){
   if(!Object.hasOwn(goods,key)||!count(n,goods[key][3])||!n)return 'Érvénytelen mennyiség.'
   const stock=m.stock[key]||0
   if(action==='buy'&&m.included[key]+stock+n>goods[key][3])return goods[key][0]+' · Nincs több férőhely.'
   if(action==='refund'&&n>Math.min(stock,availableUnits(s,key,used)))return 'Csak szabad, vásárolt eszközt adhatsz vissza.'
  }
  sum=total(items)
  if(action==='buy'){
   if(sum>m.balance)return 'Nincs elegendő keret.'
   m.parcel={items:{...items},ready:now+5000};m.balance-=sum
  }else{
   for(const [key,n] of Object.entries(items))m.stock[key]-=n
   m.balance+=sum
  }
 }else if(action==='receive'||action==='cancel'){
  if(!m.parcel)return 'Nincs rendelés.'
  items=m.parcel.items;sum=total(items)
  if(action==='receive'){
   if(now<m.parcel.ready)return 'A szállítmány még úton van.'
   for(const [key,n] of Object.entries(items))m.stock[key]=(m.stock[key]||0)+n
  }else m.balance+=sum
  m.parcel=null
 }else return 'Ismeretlen művelet.'
 m.version++
 m.ledger.unshift({action,items:{...items},sum,author,at:now})
 m.ledger.length=Math.min(25,m.ledger.length)
 return ''
}
