import {phase} from './live.js'
import {portRange,vlanSet} from './ios.js'
// Logical links are resolved before constructing broadcast domains.
const owner=k=>k.split(':')[0], port=k=>k.split(':')[1]
const proto=m=>['active','passive'].includes(m)?'LACP':['desirable','auto'].includes(m)?'PAgP':'Static'
const order=(a,b)=>a.localeCompare(b,'en',{numeric:true})
export function switching(s,wires,pins){
 const ds=s.devices,channels={},status={},pairs=[],trees=[]
 const cfg=k=>ds[owner(k)]?.ports[port(k)]
 const channel=k=>owner(k)+':Po'+cfg(k).channel
 const signature=k=>{let p=cfg(k);return JSON.stringify([port(k).slice(0,2),p.mode,p.access,p.native,p.allow,p.speed,p.duplex,proto(p.neg)])}
 for(let d of Object.values(ds))for(let [n,p] of Object.entries(d.ports))if(p.channel){
  let k=d.id+':'+n
  ;(channels[channel(k)]??=[]).push(k);status[k]='D'
 }
 let partners={},used=new Set()
 for(let w of wires.slice().sort((x,y)=>order(x.a,y.a))){
  let {a,b}=w,p=cfg(a),q=cfg(b)
  if([a,b].some(k=>['LACP','PAgP'].includes(phase(s,k))))continue
  if(p?.channel||q?.channel){
   if(p?.channel)status[a]='s'
   if(q?.channel)status[b]='s'
   if(!p?.channel||!q?.channel||port(a).slice(0,2)!==port(b).slice(0,2)||owner(a)===owner(b)||proto(p.neg)!==proto(q.neg)||['passive','auto'].includes(p.neg)&&p.neg===q.neg)continue
   let x=channel(a),y=channel(b)
   if(partners[x]&&partners[x]!==y||partners[y]&&partners[y]!==x||signature(a)!==signature(channels[x][0])||signature(b)!==signature(channels[y][0]))continue
   partners[x]=y;partners[y]=x;status[a]=status[b]='P'
   if(used.has(x))continue
   used.add(x)
  }
  pairs.push(w)
 }
 const vlans={},links=[],leaves=[],paths=[],loops=[]
 const join=(a,b,ends)=>{
  links.push([a,b])
  paths.push({a,b,ends})
 }
 for(let w of pairs){
  let x=pins(w.a),y=pins(w.b)
  for(let [tag,a] of x)if(y.has(tag)){
   let b=y.get(tag)
   if(!a.includes('@')||!b.includes('@')){
    if([w.a,w.b].every(k=>phase(s,k,(a.includes('@')?a:b).split('@')[1])==='FWD'))join(a,b,[w.a,w.b])
    for(let [node,k] of [[a,w.a],[b,w.b]])if(node.includes('@'))leaves.push({vlan:node.split('@')[1],k})
    continue
   }
   let vlan=+a.split('@')[1]
   if(a.split('@')[1]!==b.split('@')[1]&&[w.a,w.b].some(k=>cfg(k).mode==='trunk')){
    trees.push({vlan,root:'—',ports:[w.a,w.b].map(k=>[k,'Inconsistent','BLK',0])});continue
   }
   let ends=[w.a,w.b].map(k=>{
    let p=cfg(k),key=p.channel?channel(k):k,count=p.channel?channels[key].filter(j=>status[j]==='P').length:1
    const speed=s.live?.ports[k]?.speed||(port(k).startsWith('Gi')?1000:100)
    return {key,id:owner(k),cost:p.cost||Math.max(1,Math.ceil((speed===1000?4:speed===100?19:100)/count))}
   })
   ;(vlans[vlan]??=[]).push({a,b,ends,keys:[w.a,w.b]})
  }
 }
 for(let [vlan,edges] of Object.entries(vlans)){
  let nodes=new Set(edges.flatMap(e=>e.ends.map(t=>t.id)))
  let rank=(a,b)=>(ds[a].priority?.[vlan]??32768)-(ds[b].priority?.[vlan]??32768)||order(a,b)
  while(nodes.size){
   let root=[...nodes].sort(rank)[0],cost={[root]:0},rp={},ports=[]
   for(let i=0;i<nodes.size;i++)for(let {ends} of edges)for(let j of [0,1]){
    let u=ends[j],v=ends[1-j],alt=cost[u.id]+v.cost,r=rp[v.id]
    if(alt<(cost[v.id]??Infinity)||alt===cost[v.id]&&r&&(rank(u.id,r.id)||order(u.key,r.peer)||order(v.key,r.key))<0){
     cost[v.id]=alt;rp[v.id]={key:v.key,peer:u.key,id:u.id}
    }
   }
   for(let {a,b,ends,keys} of edges){
    let [u,v]=ends
    if(cost[u.id]===undefined)continue
    let des=(cost[u.id]-cost[v.id]||rank(u.id,v.id)||order(u.key,v.key))<0?u:v,forward=true
    for(let t of ends){
     let role=t===des?'Desg':rp[t.id]?.key===t.key?'Root':'Altn'
     const off=ds[t.id].noTree?.[vlan]
     const state=role==='Altn'&&!off?'BLK':phase(s,keys[ends.indexOf(t)],vlan)
     if(state!=='FWD')forward=false
     ports.push([t.key,off?'Off':role,state,t.cost])
    }
    if(forward)join(a,b,keys)
   }
   for(let id in cost)nodes.delete(id)
   trees.push({vlan,root,ports,cost})
  }
 }
 for(let {vlan,k} of leaves){
  let id=owner(k),tree=trees.find(t=>t.vlan===vlan&&t.cost?.[id]!==undefined)
  if(!tree){tree={vlan,root:id,cost:{[id]:0},ports:[]};trees.push(tree)}
  tree.ports.push([k,'Desg',phase(s,k,vlan),cfg(k).cost||(port(k).startsWith('Gi')?4:19)])
 }
 // Detect a cycle without actually flooding the browser with duplicate frames.
 const parent=new Map()
 const root=x=>{while(parent.has(x))x=parent.get(x);return x}
 for(const [a,b] of links)if(a.includes('@')&&b.includes('@')){
  const x=root(a),y=root(b)
  if(x===y)loops.push(a)
  else parent.set(x,y)
 }
 return {trees,links,paths,loops,channels,status,partners}
}
const ipNum=ip=>ip.split('.').reduce((n,k)=>n*256+Number(k),0)
export function elect(s,rs,valid){
 let groups={},hsrp=[],memory=s.activeHSRP||{},next={}
 for(let r of rs)for(let [g,h] of Object.entries(r.standby||{})){
  let mask=ipNum(r.mask),sub=ipNum(r.ip)&mask
  if(!h.ip||!valid(h.ip,r.mask)||(ipNum(h.ip)&mask)!==sub)continue
  let key=[r.domain,g,sub].join('|')
  ;(groups[key]??=[]).push({r,g,name:r.id+':'+r.n,priority:h.priority??100,ip:h.ip,preempt:h.preempt})
 }
 for(let [key,group] of Object.entries(groups)){
  group.sort((a,b)=>b.priority-a.priority||ipNum(b.r.ip)-ipNum(a.r.ip))
  let old=group.find(x=>x.name+'#'+x.g===memory[key])||group.find(x=>Object.values(memory).includes(x.name+'#'+x.g))
  let active=old?(group.find(x=>x.preempt&&x.priority>old.priority)||old):group[0]
  next[key]=active.name+'#'+active.g
  let backup=group.find(x=>x!==active)
  for(let x of group)hsrp.push({...x,elected:x===active,role:x===active?'Active':x===backup?'Standby':'Listen',active:active.r.ip,backup:backup?.r.ip||'unknown',mismatch:x.ip!==active.ip})
  const current=s.live?.gateways[active.g+'@'+active.ip]
  if(current&&(current.until||current.name!==active.name)){
   for(const h of hsrp)if(h.g===active.g&&h.ip===active.ip){h.role='Listen';h.active='unknown'}
  }else rs.push({...active.r,ip:active.ip,virtual:true,group:active.g,helpers:[]})
 }
 if(Object.keys(next).length||s.activeHSRP)s.activeHSRP=next
 return hsrp
}
export function extension(d,t,line,normal,ipok,apply){
 let m,p=d.ports[t.iface],sw=d.id.startsWith('SW')
 if(line==='exit'||line==='end')delete t.range
 if(sw){
  if((m=line.match(/^(?:default )?int(?:erface)? ra(?:nge)? (.+)$/))){
   const range=portRange(d,m[1],normal)
   if(!range)return '% Invalid interface range'
   if(line.startsWith('default ')){
    for(let n of range)apply(n,'default interface '+n)
    delete t.range;t.mode='config';return ''
   }
   Object.assign(t,{range,iface:range[0],mode:'config-if-range'});return ''
  }
  if((m=line.match(/^int(?:erface)? po(?:rt-channel)?\s*(\d+)$/))){
   let range=Object.keys(d.ports).filter(k=>d.ports[k].channel===+m[1])
   if(!range.length)return '% Először add hozzá a fizikai portokat a channel-group paranccsal.'
   Object.assign(t,{range,iface:range[0],mode:'config-if'});return ''
  }
  if(t.range&&t.mode.includes('if')&&/^(no )?(speed|duplex|spanning-tree (portfast|bpduguard)|channel-group|sw\w* |sh\w*$|de\w*($| )|spanning-tree cost)/.test(line)){
   // Apply a range transactionally, including abbreviated sw/sh/des commands.
   const before=t.range.map(n=>structuredClone(d.ports[n]))
   for(let n of t.range){
    const err=apply(n)
    if(err){t.range.forEach((name,i)=>d.ports[name]=before[i]);return err}
   }
   return ''
  }
  if((m=line.match(/^spanning-tree mode (pvst|rapid-pvst)$/))){d.rapid=m[1]==='rapid-pvst';return ''}
  if((m=line.match(/^(no )?spanning-tree vlan ([\d,-]+)$/))){
   const ids=vlanSet(m[2]);if(!ids)return '% Invalid VLAN'
   d.noTree??={}
   for(const v of ids)if(m[1])d.noTree[v]=true;else delete d.noTree[v]
   return ''
  }
  if((m=line.match(/^(no )?spanning-tree vlan ([\d,-]+) (?:priority(?: (\d+))?|root(?: (primary|secondary))?)$/))){
   const ids=vlanSet(m[2]),v=m[4]?m[4]==='primary'?24576:28672:Number(m[3])
   if(!ids||!m[1]&&(!Number.isInteger(v)||v>61440||v%4096))return '% VLAN 1–4094, priority 0–61440 (4096-os lépés).'
   d.priority??={}
   for(let id of ids)if(m[1])delete d.priority[id];else d.priority[id]=v
   return ''
  }
  if(!t.mode.includes('if')||!p||t.iface.startsWith('Vlan'))return
  if((m=line.match(/^(no )?spanning-tree (portfast|bpduguard enable)$/))){
   p[m[2]==='portfast'?'fast':'guard']=!m[1];return ''
  }
  if((m=line.match(/^channel-group (\d+) mode (active|passive|auto|desirable|on)$/))){
   if(+m[1]<1||+m[1]>64)return '% Channel 1–64'
   p.channel=+m[1];p.neg=m[2];return ''
  }
  if((m=line.match(/^no channel-group(?: (\d+))?$/))){if(m[1]&&p.channel!==+m[1])return '% Channel-group mismatch';delete p.channel;delete p.neg;return ''}
  if((m=line.match(/^spanning-tree cost (\d+)$/))&&+m[1]>0&&+m[1]<=200000000){p.cost=+m[1];return ''}
  if(line==='no spanning-tree cost'){delete p.cost;return ''}
 }else if(t.mode.includes('if')&&p&&(m=line.match(/^(no )?standby(?: (\d+))?(?: (ip|priority|preempt)(?: (\S+))?)?$/))){
  let [,no,g='0',key,value]=m
  if(+g>255||!no&&(!key||key==='ip'&&!ipok(value||'')||key==='priority'&&(!/^\d+$/.test(value)||+value>255)||key==='preempt'&&value))return '% Invalid standby configuration'
  p.standby??={}
  if(no&&!key)delete p.standby[g]
  else{let h=p.standby[g]??={};if(no)delete h[key];else h[key]=key==='preempt'?true:key==='priority'?+value:value}
  return ''
 }
}
export function portLines(p){
 let out=[]
 if(p.speed)out.push(' speed '+p.speed)
 if(p.duplex)out.push(' duplex '+p.duplex)
 if(p.fast)out.push(' spanning-tree portfast')
 if(p.guard)out.push(' spanning-tree bpduguard enable')
 if(p.channel)out.push(' channel-group '+p.channel+' mode '+p.neg)
 if(p.cost)out.push(' spanning-tree cost '+p.cost)
 for(let [g,h] of Object.entries(p.standby||{}))for(let [key,val] of Object.entries(h))out.push(' standby '+g+' '+key+(val===true?'':' '+val))
 return out
}
export function reports(net,d,t){
 let {trees,channels,status,partners,hsrp}=net,id=d?.id
 if(/^standby( br\w*)?$/.test(t))return ['Interface  Grp Pri P State    Active          Standby         Virtual IP',...hsrp.filter(x=>!id||x.r.id===id).map(x=>[x.name,x.g,x.priority,x.preempt?'P':'-',x.role,x.active,x.backup,x.ip,x.mismatch?'VIP eltérés':''].join('  '))].join('\n')
 if(/^spanning-tree( vlan \d+)?$/.test(t))return trees.filter(r=>(!t.includes(' ')||r.vlan==t.split(' ')[2])&&(!id||r.ports.some(a=>owner(a[0])===id))).map(r=>'VLAN'+r.vlan+'   Root '+r.root+'   '+(r.root===id?'This bridge is the root':'')+'\n'+r.ports.filter(a=>!id||owner(a[0])===id).map(a=>a.join('   ')).join('\n')).join('\n\n')||'Nincs aktív switchközi kapcsolat.'
 if(/^(etherchannel( sum\w*)?|(lacp|pagp) nei\w*)$/.test(t))return ['Port-channel   Protocol   Peer   Members   (P: bundled, s: suspended, D: down)',...Object.entries(channels).filter(([k])=>!id||owner(k)===id).map(([k,arr])=>{
  let p=proto(net.devices[owner(k)].ports[port(arr[0])].neg)
  if(!t.startsWith('ether')&&!t.startsWith(p.toLowerCase()))return ''
  return k+(arr.some(j=>status[j]==='P')?'(SU)':'(SD)')+'   '+p+'   '+(partners[k]||'—')+'   '+arr.map(j=>port(j)+'('+status[j]+')').join(' ')
 }).filter(Boolean)].join('\n')
}
