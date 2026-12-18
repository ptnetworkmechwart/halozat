export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const cables=a=>Object.fromEntries(a.map(w=>[[w.a,w.b].sort().join('|'),w]))
export function combine(base,local,remote,path=''){
 if(same(local,base)||same(local,remote))return remote
 if(same(remote,base))return local
 if(path==='/cables'){
  let next=Object.values(combine(cables(base),cables(local),cables(remote),'/wire'))
  if(new Set(next.flatMap(w=>[w.a,w.b])).size!==next.length)throw Error('Foglalt csatlakozó')
  return next
 }
 if(object(local)&&object(remote)&&(object(base)||base===undefined)){
  let out={}
  for(let k of new Set([...Object.keys(local),...Object.keys(remote)])){
   let value=combine(base?.[k],local[k],remote[k],path+'/'+k)
   if(value!==undefined)out[k]=value
  }
  return out
 }
 if(path==='/walls')return local.map((x,i)=>x===base[i]?remote[i]:x)
 // Protocol clocks are derived state. A stale tick must never reject a cable or CLI edit.
 if(path.startsWith('/live/stats/')&&[base,local,remote].every(Number.isFinite))return remote+Math.max(0,local-base)
 if(path.startsWith('/live/')&&!path.startsWith('/live/boot/'))return remote
 if(path==='/activeHSRP'||path.startsWith('/activeHSRP/'))return remote
 throw Error('Ütközés · '+path)
}
export function updateObject(obj,next){
 for(let key of Object.keys(obj))if(!Object.hasOwn(next,key))delete obj[key]
 for(let [key,v] of Object.entries(next)){
  if(same(v,obj[key]))continue
  if(object(v)&&object(obj[key]))updateObject(obj[key],v)
  else obj[key]=v
 }
}
