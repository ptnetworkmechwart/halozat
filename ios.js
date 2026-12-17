// Pure parsers shared by single ports, groups and the switch CLI.
export function vlanSet(spec){
 const values=new Set()
 for(let item of spec.split(',')){
  const m=/^(\d{1,4})(?:-(\d{1,4}))?$/.exec(item.trim())
  if(!m)return null
  let lo=+m[1],hi=+(m[2]||m[1])
  if(!lo||lo>hi||hi>4094)return null
  for(let v=lo;v<=hi;v++)values.add(v)
 }
 return values
}
function compact(set){
 let result=[],a=[...set].sort((a,b)=>a-b)
 for(let i=0;i<a.length;i++){
  let first=a[i]
  while(a[i+1]===a[i]+1)i++
  result.push(first===a[i]?first:first+'-'+a[i])
 }
 return result.join(',')||'none'
}
export function trunkList(current,op,spec){
 if(!op&&['all','none'].includes(spec))return spec
 let ids=vlanSet(spec)
 if(!ids)return null
 if(!op)return compact(ids)
 let previous=op==='except'?'all':current
 let values=previous==='all'?vlanSet('1-4094'):previous==='none'?new Set():vlanSet(previous)
 if(!values)return null
 for(const n of ids)op==='add'?values.add(n):values.delete(n)
 return values.size===4094?'all':compact(values)
}
export function portRange(d,spec,normal){
 let names=new Set(),base=''
 for(let part of spec.split(',')){
  const m=/^(?:([a-z]+\d+\/))?(\d+)(?:-(?:([a-z]+\d+\/))?(\d+))?$/.exec(part.replace(/\s/g,''))
  if(!m)return null
  if(m[1])base=normal(m[1])
  if(!base||m[3]&&normal(m[3])!==base)return null
  const lo=+m[2],hi=+(m[4]||m[2])
  if(lo<1||lo>hi||hi>24)return null
  for(let i=lo;i<=hi;i++){
   if(!d.ports[base+i])return null
   names.add(base+i)
  }
 }
 return [...names]
}
export function canonicalShow(text){
 let options=['running-config','startup-config','version','ip route','ip interface brief','ip dhcp binding','ip dhcp pool','ip nat translations','ip nat statistics','ip access-lists','access-lists','ipv6 route','ipv6 interface brief','ipv6 neighbors','ipv6 dhcp binding','ipv6 dhcp pool','vlan brief','interfaces status','interfaces trunk','interfaces description','interfaces switchport','cdp neighbors','standby brief','etherchannel summary','spanning-tree','lacp neighbor','pagp neighbor']
 let args=text.split(' '),matches=options.filter(candidate=>{
  let words=candidate.split(' ')
  if(args[0]==='ip'&&words[0]==='ipv6')return false
  return words.length===args.length&&args.every((a,i)=>words[i].startsWith(a))
 })
 if(matches.length===1)return matches[0]
 return text.replace(/^sp(?:an\w*)?(?= |$)/,'spanning-tree').replace(/^sta(?:nd\w*)?(?= |$)/,'standby')
}
export function showFilter(output,query){
 if(!query||output.startsWith('%'))return output
 const m=/^(include|inc|i|exclude|exc|ex|begin|beg|b|section|sec) (.+)$/i.exec(query)
 if(!m)return '% Use | include, exclude, begin or section followed by text.'
 let [,op,pattern]=m,rows=output.split('\n'),start=pattern.startsWith('^'),end=pattern.endsWith('$')
 pattern=pattern.replace(/^\^|\$$/g,'').toLowerCase()
 let hit=r=>start&&end?r.toLowerCase()===pattern:start?r.toLowerCase().startsWith(pattern):end?r.toLowerCase().endsWith(pattern):r.toLowerCase().includes(pattern)
 if(op[0]==='b'){const i=rows.findIndex(hit);return i<0?'':rows.slice(i).join('\n')}
 if(op[0]==='s'){
  let inSection=false
  return rows.filter(r=>{if(!r.startsWith(' '))inSection=hit(r);return inSection}).join('\n')
 }
 return rows.filter(r=>hit(r)!==(op[0]==='e')).join('\n')
}
