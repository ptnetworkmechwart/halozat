import {allClients,client,names,state,wire,socket,peer} from './physical.js'
import {network,up,wifiConnected,effectivePeer} from './sim.js'
export const server6='2001:db8:40::10',web6='2001:db8:feed::42',dns6='2606:4700:4700::1111'
export function parse6(value){
 let s=String(value||'').trim().toLowerCase()
 if(!/^[a-f0-9:]+$/.test(s)||s.includes(':::'))return null
 let parts=s.split('::')
 if(parts.length>2)return null
 let a=parts[0]?parts[0].split(':'):[],b=parts[1]?parts[1].split(':'):[]
 if([...a,...b].some(v=>!/^[0-9a-f]{1,4}$/.test(v)))return null
 let fill=8-a.length-b.length
 if(parts.length===1?fill!==0:fill<1)return null
 return [...a,...Array(fill).fill('0'),...b].reduce((n,v)=>(n<<16n)+BigInt('0x'+v),0n)
}
export function format6(n){
 if(n==null)return ''
 let arr=n.toString(16).padStart(32,'0').match(/.{4}/g).map(a=>parseInt(a,16).toString(16))
 let start=-1,len=1
 for(let i=0;i<8;i++){let j=i;while(j<8&&arr[j]==='0')j++;if(j-i>len){start=i;len=j-i}}
 return start<0?arr.join(':'):arr.slice(0,start).join(':')+'::'+arr.slice(start+len).join(':')
}
export const canon=s=>format6(parse6(s))
export const linklocal=ip=>{let n=parse6(ip);return n!=null&&n>>118n===1018n}
export const global6=ip=>{let n=parse6(ip);return n!=null&&n>>125n===1n}
export const same6=(x,y,n=64)=>{let a=parse6(x),b=parse6(y);if(a==null||b==null||n<0||n>128)return false
 let shift=BigInt(128-n);return a>>shift===b>>shift}
export function cidr6(v){
 let [ip,len,...extra]=String(v).split('/')
 if(extra.length||!global6(ip)||!/^\d{1,3}$/.test(len)||+len>128||+len===0)return null
 let shift=BigInt(128-len),base=parse6(ip)>>shift<<shift
 return {ip:canon(ip),len:+len,net:format6(base)}
}
const makeLL=(id,k)=>'fe80::'+(id==='R1'?'1':id==='SW1'?'2':id==='SW2'?'3':(id[0]==='R'?'1':'2')+id.replace(/\D/g,''))+':'+Number(k.replace(/\D/g,'')||0).toString(16)
const localPC=id=>'fe80::'+(101+allClients.indexOf(id))
function routers6(s,net){
 let rs=[]
 for(let d of Object.values(s.devices))for(let [n,p] of Object.entries(d.ports)){
 if(!p.v6&&!p.lla&&!p.enable6||!up(s,d,n))continue
 let node=d.id[0]==='R'?d.id+':'+n:d.id+'@'+n.slice(4)
 if(!net.linked(node))continue
 rs.push({...p,n,id:d.id,ll:p.lla||makeLL(d.id,n),domain:net.domain(node),advert:d.id[0]==='R'&&d.routing6&&!p.suppress6})
 }
 return rs
}
function compute(s,id,net,rs){
 let p=client(s,id).ipv6||{},idx=allClients.indexOf(id),domain=net.domain(id)
 let link=!!effectivePeer(s,socket(id))||wifiConnected(s,id).ok,enabled=p.mode!=='off',mode=p.mode||'auto'
 let ll=enabled?p.ll||localPC(id):'',r=link&&enabled&&rs.find(t=>t.domain===domain&&t.advert)
 let pool=r&&s.devices[r.id].pools6?.[r.pool6],A=!!(r&&r.v6?.len===64&&!r.noauto),M=!!r?.managed,O=!!r?.other6
 let gua='',slaac='',lease='',gw='',dns='',method='Csak link-local',domainName=''
 if(mode==='manual'){gua=p.ip||'';gw=p.gw||'';dns=p.dns||'';method='Kézi címzés'}
 else if(!enabled)method='Kikapcsolva'
 else if(r){
 gw=r.ll
 if(A)slaac=format6(parse6(r.v6.net)+0x20000fffe000001n+BigInt(idx))
 if(M&&pool?.prefix&&pool.prefix.len<=120)lease=format6(parse6(pool.prefix.net)+BigInt(16+idx))
 if((M||O)&&pool){dns=pool.dns||'';domainName=pool.domainName||''}
 gua=lease||slaac
 method=lease?(slaac?'SLAAC + stateful DHCPv6':'Stateful DHCPv6'):slaac?(O&&pool?'SLAAC + stateless DHCPv6':'SLAAC'):'Csak link-local'
 }
 return {id,domain,mode,link,enabled,ll,gua,slaac,lease,gw,dns,domainName,method,ra:!!r,A,M,O,bits:mode==='manual'?p.bits||64:lease?pool.prefix.len:r?.v6?.len||64,addresses:[...new Set([gua,slaac].filter(Boolean))]}
}
export function six(s,net=network(s)){
 let rs=routers6(s,net)
 let hosts=allClients.map(id=>compute(s,id,net,rs))
 let server=s.server6||{ip:server6,gw:'fe80::1',bits:64}
 hosts.push({id:'SRV',ll:'fe80::40',domain:net.domain('SRV'),addresses:[server.ip],bits:server.bits,gw:server.gw,link:net.linked('SRV'),enabled:true})
 for(let h of hosts){
 let others=[...hosts.filter(o=>o!==h&&o.link&&o.domain===h.domain),...rs.filter(t=>t.domain===h.domain).map(t=>({addresses:[t.v6?.ip],ll:t.ll}))]
 h.duplicate=!!(h.link&&h.enabled&&others.some(o=>o.ll===h.ll||h.addresses.some(a=>o.addresses.includes(a))))
 h.good=h.link&&h.enabled&&!h.duplicate
 h.via=rs.find(t=>t.id[0]==='R'&&t.domain===h.domain&&(t.ll===h.gw||t.v6?.ip===h.gw)&&t.v6&&h.addresses.some(a=>same6(a,t.v6.ip,t.v6.len)))?.id
 h.gateway=!!(h.good&&h.addresses.length&&h.via)
 }
 let r=s.devices.R1
 let wan=!!(r?.routing6&&r.route6==='2001:db8:ffff::1'&&rs.some(t=>t.id==='R1'&&t.n==='Gi0/1'&&t.v6?.ip==='2001:db8:ffff::2'&&t.v6.len===64)&&effectivePeer(s,'R1:Gi0/1')==='ISP:LAN')
 for(let h of hosts){
 h.internet=!!(wan&&h.gateway&&h.via==='R1')
 h.resolve=h.internet&&[dns6,'2001:4860:4860::8888'].includes(h.dns)
 }
 return {rs,hosts,wan}
}
export const status6=(s,id)=>six(s).hosts.find(h=>h.id===id)
export function ping6(s,from,target,scope=''){
 let ip=canon(String(target).split('%')[0]);if(!ip)return false
 let {hosts,rs,wan}=six(s),src=hosts.find(h=>h.id===from)
 if(ip==='::1')return src?src.enabled:true
 let remote=hosts.find(h=>h.good&&h.addresses.includes(ip))
 if(!src){
 let mine=rs.filter(r=>r.id===from&&(!scope||r.n.toLowerCase()===scope.toLowerCase().replace(/^gigabitethernet/,'gi').replace(/^serial/,'se')||canon(scope)&&[r.ll,r.v6?.ip].includes(canon(scope))))
 if(mine.some(t=>t.ll===ip||t.v6?.ip===ip))return true
 if(linklocal(ip))return mine.some(t=>hosts.some(h=>h.good&&t.domain===h.domain&&h.ll===ip)||rs.some(r=>r.domain===t.domain&&r.ll===ip))
 if(mine.length&&from==='R1'&&wan&&[dns6,web6,'2001:db8:ffff::1'].includes(ip))return true
 return !!remote&&mine.some(t=>t.domain===remote.domain&&t.v6&&same6(ip,t.v6.ip,t.v6.len))
 }
 if(!src.good)return false
 if(linklocal(ip))return hosts.some(h=>h.good&&h.domain===src.domain&&h.ll===ip)||rs.some(r=>r.domain===src.domain&&r.ll===ip)
 if(!src.addresses.length)return false
 if([web6,dns6,'2001:4860:4860::8888'].includes(ip))return src.internet
 let local=src.addresses.some(a=>same6(a,ip,src.bits))
 if(remote){
 if(local)return remote.domain===src.domain&&remote.addresses.some(a=>src.addresses.some(b=>same6(a,b,remote.bits)))
 return !!(s.devices[src.via]?.routing6&&src.via===remote.via&&src.gateway&&remote.gateway)
 }
 return rs.some(r=>r.v6?.ip===ip&&(local?r.domain===src.domain:s.devices[src.via]?.routing6&&src.gateway&&r.id===src.via))
}
export function info6(s,id){
 let h=status6(s,id)
 return 'IPv6 · '+h.method+'\nLink-local .... : '+(h.ll||'—')+'\nGUA ........... : '+(h.addresses.join(', ')||'—')+'\nRouter ........ : '+(h.gw||'—')+'\nDNS v6 ........ : '+(h.dns||'—')+'\nRA ............ : '+(h.ra?'A='+Number(h.A)+' M='+Number(h.M)+' O='+Number(h.O):'—')+(h.duplicate?'\nDAD: Duplicate address detected':'')
}
export function cfg6(d,t,line){
 let a=line.split(' '),end=a.at(-1),p=d.ports[t.iface],r=d.id[0]==='R',int=t.mode.includes('if')&&p&&(r||t.iface.startsWith('Vlan'))
 let no=a[0]==='no',cmd=no?line.slice(3):line,bad='% Invalid IPv6 address or configuration.'
 if(r&&cmd==='ipv6 unicast-routing'){d.routing6=!no;return ''}
 if(r&&no&&cmd==='ipv6 route ::/0'){delete d.route6;return ''}
 if(r&&cmd.startsWith('ipv6 route ::/0 ')){
  if(cmd.split(' ').length!==4||!canon(end)||canon(end)==='::')return bad
  if(no){if(d.route6===canon(end))delete d.route6}
  else d.route6=canon(end)
  return ''
 }
 if(r&&cmd.startsWith('ipv6 dhcp pool ')){
 if(cmd.split(' ').length!==4||!/^[a-z0-9_-]{1,42}$/.test(end)||end in Object.prototype)return bad
 d.pools6??={}
 if(no){delete d.pools6[end];return ''}
 d.pools6[end]??={};t.pool6=end;t.mode='config-dhcpv6';return ''
 }
 if(t.mode==='config-dhcpv6'){
 let q=d.pools6?.[t.pool6];if(!q){t.mode='config';return '% Pool not found.'}
 if(cmd.startsWith('address prefix ')){
 let x=cidr6(cmd.split(' ')[2]);if(!x||x.len>120||cmd.split(' ').length!==3)return bad
 if(!no)q.prefix=x
 else if(x.net===q.prefix?.net&&x.len===q.prefix.len)delete q.prefix
 return ''}
 if(no&&['dns-server','domain-name','address prefix'].includes(cmd)){
  delete q[{'dns-server':'dns','domain-name':'domainName','address prefix':'prefix'}[cmd]];return ''
 }
 if(cmd.startsWith('dns-server ')){
  if(cmd.split(' ').length!==2||!global6(end))return bad
  if(!no)q.dns=canon(end)
  else if(q.dns===canon(end))delete q.dns
  return ''
 }
 if(cmd.startsWith('domain-name ')){
  if(cmd.split(' ').length!==2||!/^[a-z0-9.-]+$/.test(end))return bad
  if(!no)q.domainName=end
  else if(q.domainName===end)delete q.domainName
  return ''
 }
 }
 if(!int||!cmd.startsWith('ipv6 '))return
 if(t.iface.includes('.')&&!p.tag)return '% Configure encapsulation dot1Q first.'
 if(cmd==='ipv6 enable'){p.enable6=!no;return ''}
 if(cmd==='ipv6 address'||cmd.startsWith('ipv6 address ')){
 if(no){
  let args=cmd.split(' ').slice(2)
  if(!args.length){delete p.v6;delete p.lla;return ''}
  if(args.length===2&&end==='link-local'&&linklocal(args[0])){
   if(p.lla===canon(args[0]))delete p.lla
  }else if(args.length===1&&cidr6(args[0])){
   let x=cidr6(args[0]);if(x.ip===p.v6?.ip&&x.len===p.v6.len)delete p.v6
  }else return bad
  return ''
 }
 if(a.length!==(end==='link-local'?4:3))return bad
 if(end==='link-local'){if(!linklocal(a[2]))return bad;p.lla=canon(a[2]);return ''}
 let x=cidr6(a[2]);if(!x||x.ip===x.net)return bad
 if(Object.values(d.ports).some(o=>o!==p&&o.v6&&same6(x.ip,o.v6.ip,Math.min(x.len,o.v6.len))))return '% Overlapping IPv6 network.'
 p.v6=x;return ''
 }
 if(!r)return
 if(cmd==='ipv6 nd managed-config-flag'){p.managed=!no;return ''}
 if(cmd==='ipv6 nd other-config-flag'){p.other6=!no;return ''}
 if(cmd==='ipv6 nd ra suppress'||cmd==='ipv6 nd ra suppress all'){p.suppress6=!no;return ''}
 if(cmd.startsWith('ipv6 nd prefix ')){
 if(!/^ipv6 nd prefix [^ ]+( no-autoconfig)?$/.test(cmd))return bad
 let x=cmd.split(' ')[3]
 if(x!=='default'&&(!cidr6(x)||cidr6(x).net!==p.v6?.net))return bad
 p.noauto=!no&&end==='no-autoconfig';return ''
 }
 if(cmd==='ipv6 dhcp server'||cmd.startsWith('ipv6 dhcp server ')){
  if(no&&cmd==='ipv6 dhcp server'){delete p.pool6;return ''}
  if(cmd.split(' ').length!==4||!/^[a-z0-9_-]{1,42}$/.test(end)||end in Object.prototype)return bad
  if(!no)p.pool6=end
  else if(p.pool6===end)delete p.pool6
  return ''
 }
}
export function run6(d){
 let out=[]
 if(d.routing6)out.push('ipv6 unicast-routing')
 if(d.route6)out.push('ipv6 route ::/0 '+d.route6)
 for(let [name,v] of Object.entries(d.pools6||{})){
 out.push('ipv6 dhcp pool '+name)
 if(v.prefix)out.push(' address prefix '+v.prefix.net+'/'+v.prefix.len)
 if(v.dns)out.push(' dns-server '+v.dns)
 if(v.domainName)out.push(' domain-name '+v.domainName)
 out.push('!')
 }
 return out
}
export function iface6(p){
 return [p.enable6&&'ipv6 enable',p.v6&&'ipv6 address '+p.v6.ip+'/'+p.v6.len,p.lla&&'ipv6 address '+p.lla+' link-local',p.managed&&'ipv6 nd managed-config-flag',p.other6&&'ipv6 nd other-config-flag',p.noauto&&'ipv6 nd prefix default no-autoconfig',p.suppress6&&'ipv6 nd ra suppress all',p.pool6&&'ipv6 dhcp server '+p.pool6].filter(Boolean).map(l=>' '+l)
}
export function show6(s,d,cmd){
 let {hosts,rs}=six(s),mine=rs.filter(r=>r.id===d.id)
 let pins=Object.entries(d.ports).filter(([n,p])=>p.lla||p.v6||p.enable6)
 if(/^ipv6 int(erfaces?)?( br(ief)?)?$/.test(cmd)||cmd==='ipv6 interface brief')return pins.map(([n,p])=>n+'  ['+(up(s,d,n)?'up/up':p.up?'down/down':'administratively down/down')+']\n    '+(p.lla||makeLL(d.id,n))+'\n    '+(p.v6?p.v6.ip+'/'+p.v6.len:'—')).join('\n')||'No IPv6 interfaces configured.'
 if(cmd.startsWith('ipv6 int')){
 let k=cmd.split(' ').slice(2).join('').replace(/^(gigabitethernet|gig|g)(?=\d)/,'gi').replace(/^(serial|ser|s)(?=\d)/,'se'),entry=pins.find(([n])=>n.toLowerCase()===k)
 if(!entry)return '% Interface not found'
 let [n,p]=entry
 return n+' is '+(up(s,d,n)?'up':'down')+'\nLink-local: '+(p.lla||makeLL(d.id,n))+'\nGlobal: '+(p.v6?.ip||'—')+'\nRA: '+(d.routing6&&!p.suppress6?'enabled':'disabled')+'   A='+Number(!p.noauto&&p.v6?.len===64)+' M='+Number(!!p.managed)+' O='+Number(!!p.other6)+'\nDHCPv6 pool: '+(p.pool6||'—')
 }
 if(cmd==='ipv6 dhcp pool')return run6(d).join('\n')||'No pools.'
 if(cmd==='ipv6 dhcp binding')return hosts.filter(h=>h.lease&&h.good&&mine.some(n=>n.domain===h.domain)).map(h=>names[h.id]+'    IA_NA    '+h.lease).join('\n')||'No active DHCPv6 bindings.'
 if(cmd==='ipv6 route')return mine.filter(t=>t.v6).map(t=>'C    '+t.v6.net+'/'+t.v6.len+'  '+t.n).concat(d.route6?['S    ::/0 via '+d.route6]:[]).join('\n')||'No IPv6 routes.'
 if(cmd==='ipv6 neighbors')return hosts.filter(h=>h.good&&mine.some(t=>t.domain===h.domain)).map(h=>h.ll+'    '+names[h.id]+'    '+h.addresses.join(', ')).join('\n')||'No IPv6 neighbors.'
 return '% show ipv6 interface brief | route | neighbors | dhcp pool | dhcp binding'
}
